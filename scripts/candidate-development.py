"""Developer-only regression. Cached data are never part of an independent round."""
import hashlib
import json
import lzma
import math
from pathlib import Path
import subprocess
import sys
import tempfile

ROOT=Path(__file__).resolve().parents[1]
FOLLOW='--exact' in sys.argv
COMPOSE='--compose' in sys.argv
OUTPUT=ROOT/('docs/candidate-exact.json.xz' if FOLLOW else 'docs/candidate-numeric.json.xz')
XS=[.5,1,1.5,2.5,.75,2,3.25]
SCALE=(.059,.117,.162,.227) if FOLLOW else (.073,.126,.183,.239)
SHAPES={
    'ramp':lambda x,a:1+a*(x-1),
    'fall':lambda x,a:1-a*(x-1),
    'power':lambda x,a:x**(1+a),
    'attenuation':lambda x,a:math.exp(-a*(x-1)),
    'threshold':lambda x,a:1+a*max(x-1.35,0),
    'turn':lambda x,a:1+a*(x-1)*(x-1.7),
    'root':lambda x,a:1+a*(math.sqrt(x)-1),
    'rational':lambda x,a:1/(1+a*(x-1)),
    'wave':lambda x,a:1+a*math.sin(2.35*(x-1)),
    'bump':lambda x,a:1+a*(math.exp(-3*(x-1.7)**2)-math.exp(-3*.7**2)),
    'step':lambda x,a:1+(a if x>1.9 else 0),
    'saturation':lambda x,a:1+(1-math.exp(-a*(x-1))) * .65,
}


if COMPOSE:
    # Known positive controls, recombinations and stress tests. The
    # coupled and indistinguishable pair has exactly identical fit values despite different hidden truth.
    OUTPUT=ROOT/'docs/composition-development.json.xz'
    SCALE=(.083,.134,.191,.256)
    def coupled(x,a):
        return math.exp(a*((x-1)/(x+1)+.38*math.log(x)**2))

    SHAPES={
        'linear-control':lambda x,a:1+a*(x-1),
        'square-control':lambda x,a:1+a*(x-1)**2,
        'inverse-control':lambda x,a:1/(1+a*math.log(x)),
        'damped-control':lambda x,a:1+a*math.expm1(-.72*(x-1)),
        'coupled':coupled,
        'reciprocal-product':lambda x,a:1/(1+a*((math.sqrt(x)-1)*math.log(x)+.64*(x-1))),
        'wave-output':lambda x,a:math.exp(a*math.sin(1.38*math.log(x))),
        'root-input':lambda x,a:math.sqrt(1+a*math.expm1(1.1*(math.sqrt(x)-1))),
        'logistic':lambda x,a:1+a*math.tanh(1.14*(x-1)),
        'cusp':lambda x,a:1+a*abs(x-1)**1.34,
        'curved-wave':lambda x,a:1+a*math.sin(1.73*(x-1))**2,
        'indistinguishable':lambda x,a:coupled(x,a)+a*(x-.5)*(x-1)*(x-1.5)*(x-2.5),
    }


def create(where):
    variants=[(key,f,a) for key,f in SHAPES.items() for a in SCALE]
    inputs=where/'fit.json'
    inputs.write_text(json.dumps([[f(x,a) for x in (.5,1.5,2.5)] for _,f,a in variants]))
    arms={}
    if COMPOSE:
        drivers={'original':'round7-forecast.mjs','composed':'composition-control.mjs'}
    elif FOLLOW:
        drivers={6:'candidate-knot-control.mjs',7:'round7-forecast.mjs'}
    else:
        drivers={6:'round6-forecast.mjs',7:'candidate-knot-control.mjs'}
    for n,driver in drivers.items():
        out=where/f'forecasts-{n}.json'
        subprocess.run(['node','scripts/'+driver,inputs,out],check=True,cwd=ROOT)
        arms[n]=out.read_bytes()
    truth=where/'actual.json'
    truth.write_text(json.dumps(dict(cases=[dict(id=f'trial-{i}',family=k,inputs=XS,
                      values=[f(x,a) for x in XS]) for i,(k,f,a) in enumerate(variants)])))
    record=dict(scope='Development only. Both forecasters use new synthetic data. No closed case rerun.',
                fitting=inputs.read_text(),truth=truth.read_text(),arms={})
    for n,forecasts in arms.items():
        result=where/f'score-{n}.json'
        subprocess.run([sys.executable,'scripts/round5-score.py',truth,inputs,where/f'forecasts-{n}.json',result],
                       cwd=ROOT,check=True,stdout=subprocess.DEVNULL)
        record['arms'][str(n)]=dict(forecasts=forecasts.decode(),score=json.loads(result.read_bytes()))
    return record


def digest(text):
    return hashlib.sha256(text.encode()).hexdigest()


def verify(record):
    fit=json.loads(record['fitting'])
    truth=json.loads(record['truth'])['cases']
    assert len(fit)==len(truth)==48
    summary={}
    for arm,r in record['arms'].items():
        forecasts=json.loads(r['forecasts'])
        score=r['score']
        assert digest(record['fitting'])==score['fittingInputSHA256']
        assert digest(record['truth'])==score['evaluationInputSHA256']
        assert digest(r['forecasts'])==score['frozenPredictionsSHA256']
        flags=[]
        for profile,observed,models in zip(truth,fit,forecasts,strict=True):
            assert observed==[profile['values'][i] for i in (0,2,3)]
            assert 'error' not in models and len(set(models['fitReceiptSHA256s']))==3
            for k,y in enumerate(profile['values'][4:]):
                flags.append(bool(models['predictions']) and all(
                    abs(m['forecast'][k]-y)<=.01 for m in models['predictions']))
        assert sum(flags)==score['totals']['allAgree']
        assert sum(flags[2::3])==score['byTarget']['3.25']['allAgree']
        summary[arm]=dict(strict=sum(flags),outside=sum(flags[2::3]),
                          control=score['totals']['linear'],empty=score['totals']['noForecast'],
                          mixed=score['totals']['mixed'],passed=score['passed'],flags=flags)
    prior,new=('original','composed') if COMPOSE else ('6','7')
    earlier=summary[prior].pop('flags')
    current=summary[new].pop('flags')
    summary['gained']=sum(b and not a for a,b in zip(earlier,current))
    summary['lost']=sum(a and not b for a,b in zip(earlier,current))
    summary['earlier']=summary.pop(prior)
    summary['candidate']=summary.pop(new)
    return summary


if __name__=='__main__':
    if sys.argv[1:] in (['--collect'],['--exact','--collect'],['--compose','--collect']):
        if OUTPUT.exists():
            raise FileExistsError(OUTPUT)
        with tempfile.TemporaryDirectory() as work:
            data=create(Path(work))
        with lzma.open(OUTPUT,'xt') as file:
            json.dump(data,file,allow_nan=False,separators=(',',':'))
    elif sys.argv[1:] not in ([],['--exact'],['--compose']):
        raise SystemExit('No options to verify, --collect only for initial development collection')
    with lzma.open(OUTPUT,'rt') as file:
        print(json.dumps(verify(json.load(file)),indent=2))

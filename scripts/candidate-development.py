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


def create(where):
    variants=[(key,f,a) for key,f in SHAPES.items() for a in SCALE]
    inputs=where/'fit.json'
    inputs.write_text(json.dumps([[f(x,a) for x in (.5,1.5,2.5)] for _,f,a in variants]))
    arms={}
    for n in (6,7):
        out=where/f'forecasts-{n}.json'
        driver='candidate-knot-control.mjs' if (n==6 and FOLLOW or n==7 and not FOLLOW) else f'round{n}-forecast.mjs'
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
    earlier=summary['6'].pop('flags')
    current=summary['7'].pop('flags')
    summary['gained']=sum(b and not a for a,b in zip(earlier,current))
    summary['lost']=sum(a and not b for a,b in zip(earlier,current))
    summary['earlier']=summary.pop('6')
    summary['candidate']=summary.pop('7')
    return summary


if __name__=='__main__':
    if sys.argv[1:] in (['--collect'],['--exact','--collect']):
        if OUTPUT.exists():
            raise FileExistsError(OUTPUT)
        with tempfile.TemporaryDirectory() as work:
            data=create(Path(work))
        with lzma.open(OUTPUT,'xt') as file:
            json.dump(data,file,allow_nan=False,separators=(',',':'))
    elif sys.argv[1:] not in ([],['--exact']):
        raise SystemExit('No options to verify, --collect only for initial development collection')
    with lzma.open(OUTPUT,'rt') as file:
        print(json.dumps(verify(json.load(file)),indent=2))

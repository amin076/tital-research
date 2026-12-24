"""New synthetic profiles and unused diagnostics from exposed development.
Only the meter reads generating functions. This is not an independent study.
"""
from hashlib import sha256
import json
import lzma
from math import sin, exp, log, sqrt, tanh
import os
from pathlib import Path
import subprocess
import sys
from rival_panel import FIT, TARGET, PROBES, encode, labels, response

BASE=Path(__file__).resolve().parents[1]
LEGACY=BASE/'docs/rival-study.jsonl.xz'
FAMILIES=('relaxation','bending','resonance','turnover','transition','shouldered_peak',
          'coupled','compression','oscillatory','reference_control')
NEW=[(f,j) for j in range(6) for f in FAMILIES]


def meter(f,i,x):
    d=x-1
    a=.12+.025*i
    w=1.5+.18*i
    return {
        'relaxation':1+a*(1-exp(-w*d))+.05*d*d,
        'bending':1+.14*d+a*d*d+.055*d**3,
        'resonance':1+a*d/(.22+(d-.07*i)**2),
        'turnover':1+.28*d-a*d*d+.063*d**3,
        'transition':1+a*(tanh(w*(d-.65))+tanh(w*.65)),
        'shouldered_peak':1+a*(exp(-w*(d-.96)**2)-exp(-w*.96**2)),
        'coupled':1+.12*log(x)+a*(x-1)**2/(1+.45*x),
        'compression':exp(.18*d-a*d*d/(1+.2*d*d)),
        'oscillatory':1+.045*d+a*sin(w*1.7*d),
        'reference_control':x**(.45+.05*i)
    }[f]


def legacy():
    # Stop before the line of previously scored targets.
    with lzma.open(LEGACY,'rb') as f:
        _,records,_,updates=[json.loads(next(f)) for _ in range(4)]
    return [(i,dict(topic=r['topic'],attempt=u['receipt'])) for i,(r,u) in enumerate(zip(records,updates))
            if u['after']['diagnosis']=='ALL_REJECTED_BY_MEASUREMENT']


def value(key,point):
    if point not in [f'p{i}' for i in range(len(PROBES))]:
        raise ValueError('only registered diagnostic settings may be measured')
    x=PROBES[int(point[1:])]
    return response(*labels()[key],x) if isinstance(key,int) else meter(*key,x)


def run(root,old=False):
    root.mkdir(exist_ok=False,parents=True)
    def step(phase,name,batch,answers=None):
        p=root/(name+'-input.json')
        p.write_bytes(encode(batch))
        out=root/(name+'.json')
        args=['node',BASE/'scripts/expansion-worker.mjs',phase,p,out]
        if answers is not None:
            replies=root/(name+'-replies.json')
            replies.write_bytes(encode(answers))
            args.append(replies)
        subprocess.run(args,env={'PATH':os.environ['PATH']},check=True)
        return json.loads(out.read_bytes())

    if old:
        keys,items=zip(*legacy())
        rows=step('archived','frozen',items)
    else:
        keys=NEW
        first=step('fit','fit',[[meter(f,j,x) for x in FIT] for f,j in keys])
        replies=[dict(**row['request'],value=value(k,row['request']['id'])) if row['request'] else None
                 for k,row in zip(keys,first)]
        rows=step('parent','frozen',first,replies)
    if len(rows)!=len(keys):
        raise ValueError('incomplete batch')
    lock=sha256((root/'frozen.json').read_bytes()).hexdigest()
    for n in range(2):
        answers=[]
        for key,row in zip(keys,rows):
            request=row['request']
            if not request or not request['plan']:
                answers.append(None)
                continue
            point=request['observationId']
            answers.append(dict(id=point,lock=request['experimentSHA256'],value=value(key,point)))
        rows=step('challenge','probe'+str(n),rows,answers)
    if sha256((root/'frozen.json').read_bytes()).hexdigest()!=lock:
        raise ValueError('prior lock changed')
    if not old:
        # A separate fixed comparator gets the same two-unit ceiling and
        # the same frozen alternatives. First and last unused settings,
        # in this order, independent of any readings at those locations.
        for key,row in zip(keys,rows):
            if not row.get('childId'):
                continue
            child=row['topic']['protocols']['records'][1]
            s=child['spec']
            available=sorted(s['expansion']['probes'])
            fixed=[]
            live=s['hypotheses']
            for point in (available[0],available[-1]):
                if not live:
                    break
                y=value(key,point)
                fixed.append([point,y])
                live=[h for h in live if abs(h['predictions'][point]-y)<=.01]
            row['fixed']=fixed
        # Open new target answers only after the two procedures have finished.
        for key,row in zip(keys,rows):
            row['truth']=[meter(*key,x) for x in TARGET]
    (root/'closed.json').write_bytes(encode(rows))


if __name__=='__main__':
    output=Path(sys.argv[1]).resolve()
    output.mkdir(exist_ok=False,parents=True)
    run(output/'previous',old=True)
    run(output/'fresh')

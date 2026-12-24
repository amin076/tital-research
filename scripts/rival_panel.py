"""Exposed development fixtures. Only the meter computes hidden responses."""
from math import cos, exp, log, sin, sqrt
from pathlib import Path
import json
import os
import subprocess
import sys

FIT=(.62,1.38,2.26)
TARGET=(.83,1.87,3.14)
PROBES=(.69,.94,1.18,1.61,2.04,2.49,2.84,3.06)
COST=(1,2,1,2,1,2,2,3)
TOL=.01
FAMILIES=('offset','root','elastic','log_decay','damped','shoulder',
          'local_band','soft_limit','two_scales','turn','drift','flat')


def response(family,i,x):
    d=x-1
    a=.09+.035*i
    b=.32+.11*i
    values={
        'offset':1+a*d,
        'root':1+a*(sqrt(x)-1),
        'elastic':1+a*d+.046*d*d,
        'log_decay':exp(-a*log(x)),
        'damped':1+a*exp(-.34*d)*sin((1.7+b)*d),
        'shoulder':1+a*max(0,d-b),
        'local_band':1+.06*d+a*(exp(-((d-.76)/.17)**2)-exp(-(.76/.17)**2)),
        'soft_limit':1+a*d/sqrt(1+b*d*d),
        'two_scales':1+a*log(x)+.18*(1-exp(-b*d*d)),
        'turn':1+a*d-.19*d*d+.084*d**3,
        'drift':1+.14*d+.016*sin((12+i)*d)+a*.21*max(0,d-1.2),
        'flat':1 if i==0 else 1+.001*i*(cos(3*d)-1),
    }
    return values[family]


def labels():
    return [(f,i) for i in range(6) for f in FAMILIES]


def encode(data):
    return (json.dumps(data,allow_nan=False,separators=(',',':'))+'\n').encode()


def load(path):
    return json.loads(path.read_bytes())


def run(root):
    root.mkdir(exist_ok=False,parents=True)
    worker=Path(__file__).with_name('rival-study.mjs').resolve()
    fits=root/'fit.json'
    fits.write_bytes(encode([[response(f,i,x) for x in FIT] for f,i in labels()]))
    frozen=root/'frozen.json'
    env={'PATH':os.environ['PATH']}
    subprocess.run(['node',worker,'fit',fits,frozen],check=True,env=env)
    before=frozen.read_bytes()
    proposals=json.loads(before)
    if len(proposals)!=len(labels()):
        raise ValueError('missing fit record')
    answers=[]
    for (f,i),record in zip(labels(),proposals):
        plan=record['before']['plan']
        if not plan:
            answers.append(None)
            continue
        point=plan['observationId']
        j=int(point[1:])
        if point!='p'+str(j) or not 0<=j<len(PROBES) or plan['x']!=PROBES[j] or plan['cost']!=COST[j]:
            raise ValueError('unexpected measurement')
        answers.append(dict(observationId=point,experimentSHA256=record['before']['experimentSHA256'],
                            value=response(f,i,PROBES[j])))
    replies=root/'measurements.json'
    replies.write_bytes(encode(answers))
    subprocess.run(['node',worker,'resume',frozen,root/'updated.json',replies],check=True,env=env)
    if frozen.read_bytes()!=before:
        raise ValueError('initial forecasts changed')
    # The evaluator accesses the held targets after both arms have closed.
    (root/'targets.json').write_bytes(encode([[response(f,i,x) for x in TARGET] for f,i in labels()]))


if __name__=='__main__':
    run(Path(sys.argv[1]).resolve())

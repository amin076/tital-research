"""Synthetic meter. No labels or held answers enter the JS worker."""
from math import sin, cos, exp, tanh, atan
from pathlib import Path
import json
import os
import subprocess
import sys

FIT=(.42,.72,1.17,1.55,1.91,2.36,2.83,3.23)
PROBES=(.53,.82,1.32,1.76,2.12,2.6,3.01,3.53)
TARGETS=(.87,1.68,2.48,3.95)
GROUPS=('phase','decay','sweep','jump','knee','switch','narrow','peak','doublet',
        'rolloff','hybrid','unseen_band')
ARMS=('FIXED','DESIGN','LEARNED','RECOVERY')
CASES=[(g,i) for g in GROUPS for i in range(6)]


def meter(group,i,x):
    u=x-1
    a=.12+.016*i
    w=3.15+.73*i
    b=.23+.087*i
    c=.33+.26*i
    def bump(t,width,centre):
        return exp(-.5*((t-centre)/width)**2)-exp(-.5*(centre/width)**2)
    def peak(t,width,centre):
        return 1/(1+((t-centre)/width)**2)-1/(1+(centre/width)**2)
    v={
        'phase':.035*u+a*(sin(w*u+b)-sin(b)),
        'decay':-.018*u+a*(exp(-b*u)*cos(w*u-.4)-cos(.4)),
        'sweep':a*sin(w*u+.48*u*u),
        'jump':.06*u+a*(u>c),
        'knee':-.05*u+a*max(0,u-c),
        'switch':.04*u+.1*(tanh((u-c)/(.08+.025*i))+tanh(c/(.08+.025*i))),
        'narrow':.02*u+a*bump(u,.12+.017*i,c),
        'peak':-.035*u+a*peak(u,.195+.012*i,c),
        'doublet':a*bump(u,.16,c)-.12*bump(u,.235,c+.78),
        'rolloff':(.27*u-.11*u*u)/(1+(.32+.24*i)*u*u),
        'hybrid':.11*atan(w*u)+.075*sin(2.25*u),
        'unseen_band':.04*u+a*bump(u,.047,.735+.009*i)
    }[group]
    return 1+v


def run(root,cases=CASES,arms=ARMS,response=meter):
    root.mkdir(parents=True,exist_ok=False)
    worker=Path(__file__).with_name('shape-worker.mjs')
    process=subprocess.Popen(['node',worker],env={'PATH':os.environ['PATH']},text=True,
                             stdin=subprocess.PIPE,stdout=subprocess.PIPE)

    def emit(msg):
        process.stdin.write(json.dumps(msg,allow_nan=False)+'\n')
        process.stdin.flush()
        response=process.stdout.readline()
        if not response:
            raise RuntimeError('worker exited before its planned result')
        return json.loads(response)

    try:
        with (root/'locked.jsonl').open('x') as out:
            for i,key in enumerate(cases):
                inputs=[response(*key,x) for x in FIT]
                initial=None
                for arm in arms:
                    row=emit(dict(index=i,arm=arm,fit=inputs))
                    if initial is None:
                        initial=row['freeze']
                    if row['freeze']!=initial and not ((arm in ('RECOVERY','BROAD','PAIR','REVISE') and row['search']['recovery']) or
                            (arm in ('PAIR','REVISE') and row['search'].get('pairing'))):
                        raise ValueError('arms must freeze identical laws')
                    for n in range(3):
                        if (row['index'],row['arm'],row['stage'])!=(i,arm,n):
                            raise ValueError('worker sequence')
                        # Persist the proposal before supplying that response.
                        out.write(json.dumps(row,separators=(',',':'),allow_nan=False)+'\n')
                        out.flush()
                        if not row['plan']:
                            break
                        p=row['plan']
                        j=int(p['observationId'][1:])
                        if not 0<=j<len(PROBES) or p['observationId']!='p'+str(j) or PROBES[j]!=p['x'] or n>=2:
                            raise ValueError('undeclared reading')
                        value=response(*key,p['x'])
                        row=emit(dict(id=p['observationId'],value=value,lock=row['lock']))
                if i%6==5:
                    print('profiles locked',i+1,flush=True)
    finally:
        process.stdin.close()
        code=process.wait()
    if code:
        raise RuntimeError('worker failed')
    # The scorer alone receives the answers, after the worker has exited.
    (root/'truth.json').write_text(json.dumps([[response(*key,x) for x in TARGETS] for key in cases])+'\n')


if __name__=='__main__':
    run(Path(sys.argv[1]))

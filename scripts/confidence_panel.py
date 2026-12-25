"""Fresh R09 fixtures. One locked TREND stream feeds all reporting rules."""
from concurrent.futures import ThreadPoolExecutor
import json
import lzma
from math import exp, sin
from pathlib import Path
import sys
import subprocess
from peak_panel import jitter, run_series

ARMS=('TREND',)
GROUPS=('steady','drift','late','transient','weak','gain','jump','narrow')
NOVEL=('instrument_curve','shoulder','ripple','offset')
FOLLOW=tuple(kind for j in range(4) for kind in (GROUPS[::-1] if j%2 else GROUPS[3:]+GROUPS[:3]))
SERIES=GROUPS*9+NOVEL*2+FOLLOW+NOVEL[::-1]+NOVEL[1:]+NOVEL[:1]
LEVELS=(.50,.79,1.19,1.49,1.83,2.16,2.49,2.94,
        .65,.906,1.31,1.63,1.985,2.295,2.655,3.22,1.091,1.728,2.399,3.412)


def grid(j):
    return [x+.036*jitter('r09-position',j,k) for k,x in enumerate(LEVELS)]


def response(i,x):
    j,n=divmod(i,6)
    kind=SERIES[j]
    u=x-1
    c=.50+.17*jitter('r09-center',j)
    if (kind=='late' and n>=4+(j//8)%2) or (kind=='transient' and n==3) or (kind=='jump' and n>=2):
        c+=.39+.094*jitter('r09-jump',j)
    if kind=='drift':
        c+=n*(.034+.018*jitter('r09-drift',j))
    d=c+.46+.13*jitter('r09-gap',j)
    w=.245+.056*jitter('r09-width',j)
    z=.205+.045*jitter('r09-widthB',j)
    gain=.14 if kind=='weak' else 1
    if kind=='narrow':
        w*=.36
        z*=.41

    def peak(center,width,lorentz):
        def kernel(t):
            return 1/(1+t*t) if lorentz else exp(-.5*t*t)
        return kernel((u-center)/width)-kernel(-center/width)
    sign=1 if jitter('r09-sign',j)>0 else -1
    a=.14+.033*jitter('r09-height',i)
    b=.12+.029*jitter('r09-heightB',i)
    h=a*peak(c,w,jitter('r09-a',j)>0)+sign*b*peak(d,z,jitter('r09-b',j)>0)
    if kind=='shoulder':
        h+=.05*peak(d+.24,.11,False)
    if kind=='ripple':
        h+=.017*sin(8.9*u)
    return 1+.025*jitter('r09-slope',i)*u+gain*h


def measure(i,k):
    j,n=divmod(i,6)
    x=grid(j)[k]
    value=response(i,x)
    if n>=2:
        if SERIES[j]=='gain':
            value=1+1.18*(value-1)
        if SERIES[j]=='instrument_curve':
            value+=.009*(x-1)**2
        if SERIES[j]=='offset':
            value-=.013
    noise=.0045+.0025*jitter('r09-noise',j)
    return value+noise*jitter('r09-reading',i,k)


def reserves(i,meter):
    used={m['id'] for m in meter}
    free=[k for k in range(8) if 'p'+str(k) not in used]
    return [dict(id='p'+str(k),value=measure(i,8+k),cost=1)
            for k in free[:10-len(meter)]]


def invoke(mode,items):
    data=''.join(json.dumps(r,allow_nan=False,separators=(',',':'))+'\n' for r in items)
    result=subprocess.run(['node',Path(__file__).with_name('confidence-score.mjs'),mode],
                          input=data,text=True,stdout=subprocess.PIPE,check=True)
    rows=[json.loads(l) for l in result.stdout.splitlines()]
    if len(rows)!=len(items):
        raise ValueError('incomplete output')
    return rows


def inputs(rows):
    cases=[]
    for r in rows:
        if not r['stage']:
            first=r
            if not r['index']%6:
                known={}
            if 'families' in r:
                known[r['freeze']]=r['families']
        if r['plan'] is None:
            cases.append(dict(grid=grid(r['index']//6),families=known[first['freeze']],
                              change=first['search']['peak']['change'],
                              **{k:r[k] for k in ('meter','forecast','ranges','advice','revision')}))
    return cases


def collect(root,phase):
    if phase not in ('fit','test','follow'):
        raise ValueError('phase')
    start={'fit':0,'test':40,'follow':80}[phase]
    root.mkdir(parents=True,exist_ok=False)
    with ThreadPoolExecutor(max_workers=4) as pool:
        list(pool.map(lambda j:run_series(root,j,sys.modules[__name__]),range(start,start+40)))
    # No worker is alive. Consume any unused reservations outside its history.
    for part in range(start//10,start//10+4):
        raw=[]
        for j in range(10*part,10*part+10):
            for line in (root/f'locked-{j}.jsonl').read_text().splitlines():
                r=json.loads(line)
                if r['plan'] is None:
                    r['reservedOnly']=reserves(r['index'],r['meter'])
                raw.append(json.dumps(r,separators=(',',':'),allow_nan=False))
        if phase in ('test','follow'):
            rows=list(map(json.loads,raw))
            reports=invoke('predict',inputs(rows))
            ends=[r for r in rows if r['plan'] is None]
            for r,report in zip(ends,reports,strict=True):
                r['selfCheck']=report
            if phase=='follow':
                for r,linked in zip(ends,invoke('grouped',inputs(rows)),strict=True):
                    r['groupedCheck']=linked
            raw=[json.dumps(r,separators=(',',':'),allow_nan=False) for r in rows]
        with lzma.open(root/f'r09-{part}.jsonl.xz','xt') as archive:
            archive.write('\n'.join(raw)+'\n')
            archive.write(json.dumps([[response(i,x) for x in grid(i//6)[16:]]
                                      for i in range(part*60,part*60+60)])+'\n')


if __name__=='__main__':
    collect(Path(sys.argv[1]),sys.argv[2])

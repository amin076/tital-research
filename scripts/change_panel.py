"""Synthetic change study. Labels are available only to the meter and the offline auditor."""
from concurrent.futures import ThreadPoolExecutor
import json
import lzma
from math import exp
from pathlib import Path
import sys
from peak_panel import jitter, run_series

ARMS=('MIX_FULL','SURVIVORS','LATE','TIMING','ADAPTIVE')
# One series per row. A switch at k first affects zero-based specimen k.
SERIES=(('stable',None),('jump',2),('drift',None),('jump',4),('narrow',None),
        ('jump',3),('one_point',2),('jump',5),('transient',3),('jump',1),
        ('jump',4),('stable',None),('jump',2),('drift',None),('jump',3),
        ('narrow',None),('jump',1),('transient',2),('jump',5),('one_point',4))
LEVELS=(.53,.86,1.18,1.48,1.78,2.1,2.46,2.91,
        .69,1.09,1.36,1.64,1.92,2.27,2.67,3.19,1.29,1.71,2.38,3.49)


def grid(series):
    return [x+.029*jitter('change-grid',series,j) for j,x in enumerate(LEVELS)]


def response(i,x):
    j,n=divmod(i,6)
    kind,onset=SERIES[j]
    moved=(kind=='jump' and n>=onset) or (kind=='transient' and n==onset)
    offset=.027*n if kind=='drift' else 0
    if moved:
        offset=.404+.081*jitter('change-size',j)
    c=.48+.108*jitter('centre-left',j)+offset
    d=c+.49+.094*jitter('centre-gap',j)
    w=.235+.038*jitter('width-left',j)
    s=.215+.055*jitter('width-right',j)
    if kind=='narrow':
        w*=.23
        s*=.32
    a=.157+.025*jitter('left-gain',i)
    b=.134+.023*jitter('right-gain',i)
    polarity=1 if j%3==0 else -1
    u=x-1

    def peak(center,width,lorentz):
        def kernel(v):
            return 1/(1+v*v) if lorentz else exp(-.5*v*v)
        return kernel((u-center)/width)-kernel(-center/width)
    return 1+.026*jitter('change-slope',i)*u+a*peak(c,w,j%4>=2)+polarity*b*peak(d,s,j%2==1)


def measure(i,k):
    j,n=divmod(i,6)
    outlier=.16 if SERIES[j]==('one_point',n) and k==4 else 0
    noise=.0025 if j<10 else .0055
    return response(i,grid(j)[k])+noise*jitter('change-reading',i,k)+outlier


def run(root,panel):
    root.mkdir(parents=True,exist_ok=False)
    with ThreadPoolExecutor(max_workers=4) as pool:
        list(pool.map(lambda j:run_series(root,j,panel),range(len(panel.SERIES))))
    # All workers have exited before the first held response is requested.
    for part in range(4):
        indices=range(5*part,5*part+5)
        answers=[[panel.response(i,x) for x in panel.grid(j)[16:]] for j in indices for i in range(6*j,6*j+6)]
        with lzma.open(root/f'change-{part}.jsonl.xz','xb') as out:
            for j in indices:
                out.write((root/f'locked-{j}.jsonl').read_bytes())
            out.write((json.dumps(answers)+'\n').encode())


if __name__=='__main__':
    run(Path(sys.argv[1]),sys.modules[__name__])

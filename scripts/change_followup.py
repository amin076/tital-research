"""Separate synthetic stress panel for drift, transients and reporting risk."""
from math import exp
from pathlib import Path
import sys
from change_panel import run
from peak_panel import jitter

ARMS=('MIX_FULL','SURVIVORS','LATE','ADAPTIVE','TREND')
SERIES=(('drift',None),('jump',2),('narrow',None),('drift',None),('transient',1),
        ('jump',3),('one_point',3),('jump',4),('drift',None),('stable',None),
        ('one_point',2),('drift',None),('jump',5),('narrow',None),('transient',4),
        ('stable',None),('jump',1),('drift',None),('jump',3),('drift',None))
LEVELS=(.55,.84,1.25,1.57,1.87,2.21,2.54,2.96,
        .7,1.09,1.38,1.69,2.02,2.36,2.72,3.13,1.16,1.76,2.43,3.39)


def grid(j):
    return [x+.026*jitter('followup-grid',j,k) for k,x in enumerate(LEVELS)]


def response(i,x):
    j,n=divmod(i,6)
    kind,onset=SERIES[j]
    moved=(kind=='jump' and n>=onset) or (kind=='transient' and n==onset)
    offset=(.022+.018*(j%3))*n if kind=='drift' else 0
    if moved:
        offset=.35+.092*jitter('followup-size',j)
    center=.595+.087*jitter('followup-center',j)-offset
    other=center+.459+.071*jitter('followup-spacing',j)
    w=.226+.03*jitter('followup-width',j)
    s=.199+.028*jitter('followup-width2',j)
    u=x-1
    def shape(c,width,kind_l):
        if kind=='narrow':
            width*=.25

        def kernel(t):
            return 1/(1+t*t) if kind_l else exp(-.5*t*t)
        return kernel((u-c)/width)-kernel(-c/width)
    a=.152+.019*jitter('gain-c',i)
    b=.139+.021*jitter('gain-d',i)
    return 1+.018*jitter('local-trend',i)*u+a*shape(center,w,j%3==2)+(
        1 if j%4==0 else -1)*b*shape(other,s,j%2==0)


def measure(i,k):
    j,n=divmod(i,6)
    outlier=-.19 if SERIES[j]==('one_point',n) and k==3 else 0
    noise=.003 if j<10 else .0065
    return response(i,grid(j)[k])+noise*jitter('followup-reading',i,k)+outlier


if __name__=='__main__':
    run(Path(sys.argv[1]),sys.modules[__name__])

"""Third synthetic study. Stable geometry, slow drift and a regime change."""
from math import exp
from pathlib import Path
import sys
from peak_panel import run, jitter
from peak_mixed import KINDS

ARMS=('MIX_FULL','MIX_SIGNAL','GRID','SURVIVORS')
SERIES=('OOOOOO','MMMMMM','LLLLLL','WWWWWW',
        'GGGGGG','WWWWWW','OOOOOO','MMMWWW','OOOLLL','LLLGGG')
LEVELS=(.52,.84,1.22,1.51,1.77,2.07,2.45,2.93,
        .63,.95,1.38,1.66,1.94,2.26,2.63,3.22,1.31,1.84,2.38,3.55)


def grid(series):
    return [x+.034*jitter('replication',series,k) for k,x in enumerate(LEVELS)]


def family(i):
    return SERIES[i//6][i%6]


def response(i,x):
    j,n=divmod(i,6)
    u=x-1
    a=.166+.027*jitter('amp-a',i)
    b=.133+.038*jitter('amp-b',i)
    shift=(.019*n if 4<=j<7 else .32 if j>=7 and n>=3 else 0)
    c=.515+.116*jitter('center-a',j)+shift
    d=c+.485+.102*jitter('dist-b',j)
    w=.234+.034*jitter('spread-a',j)
    s=.216+.049*jitter('spread-b',j)

    def peak(center,width,kind):
        def f(t):
            return exp(-.5*t*t) if kind=='G' else 1/(1+t*t)
        return f((u-center)/width)-f(-center/width)
    first,second,sign={'G':('G','G',1),'O':('G','G',-1),'L':('L','L',1),
                       'M':('G','L',-1),'W':('L','G',-1)}[family(i)]
    return 1+.025*jitter('tilt',i)*u+a*peak(c,w,first)+sign*b*peak(d,s,second)


def noise(i):
    return .0035


def measure(i,k):
    return response(i,grid(i//6)[k])+noise(i)*jitter('replicate-meter',i,k)


if __name__=='__main__':
    run(Path(sys.argv[1]),sys.modules[__name__])

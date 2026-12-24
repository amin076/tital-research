"""Second development panel. Different grids, parameters and mixtures."""
from math import cos,exp,sin
from pathlib import Path
import sys
from peak_panel import run, jitter, KINDS

ARMS=('FULL_BALANCED','MIX_FULL','MIX_EMPTY','MIX_SIGNAL','MIX_HISTORY','MIX_MATCHED')
SERIES=('MMPHMM','GWMWGP','OMMWSW','WLHGWM','SNMWMP',
        'MWOMGW','WMMPWM','HHLWMO','OWSNWM','LWWMMP')
KINDS={**KINDS,'W':'reverse_mixed'}
LEVELS=(.58,.88,1.26,1.52,1.85,2.08,2.44,2.86,
        .72,1.13,1.39,1.69,1.97,2.24,2.59,3.12,1.33,1.78,2.34,3.37)


def grid(series):
    return [x+.036*jitter('second',series,j) for j,x in enumerate(LEVELS)]


def family(i):
    return SERIES[i//6][i%6]


def response(i,x):
    u=x-1
    a=.158+.039*jitter('a2',i)
    b=.133+.029*jitter('b2',i)
    c=.59+.207*jitter('c2',i)
    d=c+.476+.101*jitter('d2',i)
    w=.216+.041*jitter('w2',i)
    s=.225+.071*jitter('s2',i)
    sign=1 if jitter('sign',i)>0 else -1

    def peak(center,width,kind):
        def f(t):
            return exp(-.5*t*t) if kind=='G' else 1/(1+t*t)
        return f((u-center)/width)-f(-center/width)
    g,h=peak(c,w,'G'),peak(d,s,'G')
    l,z=peak(c,w,'L'),peak(d,s,'L')
    return 1-.017*u+{
        'G':a*g+b*h,'O':a*g-b*h,'L':a*l+sign*b*z,'M':a*g+sign*b*z,
        'W':a*l+sign*b*h,'P':a*l,'H':a*(cos((5.3-c)*u)-1),
        'N':a*peak(c,.37*w,'L')+b*peak(d,.48*s,'G'),
        'S':a*g*(1-.6*(u-c))+.063*sin(3.7*u)
    }[family(i)]


def noise(i):
    return .003 if i//6<5 else .007


def measure(i,k):
    return response(i,grid(i//6)[k])+noise(i)*jitter('new-observation',i,k)


if __name__=='__main__':
    run(Path(sys.argv[1]),sys.modules[__name__])

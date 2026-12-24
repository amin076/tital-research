"""Additional synthetic development panel for the composing policies."""
from math import sin, cos, exp, tanh
from pathlib import Path
import sys
from shape_panel import run

GROUPS=('drifting_envelope','two_tones','moving_step_pair','clipped_carrier',
        'slow_drift','overlapping_peaks','changing_series')
CASES=[(g,i) for g in GROUPS for i in range(6)]
POLICIES=('FIXED','BROAD','REVISE','PAIR')


def response(group,i,x):
    u=x-1
    w=3.63+.54*i
    d=.11+.218*i
    a=.094+.006*i
    k=.21+.079*i
    def peak(c,s):
        return exp(-.5*((u-c)/s)**2)-exp(-.5*(c/s)**2)
    def wave():
        return a*sin(w*u)+.073*cos((w-1.81)*u)-.073
    return 1+.023*u+{
        'drifting_envelope':(.142-.033*u)*sin(w*u+k*u*u),
        'two_tones':wave(),
        'moving_step_pair':a*(u>d)-.148*(u>d+.73),
        'clipped_carrier':a*tanh((w+.75)*u)+.11*sin((w-1.23)*u),
        'slow_drift':-.013*u+.12*sin(w*u+.4)-.12*sin(.4),
        'overlapping_peaks':a*peak(d,.24)-.155*peak(d+.49,.18),
        'changing_series':wave() if i<3 else a*tanh(w*u)
    }[group]


if __name__=='__main__':
    run(Path(sys.argv[1]),CASES,POLICIES,response)

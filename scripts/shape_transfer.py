"""Second, development-only stress panel. Keep the construction grid and tolerance."""
from math import sin, cos, atan, exp, tanh
from pathlib import Path
import sys
from shape_panel import run, ARMS

GROUPS=('reverse_sweep','changing_amplitude','offset_mixture','soft_clip',
        'beating','moving_boundary','two_edges','obscured_peak')
CASES=[(g,i) for g in GROUPS for i in range(6)]
POLICIES=ARMS+('BROAD',)


def response(group,i,x):
    u=x-1
    w=3.72+.56*i
    a=.16-.007*i
    k=.71+.117*i
    d=.18*i+.21
    angle=.65-.19*i
    def bump(z):
        return exp(-.5*((z-d)/.091)**2)
    return 1-.012*u+{
        'reverse_sweep':a*(cos(w*u-k*u*u+angle)-cos(angle)),
        'changing_amplitude':a*(1+.17*u)*sin(w*u-.32*u*u),
        'offset_mixture':.082*atan((w+.8)*u)+.09*sin((w-.42)*u),
        'soft_clip':.16*tanh(w*u)-.065*sin(2.83*u),
        'beating':.083*sin(w*u)+.081*sin((w+1.21)*u),
        'moving_boundary':a*(u>d)-.08*max(0,u-d),
        'two_edges':a*((u>d)-(u>d+.625)),
        'obscured_peak':a*(bump(u)-bump(0))+.05*sin(2.3*u)
    }[group]


if __name__=='__main__':
    run(Path(sys.argv[1]),CASES,POLICIES,response)

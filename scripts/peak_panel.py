"""Synthetic development only. No prior case, outcome or generator is used."""
from concurrent.futures import ThreadPoolExecutor
from hashlib import sha256
import json
import lzma
from math import exp, sin
import os
from pathlib import Path
import subprocess
import sys

ARMS=('PAIR','ALWAYS','EMPTY','SIGNAL','HISTORY','BALANCED','FULL_BALANCED')
# Five series in each noise stratum. Family mixes change within each series.
SERIES=('GGLNPG','OSOHLG','LLGPLO','OMPPGM','NNGGOH',
        'HOGGLN','OMMGLP','GLGGSO','GONLGG','PGOLSH')
KINDS=dict(G='gaussian',O='opposite',L='lorentz',M='mixed',P='single',
           H='harmonic',N='narrow',S='skew')
TOL=.01
LEVELS=(.48,.81,1.21,1.54,1.82,2.15,2.52,2.98,
        .57,.91,1.35,1.67,1.96,2.34,2.71,3.23,1.42,1.73,2.28,3.47)


def jitter(*key):
    h=sha256(json.dumps(['irregular-v1',*key],separators=(',',':')).encode()).digest()
    return 2*int.from_bytes(h[:6],'big')/2**48-1


def grid(series):
    return [x+.044*jitter('coordinates',series,j) for j,x in enumerate(LEVELS)]


def family(i):
    return SERIES[i//6][i%6]


def response(i,x):
    u=x-1
    a=.147+.026*jitter(i,'height')
    b=.115+.031*jitter(i,'height2')
    c=.56+.24*jitter(i,'position')
    d=c+.427+.127*jitter(i,'spacing')
    w=.239+.046*jitter(i,'spread')
    s=.211+.054*jitter(i,'spread2')

    def peak(center,width,kind):
        def f(t):
            return exp(-.5*t*t) if kind=='G' else 1/(1+t*t)
        return f((u-center)/width)-f(-center/width)
    g=peak(c,w,'G')
    h=peak(d,s,'G')
    z=peak(d,s,'L')
    return 1+.028*u+{
        'G':a*g+b*h,'O':a*g-b*h,'L':a*peak(c,w,'L')+b*z,'M':a*g-b*z,
        'P':a*g,'H':a*sin((4.77+c)*u),
        'N':a*peak(c,.31*w,'G')+b*peak(d,.41*s,'G'),
        'S':a*g*(1+.8*(u-c))+.045*sin(2.1*u)
    }[family(i)]


def noise(i):
    return .002 if i//6<5 else .006


def measure(i,k):
    return response(i,grid(i//6)[k])+noise(i)*jitter('measurement',i,k)


def run_series(root,j,panel):
    worker=Path(__file__).with_name('peak-worker.mjs')
    process=subprocess.Popen(['node',worker],env={'PATH':os.environ['PATH']},text=True,
                             stdin=subprocess.PIPE,stdout=subprocess.PIPE)

    def emit(msg):
        process.stdin.write(json.dumps(msg,allow_nan=False)+'\n')
        process.stdin.flush()
        line=process.stdout.readline()
        if not line:
            raise RuntimeError('incomplete series '+str(j))
        return json.loads(line)
    coords=panel.grid(j)
    try:
        with (root/f'locked-{j}.jsonl').open('x') as out:
            for i in range(j*6,j*6+6):
                fit=[panel.measure(i,k) for k in range(8)]
                for arm in panel.ARMS:
                    row=emit(dict(index=i,arm=arm,grid=coords,fit=fit))
                    for stage in range(3):
                        if (row['index'],row['arm'],row['stage'])!=(i,arm,stage):
                            raise ValueError('wrong ledger')
                        out.write(json.dumps(row,allow_nan=False,separators=(',',':'))+'\n')
                        out.flush()
                        if not row['plan']:
                            break
                        key=row['plan']['observationId']
                        k=int(key[1:])
                        if not (stage<2 and 0<=k<8 and key=='p'+str(k) and row['plan']['x']==coords[k+8]):
                            raise ValueError('off-plan reading')
                        row=emit(dict(id=key,lock=row['lock'],value=panel.measure(i,8+k)))
    finally:
        process.stdin.close()
        rc=process.wait()
    if rc:
        raise RuntimeError('failed worker')
    print('locked series',j,flush=True)


def run(root,panel):
    root.mkdir(parents=True,exist_ok=False)
    with ThreadPoolExecutor(max_workers=4) as pool:
        list(pool.map(lambda j:run_series(root,j,panel),range(len(panel.SERIES))))
    # Target answers are generated for the first time after all workers exit.
    for half in range(2):
        indices=range(half*5,half*5+5)
        answers=[[panel.response(i,x) for x in panel.grid(j)[16:]] for j in indices for i in range(6*j,6*j+6)]
        with lzma.open(root/f'peaks-{half}.jsonl.xz','xb') as out:
            for j in indices:
                out.write((root/f'locked-{j}.jsonl').read_bytes())
            out.write((json.dumps(answers)+'\n').encode())


if __name__=='__main__':
    run(Path(sys.argv[1]),sys.modules[__name__])

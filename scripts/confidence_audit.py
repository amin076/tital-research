"""Recompute the R09 development evidence using locked series and a disjoint fit."""
from hashlib import sha256
import json
from math import exp, isclose
from pathlib import Path
import sys
import confidence_panel as panel
from peak_audit import DOCS, block, decode, require
from change_audit import RevisionAudit

MODULE=DOCS.parent/'src/director/response-confidence.mjs'


def part_data(part):
    raw=(DOCS/f'r09-{part}.jsonl.xz').read_bytes()
    rows,values=decode(raw)
    ends=[r for r in rows if r['plan'] is None]
    require(len(ends)==len(values)==60,'missing specimens')
    cases=[]
    for half in (0,1):
        group=rows[:rows.index(ends[29])+1] if not half else rows[rows.index(ends[29])+1:]
        cases.extend(c['TREND'] for c in block(panel,2*part+half,group,
                     values[half*30:half*30+30],RevisionAudit))
    for n,end in enumerate(ends):
        require(end['index']==part*60+n and end['reservedOnly']==panel.reserves(end['index'],end['meter'])
                and len(end['reservedOnly'])+end['spent']==10,'reserved meter mismatch')
        require(('selfCheck' in end)==(part>=4),'wrong partition')
    require(sum(c['used'] for c in cases)==30,'search budget')
    return sha256(raw).hexdigest(),cases,ends,values,panel.inputs(rows)


def solve(a,b):
    # The Hessian is positive definite after penalizing the slopes.
    rows=[r+[y] for r,y in zip(a,b)]
    for i,row in enumerate(rows):
        pivot=row[i]
        require(pivot>1e-10,'singular fit')
        row[:]=[x/pivot for x in row]
        for j,other in enumerate(rows):
            if j!=i:
                factor=other[i]
                other[:]=[y-factor*x for y,x in zip(other,row)]
    return [r[-1] for r in rows]


def logistic(data):
    dim=len(data[0][0])
    weights=[0.]*dim
    for _ in range(24):
        grad=[0.]+[1.5*x for x in weights[1:]]
        h=[[1.5 if i==j and i else 0. for i in range(dim)] for j in range(dim)]
        for x,y in data:
            p=1/(1+exp(-sum(a*b for a,b in zip(x,weights))))
            for i,a in enumerate(x):
                grad[i]+=a*(p-y)
                for j,b in enumerate(x):
                    h[i][j]+=a*b*p*(1-p)
        step=solve(h,grad)
        weights=[w-d for w,d in zip(weights,step)]
        if max(map(abs,step))<1e-10:
            return [round(w,10) for w in weights]
    raise ValueError('fit did not converge')


def fit():
    data=[]
    hashes=[]
    used=0
    for part in range(4):
        digest,cases,_,_,inputs=part_data(part)
        hashes.append(digest)
        used+=sum(r['spent']-8 for r in cases)
        for c,features in zip(cases,panel.invoke('fit',inputs),strict=True):
            for x,y,agree in zip(features,c['codes'],c['agreement'],strict=True):
                require((x is not None)==(agree=='1'),'calibration eligibility')
                if x is not None:
                    data.append((x,int(y=='A')))
    correct=sum(y for _,y in data)
    fitted=dict(id='R09-v1-'+sha256(''.join(hashes).encode()).hexdigest()[:16],
                weights=logistic(data),agreements=len(data),correct=correct)
    return fitted,dict(archives=hashes,fit=fitted,checks=used,reserved=480-used)


def check_fit(fitted):
    line=next(l for l in MODULE.read_text().splitlines() if l.startswith('const fit='))
    require(json.loads(line[10:-1])==fitted,'frozen model changed')


if __name__=='__main__':
    fitted,summary=fit()
    print('const fit='+json.dumps(fitted,separators=(',',':'))+';')
    print(json.dumps(summary,indent=2))

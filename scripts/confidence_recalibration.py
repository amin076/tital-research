"""Cross-fitted provisional calibration. Never consumes a test-series label during fitting."""
from math import exp, log
import json
from confidence_audit import logistic, panel, part_data, require, solve


def link(rows):
    # Slope shrinks toward one. A negative slope cannot reverse the ranking.
    require(rows and 0<sum(y for _,y in rows)<len(rows),'two outcome classes needed')
    rate=sum(y for _,y in rows)/len(rows)
    # At slope zero the optimum intercept is the empirical log odds.
    # The sign of the remaining derivative identifies a boundary optimum.
    if sum((rate-y)*x for x,y in rows)>=1:
        return [round(log(rate/(1-rate)),10),0.]
    a,b=0.,1.
    for _ in range(30):
        g,h=0.,b-1.
        m,n,k=0.,0.,1.
        for x,y in rows:
            z=a+b*x
            p=1/(1+exp(-z)) if z>=0 else exp(z)/(1+exp(z))
            q=p*(1-p)
            g+=p-y
            h+=(p-y)*x
            m+=q
            n+=q*x
            k+=q*x*x
        da,db=solve([[m,n],[n,k]],[g,h])
        length=max(1,abs(da),abs(db))
        a,b=a-da/length,b-db/length
        if max(abs(da),abs(db))<1e-10:
            require(b>=0,'negative reliability slope')
            return [round(a,10),round(b,10)]
    raise ValueError('provisional fit did not converge')


def refit():
    groups=[[] for _ in range(5)]
    for part in range(4):
        _,cases,_,_,inputs=part_data(part)
        for i,(c,features) in enumerate(zip(cases,panel.invoke('fit',inputs),strict=True)):
            fold=(part*60+i)//48
            for x,y,advice in zip(features,c['codes'],c['advice'],strict=True):
                if x is not None:
                    groups[fold].append((x,int(y=='A'),advice=='PROVISIONAL'))
    cross=[]
    fold_counts=[]
    for fold,group in enumerate(groups):
        train=[(x,y) for j,g in enumerate(groups) if j!=fold for x,y,_ in g]
        w=logistic(train)
        current=[(sum(a*b for a,b in zip(x,w)),y) for x,y,provisional in group if provisional]
        cross.extend(current)
        fold_counts.append(len(current))
    return dict(link=link(cross),counts=fold_counts,success=sum(y for _,y in cross))


if __name__=='__main__':
    print(json.dumps(refit(),separators=(',',':')))

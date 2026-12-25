"""Recompute the R09 development evidence using locked series and a disjoint fit."""
from hashlib import sha256
import json
from math import exp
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
        require(('selfCheck' in end)==(part>=4) and ('groupedCheck' in end)==(part>=8),'wrong partition')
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


def quality(rows,field):
    kept=[r for r in rows if r[field]]
    errors=sum(not r['correct'] for r in kept)
    count=len(kept)
    return dict(reported=count,coverage=count/len(rows),wrong=errors,correct=count-errors,
                risk=errors/count if count else None,
                abstained=len(rows)-count,
                strictButWithheld=sum(r['correct'] and not r[field] for r in rows))


def calibrate(probs,truth):
    require(len(probs)==len(truth)>0 and all(0<=p<=1 for p in probs),'calibration inputs')
    bins=[[] for _ in range(10)]
    for p,y in zip(probs,truth):
        bins[min(9,int(10*p))].append((p,int(y)))
    total=0
    out=[]
    for i,b in enumerate(bins):
        if b:
            avg=sum(p for p,y in b)/len(b)
            freq=sum(y for p,y in b)/len(b)
            total+=len(b)*abs(avg-freq)
            out.append(dict(bin=i,n=len(b),estimated=avg,observed=freq))
    return dict(bins=out,ece=total/len(probs),
                brier=sum((y-p)**2 for p,y in zip(probs,truth))/len(probs))


def metrics(rows,baseline):
    prev=quality(rows,'prior')
    new=quality(rows,'now')
    veto=[r for r in rows if r['prior'] and not r['now']]
    caught=sum(not r['correct'] for r in veto)
    eligible=[r for r in rows if r['p'] is not None]
    truth=[r['correct'] for r in eligible]
    probs=[r['p'] for r in eligible]
    return dict(targets=len(rows),strict=sum(r['correct'] for r in rows),
                empty=sum(r['empty'] for r in rows),
                allAgreements=quality(rows,'agreement'),prior=prev,screened=new,
                caught=caught,correctLost=len(veto)-caught,
                sensitivity=caught/prev['wrong'] if prev['wrong'] else None,
                alarmPrecision=caught/len(veto) if veto else None,
                constant=calibrate([baseline]*len(eligible),truth) if eligible else None,
                model=calibrate(probs,truth) if eligible else None)


def decision(m):
    a,b=m['prior'],m['screened']
    criteria=dict(lowerRisk=bool(b['reported'] and a['reported'] and b['risk']<a['risk']),
                  retainedHalf=bool(a['correct'] and b['correct']*2>=a['correct']),
                  betterBrier=bool(m['model'] and m['model']['brier']<m['constant']['brier']))
    return dict(criteria=criteria,promising=all(criteria.values()),scientificStatus='UNVERIFIED')


def check_predictions(cases,ends,truth,inputs,grouped=False):
    output=[]
    reports=panel.invoke('grouped' if grouped else 'predict',inputs)
    key='groupedCheck' if grouped else 'selfCheck'
    references=panel.invoke('verify',[dict(report=r[key],values=v)
                                      for r,v in zip(ends,truth,strict=True)])
    for c,end,report,checks in zip(cases,ends,reports,references,strict=True):
        saved=end[key]
        require(saved==report and saved['forecast']==end['forecast'] and saved['threshold']==.95
                and saved['scientificStatus']=='UNVERIFIED','self-check replay')
        i=end['index']
        for k,(item,r,flag,code) in enumerate(zip(saved['targets'],checks,c['agreement'],c['codes'],strict=True)):
            active=flag=='1'
            p=item['probability']
            old=c['advice'][k]=='PROVISIONAL'
            new=item['reason']=='PROVISIONAL'
            ok=code=='A'
            empty=code=='E'
            require((p is not None)==active and new==(old and p>=.95)
                    and item['observationId']=='t'+str(k) and item['prior']==c['advice'][k]
                    and r['lock']==saved['lock'] and r['incorrectReport']==(new and not ok)
                    and r['errorFlagged']==(old and not new and not ok)
                    and (r['result']=='WITHIN_TOLERANCE')==ok
                    and (r['result']=='EMPTY')==empty,'unbound receipt or changed criterion')
            output.append(dict(series=i//6,case=i,target=k,agreement=active,p=p,
                               prior=old,now=new,correct=ok,empty=empty))
    return output


def uncertainty(rows,baseline,start=40):
    # Paired percentile bootstrap. Never treat 24 targets from one trajectory as independent.
    groups=[]
    for j in range(start,start+40):
        g=[r for r in rows if r['series']==j]
        require(len(g)==24,'incomplete cluster')
        a,b=quality(g,'prior'),quality(g,'now')
        pairs=[(r['p'],r['correct']) for r in g if r['agreement']]
        loss=sum((p-y)**2-(baseline-y)**2 for p,y in pairs)
        groups.append((a['wrong'],a['reported'],b['wrong'],b['reported'],loss,len(pairs)))
    risk=[]
    brier=[]
    for trial in range(2000):
        seed=sha256(f'r09-bootstrap-{trial}'.encode()).digest()
        picks=[groups[int.from_bytes(sha256(seed+bytes([j])).digest()[:8],'big')%40] for j in range(40)]
        u,n,v,m,loss,total=map(sum,zip(*picks))
        if n and m:
            risk.append(v/m-u/n)
        if total:
            brier.append(loss/total)

    def interval(values):
        values.sort()
        n=len(values)
        return dict(samples=n,bounds=[values[int(q*(n-1))] for q in (.025,.975)] if n else [])
    return dict(newMinusPriorRisk=interval(risk),newMinusConstantBrier=interval(brier))


def audit():
    fitted,calibration=fit()
    check_fit(fitted)
    baseline=fitted['correct']/fitted['agreements']
    archives=[]
    rows=[]
    used=0
    for part in range(4,8):
        digest,cases,ends,truth,inputs=part_data(part)
        require(digest not in calibration['archives']+archives,'repeated archive')
        archives.append(digest)
        rows.extend(check_predictions(cases,ends,truth,inputs))
        used+=sum(r['spent']-8 for r in cases)
    require(len(rows)==960 and len({tuple(panel.grid(j)) for j in range(80)})==80,'split')
    overall=metrics(rows,baseline)
    result=dict(calibration=calibration,evaluation=dict(archives=archives,
                costs=dict(construction=1920,challenges=used,reservedOnly=480-used,fullSearches=120),
                overall=overall,decision=decision(overall),uncertainty=uncertainty(rows,baseline),
                familiar=metrics(rows[:768],baseline),novel=metrics(rows[768:],baseline),
                byGroup={g:metrics([r for r in rows if panel.SERIES[r['series']]==g],baseline)
                         for g in panel.GROUPS+panel.NOVEL},
                priorErrors=[[r['case'],r['target'],r['p'],r['now']]
                             for r in rows if r['prior'] and not r['correct']]))
    return json.loads(json.dumps(result,allow_nan=False))


if __name__=='__main__':
    if sys.argv[1:]==['--evaluate']:
        print(json.dumps(audit(),indent=2,allow_nan=False))
    elif not sys.argv[1:]:
        fitted,summary=fit()
        check_fit(fitted)
        print(json.dumps(summary,indent=2))
    else:
        raise SystemExit('Use --evaluate for the full audit')

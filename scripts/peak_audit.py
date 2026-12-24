"""Reconstruct budgets and predictions from archived noisy development readings."""
from collections import Counter
from hashlib import sha256
import json
from math import hypot, isclose
import sys
import peak_panel
import peak_mixed
import peak_reuse
from shape_audit import DOCS, decode, require, score, names, TOL

OUT=DOCS/'peak-results.json'
TARGETS=['t'+str(i) for i in range(4)]
PEAKS={'doubleGaussian','doubleLorentz','gaussianLorentz','lorentzGaussian'}


def close(a,b):
    return isclose(a,b,abs_tol=1e-12,rel_tol=0)


def allocation(arm,row,prior,grid,values,base,change=None):
    pk=row['search'].get('peak')
    if arm=='PAIR':
        require(not pk and not row['lessons'],'control')
        return None,0
    mode=arm.removeprefix('MIX_')
    full=mode in ('ALWAYS','FULL_BALANCED','FULL')
    slots=6 if full else 3
    match=mode=='MATCHED'
    a=pk['allocation']
    lessons=row['lessons']
    require(len(lessons)==len(prior),'memory length')
    for lesson,p in zip(lessons,prior):
        require(len(lesson['origin'])==64 and {k:v for k,v in lesson.items() if k!='origin'}==p,'memory')
    past=[l['peak'] for l in prior]
    spent=sum(h['used'] for h in past)
    left=slots-spent
    remaining=6-len(past)
    require((a['index'],a['spent'],a['left'],a['remaining'])==(len(past),spent,left,remaining),'budget ledger')
    data=sorted([(x-1,y-1,TOL) for x,y in zip(grid,values)]+[(0,0,0)])
    slope=(data[-1][1]-data[0][1])/(data[-1][0]-data[0][0])
    trend=[]
    for (x,y,e),(u,v,t) in zip(data,data[1:]):
        delta=v-y-slope*(u-x)
        if abs(delta)>e+t:
            trend.append(delta>0)
    turns=sum(x!=y for x,y in zip(trend,trend[1:]))
    empty=not base
    signal=(.52 if empty else .31 if names(base)&{'pulse','resonance'} else .06)+.105*min(turns,3)
    require(a['empty']==empty and a['turns']==turns and close(a['signal'],signal),'current information')
    relevant=[h for h in past if h['empty']==empty and abs(h['turns']-turns)<=1]
    good=sum(h['peakSurvived'] and not h['baseSurvived'] for h in relevant)
    bad=sum(h['used'] and not h['peakSurvived'] for h in relevant)
    surprise=sum(not (h['used'] or h['empty'] or h['baseSurvived']) for h in relevant)
    require((a['relevant'],a['rescues'],a['wasted'],a['surprises'])==
            (len(relevant),good,bad,surprise),'support counts')
    update=0
    detail={'empty':empty,'turns':turns}
    if mode in ('HISTORY','BALANCED'):
        update=(.55*good-.43*bad+.65*surprise)/(2+len(relevant))
    if match:
        residual=[y-data[0][1]-(x-data[0][0])*slope for x,y,_ in data]
        norm=hypot(*residual)
        shape=[v/norm if norm>TOL else 0 for v in residual]
        require(len(a['shape'])==9 and all(close(x,y) for x,y in zip(shape,a['shape'])),'shape')
        detail['shape']=a['shape']
        weights=[]
        for p in prior:
            h=p['peak']
            similarity=abs(sum(x*y for x,y in zip(h['shape'],shape)))
            w=max(0,min(1,(similarity-.68)/.32))**2
            if not w or h['empty']!=empty or not h['used'] and (empty or h['baseSurvived']):
                continue
            reward=.65 if not h['used'] else -.43 if not h['peakSurvived'] else 0 if h['baseSurvived'] else .55
            weights.append((p['source'],w,reward))
        require(len(a['matches'])==len(weights),'similarity support')
        for m,(source,w,r) in zip(a['matches'],weights):
            require(m['source']==source and close(w,m['weight']) and m['reward']==r,'wrong source')
        update=sum(w*r for _,w,r in weights)/(2+sum(w for _,w,_ in weights))
    cut=.82-.52*left/remaining
    used=left>0 and (full or (empty if mode=='EMPTY' else signal+update>=cut or left>=remaining))
    if change:
        used=change.allocate(arm,pk,prior,grid,values,left,remaining)
    require(left>=0 and close(a['update'],update) and close(a['threshold'],cut) and
            a['used']==used and bool(pk['stats'])==used,'unearned search')
    detail['used']=used
    if used:
        require(0<pk['stats']['attempts']<=pk['stats']['limit']==32000,'projection limit')
    return detail,pk['stats']['attempts'] if used else 0


def geometry(model):
    p=model['nonlinear']
    return dict(name=model['mechanism'],p=[p[k] for k in ['c1','w1','c2','w2']])


def templates(arm,history,grid,record,extra):
    expected=[]
    if arm=='SURVIVORS':
        for h in reversed(history):
            for template in h['peak']['templates']:
                if len(expected)>=12 or any(v['name']==template['name'] and
                        max(abs(x-y) for x,y in zip(v['p'],template['p']))<1e-5 for v in expected):
                    continue
                expected.append(dict(source=h['source'],**template))
    borrowed=len(expected)
    low=min(grid)-1
    span=max(grid)-1-low
    for width in [.1,.19,.06]:
        for name in ['doubleGaussian','doubleLorentz','gaussianLorentz','lorentzGaussian']:
            if len(expected)<12:
                expected.append(dict(source=None,name=name,p=[low+.35*span,width*span,low+.65*span,width*span]))
    require(record['attempts']==len(record['templates'])==12 and record['borrowed']==borrowed,
            'unequal light budget')
    for x,y in zip(expected,record['templates']):
        require(x['source']==y['source'] and x['name']==y['name'] and len(y['p'])==4 and
                all(close(a,b) for a,b in zip(x['p'],y['p'])),'template source')
    require(len(extra)<=record['accepted']<=12 and
            all(any(dict(source=t['source'],**geometry(h))==t for t in record['templates']) for h in extra),
            'unearned template')
    return borrowed


def inspect(panel,i,arm,records,truth,models,base,history,change=None):
    initial,end=records[0],records[-1]
    meter=end['meter']
    grid=panel.grid(i//6)
    ids=['f'+str(k) for k in range(8)]+['p'+str(k) for k in range(8)]+TARGETS
    xs=dict(zip(ids,grid))
    require(len(grid)==len(set(grid))==20 and 1 not in grid,'grid')
    measured=[m['id'] for m in meter]
    require(len(meter)==end['spent']==7+len(records)<=10 and len(set(measured))==len(meter)
            and measured[:8]==ids[:8] and all(m['cost']==1 for m in meter),'meter budget')
    for m in meter:
        require(m['id'] in ids[:16] and close(m['value'],panel.measure(i,ids.index(m['id']))),'meter value')
    require(len(truth)==4 and all(close(y,panel.response(i,x)) for x,y in zip(grid[16:],truth)),'answer')
    require(models[:len(base)]==base and not names(base)&PEAKS and names(models[len(base):])<=PEAKS,
            'lost or invented control')
    require(len({h['id'] for h in models})==len(models),'duplicate hypothesis')
    for h in models:
        require(all(abs(h['predictions'][m['id']]-m['value'])<=TOL for m in meter[:8]),'construction')
    detail,projections=allocation(arm,initial,history,grid[:8],[m['value'] for m in meter[:8]],base,change)
    replay=initial['search'].get('peak',{}).get('replay')
    reuse='SURVIVORS' if change else arm
    permitted=([p for p in history if p['source'] in initial['search']['peak']['change']['eligible']]
               if change else history)
    require(bool(replay)==(reuse in ('GRID','SURVIVORS') and not projections),'unexpected replay')
    borrowed=templates(reuse,permitted,grid[:8],replay,models[len(base):]) if replay else 0
    if detail:
        require(initial['search']['peak']['allocation']['baseCount']==len(base) and
                (detail['used'] or replay or models==base),'unallocated law')
    live=models
    checks=[]
    for j,row in enumerate(records):
        require((row['index'],row['arm'],row['stage'])==(i,arm,j),'sequence')
        require(row['forecast']==initial['forecast'] and row['remaining']==[h['id'] for h in live],
                'changed forecast or survivors')
        p=row['plan']
        if j==len(records)-1:
            require(p is None and row['lock'] is None,'unfinished')
            break
        m=meter[8+j]
        k=m['id']
        require(live and row['status']=='NEEDS_CHALLENGE' and p['observationId']==k and p['x']==xs[k]
                and p['cost']==1 and p['tolerance']==TOL and p['spent']==8+j and p['risk']==0
                and p['prefix']==[a['sha'] for a in meter[:8+j]] and p['forecastSHA256']==row['forecast']
                and p['lessonSHA256']==initial['lessonSHA256'],'off plan')
        if arm.endswith('BALANCED') or arm.startswith('MIX_') or reuse in ('GRID','SURVIVORS'):
            require(p['patterns']>=p['worstSurvivors']>0 and
                    close(p['guaranteedFraction'],1-p['worstSurvivors']/p['patterns']),'separation')
        tested=names(live)
        live=[h for h in live if abs(h['predictions'][k]-m['value'])<=TOL]
        checks.append(dict(probe=k,miss=not live,tested=sorted(tested),refuted=sorted(tested-names(live))))
    if detail:
        detail.update(baseSurvived=bool(names(live)-PEAKS),peakSurvived=bool(names(live)&PEAKS))
        if reuse=='SURVIVORS':
            detail['templates']=([geometry(m) for m in live if m.get('mechanism') in PEAKS][:6]
                                 if projections and len(checks)==2 else [])
        if change:
            detail['revision']=change.finish(i,arm,initial,end,detail,checks,live)
        history.append(dict(source='run-'+str(i),checks=checks,peak=detail,exhausted=not live))
    codes=score(live,truth)
    agree=''
    require(len(end['ranges'])==4 and (not live or len(checks)==2),'premature outcome')
    for target,r in zip(TARGETS,end['ranges']):
        ys=[h['predictions'][target] for h in live]
        lo,hi=min(ys,default=None),max(ys,default=None)
        reason='NO_SURVIVORS' if not ys else 'DISAGREEMENT' if hi-lo>TOL else 'CONDITIONAL_AGREEMENT'
        require(r==dict(observationId=target,tolerance=TOL,reason=reason,low=lo,high=hi),'interval')
        agree+='1' if reason=='CONDITIONAL_AGREEMENT' else '0'
    expected=('NO_COMPATIBLE_FIT' if not models else 'ALL_REJECTED_BY_MEASUREMENT' if not live
              else 'COMPETING_PREDICTIONS' if '0' in agree else 'CONDITIONAL_AGREEMENT')
    require(end['status']==expected,'terminal status')
    if arm=='TREND':
        require(len(end['advice'])==4,'missing advice')
        error=max((abs(h['predictions'][m['id']]-m['value'])/TOL for m in meter[8:] for h in live),default=None)
        for r,t in zip(end['ranges'],end['advice']):
            k=r['observationId']
            spread=None if not live else (r['high']-r['low'])/TOL
            inside=min([1]+[xs[z] for z in measured])<=xs[k]<=max([1]+[xs[z] for z in measured])
            expected_advice=('NO_AGREEMENT' if r['reason']!='CONDITIONAL_AGREEMENT' else
                'SCOPE_REVIEW' if end['revision']['action'] in ('QUARANTINE','WITHHOLD','TRACK_DRIFT') else
                'OUTSIDE_READINGS' if not inside else 'LOW_MARGIN' if error+spread>1 else 'PROVISIONAL')
            require(t==dict(observationId=k,decision=expected_advice,spread=spread,worst=error),'invalid advice')
    common=sum((initial['search'].get(k) or {}).get('attempts',0) for k in ['pairing','recovery'])
    return dict(codes=codes,agreement=agree,spent=end['spent'],status=expected,probes=measured[8:],
                light=12 if replay else 0,borrowed=borrowed,used=bool(projections),peakTrials=projections,otherTrials=common+initial['search']['attempts'],
                laws=len(models),retained=len(live))


def block(panel,half,rows,answers,revision=None):
    require(TOL==.01 and len(answers)==30,'count or tolerance')
    pos=0
    cases=[]
    for j,truth in enumerate(answers):
        i=30*half+j
        if i%6==0:
            histories={k:[] for k in panel.ARMS}
            known={}
        base=None
        extensions={}
        result={}
        for arm in panel.ARMS:
            start=pos
            while pos<len(rows) and rows[pos]['plan'] is not None:
                pos+=1
            require(pos<len(rows),'missing record')
            pos+=1
            r=rows[start]
            if 'families' in r:
                known[r['freeze']]=r['families']
            require(r['freeze'] in known,'missing roster')
            models=known[r['freeze']]
            if base is None:
                base=[m for m in models if m.get('mechanism') not in PEAKS]
            change=revision if revision and arm in revision.modes else None
            data=inspect(panel,i,arm,rows[start:pos],truth,models,base,histories[arm],change)
            if change:
                data.update(event=r['search']['peak']['change']['event'],
                            action=rows[pos-1]['revision']['action'],
                            version=rows[pos-1]['revision']['state']['version'])
            if arm=='TREND':
                data['advice']=[x['decision'] for x in rows[pos-1]['advice']]
            if data['used']:
                key=arm.startswith('MIX_') or arm in ('GRID','SURVIVORS') or bool(change)
                require(extensions.setdefault(key,r['freeze'])==r['freeze'],'different grammar for same search')
            result[arm]=data
        if panel is peak_reuse:
            for reuse in ('GRID','SURVIVORS'):
                require(result[arm]['peakTrials']==result['MIX_SIGNAL']['peakTrials'],'unequal search')
        cases.append(result)
    require(pos==len(rows),'extra record')
    return cases


def report(panel,cases):
    result={}
    for arm in panel.ARMS:
        rows=[c[arm] for c in cases]
        codes=''.join(r['codes'] for r in rows)
        agreement=''.join(r['agreement'] for r in rows)
        by_kind={k:''.join(r['codes'] for i,r in enumerate(rows) if panel.family(i)==k)
                 for k in sorted(set(''.join(panel.SERIES)))}
        double=''.join(v for k,v in by_kind.items() if k in 'GOLMW')
        s=dict(strict=codes.count('A'),mixed=codes.count('M'),miss=codes.count('N'),empty=codes.count('E'),
               profiles=sum(r['codes']=='AAAA' for r in rows),extrapolation=codes[3::4].count('A'),
               conditional=agreement.count('1'),falseAgreement=sum(c!='A' and a=='1' for c,a in zip(codes,agreement)),
               byNoise=[codes[:120].count('A'),codes[120:].count('A')],
               double=[double.count('A'),len(double)],byKind={k:[v.count('A'),len(v)] for k,v in by_kind.items()},
               checks=sum(r['spent']-8 for r in rows),searches=sum(r['used'] for r in rows),
               status=dict(Counter(r['status'] for r in rows)),codes=[r['codes'] for r in rows])
        for key in ('peakTrials','otherTrials','laws','retained'):
            s[key]=sum(r[key] for r in rows)
        if panel is peak_reuse:
            s.pop('byNoise')
            sections={'stable':range(24),'drift':range(24,42),
                      'beforeSwitch':[i for i in range(42,60) if i%6<3],
                      'afterSwitch':[i for i in range(42,60) if i%6>=3],
                      'sameRealizedGridAndReuseCost':[i for i,c in enumerate(cases)
                                                    if c['GRID']['spent']==c['SURVIVORS']['spent']]}
            s['regimes']={k:dict(targets=4*len(ids),strict=sum(rows[i]['codes'].count('A') for i in ids),
                                 checks=sum(rows[i]['spent']-8 for i in ids)) for k,ids in sections.items()}
            s['lightTrials']=sum(r['light'] for r in rows)
            s['borrowed']=sum(r['borrowed'] for r in rows)
            s['profilesWithBorrowing']=sum(r['borrowed']>0 for r in rows)
        ref={'GRID':'MIX_SIGNAL','SURVIVORS':'GRID','HISTORY':'SIGNAL','BALANCED':'HISTORY','FULL_BALANCED':'ALWAYS',
             'MIX_HISTORY':'MIX_SIGNAL','MIX_MATCHED':'MIX_SIGNAL'}.get(arm,panel.ARMS[0])
        if ref in panel.ARMS and arm!=ref:
            pairs=list(zip(''.join(c[ref]['codes'] for c in cases),codes))
            s['comparison']=dict(control=ref,gained=sum(a!='A' and b=='A' for a,b in pairs),
                lost=sum(a=='A' and b!='A' for a,b in pairs),
                allocationChanges=[i for i,c in enumerate(cases) if c[arm]['used']!=c[ref]['used']],
                probeChanges=sum(c[arm]['probes']!=c[ref]['probes'] for c in cases))
        result[arm]=s
    return result


def audit():
    result={'scope':'Exposed synthetic development. No independent acceptance.',
            'tolerance':TOL,'codes':{'A':'all','N':'none correct','M':'mixed','E':'empty'}}
    for name,panel in [('peaks',peak_panel),('mixed',peak_mixed),('reuse',peak_reuse)]:
        cases=[]
        digests={}
        for half in range(2):
            path=DOCS/f'{name}-{half}.jsonl.xz'
            data=path.read_bytes()
            digests[path.name]=sha256(data).hexdigest()
            cases.extend(block(panel,half,*decode(data)))
        result[name]=dict(sha256=digests,fitReadingsPerArm=480,results=report(panel,cases))
    return result


if __name__=='__main__':
    result=audit()
    if sys.argv[1:]==['--write']:
        OUT.write_text(json.dumps(result,indent=2)+'\n')
    require(json.loads(OUT.read_bytes())==result,'scorecard changed')
    for p in ('peaks','mixed','reuse'):
        for k,r in result[p]['results'].items():
            print(p,k,r['strict'],r['double'],r['checks'],r['falseAgreement'],r['conditional'])

"""Reconcile synthetic expansion scores from saved bytes, without fitting."""
from collections import Counter
from hashlib import sha256
import json
import lzma
from pathlib import Path
from expansion_panel import NEW, legacy, meter, value
from rival_panel import FIT, PROBES, TARGET, labels, TOL
from rival_audit import classes

ROOT=Path(__file__).resolve().parents[1]
TRACE=ROOT/'docs/expansion-traces.jsonl.xz'
REPORT=ROOT/'docs/expansion-results.json'


def require(test,reason):
    if not test:
        raise ValueError(reason)


def read(data):
    groups=[json.loads(line) for line in lzma.decompress(data).splitlines()]
    require(len(groups)==6 and [len(g) for g in groups]==[11]*3+[60]*3,'incomplete panels')
    return groups


def check_profile(key,history,prior=None):
    before,middle,end=history
    old=prior is not None
    stages=[row['topic']['protocols']['records'] for row in history]
    require(all('truth' not in row and 'fixed' not in row for row in history[:2]),'premature answers')
    parent=stages[0][0]
    require(all(group[0]==parent for group in stages),'parent changed')
    require(all(row['original']==before['original'] and row['trigger']==before['trigger'] for row in history),
            'changed initial forecasts')
    fit=[a['receipt'] for a in parent['attempts']]
    used=[r['observationId'] for r in fit]
    require(len(fit) in (3,4) and used[:3]==['f0','f1','f2'] and
            (len(fit)==3 or used[-1].startswith('p')),'construction prefix')
    require(all(a['conformance']=='MATCHES_REGISTERED_METADATA' for a in parent['attempts']),'invalid prefix')
    if old:
        previous=prior['topic']['protocols']['records'][0]
        require('truth' not in end and 'fixed' not in end and parent['sha256']==previous['sha256']
                and parent['attempts']==previous['attempts']+[prior['attempt']],'changed old case')
    else:
        require(len(end['truth'])==3 and all(abs(y-meter(*key,x))<1e-12
                for x,y in zip(TARGET,end['truth'])),'incorrect target truth')
        require(all(abs(r['result']['value']-meter(*key,x))<1e-12
                for r,x in zip(fit[:3],FIT)),'incorrect fit')
        if len(fit)>3:
            require(abs(fit[-1]['result']['value']-value(key,used[-1]))<1e-12,'incorrect parent probe')
    status=end['trigger']
    family,variant=labels()[key] if old else key
    result=dict(family=family,variant=variant,trigger=status,parent=end['parentStatus'],
                previousUnits=parent['cost'],adaptiveUnits=0,fixedUnits=0)
    adaptive=fixed=before['original']
    if status!='AWAITING_REGISTRATION':
        require(not old and status in ('INSUFFICIENT_ALTERNATIVES','NOT_EXHAUSTED') and
                all(len(group)==1 for group in stages) and all(row['request'] is None for row in history)
                and bool(adaptive)==(status=='NOT_EXHAUSTED'),'improper fallback')
    else:
        require(not adaptive and all(len(g)==2 for g in stages),'unjustified expansion')
        child=stages[0][1]
        spec=child['spec']
        link=spec['expansion']
        locked=sha256(json.dumps([a['sha256'] for a in parent['attempts']],separators=(',',':')).encode()).hexdigest()
        require(link['parentId']==parent['id'] and link['parentSHA256']==parent['sha256'] and
                link['prefixSHA256']==locked and link['fitIds']==used,'parent binding')
        pool=sorted(set(parent['spec']['scaling']['induction']['discrimination']['probes'])-set(used))
        require(sorted(link['probes'])==pool and all(p.startswith('p') for p in pool),'wrong probe pool')
        require(spec['maximumAttempts']==2 and spec['maximumCost']==2 and
                all(o['tolerance']==TOL for o in spec['observations']),'budget or tolerance')
        require(all(spec[k]==parent['spec'][k] for k in ['observations','conditions','method','partitions']),'changed conditions')
        hypotheses=spec['hypotheses']
        roster={h['id']:h['predictions'] for h in hypotheses}
        require(2<=len(roster)==len(hypotheses)<=8 and len({h['statement'] for h in hypotheses})==len(roster),'invalid roster')
        require(all(abs(h[k]-r['result']['value'])<=TOL for h in roster.values() for k,r in zip(used,fit)),'construction residual')
        require(not child['attempts'] and not child['cost'],'premature check')
        live=dict(roster)
        tests=[]
        for n,(row,group) in enumerate(zip(history,stages)):
            c=group[1]
            request=row['request']
            require(c['spec']==spec and c['sha256']==child['sha256'] and
                    request['forecastSHA256']==before['request']['forecastSHA256'],'refitted forecast')
            require(request['scientificStatus']=='UNVERIFIED' and request['targets']==['t0','t1','t2'],'scope')
            if n:
                last=history[n-1]['request']
                prior_checks=stages[n-1][1]['attempts']
                require(c['attempts'][:len(prior_checks)]==prior_checks and
                    len(c['attempts'])==len(prior_checks)+int(bool(live)),'missing or repeated check')
                if live:
                    rec=c['attempts'][-1]
                    receipt=rec['receipt']
                    point=receipt['observationId']
                    require(point in pool and point not in tests and point==last['observationId']
                            and receipt['experimentSHA256']==last['experimentSHA256']
                            and receipt['forecastSHA256']==last['forecastSHA256']
                            and receipt['fittedOnIds']==['ref',*used],'probe binding')
                    y=receipt['result']['value']
                    require(receipt['cost']==1 and rec['conformance']=='MATCHES_REGISTERED_METADATA'
                            and receipt['runtimeSetting']['value']==PROBES[int(point[1:])]
                            and abs(y-value(key,point))<1e-12,'measurement mismatch')
                    live={k:h for k,h in live.items() if abs(h[point]-y)<=TOL}
                    tests.append(point)
            require(list(live)==request['remaining'] and len(tests)==c['cost']==request['spent'],'selective removal or cost')
            require(bool(request['plan'])==(n<2 and bool(live)),'incorrect stop')
        adaptive=list(live.values())
        result.update(adaptiveUnits=len(tests),settings=tests,candidates=len(roster),surviving=len(live),
                      disposition=end['request']['status'])
        if not old:
            fixed=list(roster.values())
            points=[]
            for point,y in end['fixed']:
                require(fixed and len(points)<2 and point==(pool[0],pool[-1])[len(points)]
                        and abs(value(key,point)-y)<1e-12,'fixed policy')
                fixed=[h for h in fixed if abs(h[point]-y)<=TOL]
                points.append(point)
            require(len(points)==2 or not fixed,'early control stop')
            result.update(fixedUnits=len(points),fixedSettings=points)
    if not old:
        for field,models in [('previous',before['original']),('adaptive',adaptive),('fixed',fixed)]:
            result[field]=classes(models,end['truth'])
    return result


def summarize(data):
    groups=read(data)
    historic=[check_profile(key,hist,r) for (key,r),hist in zip(legacy(),zip(*groups[:3]))]
    cases=[check_profile(key,hist) for key,hist in zip(NEW,zip(*groups[3:]))]
    def stats(rows):
        out={'profiles':len(rows),'triggers':dict(Counter(c['trigger'] for c in rows)),
             'outcome':dict(Counter(c.get('disposition','NO_CHILD') for c in rows))}
        for k in ['previous','adaptive','fixed']:
            out[k]=dict(units=sum(c[k+'Units'] for c in rows),
                targets=dict(Counter(v for c in rows for v in c[k])),
                extrapolation=dict(Counter(c[k][-1] for c in rows)),
                completeProfiles=sum(c[k]==['all']*3 for c in rows))
        return out
    return dict(developmentOnly=True,traceSHA256=sha256(data).hexdigest(),
                historicalDiagnostics=historic,allNew=stats(cases),
                exhausted=stats([c for c in cases if c['trigger']!='NOT_EXHAUSTED']),cases=cases)


if __name__=='__main__':
    require(summarize(TRACE.read_bytes())==json.loads(REPORT.read_bytes()),'report mismatch')
    print('Verified fresh checks on 11 prior prefixes and 60 new development profiles.')

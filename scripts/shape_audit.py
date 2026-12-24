"""Audit the persisted synthetic traces only. No solver or registered evaluation runs."""
from collections import Counter
from hashlib import sha256
from math import isclose
from pathlib import Path
import json
import lzma
import subprocess
import sys

import shape_panel as base
import shape_transfer as stress
from rival_audit import classes, require, TOL

DOCS=Path(__file__).resolve().parents[1]/'docs'
OUT=DOCS/'shape-results.json'
PANELS={'trial':(base.CASES,base.ARMS[:3],base.meter),
        'final':(base.CASES,base.ARMS,base.meter),
        'transfer':(stress.CASES,stress.POLICIES,stress.response)}
CODES={'all':'A','miss':'N','mixed':'M','empty':'E'}
# Use the originating serializer for hashes. No stored expression is evaluated.
HASH_CHECK="""
import {createHash} from 'node:crypto';
import {createInterface} from 'node:readline';
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
for await(const line of createInterface({input:process.stdin})){
  const r=JSON.parse(line);
  for(const [field,key] of [['families','freeze'],['plan','lock'],['lessons','lessonSHA256']]){
    if(r[field]&&hash(r[field])!==r[key])throw Error('Invalid '+field+' digest');
  }
}
"""


def decode(data):
    raw=lzma.decompress(data)
    subprocess.run(['node','--input-type=module','-e',HASH_CHECK],input=raw,check=True)
    lines=list(map(json.loads,raw.splitlines()))
    return lines[:-1],lines[-1]


def matches(value,expected):
    # Allow only representation drift when regenerating the synthetic meter.
    return isclose(value,expected,abs_tol=1e-13,rel_tol=0)


def names(models):
    return {h.get('mechanism','registered-and-symbolic') for h in models}


def check_run(records,index,key,arm,fixed,history,fn,prototype):
    initial,end=records[0],records[-1]
    spec=initial.get('search',{})
    extra=spec.get('recovery')
    lessons=initial['lessons']
    expected=history if arm in ('LEARNED','RECOVERY') else []
    require([{k:v for k,v in l.items() if k!='origin'} for l in lessons]==expected,'prior history')
    require(all(len(l['origin'])==64 for l in lessons),'source binding')
    trigger=next((l['source'] for l in reversed(lessons) if l.get('exhausted')),None)
    eligible=not fixed['families'] and (arm=='BROAD' or arm=='RECOVERY' and bool(trigger))
    require(bool(extra)==eligible,'unjustified search')
    if extra:
        require(extra['source']==trigger and extra['attempts']>0,'recovery basis')
    else:
        require(initial['freeze']==fixed['freeze'],'unequal initial predictions')
    require(('families' in initial)==(arm=='FIXED' or eligible),'missing or unregistered family list')
    models=initial.get('families',fixed['families'])
    require(initial['baseline']==fixed['baseline']==sum(h['id'].startswith('law-') for h in models),
            'baseline subset')
    require(len({h['id'] for h in models})==len(models),'duplicate law')
    meter=end['meter']
    require(1<=len(records)<=3 and len(meter)==end['spent']==7+len(records),'budget')
    ids=[a['id'] for a in meter]
    require(ids[:8]==['f'+str(i) for i in range(8)] and len(set(ids))==len(ids),'prefix')
    require(all(a['cost']==1 for a in meter),'charge')
    for j,x in enumerate(base.FIT):
        y=meter[j]['value']
        require(matches(y,fn(*key,x)),'construction meter')
        require(all(abs(h['predictions'][ids[j]]-y)<=TOL for h in models),'fit')
    checks=[]
    live=models
    for j,r in enumerate(records):
        require((r['index'],r['arm'],r['stage'])==(index,arm,j),'phase')
        require(r['forecast']==initial['forecast'],'refit')
        require(r['remaining']==[h['id'] for h in live],'survivor set')
        p=r['plan']
        if j==len(records)-1:
            require(p is None and r['lock'] is None,'unfinished')
            break
        require(live and p and r['status']=='NEEDS_CHALLENGE','invalid continuation')
        require(p['prefix']==[a['sha'] for a in meter[:8+j]] and p['spent']==8+j,'prior receipts')
        require(p['forecastSHA256']==initial['forecast'] and p['lessonSHA256']==initial['lessonSHA256']
                and p['policy']==arm and p['cost']==1 and p['tolerance']==TOL,'plan binding')
        probe=ids[8+j]
        require(probe==p['observationId']=='p'+str(base.PROBES.index(p['x'])),'off plan')
        y=meter[8+j]['value']
        require(matches(y,fn(*key,p['x'])),'check meter')
        if not prototype:
            relevant=[c for l in lessons for c in l['checks'] if c['probe']==probe
                      and names(live).intersection(c['tested'])]
            misses=sum(c['miss'] for c in relevant)
            refuted=sum(bool(names(live).intersection(c['refuted'])) for c in relevant)
            require((len(relevant),misses,refuted)==(p['historyCount'],p['missed'],p['refuted'])
                    and p['risk']==(misses+.5*refuted)/(len(relevant)+2),'history score')
        tested=models if prototype else live
        survive=[h for h in tested if abs(h['predictions'][probe]-y)<=TOL]
        checks.append(dict(probe=probe,tested=sorted(names(tested)),refuted=sorted(names(tested)-names(survive)),
                           miss=not survive))
        live=[h for h in live if h in survive]
    require(len(end['ranges'])==4,'target count')
    disagree=False
    for k,r in enumerate(end['ranges']):
        target='t'+str(k)
        values=[h['predictions'][target] for h in live]
        lo,hi=min(values,default=None),max(values,default=None)
        reason='NO_SURVIVORS' if not values else 'DISAGREEMENT' if hi-lo>TOL else 'CONDITIONAL_AGREEMENT'
        disagree |= reason=='DISAGREEMENT'
        require(r==dict(observationId=target,low=lo,high=hi,reason=reason,tolerance=TOL),'target envelope')
    status=('NO_COMPATIBLE_FIT' if not models else 'ALL_REJECTED_BY_MEASUREMENT' if not live
            else 'COMPETING_PREDICTIONS' if disagree else 'CONDITIONAL_AGREEMENT')
    require(end['status']==status and (not live or len(checks)==2),'premature decision')
    lesson=dict(source='run-'+str(index),checks=checks)
    if prototype and not checks:
        history.clear()
    else:
        if not prototype:
            lesson['exhausted']=not live
        history.append(lesson)
    return live,dict(probes=ids[8:],status=status,expanded=bool(extra),
                     searchTrials=spec.get('attempts',0)+(extra or {}).get('attempts',0))


def score(models,truth):
    return ''.join(CODES[c] for c in classes([h['predictions'] for h in models],truth))


def summarize(panel,rows,truth):
    cases,policies,fn=PANELS[panel]
    require(TOL==.01 and len(truth)==len(cases),'answer count and tolerance')
    result={}
    pos=0
    for index,key in enumerate(cases):
        if index%6==0:
            histories={p:[] for p in policies}
        fixed=rows[pos]
        answers=truth[index]
        require(len(answers)==4 and all(matches(y,fn(*key,x)) for y,x in zip(answers,base.TARGETS)),'answers')
        for arm in policies:
            start=pos
            while pos<len(rows) and rows[pos]['plan'] is not None:
                pos+=1
            require(pos<len(rows),'truncated')
            pos+=1
            live,item=check_run(rows[start:pos],index,key,arm,fixed,histories[arm],fn,panel=='trial')
            if arm=='FIXED':
                subset=[h for h in live if h['id'].startswith('law-')]
                result.setdefault('V3_subset',[]).append(dict(codes=score(subset,answers)))
            result.setdefault(arm,[]).append(dict(**item,codes=score(live,answers)))
    require(pos==len(rows),'extra rows')
    report={}
    for arm,items in result.items():
        codes=[v['codes'] for v in items]
        overall=''.join(codes)
        stats={k:overall.count(c) for k,c in CODES.items()}
        stats.update(extrapolationAll=sum(s[-1]=='A' for s in codes),profilesAll=codes.count('AAAA'),
                     cases=codes,groupAll={cases[i][0]:''.join(codes[i:i+6]).count('A')
                                          for i in range(0,len(items),6)})
        if arm!='V3_subset':
            stats.update(fitReadings=8*len(items),checks=sum(len(v['probes']) for v in items),
                         status=dict(Counter(v['status'] for v in items)),
                         extraSearches=sum(v['expanded'] for v in items),
                         shapeProjections=None if panel=='trial' else sum(v['searchTrials'] for v in items))
            if arm!='FIXED':
                ref='FIXED' if arm=='DESIGN' else 'DESIGN' if arm=='LEARNED' else 'LEARNED'
                previous=result[ref]
                pairs=list(zip(''.join(v['codes'] for v in previous),overall))
                stats['pairedWith']=dict(policy=ref,
                    differentProbeSequences=[i for i,v in enumerate(items) if v['probes']!=previous[i]['probes']],
                    gained=sum(a!='A' and b=='A' for a,b in pairs),
                    lost=sum(a=='A' and b!='A' for a,b in pairs))
        report[arm]=stats
    return report


def audit():
    result={'scope':'Synthetic development. Trial and final reuse the same 72 fixtures. Transfer has 48 new profiles.',
            'acceptance':'UNVERIFIED','tolerance':TOL,'codes':CODES}
    for name in PANELS:
        data=(DOCS/('shape-'+name+'.jsonl.xz')).read_bytes()
        result[name]={'sha256':sha256(data).hexdigest(),'policies':summarize(name,*decode(data))}
    return result


if __name__=='__main__':
    report=audit()
    if sys.argv[1:]==['--write']:
        OUT.write_text(json.dumps(report,indent=2)+'\n')
    require(json.loads(OUT.read_bytes())==report,'summary changed')
    for panel in PANELS:
        for arm,r in report[panel]['policies'].items():
            print(panel,arm,r['all'],r['mixed'],r['miss'],r['empty'],r.get('checks'))

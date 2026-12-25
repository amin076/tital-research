"""Independent arithmetic checks of development traces. Never runs a study."""
from collections import Counter
from hashlib import sha256
import json
import lzma
from pathlib import Path
import sys
from rival_panel import FIT, TARGET, PROBES, COST, TOL, labels, response

ROOT=Path(__file__).resolve().parents[1]
TRACE=ROOT/'docs/rival-study.jsonl.xz'
REPORT=ROOT/'docs/rival-study.json'
NAMES=['fit','frozen','measurements','updated','targets']


def require(ok,msg):
    if not ok:
        raise ValueError(msg)


def unpack(data):
    lines=lzma.decompress(data).splitlines(keepends=True)
    require(len(lines)==len(NAMES),'file count')
    groups=list(map(json.loads,lines))
    require(all(len(x)==len(labels()) for x in groups),'incomplete development record')
    return groups,{k:sha256(v).hexdigest() for k,v in zip(NAMES,lines)}


def classes(models,y):
    def verdict(i,truth):
        hits=sum(abs(m[f't{i}']-truth)<=TOL for m in models)
        if not models:
            return 'empty'
        if not hits:
            return 'miss'
        return 'all' if hits==len(models) else 'mixed'
    return [verdict(i,t) for i,t in enumerate(y)]


def close_predictions(rows,key):
    # Enumerate all distinct lower endpoints, with conservative tolerance
    # for floating point boundaries. The active bit mask describes which
    # forecasts could survive that outcome.
    masks=[]
    for row in rows:
        a=row[key]
        masks.append(sum(1<<j for j,other in enumerate(rows)
            if (b:=other[key])>=a and b-a<=2*TOL+8*sys.float_info.epsilon*max(a,b,TOL)))
    return masks


def verify_choice(rows,before):
    coords=[f't{i}' for i in range(3)]+[f'p{i}' for i in range(8)]
    groups=list({tuple(m[k] for k in coords):m for m in rows}.values())
    require(before['patterns']==len(groups),'duplicate mechanism votes')
    edges=[sum(1<<k for k,b in enumerate(groups[:j]) if any(abs(a[t]-b[t])>TOL for t in coords[:3]))
           for j,a in enumerate(groups)]
    pairs=sum(m.bit_count() for m in edges)
    require(pairs==before['conflictingPairs'],'conflict graph')
    options=[]
    if pairs:
        for j,cost in enumerate(COST):
            key='p'+str(j)
            masks=close_predictions(groups,key)
            worst=0
            # Count surviving edges at each endpoint independently.
            for active in set(masks):
                survivors=0
                mask=active
                while mask:
                    bit=mask&-mask
                    survivors+=(active&edges[bit.bit_length()-1]).bit_count()
                    mask-=bit
                worst=max(worst,survivors)
            separated=sum(1 for i,row in enumerate(groups) for k,other in enumerate(groups[:i])
                if edges[i]&(1<<k) and not (masks[i]&(1<<k) or masks[k]&(1<<i)))
            if separated:
                options.append((-(pairs-worst)/cost,-separated/cost,cost,key,worst,separated))
    if not options:
        require(before['plan'] is None,'unexpected probe')
        return
    _,_,cost,key,worst,separated=min(options)
    plan=before['plan']
    require(plan and (plan['cost'],plan['observationId'],plan['worstRemainingPairs'],plan['separated'])==
            (cost,key,worst,separated) and plan['guaranteedEliminations']==pairs-worst,'selection changed')


def check_case(data,label,verify_design):
    fit,frozen,reply,updated,truth=data
    family,i=label
    before=frozen['before']
    after=updated['after']
    protocol=frozen['topic']['protocols']['records'][0]
    rows=protocol['attempts']
    require(len(fit)==len(truth)==3 and len(rows)==3 and protocol['cost']==before['spent']==3,'prefix')
    require(before['forecastSHA256']==after['forecastSHA256'] and
            before['scientificStatus']==after['scientificStatus']=='UNVERIFIED','forecast lineage')
    for values,xs in [(fit,FIT),(truth,TARGET)]:
        require(all(abs(y-response(family,i,x))<1e-12 for x,y in zip(xs,values)),'fixture identity')
    for j,row in enumerate(rows):
        r=row['receipt']
        require(row['conformance']=='MATCHES_REGISTERED_METADATA' and r['fittedOnIds']==['ref'] and
                r['observationId']==f'f{j}' and r['runtimeSetting']['value']==FIT[j] and r['cost']==1
                and r['result']['value']==fit[j] and not r.get('forecastSHA256'),'fit receipt')
    models={h['id']:h['values'] for h in frozen['forecasts']}
    require(list(models)==before['remaining'] and len(models)==len(frozen['forecasts']),'model list')
    require(all(abs(m[f'f{j}']-y)<=TOL for m in models.values() for j,y in enumerate(fit)),'incompatible fit')
    if verify_design:
        verify_choice(list(models.values()),before)
    plan=before['plan']
    recorded=updated['receipt']
    survivors=models
    if plan:
        key=plan['observationId']
        j=int(key[1:])
        require(0<=j<len(COST) and key==f'p{j}' and plan['x']==PROBES[j] and
                plan['tolerance']==TOL and plan['cost']==COST[j],'probe coordinates')
        require(plan['prefix']==[r['sha256'] for r in rows] and plan['protocolSHA256']==protocol['sha256']
                and plan['forecastSHA256']==before['forecastSHA256'],'plan identity')
        r=recorded['receipt']
        require(recorded['conformance']=='MATCHES_REGISTERED_METADATA' and r['partition']=='development'
                and r['fittedOnIds']==['ref','f0','f1','f2'] and
                r['experimentSHA256']==before['experimentSHA256']==reply['experimentSHA256']
                and r['forecastSHA256']==before['forecastSHA256'] and
                r['runtimeSetting']['value']==PROBES[j] and r['observationId']==key==reply['observationId']
                and r['cost']==COST[j] and r['result']['value']==reply['value'] and
                abs(reply['value']-response(family,i,PROBES[j]))<1e-12,'probe receipt')
        survivors={k:v for k,v in models.items() if abs(v[key]-reply['value'])<=TOL}
    else:
        require(recorded is None and reply is None and before==after,'unrequested measurement')
    require(list(survivors)==after['remaining'],'post-hoc law selection')
    require(after['spent']==3+(plan['cost'] if plan else 0),'measurement cost')
    for step,roster in [(before,models),(after,survivors)]:
        conflict=any(max(v[k] for v in roster.values())-min(v[k] for v in roster.values())>TOL
                     for k in ('t0','t1','t2')) if roster else False
        expected=('COMPETING_PREDICTIONS' if conflict else 'NO_TARGET_DISAGREEMENT') if roster else (
            'ALL_REJECTED_BY_MEASUREMENT' if models else 'NO_COMPATIBLE_FIT')
        require(step['diagnosis']==expected,'diagnosis')
    return dict(family=family,variant=i,probe=plan and plan['observationId'],cost=after['spent']-3,
        laws=[len(models),len(survivors)],diagnosis=[before['diagnosis'],after['diagnosis']],
        before=classes(list(models.values()),truth),after=classes(list(survivors.values()),truth))


def summary(data,verify_design=True):
    groups,hashes=unpack(data)
    cases=[check_case(row,label,verify_design) for row,label in zip(zip(*groups),labels())]
    def score(key):
        return dict(outcomes=dict(Counter(v for c in cases for v in c[key])),
            extrapolation=dict(Counter(c[key][2] for c in cases)),
            completeProfiles=sum(c[key]==['all']*3 for c in cases),
            units=sum(3+(c['cost'] if key=='after' else 0) for c in cases),
            diagnoses=dict(Counter(c['diagnosis'][int(key=='after')] for c in cases)))
    return dict(developmentOnly=True,traceSHA256=sha256(data).hexdigest(),files=hashes,
                before=score('before'),after=score('after'),
                probeCounts=dict(Counter(c['probe'] or 'none' for c in cases)),
                transitions=dict(Counter(a+' -> '+b for c in cases for a,b in zip(c['before'],c['after']))),
                cases=cases)


if __name__=='__main__':
    result=summary(TRACE.read_bytes())
    require(json.loads(REPORT.read_bytes())==result,'report differs from saved traces')
    print('Verified',len(result['cases']),'development profiles, both arms and all probe choices')

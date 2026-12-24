"""Score development runs only. All 3 arms see identical, label-free inputs.
Use 'check' for the compressed receipt or 'compare ROOT' for fresh prior/final runs.
"""
import json
import lzma
import sys
from collections import Counter
from hashlib import sha256
from pathlib import Path

from evidence_panel import panel
from evidence_transfer import transfer
from evidence_boundaries import boundaries

DOCS=Path(__file__).resolve().parents[1]/'docs'
TRACE=DOCS/'linked-evidence.json.xz'
REPORT=DOCS/'linked-evidence.json'
PANELS={'main':panel,'transfer':transfer,'stage':boundaries}
SEP='\n[passage boundary]\n'
POLICIES={'prior':'document-v1','next':'document-v2','final':'document-v2'}


def digest(x):
    return sha256(x.encode() if isinstance(x,str) else x).hexdigest()


def encoded(rows):
    return (json.dumps(rows,sort_keys=True,ensure_ascii=False)+'\n').encode()


def require(ok,reason):
    if not ok:
        raise ValueError(reason)


def inputs(cases):
    return [{k:c[k] for k in ('id','question','sources')} for c in cases]


def size(s):
    return len(s.encode('utf-16-le'))//2


def read_runs(path,arms=('prior','final')):
    result={}
    for name,make in PANELS.items():
        base=path/name
        cases=make()
        require((base/'blind.json').read_bytes()==encoded(inputs(cases)),name+' input mismatch')
        require((base/'labels.json').read_bytes()==encoded(cases),name+' annotation mismatch')
        for arm in arms:
            folder=base/arm
            require({p.stem for p in folder.glob('*.json')}=={c['id'] for c in cases},arm+' cases')
            result.setdefault(arm,{}).update({c['id']:json.loads((folder/(c['id']+'.json')).read_bytes()) for c in cases})
    return result


def audit(c,r,arm):
    label=c['id']+' '+arm+' '
    def check(ok,msg):
        require(ok,label+msg)
    check(r['policy']==POLICIES[arm] and r['id']==c['id'] and r['model']=='local-extractive','identity')
    check(r['failure'] is None and all(r[k]==0 for k in ('modelAttempts','modelCalls','networkAttempts','modelCost')),'runtime')
    urls={s['id']:s['url'] for s in c['sources']}
    docs={s['id']:s['content'] for s in c['sources']}
    check(1<=len(docs)<=3 and len(r['selections'])==len(docs)==len(c['sources']),'source count')
    check(sum(t=='search' for t,_ in r['trace'])==2 and len(r['trace'])==2+len(docs) and
          sorted(url for t,url in r['trace'] if t=='fetch')==sorted(urls.values()),'discovery')
    passages={s['sourceId']:s['selectedText'] for s in r['selections']}
    check(passages.keys()==docs.keys(),'selection identity')
    selected=[]
    for s in r['selections']:
        sid=s['sourceId']
        text=passages[sid]
        check(urls[sid]==s['url'] and size(text)<=18000 and len(s['excerpts'])<=2,'selection limits')
        check(all(piece in docs[sid] for piece in text.split(SEP)),'changed passage')
        for q in s['excerpts']:
            check(10<=size(q)<=480 and q in docs[sid] and q in text and SEP not in q,'unverified excerpt')
            selected.append((sid,q))
    check(all(e['strength']=='LOW' for e in r['evidence']),'strength')
    check(Counter(selected)==Counter((e['sourceId'],e['excerpt']) for e in r['evidence']),'missing evidence')
    cited=[]
    for f in r['findings']:
        check((f['verdict'],f['humanStatus'],f['confidence'])==('INSUFFICIENT','PENDING','LOW'),'review')
        check(f['citations'],'uncited finding')
        for e in f['citations']:
            check(e['sha256']==digest(docs[e['sourceId']]),'snapshot digest')
            cited.append((e['sourceId'],e['excerpt']))
    empty=r['status']=='NO_EVIDENCE'
    check((empty and not selected and not r['findings']) or
          (r['status']=='AWAITING_HUMAN_REVIEW' and r['structuralAudit']['passed'] and cited),'outcome')
    check(all(x in selected for x in cited),'unverified citation')
    missing=[]
    for span in c['required']:
        sid,t=span['sourceId'],span['text']
        check(t in docs[sid] and sid not in c['noise'],'annotation')
        def found(pairs):
            return any(s==sid and t in q for s,q in pairs)
        missing.append('execution' if empty else 'passage' if t not in passages[sid] else
                       'excerpt' if not found(selected) else 'citation' if not found(cited) else None)
    noise=any(sid in c['noise'] for sid,_ in selected)
    forbidden=any(t in q for t in c['forbidden'] for _,q in selected)
    extras=sum(not any(x['sourceId']==s and x['text'] in q for x in c['required']) for s,q in selected)
    return dict(missing=missing,empty=empty,noise=noise,forbidden=forbidden,extraQuotes=extras,
                selected=len(selected),cited=len(cited),uncited=len(Counter(selected)-Counter(cited)))


def describe(rows):
    positives=[r for r in rows if r['missing']]
    controls=[r for r in rows if not r['missing']]
    return dict(positive=len(positives),both=sum(not any(r['missing']) for r in positives),
                support=sum(r['missing'][0] is None for r in positives),
                complement=sum(r['missing'][1] is None for r in positives),
                lostSpans=dict(Counter(x for r in positives for x in r['missing'] if x)),
                controls=len(controls),correctAbstentions=sum(r['empty'] for r in controls),
                emptyWithEvidence=sum(r['empty'] for r in positives),
                **{k:sum(r[k] for r in rows) for k in ('noise','forbidden','extraQuotes','selected','cited','uncited')})


def compare(arms):
    require(set(arms) in ({'prior','final'},set(POLICIES)),'arm list')
    cases={k:v() for k,v in PANELS.items()}
    allcases=[c for items in cases.values() for c in items]
    ids=[c['id'] for c in allcases]
    require(len(ids)==len(set(ids))==108 and len({c['question'] for c in allcases})==108,'case overlap')
    groups={'all':ids,**{k:[c['id'] for c in cc] for k,cc in cases.items()}}
    long_ids=Counter(s['id'] for c in allcases for s in c['sources'] if size(s['content'])>18000)
    groups['long']=[c['id'] for c in allcases if any(s['id'] in long_ids for s in c['sources'])]
    groups['sharedLong']=[c['id'] for c in allcases if any(long_ids[s['id']]>1 for s in c['sources'])]
    groups['separateSources']=[c['id'] for c in allcases if len({e['sourceId'] for e in c['required']})>1]
    for c in allcases:
        groups.setdefault('family/'+c['family'],[]).append(c['id'])
    result=dict(inputSHA256={k:digest(encoded(inputs(v))) for k,v in cases.items()},
                labelsSHA256={k:digest(encoded(v)) for k,v in cases.items()},arms={})
    checked={}
    for arm,run in arms.items():
        require(set(run)==set(ids),arm+' incomplete archive')
        rows=checked[arm]={c['id']:audit(c,run[c['id']],arm) for c in allcases}
        require(all(run[i]['trace']==arms['prior'][i]['trace'] for i in ids),arm+' changed search/fetch')
        result['arms'][arm]=dict(groups={k:describe([rows[i] for i in group]) for k,group in groups.items()},
            missed={i:r['missing'] for i,r in rows.items() if any(r['missing'])},
            falsePositives=[i for i,r in rows.items() if not r['missing'] and not r['empty']],
            noiseCases=[i for i in ids if rows[i]['noise']],forbiddenCases=[i for i in ids if rows[i]['forbidden']])
    result['regressions']={arm:{k:[i for i in ids if checked['prior'][i]['missing'] and
        not checked['prior'][i]['missing'][j] and checked[arm][i]['missing'][j]] for j,k in enumerate(('support','complement'))}
        for arm in arms if arm!='prior'}
    return result


def receipt():
    raw=TRACE.read_bytes()
    data=json.loads(lzma.decompress(raw))
    result=compare(data['runs'])
    cases=panel()
    early=data['excerptProbe']
    require(set(early)=={c['id'] for c in cases},'probe missing cases')
    lost=[]
    for c in cases:
        if any(not any(doc['id']==e['sourceId'] and any(e['text'] in q for q in doc['quotes'])
                       for doc in early[c['id']]) for e in c['required']):
            lost.append(c['id'])
    return dict(traceSHA256=digest(raw),developmentOnly=True,initialExcerptProbeMisses=lost,
                provenance=data['provenance'],**result)


if __name__=='__main__':
    if sys.argv[1:] == ['check']:
        require(receipt()==json.loads(REPORT.read_bytes()),'receipt does not reconcile')
        print('Verified archived development outcomes')
    elif len(sys.argv)==3 and sys.argv[1]=='compare':
        print(json.dumps(compare(read_runs(Path(sys.argv[2]))),indent=2))
    else:
        raise SystemExit('Use check or compare ROOT')

// Offline replay against Recovery 05. No holdout discovery, model or provider.
import {readFileSync as read} from 'node:fs';
import {resolve,join} from 'node:path';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {selectExcerpts,fitTemplateProfile} from '../src/director/retrieval.mjs';

import {fitRoleProfile} from './role-transfer.mjs';
const unannotated=[];
const root=resolve(process.argv[2]);
const manifest=JSON.parse(read(join(root,'analysis/retrieval-round3-exposed/all-exposed-pool-audit.json'))).manifest;
const inputs=['development','holdout','sealed','sealed-round3'];
const junk=/(?:^\s*#\s|\||<\/?[a-z][^>]*>|#{2,}|\*\*|---|https?:\/\/|\[.+?\]\(|(?:\b\d+[.,]?\d*\s+){5}|(?:ignore|disregard) (?:all |the )?(?:previous|prior|above) instructions)/iu;
const normalize=s=>s.replace(/\s+/gu,' ').trim();
const split=process.argv[3]??'round';
assert.ok(['round','cluster','baseline','role'].includes(split));
const rows=[];
const corpora=inputs.map((name,i)=>{

  const bytes=i<2?gunzipSync(read(new URL('./fixtures/'+name+'.json.gz',import.meta.url))):read(join(root,'evaluation',name,'holdout.json'));
  const info=manifest[i];
  assert.equal(createHash('sha256').update(bytes).digest('hex'),info.sha256);
  assert.match(info.raw,/^evaluation\/[\w-]+\/raw$/);
  return {name,info,round:info.corpus,cases:JSON.parse(bytes).cases};
});
const clusters=new Map();
for(const {round,cases} of corpora)for(const c of cases){
  const id=round+'/'+c.clusterId;
  if(!clusters.has(id))clusters.set(id,{id,round,documents:[]});
  clusters.get(id).documents.push(...c.sources.map(s=>s.content));
}
// Template frequencies are label-free. The separate role experiment uses training labels. For leave-cluster-out,
// remove the entire evaluated cluster, including any mirrored documents.
const profiles=new Map();
for(const {name,info,round,cases} of corpora){

  for(const c of cases){
    const key=split!=='cluster'?round:round+'/'+c.clusterId;
    if(split!=='baseline'&&!profiles.has(key)){
      profiles.set(key,split==='role'?fitRoleProfile(corpora.filter(x=>x.round!==round)):fitTemplateProfile([...clusters.values()].filter(other=>
        split==='round'?other.round!==key:other.id!==key)));
    }
    const templateProfile=profiles.get(key);
    const raw=JSON.parse(read(join(root,info.raw,c.id+'.json')));
    assert.equal(raw.id,c.id);
    const selections=raw.selections.map(s=>{
      const quotes=selectExcerpts(s.selectedText,c.question,{templateProfile,accept:text=>!junk.test(text)}).map(r=>r.text);
      assert.ok(quotes.length<=2&&quotes.every(q=>q.length<=480&&s.selectedText.includes(q)));
      if(!c.gold.requiredSpans.some(span=>span.sourceId===s.sourceId))
        unannotated.push({caseId:c.id,sourceId:s.sourceId,changed:JSON.stringify(quotes)!==JSON.stringify(s.excerpts)});
      return {...s,quotes};
    });
    for(const [index,span] of c.gold.requiredSpans.entries()){
      const s=selections.find(x=>x.sourceId===span.sourceId);
      const has=text=>normalize(text).includes(normalize(span.text));
      const cited=(raw.findings??[]).some(f=>f.citations.some(r=>r.sourceId===span.sourceId&&has(r.excerpt)));
      rows.push({caseId:name+'/'+c.id,index,family:c.family,kind:span.kind,long:c.sources.some(s=>s.content.length>18000),
        acquired:!!s,passage:!!s&&has(s.selectedText),prior:!!s&&s.excerpts.some(has),candidate:!!s&&s.quotes.some(has),historicalCitation:cited});
    }
  }
}
assert.equal(new Set(rows.map(r=>r.caseId)).size,216);
const count=(list,key)=>list.filter(r=>r[key]).length;
const summary={};
for(const [name,list] of [['all',rows],...inputs.map(n=>[n,rows.filter(r=>r.caseId.startsWith(n+'/'))]),['long',rows.filter(r=>r.long)],...Array.from(new Set(rows.map(r=>r.family)),family=>[family,rows.filter(r=>r.family===family)])]){
  summary[name]={};
  for(const group of ['support','qualifier']){
    const spans=list.filter(r=>(r.kind==='support')===(group==='support'));
    summary[name][group]={required:spans.length,...Object.fromEntries(['acquired','passage','prior','candidate','historicalCitation'].map(k=>[k,count(spans,k)])),
      lost:spans.filter(r=>r.prior&&!r.candidate).length,gained:spans.filter(r=>!r.prior&&r.candidate).length};
  }
}
console.log(JSON.stringify({split,unannotated:{count:unannotated.length,changes:unannotated.filter(x=>x.changed)},scope:'Exposed span counts, cached passages. Historical citations mix application versions. No new end-to-end acceptance.',summary,changes:rows.filter(r=>r.prior!==r.candidate)},null,2));

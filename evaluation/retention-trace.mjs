import {auditChanges} from './change-audit.mjs';
// Read only archived, exposed development artifacts. This is a structural
// receipt diagnostic. Never import the labels into a search or planning step.
import {readFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const norm=t=>t.replace(/\s+/gu,' ').trim();
const phases=['source','passage','excerpt','evidence','citation'];
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const maxSpan=480;
export function receiptTrace(c,raw){
  assert.equal(raw.id,c.id);
  const library=new Map(c.sources.map(s=>[s.id,norm(s.content)]));
  assert.equal(library.size,c.sources.length);
  const selections=raw.selections??[],evidence=raw.evidence??[],citations=(raw.findings??[]).flatMap(f=>f.citations);
  const complete=raw.status==='AWAITING_HUMAN_REVIEW'&&!raw.failure;
  const spans=c.gold.requiredSpans.map((s,index)=>{
    const needle=norm(s.text),source=library.get(s.sourceId);
    assert.ok(needle.length>=10&&s.text.length<=maxSpan&&source?.includes(needle),'unanchored target');
    const selected=selections.filter(x=>x.sourceId===s.sourceId);
    const hit=t=>norm(t).includes(needle);
    const anchored=x=>typeof x==='string'&&x.length<=maxSpan&&hit(x)&&source.includes(norm(x));
    const has=rows=>rows.some(x=>x.sourceId===s.sourceId&&anchored(x.excerpt));
    const flags={source:selected.length>0,passage:selected.some(x=>hit(x.selectedText)),
      excerpt:selected.some(x=>x.excerpts.some(q=>anchored(q)&&norm(x.selectedText).includes(norm(q)))),
      evidence:has(evidence),citation:has(citations)};
    const first=phases.findIndex(k=>!flags[k]);
    return {index,kind:s.kind,flags,firstMissing:first===-1?null:phases[first],
      laterPresent:first>=0&&phases.slice(first+1).some(k=>flags[k])};
  });
  assert.ok(spans.length);
  return {id:c.id,family:c.family,clusterId:c.clusterId,complete,spans,
    retained:complete&&spans.every(s=>!s.firstMissing)};
}
export function summarizeTrace(rows){
  assert.ok(rows.length&&new Set(rows.map(r=>r.id)).size===rows.length);
  const count=fn=>rows.filter(fn).length;
  const report={cases:rows.length,failedExecution:count(r=>!r.complete),allStages:count(r=>r.retained),
    casesWithAllPassages:count(r=>r.spans.every(s=>s.flags.passage)),
    allPassagesButIncomplete:count(r=>r.spans.every(s=>s.flags.passage)&&!r.retained),
    firstMissing:{},byKind:Object.create(null),laterPresent:0,spanCount:0};
  for(const {spans} of rows)for(const s of spans){
    report.spanCount++;if(s.laterPresent)report.laterPresent++;
    if(s.firstMissing)report.firstMissing[s.firstMissing]=(report.firstMissing[s.firstMissing]??0)+1;
    const group=report.byKind[s.kind]??={required:0,source:0,passage:0,excerpt:0,evidence:0,citation:0};
    group.required++;
    for(const k of phases)if(s.flags[k])group[k]++;
  }
  return report;
}

// Resolve gold only after both extractors have returned exact substrings.
// A change can lose an independent qualification even if total hits rise.
export function compareExcerpts(c,raw,select,policy=true,observe){
  const originals=raw.selections.map(s=>select(c.question,s.selectedText,{localRepetition:false}).map(x=>x.excerpt));
  const selections=raw.selections.map((s,index)=>{
    const peerExcerpts=['contextual','specific','bounded','bridge'].includes(policy)?originals.flatMap((quotes,i)=>
      raw.selections[i].sourceId===s.sourceId?[]:quotes.slice(0,1)):[];
    const before=originals[index],after=select(c.question,s.selectedText,{localRepetition:policy,peerExcerpts}).map(x=>x.excerpt);
    if(policy!==true&&before.length)assert.ok(after.some(q=>q.includes(before[0])));
    for(const list of [before,after]){
      assert.ok(list.length<=2);
      for(const text of list)assert.ok(text.length<=maxSpan&&s.selectedText.includes(text));
    }
    return {id:s.sourceId,before,after,same:JSON.stringify(s.excerpts)===JSON.stringify(before)};
  });
  // Evaluation observers see a detached copy only after every choice is fixed.
  if(observe)observe(structuredClone({id:c.id,targets:c.gold.requiredSpans,
    documents:selections.map((s,i)=>({...s,text:raw.selections[i].selectedText}))}));
  const hits=c.gold.requiredSpans.map(({sourceId,text,kind},index)=>{
    const match=key=>selections.some(s=>s.id===sourceId&&s[key].some(q=>norm(q).includes(norm(text))));
    return {kind,index,before:match('before'),after:match('after')};
  });
  return {id:c.id,family:c.family,clusterId:c.clusterId,hits,documents:selections.length,baselineDifferences:selections.filter(s=>!s.same).length,
    before:hits.every(x=>x.before),after:hits.every(x=>x.after),changes:hits.filter(x=>x.before!==x.after)};
}

export function auditExposed(root,select,policy=true,observe){
  const output={scope:'Archived v13 exposed synthetic retention only. Anchored spans are not a judgement of scientific reasoning.',
    inputs:{},splits:{},misses:[]};
  let implementation;
  const all=[],replay=[];
  for(const [folder,split] of [['dev','development'],['old','holdout'],['two','sealed'],['three','sealed-round3'],['four','sealed-round4']]){
    const path=join(root,'v13-'+folder);
    const receipt=JSON.parse(readFileSync(join(path,'run-receipt.json')));
    const bytes=folder==='dev'||folder==='old'?
      gunzipSync(readFileSync(new URL('./fixtures/'+split+'.json.gz',import.meta.url))):
      readFileSync(join(root,'evaluation',split,'holdout.json'));
    assert.equal(digest(bytes),receipt.datasetSHA256);
    assert.match(receipt.repositorySourceSHA256,/^[0-9a-f]{64}$/);
    implementation??=receipt.repositorySourceSHA256;
    assert.equal(implementation,receipt.repositorySourceSHA256);
    const cases=JSON.parse(bytes).cases,rawDigests=[];
    assert.equal(cases.length,receipt.assigned);
    const rows=cases.map(c=>{
      assert.match(c.id,/^[a-zA-Z0-9_-]+$/);
      const data=readFileSync(join(path,'raw',c.id+'.json'));
      rawDigests.push([c.id,digest(data)]);
      const raw=JSON.parse(data);
      const row=receiptTrace(c,raw);
      if(select)replay.push({split,...compareExcerpts(c,raw,select,policy,observe?row=>observe({...row,split}):undefined)});
      if(!row.retained)output.misses.push({split,...row});
      return row;
    });
    output.inputs[split]={datasetSHA256:digest(bytes),receiptSetSHA256:digest(JSON.stringify(rawDigests))};
    output.splits[split]=summarizeTrace(rows);
    all.push(...rows.map(r=>({...r,id:split+'/'+r.id})));
  }
  assert.equal(all.length,288);
  if(select)output.replay={policy,
    documents:replay.reduce((n,r)=>n+r.documents,0),
    baselineDifferences:replay.reduce((n,r)=>n+r.baselineDifferences,0),
    beforeComplete:replay.filter(r=>r.before).length,afterComplete:replay.filter(r=>r.after).length,
    gains:replay.filter(r=>!r.before&&r.after).length,losses:replay.filter(r=>r.before&&!r.after).length,
    changeAudit:auditChanges(replay),
    changedSpans:replay.filter(r=>r.changes.length).map(({hits,family,clusterId,...entry})=>entry)};
  return {...output,implementation,all:summarizeTrace(all)};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const requested=['contextual','specific','bounded','bridge','observed','assignment','role','guarded','secondary'].filter(p=>process.argv.includes('--'+p));
  assert.ok(requested.length<=1,'Specify a single policy');
  const select=process.argv.includes('--replay')?(await import('../src/director/modes.mjs')).localQuotes:null;
  console.log(JSON.stringify(auditExposed(resolve(process.argv[2]),select,requested[0]??true),null,2));
}

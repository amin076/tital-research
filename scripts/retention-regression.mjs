// Regression only. No new queries, sources or application runs. Reuse the
// saved passage inputs from the five *exposed* pre-round-five sets.
// Pass the root of the recovery archive containing the v13 directories.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gunzipSync} from 'node:zlib';
import {localQuotes} from '../src/director/modes.mjs';
import {sha256,sourceIdentity} from '../evaluation/identity.mjs';
import {normalize} from '../evaluation/schema.mjs';

const archive=resolve(process.argv[2]);
const root=fileURLToPath(new URL('../',import.meta.url));
const pinned=JSON.parse(readFileSync(join(root,'docs/detail-development.json'))).specific.inputs;
const report={scope:'Only excerpt retention on archived passages, not a cycle, a test of precision or independent evaluation.',
  sourceSHA256:(await sourceIdentity(root)).repositorySourceSHA256,sets:{},cases:0,complete:0,required:0,retained:0,failures:[]};
for(const [folder,split] of [['dev','development'],['old','holdout'],['two','sealed'],['three','sealed-round3'],['four','sealed-round4']]){
  const bytes=['dev','old'].includes(folder)?
    gunzipSync(readFileSync(join(root,'evaluation','fixtures',split+'.json.gz'))):
    readFileSync(join(archive,'evaluation',split,'holdout.json'));
  assert.equal(sha256(bytes),pinned[split].datasetSHA256);
  const prior=[],receipts=[];
  let complete=0;
  for(const c of JSON.parse(bytes).cases){
    const raw=readFileSync(join(archive,'v13-'+folder,'raw',c.id+'.json'));
    prior.push([c.id,sha256(raw)]);
    const rows=JSON.parse(raw).selections;
    const picks=rows.map(s=>{
      const peers=rows.filter(x=>x.sourceId!==s.sourceId).flatMap(x=>x.excerpts.slice(0,1));
      const texts=localQuotes(c.question,s.selectedText,{localRepetition:'balanced',peerExcerpts:peers}).map(e=>e.excerpt);
      assert.ok(texts.length<=2&&texts.every(t=>t.length<=480&&s.selectedText.includes(t)&&
        c.sources.find(d=>d.id===s.sourceId).content.includes(t)));
      return {id:s.sourceId,texts};
    });
    const misses=c.gold.requiredSpans.flatMap((span,i)=>picks.some(p=>p.id===span.sourceId&&
      p.texts.some(t=>normalize(t).includes(normalize(span.text))))?[]:[i]);
    report.cases++;
    report.required+=c.gold.requiredSpans.length;
    report.retained+=c.gold.requiredSpans.length-misses.length;
    receipts.push([c.id,sha256(JSON.stringify(picks))]);
    if(misses.length)report.failures.push([split,c.id,misses]);
    else complete++;
  }
  assert.equal(sha256(JSON.stringify(prior)),pinned[split].receiptSetSHA256);
  report.complete+=complete;
  report.sets[split]={assigned:prior.length,complete,receiptSHA256:sha256(JSON.stringify(receipts))};
}
console.log(JSON.stringify(report,null,2));

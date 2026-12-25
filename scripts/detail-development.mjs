// Diagnostic replay only. Selection cannot see the observer's labels.
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {auditExposed} from '../evaluation/retention-trace.mjs';
import {localQuotes} from '../src/director/modes.mjs';
import {exercise} from './bridge-stress.mjs';

const file=p=>createHash('sha256').update(readFileSync(new URL(p,import.meta.url))).digest('hex');
const changed=[],missing=[],pending=[];
const norm=s=>s.replace(/\s+/gu,' ').trim();
const hit=(quotes,t)=>quotes.some(q=>norm(q).includes(norm(t.text)));
let controls=0,additional=0,lost=0,controlChars=0,candidateChars=0;
function choose(query,text,opts){
  const after=localQuotes(query,text,opts);
  if(opts.localRepetition==='specific'){
    const before=localQuotes(query,text,{...opts,localRepetition:'bounded'}).map(q=>q.excerpt);
    assert.ok(before.every(t=>t.length<=480&&text.includes(t))&&before.length<=2);
    pending.push(before);
  }
  return after;
}
function score({split,id,documents,targets}){
  assert.equal(documents.length,pending.length);
  let old=true,current=true;
  for(const {id:sourceId,after} of documents){
    const before=pending.shift();
    controlChars+=before.join('').length;
    candidateChars+=after.join('').length;
    const required=targets.filter(t=>t.sourceId===sourceId);
    old=old&&required.every(t=>hit(before,t));
    current=current&&required.every(t=>hit(after,t));
    if(JSON.stringify(before)!==JSON.stringify(after)){
      const gained=required.filter(t=>!hit(before,t)&&hit(after,t)).map(t=>t.kind);
      const dropped=required.filter(t=>hit(before,t)&&!hit(after,t)).map(t=>t.kind);
      changed.push({split,id,sourceId,gained,dropped});
      if(process.env.SHOW_DETAILS)console.error(id,before[1]?.slice(0,95),'-->',after[1]?.slice(0,160));
    }
  }
  if(targets.some(t=>!documents.some(d=>d.id===t.sourceId)))old=current=false;
  if(old)controls++;
  if(current&&!old)additional++;
  if(old&&!current)lost++;
  if(!current)missing.push([split,id]);
}
const result=auditExposed(resolve(process.argv[2]),choose,'specific',score);
assert.equal(controls+additional-lost,result.replay.afterComplete);
const stress=exercise('specific');
console.log(JSON.stringify({scope:'Exposed synthetic development only. Exact source span inclusion does not measure precision, citation correctness or independent generalization.',
  selector:file('../src/director/retrieval.mjs'),scorer:file('./detail-development.mjs'),inputs:result.inputs,
  archived:result.replay.beforeComplete,baselineDifferences:result.replay.baselineDifferences,
  bounded:controls,specific:result.replay.afterComplete,additional,lost,controlChars,candidateChars,
  documents:result.replay.documents,changed,missing,bridgeStress:stress.stats},null,2));

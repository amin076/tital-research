// Factor a score change on a fixed exposed roster. Evaluators are local,
// deterministic functions. An omitted row, output or verdict blocks attribution.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {auditExposed} from './retention-trace.mjs';

const sha=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const valid=x=>typeof x==='string' && x.trim().length>0;
export function crossedReplay(roster,outputs,judges){
  assert.ok(Array.isArray(roster)&&roster.length);
  const cases=new Map();
  for(const {id,reference} of roster){
    assert.ok(valid(id)&&!cases.has(id)&&reference!=null);
    cases.set(id,reference);
  }
  assert.ok(Array.isArray(judges)&&judges.length===2);
  for(const {version,score} of judges)assert.ok(valid(version)&&typeof score==='function');
  assert.notEqual(judges[0].version,judges[1].version);
  const data=new Map();
  for(const row of outputs){
    assert.ok(cases.has(row.id)&&!data.has(row.id));
    data.set(row.id,row);
  }
  const receipts=[],missing=[];
  const cells=Array.from({length:4},()=>({passed:0,failed:0,unknown:0}));
  const pairs={oldJudge:[0,2],newJudge:[1,3],oldOutput:[0,1],newOutput:[2,3]};
  const changes=Object.fromEntries(Object.keys(pairs).map(k=>[k,{gained:0,lost:0,unchanged:0,unknown:0}]));
  for(const [id,reference] of cases){
    const answers=[data.get(id)?.before,data.get(id)?.after];
    const verdicts=answers.flatMap(answer=>judges.map(({score})=>{
      if(answer==null)return null;
      const value=score(structuredClone(answer),structuredClone(reference));
      assert.ok(value===null||typeof value==='boolean');
      return value;
    }));
    if(verdicts.includes(null))missing.push(id);
    receipts.push([id,sha(reference),answers.map(x=>x==null?null:sha(x)),verdicts]);
    verdicts.forEach((v,i)=>cells[i][v==null?'unknown':v?'passed':'failed']++);
    for(const [k,[a,b]] of Object.entries(pairs)){
      const x=verdicts[a],y=verdicts[b];
      changes[k][x==null||y==null?'unknown':x===y?'unchanged':y?'gained':'lost']++;
    }
  }
  const net=k=>changes[k].gained-changes[k].lost;
  const versions=judges.map(j=>j.version);
  return {status:missing.length?'CONFOUNDED':'CROSSED',total:cases.size,versions,
    order:['before/first','before/second','after/first','after/second'],
    cells,changes,missing,receiptSHA256:sha([versions,receipts]),
    netCases:missing.length?null:{
      outputAtFirst:net('oldJudge'),outputAtSecond:net('newJudge'),
      judgeAtBefore:net('oldOutput'),judgeAtAfter:net('newOutput'),
      interaction:net('newJudge')-net('oldJudge'),joint:cells[3].passed-cells[0].passed}};
}

const norm=t=>t.replace(/\s+/gu,' ').trim();
export function replayExcerpts(root,select){
  const roster=[],outputs=[];
  const {inputs,implementation,replay}=auditExposed(root,select,'bounded',row=>{
    const id=row.split+'/'+row.id;
    roster.push({id,reference:row.targets});
    const quotes=phase=>row.documents.map(doc=>({id:doc.id,quotes:doc[phase]}));
    outputs.push({id,before:quotes('before'),after:quotes('after')});
  });
  assert.equal(replay.baselineDifferences,0);
  const covers=docs=>t=>docs.some(d=>d.id===t.sourceId&&d.quotes.some(q=>norm(q).includes(norm(t.text))));
  const scores=crossedReplay(roster,outputs,[
    {version:'any-required-span/diagnostic-v1',score:(docs,targets)=>targets.some(covers(docs))},
    {version:'all-required-spans/v1',score:(docs,targets)=>targets.every(covers(docs))}
  ]);
  assert.equal(scores.cells[1].passed,replay.beforeComplete);
  assert.equal(scores.cells[3].passed,replay.afterComplete);
  return {scope:'Exposed synthetic v13, original vs bounded excerpts. Any-hit is a diagnostic foil only. All required spans remain mandatory. No inference about truth or independent transfer.',inputs,implementation,scores};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const {localQuotes}=await import('../src/director/modes.mjs');
  console.log(JSON.stringify(replayExcerpts(resolve(process.argv[2]),localQuotes),null,2));
}

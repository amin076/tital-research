import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {design,start,view,measure,measurement} from '../scripts/rival-study.mjs';
import {challenge,prepare} from '../scripts/expansion-worker.mjs';
import {nextObservation,protocolStatus,recordExecution,registerProtocol,validateProtocols} from '../src/director/protocol.mjs';
import {withStore} from '../src/director/store.mjs';

function seed(){
  const s=design();
  for(const o of s.observations)o.cost=1;
  const topic=start([.96,1.07,1.48],s);
  const plan=view(topic);
  assert.ok(plan.observationId);
  measure(topic,plan,2.29);
  return topic;
}
const base=seed();
const valid=view(base).expansion.proposal;
const child=row=>row.topic.protocols.records[1];
function answer(row,law=0){
  const v=row.request,h=child(row).spec.hypotheses[law];
  return {id:v.observationId,lock:v.experimentSHA256,value:h.predictions[v.observationId]};
}

test('only exhausted conforming records trigger a proposal and no draft spends a unit',()=>{
  const topic=structuredClone(base),v=view(topic);
  assert.equal(v.status,'ALL_REJECTED_BY_MEASUREMENT');
  assert.deepEqual(v.remaining,[]);
  assert.deepEqual(topic,base);
  const {proposal,stats,scores}=v.expansion;
  assert.equal(proposal.hypotheses.length,8);
  assert.equal(stats.tried,stats.compatible+stats.misfit+stats.domain+stats.unstable);
  assert.equal(scores.length,8);
  assert.equal(proposal.maximumCost,2);
  assert.equal(proposal.maximumAttempts,2);
  const p=topic.protocols.records[0];
  for(const h of proposal.hypotheses){
    for(const {receipt:r} of p.attempts)
      assert.ok(Math.abs(h.predictions[r.observationId]-r.result.value)<=.01);
    assert.ok(Object.values(h.predictions).every(y=>Number.isFinite(y)&&y>0));
    assert.ok(!v.frozen.families.some(old=>Object.keys(h.predictions).every(k=>old.predictions[k]===h.predictions[k])));
  }
  assert.deepEqual(view(JSON.parse(JSON.stringify(topic))).expansion,v.expansion);
  assert.equal(view(start([1,1,1])).expansion,undefined);
  assert.equal(view(start([.96,1.07,1.48])).expansion,undefined);
  assert.equal(view(start([1.1,1.5,1.1])).expansion.status,'INSUFFICIENT_ALTERNATIVES');
});

test('failed execution is never used as a scientific refutation',()=>{
  const t=start([.96,1.07,1.48]),v=view(t);
  const r=measurement(t,v,999);
  r.exitCode=1;
  recordExecution(t,r,'meter');
  assert.equal(view(t).status,'REVIEW_EXECUTION');
  assert.equal(view(t).expansion,undefined);
});

test('only an exact derived registration can enter the ledger',()=>{
  assert.throws(()=>registerProtocol({},valid,'test'),/parent/u);
  for(const change of [
    p=>{p.hypotheses[1].predictions.t0=5;},
    p=>{p.maximumCost++;},
    p=>{p.expansion.prefixSHA256='0'.repeat(64);},
    p=>{p.expansion.probes[0]='t0';},
    p=>{p.expansion.fitIds.pop();},
    p=>{p.observations[1].tolerance=1;},
    p=>{p.conditions+=' changed';},
    p=>{p.id='second-draw';}
  ]){
    const forged=structuredClone(valid);change(forged);
    assert.throws(()=>registerProtocol(structuredClone(base),forged,'test'),/Expansion/u);
  }
});

test('registration preserves the failed parent and prevents further parent attempts',()=>{
  const row=prepare(structuredClone(base)),[p,c]=row.topic.protocols.records;
  assert.deepEqual(p,base.protocols.records[0]);
  assert.equal(c.cost,0);
  assert.equal(view(row.topic).expansion.protocolId,c.id);
  assert.equal(registerProtocol(row.topic,valid,'test').sha256,c.sha256);
  const r=p.attempts.at(-1).receipt;
  assert.deepEqual(recordExecution(row.topic,r,'test'),p.attempts.at(-1));
  assert.throws(()=>recordExecution(row.topic,{...r,id:'extra'},'test'),/frozen/u);
  assert.deepEqual(nextObservation(row.topic,c.id,{comparePortfolio:true}),row.request);
});

test('unplanned target, stale forecast, incorrect cost, and fit contamination are held',()=>{
  const row=prepare(structuredClone(base)),t=structuredClone(row.topic);
  const done=challenge(row,answer(row)),r=child(done).attempts[0].receipt;
  for(const patch of [{observationId:'t0'},{observationId:'f1'},{forecastSHA256:'b'.repeat(64)},
    {experimentSHA256:'c'.repeat(64)},{cost:0},{fittedOnIds:['ref']},{result:null,exitCode:1},
    {inputData:[t.protocols.records[0].attempts[0].receipt.inputData[0]]}]){
    const copy=structuredClone(t);
    const bad=recordExecution(copy,{...r,...patch},'test');
    assert.equal(bad.conformance,'NEEDS_REVIEW');
    const v=nextObservation(copy,r.protocolId);
    assert.equal(v.status,'REVIEW_EXECUTION');
    assert.equal(v.observationId,null);
    assert.equal(validateProtocols(copy).attempts,5);
  }
});

test('a negative check closes an empty expansion without automatic recursive retries',()=>{
  const row=prepare(structuredClone(base));
  const next=challenge(row,{...answer(row),value:1e6});
  assert.equal(next.request.status,'EXPANSION_REJECTED');
  assert.equal(next.request.plan,null);
  assert.ok(next.request.ranges.every(r=>r.low===null&&r.high===null&&r.reason==='NO_SURVIVORS'));
  assert.equal(next.request.scientificStatus,'UNVERIFIED');
  assert.deepEqual(next.request.remaining,[]);
  assert.equal(child(next).cost,1);
  assert.equal(protocolStatus(next.topic).length,2);
});

for(const ext of ['json','sqlite'])test('fresh challenge pair, retry and restoration via '+ext,async t=>{
  const dir=await mkdtemp(join(tmpdir(),'expand-'));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  const path=join(dir,'state.'+ext);
  const row=prepare(structuredClone(base));
  const before=structuredClone(child(row).spec);
  const first=answer(row);
  const saved=challenge(row,first);
  await withStore(path,(_,save)=>save({companies:[saved.topic],runs:[],policy:{maxRuns:5,tasksPerTick:1}}));
  await withStore(path,async(state,save)=>{
    const topic=state.companies[0];
    const v=nextObservation(topic,row.childId);
    assert.deepEqual(v,saved.request);
    assert.equal(v.status,'NEEDS_CHALLENGE');
    assert.ok(v.ranges.every(r=>r.reason==='NEEDS_CHALLENGE'));
    assert.deepEqual(v.alternatives,before.hypotheses);
    assert.notEqual(v.observationId,first.id);
    assert.notEqual(v.experimentSHA256,first.lock);
    const retry=child(saved).attempts[0];
    assert.deepEqual(recordExecution(topic,retry.receipt,'lab'),retry);
    const restored={...saved,topic,request:v};
    assert.throws(()=>challenge(restored,first));
    const done=challenge(restored,answer(restored));
    assert.deepEqual(child(done).spec,before);
    assert.equal(done.request.scientificStatus,'UNVERIFIED');
    assert.equal(done.request.observationId,null);
    assert.ok(done.request.remaining.includes(before.hypotheses[0].id));
    for(const r of done.request.ranges){
      const vals=before.hypotheses.filter(h=>done.request.remaining.includes(h.id)).map(h=>h.predictions[r.targetId]);
      assert.equal(r.low,Math.min(...vals));
      assert.equal(r.high,Math.max(...vals));
      assert.equal(r.reason,r.high-r.low>r.tolerance?'DISAGREEMENT':'CONDITIONAL_AGREEMENT');
    }
    await save(state);
  });
  await withStore(path,async state=>{
    const topic=state.companies[0];
    assert.equal(validateProtocols(topic).attempts,6);
    const [original,current]=protocolStatus(topic);
    assert.equal(original.cost,4);
    assert.equal(current.cost,2);
    assert.equal(current.next.forecastSHA256,row.request.forecastSHA256);
    assert.ok(current.next.checks.every(c=>before.expansion.probes.includes(c.observationId)));
  });
});

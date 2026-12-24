import assert from 'node:assert/strict';
import test from 'node:test';
import {design,start,measurement,measure,view} from '../scripts/rival-study.mjs';
import {planRivals} from '../src/director/rivals.mjs';
import {proposeScaling,recordExecution,validateProtocols,protocolStatus} from '../src/director/protocol.mjs';
import {withStore} from '../src/director/store.mjs';
import {mkdtemp,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';

const values=[.9,1.1,1.3];
function synthetic(rows,costs=[1,1],tolerance=1,maximumCost=10){
  const targets=[{id:'target',tolerance:1}],probes=['A','B'];
  const spec={observations:[...targets,...probes.map((id,i)=>({id,tolerance,cost:costs[i]}))],
    scaling:{induction:{discrimination:{kind:'TARGETED_RIVALS_V1',probes}}},maximumAttempts:5,maximumCost};
  const live=rows.map(([target,A,B],i)=>({id:'law-'+i,predictions:{target,A,B}}));
  return planRivals({protocol:{spec,attempts:[],cost:3,sha256:'protocol'},
    forecastSHA256:'frozen',live,targets,checks:[],settings:new Map([['A',4],['B',5]])});
}

test('separation counts only conflicts relevant to the target and respects closed intervals',()=>{
  const v=synthetic([[1,1,1],[1,6,1],[1,11,1],[4,6,4]]);
  assert.equal(v.conflictingPairs,3);
  assert.equal(v.plan.observationId,'B');
  assert.equal(v.plan.guaranteedEliminations,3);
  assert.equal(v.plan.worstRemainingPairs,0);
  assert.equal(v.plan.witness.targetId,'target');
  assert.equal(synthetic([[1,1,1],[4,3,3]]).action,'SEEK_DIFFERENT_SETTING_OR_PRECISION');
  assert.equal(synthetic([[1,1,1],[1,4,4]]).action,'RETAIN_UNVERIFIED');
  assert.equal(synthetic([[1,1,1],[4,6,6]],[2,1]).plan.observationId,'B');
  assert.equal(synthetic([[1,1,1],[4,6,6]],[2,1],1,5).plan,null);
});

test('equivalent laws preserve IDs and never multiply the design score',()=>{
  const v=synthetic([[2,1,1],[2,1,1],[5,4,5]]);
  assert.deepEqual(v.patterns,[['law-0','law-1'],['law-2']]);
  assert.equal(v.conflictingPairs,1);
  assert.equal(v.plan.observationId,'A');
  assert.equal(v.plan.score,1);
});

// Independent brute-force oracle. Any largest intersection contains an endpoint.
test('bounded sweep matches exhaustive closed-interval outcomes on 200 small designs',()=>{
  let seed=820000;
  const integer=n=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)%n;
  for(let trial=0;trial<200;trial++){
    const raw=Array.from({length:3+integer(12)},()=>[1+integer(6),1+integer(12),1+integer(11)]);
    const rows=[...new Map(raw.map(row=>[row.join(','),row])).values()];
    const pairs=rows.flatMap((a,i)=>rows.slice(i+1).filter(b=>Math.abs(a[0]-b[0])>1).map(b=>[a,b]));
    const plan=synthetic(raw);
    assert.equal(plan.conflictingPairs,pairs.length);
    for(const [j,id] of [[1,'A'],[2,'B']]){
      const separated=pairs.filter(([a,b])=>Math.abs(a[j]-b[j])>2).length;
      const actual=plan.options.find(o=>o.observationId===id);
      if(!separated){assert.equal(actual,undefined);continue;}
      const worst=Math.max(...rows.flatMap(r=>[r[j]-1,r[j]+1]).map(y=>
        pairs.filter(([a,b])=>Math.abs(y-a[j])<=1&&Math.abs(y-b[j])<=1).length));
      assert.equal(actual.separated,separated);
      assert.equal(actual.worstRemainingPairs,worst);
      assert.equal(actual.guaranteedEliminations,pairs.length-worst);
    }
  }
});

test('an unmeasured out-of-domain setting cannot censor the three-reading control',()=>{
  const control=view(start(values,design(false))),input=design();
  input.scaling.levels.find(l=>l.observationId==='p0').x=12;
  const revised=view(start(values,input));
  const strip=v=>v.frozen.families.map(h=>[h.expression,h.coefficients,...['t0','t1','t2'].map(id=>h.predictions[id])]);
  assert.deepEqual(strip(revised),strip(control));
  assert.ok(revised.rivalry.omitted.some(o=>o.observationId==='p0'&&o.reason==='OUTSIDE_RIVAL_DOMAIN'));
  assert.notEqual(revised.observationId,'p0');
});

test('distinguishes unsupported fits, rejection of every rival, agreement and disagreement',()=>{
  const topic=start(values),v=view(topic);
  assert.equal(v.status,'COMPETING_PREDICTIONS');
  assert.ok(v.consensus.every(t=>t.value===null));
  assert.equal(view(start([1.1,1.5,1.1])).status,'NO_COMPATIBLE_FIT');
  const flat=view(start([1,1,1]));
  assert.equal(flat.status,'NO_TARGET_DISAGREEMENT');
  assert.equal(flat.observationId,null);
  measure(topic,v,100000);
  const post=view(topic);
  assert.equal(post.status,'ALL_REJECTED_BY_MEASUREMENT');
  assert.equal(post.observationId,null);
  assert.equal(post.rivalry.action,'REVIEW_ASSUMPTIONS_AND_EXPAND');
  assert.deepEqual(post.frozen,v.frozen);
  assert.equal(post.scientificStatus,'UNVERIFIED');
});

test('registration forbids overlap, insufficient budget and outcome-driven fit choices',()=>{
  for(const patch of [
    s=>s.scaling.induction.discrimination.probes.push('f0'),
    s=>s.scaling.induction.discrimination.probes.push('p0'),
    s=>s.scaling.induction.discrimination.probes.push('t0','t1','t2'),
    s=>{s.scaling.induction.diagnostics={checks:['p0','p1'],probes:['p2']};},
    s=>{s.maximumCost=4;},
    s=>{s.maximumAttempts=4;},
    s=>{for(const o of s.observations)if(o.id.startsWith('p'))o.cost=5;},
    s=>{delete s.scaling.induction.fitIds;s.scaling.induction.panelIds=s.observations.map(o=>o.id);}
  ]){
    const s=design();patch(s);assert.throws(()=>proposeScaling(s));
  }
});

test('incorrect probes, hidden targets, invalid cost or unbound plans are preserved for review',()=>{
  const base=start(values),v=view(base);
  for(const [change,issue] of [
    [r=>{delete r.experimentSHA256;},'EXPERIMENT_MISSING_OR_CHANGED'],
    [r=>{r.experimentSHA256='0'.repeat(64);},'EXPERIMENT_MISSING_OR_CHANGED'],
    [r=>{r.forecastSHA256='1'.repeat(64);},'FORECAST_MISSING_OR_CHANGED'],
    [r=>{r.cost=0;},'INDUCTION_COST_MISMATCH'],
    [r=>{r.runtimeSetting={...r.setting,value:77};},'RUNTIME_SETTING_MISMATCH'],
    [r=>{Object.assign(r,measurement(base,v,1,'t0'));},'UNPLANNED_PROBE'],
    [r=>{Object.assign(r,measurement(base,v,1,v.observationId==='p0'?'p1':'p0'));},'UNPLANNED_PROBE']
  ]){
    const topic=structuredClone(base),r=measurement(topic,v,1);
    change(r);
    const row=recordExecution(topic,r,'lab');
    assert.ok(row.issues.includes(issue),issue);
    assert.equal(row.conformance,'NEEDS_REVIEW');
    assert.equal(view(topic).status,'REVIEW_EXECUTION');
    assert.equal(validateProtocols(topic).attempts,4);
  }
});

test('remaining disagreement alone cannot justify a redundant or over-budget measurement',()=>{
  const topic=start(values),v=view(topic);
  measure(topic,v,v.frozen.families[0].predictions[v.observationId]);
  const result=view(topic);
  assert.ok(result.rivalry.conflictingPairs>0);
  assert.equal(result.observationId,null);
  assert.ok(result.rivalry.omitted.some(o=>o.reason==='BUDGET'&&o.observationId==='p7'));
  assert.ok(result.rivalry.omitted.some(o=>o.reason==='NO_DISJOINT_TARGET_PAIR'));
});

test('a second probe is bound to the surviving prefix and never refits on its results',()=>{
  // Separate registration. The original seven-unit cap still stops above.
  const funded=design();
  funded.maximumCost=8;
  const topic=start(values,funded),v=view(topic),h=v.frozen.families[0];
  const first=measure(topic,v,h.predictions[v.observationId]);
  const newer=view(topic);
  assert.deepEqual(newer.frozen,v.frozen);
  assert.ok(newer.consensus.every(t=>t.value===null));
  assert.ok(newer.observationId&&newer.observationId!==v.observationId);
  assert.notEqual(newer.rivalry.experimentSHA256,v.rivalry.experimentSHA256);
  assert.equal(newer.rivalry.plan.prefix.at(-1),first.sha256);
  const r=measurement(topic,newer,h.predictions[newer.observationId]);
  const bad=recordExecution(structuredClone(topic),{...r,experimentSHA256:v.rivalry.experimentSHA256},'lab');
  assert.ok(bad.issues.includes('EXPERIMENT_MISSING_OR_CHANGED'));
  recordExecution(topic,r,'lab');
  assert.deepEqual(view(topic).frozen,v.frozen);
  assert.equal(view(topic).observationId,null);
  assert.equal(validateProtocols(topic).attempts,5);
  assert.equal(protocolStatus(topic)[0].cost,3+v.rivalry.plan.cost+newer.rivalry.plan.cost);
});
for(const ext of ['json','sqlite'])test('restart, retry and cost accounting in '+ext,async t=>{
  const dir=await mkdtemp(join(tmpdir(),'tital-rivals-'));
  t.after(()=>rm(dir,{force:true,recursive:true}));
  const path=join(dir,'test.'+ext),topic=start(values),v=view(topic);
  const receipt=measurement(topic,v,v.rivalry.plan.witness.predictions[0].atProbe);
  await withStore(path,(_,save)=>save({companies:[topic],runs:[],policy:{maxRuns:10,tasksPerTick:1}}));
  await withStore(path,async(state,save)=>{
    const restored=state.companies[0];
    assert.deepEqual(view(restored),v);
    recordExecution(restored,receipt,'operator');
    await save(state);
  });
  await withStore(path,async state=>{
    const restored=state.companies[0];
    const replay=recordExecution(restored,receipt,'operator');
    assert.equal(replay.conformance,'MATCHES_REGISTERED_METADATA');
    assert.equal(validateProtocols(restored).attempts,4);
    assert.equal(restored.protocols.records[0].cost,3+v.rivalry.plan.cost);
    assert.equal(view(restored).forecastSHA256,v.forecastSHA256);
    assert.throws(()=>recordExecution(restored,{...receipt,cost:1+receipt.cost},'operator'),/replay/u);
  });
});

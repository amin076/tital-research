import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fit,design,begin,receipt,measure,view} from '../scripts/shape-worker.mjs';
import {proposeScaling,recordExecution,registerProtocol,validateProtocols} from '../src/director/protocol.mjs';
import {withStore} from '../src/director/store.mjs';

const wave=x=>1+.12*Math.sin(4.92*(x-1));
const sweep=w=>x=>1+.145*Math.sin(w*(x-1)+.45*(x-1)**2);
const last=t=>t.protocols.records.at(-1);
function register(t,s){
  const {protocol}=proposeScaling(s);
  registerProtocol(t,protocol,'lab',Date.parse(s.asOf));
}
function finish(t,v,f){
  const initial=v.forecastSHA256;
  while(v.plan){
    measure(t,v,f(v.plan.x));
    v=view(t);
    assert.equal(v.forecastSHA256,initial);
  }
  return v;
}

test('reserve distinct fit, challenge and held settings, with real costs',()=>{
  for(const change of [
    s=>{s.maximumCost=9;},s=>{s.maximumAttempts=11;},
    s=>{s.scaling.induction.mechanism.probes[1]='f1';},
    s=>{s.scaling.induction.fitIds.length=5;},
    s=>{s.scaling.induction.mechanism.probes.push('t0','t1','t2','t3');},
    s=>{s.scaling.induction.mechanism.lessons=[];},
    s=>{s.observations[0].tolerance=0;}
  ]){
    const spec=design(0);
    change(spec);
    assert.throws(()=>register({},spec));
  }
  const spec=design(0);
  spec.observations.find(o=>o.id==='p7').cost=2;
  const v=begin({},0,fit.map(wave),spec);
  assert.ok(v.plan&&!v.options.some(o=>o.observationId==='p7'));
});

test('freeze before both checks, charge retries once and protect cached values',()=>{
  const t={},v=begin(t,0,fit.map(wave));
  assert.ok(v.mechanisms.includes('periodic'));
  const original=structuredClone(v);
  v.frozen.families[0].predictions.t0=999;
  assert.deepEqual(view(t),original);
  const a=measure(t,v,wave(v.plan.x)),next=view(t);
  assert.deepEqual(recordExecution(t,a.receipt,'lab'),a);
  assert.equal(last(t).cost,9);
  assert.notEqual(next.observationId,v.observationId);
  assert.notEqual(next.experimentSHA256,v.experimentSHA256);
  assert.equal(next.forecastSHA256,v.forecastSHA256);
  assert.ok(next.ranges.every(r=>r.reason==='NEEDS_CHALLENGE'));
  const result=finish(t,next,wave);
  assert.equal(result.spent,10);
  assert.equal(result.observationId,null);
  assert.equal(result.scientificStatus,'UNVERIFIED');
  assert.ok(result.mechanisms.includes('periodic'));
  assert.ok(result.ranges.every(r=>r.low>0&&r.high>=r.low));
});

test('do not infer complex structure from linear data or collapse jump locations',()=>{
  const flat=begin({},0,fit.map(x=>1+.02*(x-1)));
  assert.deepEqual(flat.frozen.search.retained,{});
  const jump=begin({},0,fit.map(x=>1+.03*(x-1)+.18*(x>1.7)));
  const candidates=jump.frozen.families.filter(h=>h.mechanism==='discontinuity');
  assert.ok(candidates.length>=2);
  assert.ok(new Set(candidates.map(h=>h.predictions.t1)).size>1);
  assert.ok(jump.options.some(p=>p.separated>0));
  const pulse=x=>1+.2*(Math.exp(-20*(x-1.9)**2)-Math.exp(-20*.9**2));
  const t={};
  assert.ok(finish(t,begin(t,0,fit.map(pulse)),pulse).mechanisms.includes('pulse'));
});

test('failed, altered or off-plan readings stop inference and cannot teach',()=>{
  const seed={},v=begin(seed,0,fit.map(wave));
  for(const change of [
    r=>{r.experimentSHA256='a'.repeat(64);},
    r=>{r.forecastSHA256='b'.repeat(64);},r=>{r.exitCode=1;},
    r=>Object.assign(r,receipt(seed,{...v,observationId:'t2'},1))
  ]){
    const t=structuredClone(seed),r=receipt(t,v,1);
    change(r);
    const a=recordExecution(t,r,'lab',Date.parse(last(t).registeredAt)+100);
    assert.equal(a.conformance,'NEEDS_REVIEW');
    assert.equal(view(t).status,'REVIEW_EXECUTION');
    register(t,design(1));
    assert.deepEqual(last(t).lessons,[]);
  }
});

function exhausted(){
  const t={},v=begin(t,0,fit.map(wave));
  measure(t,v,100);
  assert.equal(view(t).status,'ALL_REJECTED_BY_MEASUREMENT');
  return t;
}
test('procedural memory challenges refuted classes without pruning proposals',()=>{
  const t=exhausted();
  const v=begin(t,1,fit.map(wave));
  const ctrl=begin({},1,fit.map(wave),design(1,'DESIGN'));
  assert.deepEqual(v.frozen.families,ctrl.frozen.families);
  assert.notEqual(v.forecastSHA256,ctrl.forecastSHA256);
  assert.ok(v.options.some(p=>p.risk>0&&p.missed===1&&p.refuted===1));
  assert.ok(ctrl.options.every(p=>p.risk===0));
  assert.deepEqual(view(JSON.parse(JSON.stringify(t))),v);
  last(t).lessons[0].checks[0].miss=false;
  assert.throws(()=>validateProtocols(t),/lessons/);
});

test('no replay across instrument changes, shared ancestry, epochs or cutoff',()=>{
  const seed=exhausted(),m=last(seed).spec.partitions.development[0];
  for(const change of [
    s=>{s.scaling.induction.mechanism.epoch='two';},
    s=>{s.conditions+=' changed';},s=>{s.method.id+='-2';},
    s=>{s.partitions.development[0].clusterId=m.clusterId;},
    s=>{for(const m of s.partitions.development)m.ancestorSHA256s=[];s.partitions.development[0].ancestorSHA256s=[m.sha256];},
    s=>{s.scaling.levels[0].x=.415;},
    s=>{s.scaling.inputUnit='new';}
  ]){
    const t=structuredClone(seed),s=design(1);
    change(s);register(t,s);
    assert.deepEqual(last(t).lessons,[]);
    register(t,design(2));
    assert.deepEqual(last(t).lessons,[]);
  }
  const future={},v=begin(future,0,fit.map(wave));
  recordExecution(future,receipt(future,v,100),'lab',Date.parse(design(2).asOf));
  register(future,design(1));
  assert.deepEqual(last(future).lessons,[]);
});

test('an earlier open profile cannot retroactively contribute a lesson',()=>{
  const t={},v=begin(t,0,fit.map(wave));
  const late=receipt(t,v,100);
  register(t,design(1));
  recordExecution(t,late,'lab',Date.parse(design(2).asOf));
  assert.deepEqual(last(t).lessons,[]);
  assert.equal(validateProtocols(t).attempts,9);
});

for(const ext of ['json','sqlite'])test('learn from no fit and resume the locked search via '+ext,async ctx=>{
  const t={},f=sweep(4.15);
  const cold=begin(t,0,fit.map(sweep(3.68)),design(0,'RECOVERY'));
  assert.equal(cold.status,'NO_COMPATIBLE_FIT');
  assert.equal(cold.frozen.search.recovery,null);
  assert.equal(cold.spent,8);
  assert.equal(begin({},1,fit.map(f),design(1,'RECOVERY')).status,'NO_COMPATIBLE_FIT');
  const v=begin(t,1,fit.map(f),design(1,'RECOVERY'));
  assert.equal(v.frozen.search.recovery.source,'run-0');
  assert.deepEqual(v.lessons[0].checks,[]);
  assert.ok(v.mechanisms.includes('swept'));
  measure(t,v,f(v.plan.x));
  const expected=view(t);
  assert.ok(expected.plan);
  const dir=await mkdtemp(join(tmpdir(),'shape-'));
  ctx.after(()=>rm(dir,{recursive:true,force:true}));
  const path=join(dir,'state.'+ext);
  await withStore(path,(_,save)=>save({companies:[t],runs:[],policy:{maxRuns:5,tasksPerTick:1}}));
  await withStore(path,async(state,save)=>{
    const topic=state.companies[0];
    assert.deepEqual(view(topic),expected);
    const done=finish(topic,view(topic),f);
    assert.ok(done.mechanisms.includes('swept'));
    assert.equal(done.spent,10);
    await save(state);
  });
  await withStore(path,async state=>assert.equal(validateProtocols(state.companies[0]).attempts,18));
});

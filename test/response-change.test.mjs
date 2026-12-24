import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {withStore} from '../src/director/store.mjs';
import {fit,probes,targets,view,receipt} from '../scripts/shape-worker.mjs';
import {construct,setup,read,start} from '../scripts/peak-worker.mjs';
import {component,profiles} from '../src/director/peak-search.mjs';
import {detectChange,scheduleChange} from '../src/director/response-change.mjs';
import {validateProtocols,recordExecution,protocolStatus} from '../src/director/protocol.mjs';

const grid=[...fit,...probes,...targets];
const config=(i,arm='ADAPTIVE')=>setup(i,arm,grid);
const cfg=s=>s.scaling.induction.mechanism.peaks;
const curve=shift=>x=>1+.16*component(profiles.doubleGaussian,.58+shift,.28,x-1)
                      -.14*component(profiles.doubleGaussian,1.15+shift,.35,x-1);
const original=curve(0),changed=curve(.38);
const current=t=>t.protocols.records.at(-1);
function begin(t,i,f=original,arm='ADAPTIVE'){
  return construct(t,config(i,arm),fit.map(f));
}
function finish(t,v,f=original){
  const digest=v.forecastSHA256;
  while(v.plan){
    read(t,v,f(v.plan.x));
    v=view(t);
    assert.equal(v.forecastSHA256,digest);
  }
  return v;
}
const seed={};
const base=finish(seed,begin(seed,0));
const pending=structuredClone(seed);
const alert=finish(pending,begin(pending,1,changed),changed);
const eps=fit.map(()=>.01),xs=fit.map(x=>x-1);
const signal=f=>fit.map(x=>f(x)-1);
const past=[{source:'anchor',peak:{templates:[],revision:{
  residual:detectChange(xs,signal(original),eps,[]).residual,
  state:{anchor:'anchor',bank:[],version:1,candidate:null}}}}];

test('ignore slope and gain, reject weak evidence and require more than one influential reading',()=>{
  assert.equal(detectChange(xs,signal(x=>1+1.45*(original(x)-1)-.071*(x-1)),eps,past).event,'COMPATIBLE');
  assert.equal(detectChange(xs,signal(x=>1+.04*(x-1)),eps,past).event,'WEAK_SIGNAL');
  for(let i=0;i<8;i++){
    const y=signal(original);y[i]+=.25;
    const d=detectChange(xs,y,eps,past);
    assert.ok(d.anchor.robust<1e-5);
    assert.ok(!d.anchor.conflict);
  }
  assert.equal(detectChange(xs,signal(changed),eps,past).event,'POSSIBLE_CHANGE');
});

test('an alert temporarily isolates old parameters and does not edit historical knowledge',()=>{
  assert.equal(base.revision.state.version,1);
  assert.equal(alert.revision.action,'QUARANTINE');
  assert.equal(alert.revision.reviewRequired,true);
  assert.deepEqual(alert.revision.state.bank,['run-0']);
  assert.deepEqual(alert.frozen.search.peak.change.eligible,[]);
  assert.deepEqual(alert.frozen.search.peak.change.withheld,['run-0']);
  assert.deepEqual(pending.protocols.records[0],seed.protocols.records[0]);
  assert.deepEqual(protocolStatus(pending)[0].next.induction,base);
  assert.equal(alert.scientificStatus,'UNVERIFIED');
});

test('a transient excursion returns to the earlier scope without adopting the anomaly',()=>{
  const t=structuredClone(pending);
  const v=begin(t,2);
  assert.deepEqual(v.frozen.search.peak.change.eligible,['run-0']);
  assert.deepEqual(v.frozen.search.peak.change.withheld,['run-1']);
  assert.ok(v.frozen.search.peak.replay.templates.every(item=>item.source!=='run-1'));
  const end=finish(t,v);
  assert.equal(end.revision.action,'RESTORE_SCOPE');
  assert.equal(end.revision.state.version,1);
  assert.equal(end.revision.state.candidate,null);
  assert.ok(!end.revision.state.bank.includes('run-1'));
});

test('a second discrepancy alone cannot revise a scope after failed challenges',()=>{
  const t=structuredClone(pending);
  const v=begin(t,2,changed);
  assert.equal(v.frozen.search.peak.change.event,'REPEATED_CHANGE');
  assert.equal(v.revision.action,'PENDING_CHECKS');
  const end=finish(t,v,()=>100);
  assert.equal(end.status,'ALL_REJECTED_BY_MEASUREMENT');
  assert.equal(end.revision.state.version,1);
  assert.equal(end.revision.action,'QUARANTINE');
  assert.equal(end.revision.learned,false);
});

test('policy, versions, fitted signature and earlier source lists cannot be forged',()=>{
  for(const change of [
    r=>{r.state.bank=[];},r=>{r.state.version++;},r=>{r.residual[0]+=.3;},r=>{r.action='KEEP_SCOPE';}
  ]){
    const t=structuredClone(pending);
    change(current(t).lessons[0].peak.revision);
    assert.throws(()=>validateProtocols(t),/lessons/);
  }
  for(const changes of [{slots:4},{profiles:5},{design:'STANDARD'},{mode:'HISTORY'},{reuse:'GRID'}]){
    const spec=config(0);
    Object.assign(cfg(spec),changes);
    assert.throws(()=>start({},spec));
  }
  assert.throws(()=>start(structuredClone(seed),config(1,'LATE')),/history/);
});

test('a detector cannot bypass a failed receipt, consume another slot on retry or borrow across epochs',()=>{
  const t=structuredClone(seed),v=begin(t,1,changed);
  const r=receipt(t,v,1);r.experimentSHA256='a'.repeat(64);
  assert.equal(recordExecution(t,r,'meter',Date.parse(current(t).registeredAt)+200).conformance,'NEEDS_REVIEW');
  assert.equal(view(t).status,'REVIEW_EXECUTION');
  assert.throws(()=>start(t,config(2)),/history/);
  const newSpec=config(2);
  newSpec.scaling.induction.mechanism.epoch='two';
  const reset=construct(t,newSpec,fit.map(original));
  assert.deepEqual(reset.lessons,[]);
  assert.equal(reset.frozen.search.peak.change.event,'INITIAL');
});

test('the fixed comparator spends at 1, 4 and 6 and the adaptive rule cannot replenish searches',()=>{
  for(const policy of ['LATE','TIMING','ADAPTIVE']){
    let spent=0;
    const used=[];
    for(let i=0;i<6;i++){
      const a={index:i,left:3-spent,remaining:6-i};
      scheduleChange(policy,a,xs,signal(changed),eps,past);
      if(a.used){spent++;used.push(i);}
      assert.ok(spent<=3);
    }
    assert.equal(spent,3);
    assert.deepEqual(used,policy==='LATE'?[0,3,5]:[0,1,2]);
  }
});

for(const ext of ['json','sqlite'])test('restore a pending change and close exactly once in '+ext,async ctx=>{
  const dir=await mkdtemp(join(tmpdir(),'tital-change-'));
  ctx.after(()=>rm(dir,{recursive:true,force:true}));
  const path=join(dir,'topic.'+ext);
  const t=structuredClone(pending);
  const v=begin(t,2,changed);
  const a=read(t,v,changed(v.plan.x));
  const next=view(t);
  assert.equal(next.revision.action,'PENDING_CHECKS');
  await withStore(path,(_,save)=>save({companies:[t],runs:[],policy:{maxRuns:5,tasksPerTick:1}}));
  await withStore(path,async(state,save)=>{
    const restored=state.companies[0];
    assert.deepEqual(view(restored),next);
    assert.deepEqual(recordExecution(restored,a.receipt,'retry'),a);
    const end=finish(restored,next,changed);
    assert.equal(end.revision.action,'REVISE_SCOPE');
    assert.equal(end.revision.state.version,2);
    assert.ok(!end.revision.state.bank.includes('run-0'));
    assert.equal(end.spent,10);
    await save(state);
  });
  await withStore(path,async state=>{
    const restored=state.companies[0];
    assert.equal(validateProtocols(restored).attempts,30);
    const again=begin(restored,3,changed);
    const peak=again.frozen.search.peak;
    assert.equal(peak.allocation.spent,3);
    assert.equal(peak.change.reason,'EXHAUSTED');
    assert.ok(peak.replay.templates.every(p=>p.source!=='run-0'));
    assert.ok(peak.replay.borrowed>0);
  });
});

for(const [delta,expected] of [[.042,'UNCERTAIN'],[.055,'POSSIBLE_CHANGE']])
test('distinguish cumulative drift from a jump, original detector '+expected,()=>{
  const lessons=[];
  for(let j=0;j<4;j++){
    const r=detectChange(xs,signal(curve(delta*j)),eps,[]);
    lessons.push({source:'s'+j,peak:{templates:[],revision:{residual:r.residual,
      state:{version:1,anchor:'s0',candidate:null,bank:[]}}}});
  }
  const step=(policy,f)=>scheduleChange(policy,{left:2,remaining:2,index:4},xs,signal(f),eps,lessons);
  assert.equal(step('ADAPTIVE',curve(delta*4)).event,expected);
  const slow=step('TREND',curve(delta*4));
  assert.equal(slow.event,'GRADUAL');
  assert.ok(slow.trajectory.moving);
  assert.equal(step('TREND',changed).event,'POSSIBLE_CHANGE');
});

test('a reporting caution cannot change forecasts or silently approve a target',()=>{
  const t={};
  const v=finish(t,begin(t,0,original,'TREND'));
  assert.deepEqual(v.frozen.families,base.frozen.families);
  assert.deepEqual(v.ranges,base.ranges);
  assert.equal(v.advice.length,4);
  assert.notEqual(v.advice[3].decision,'PROVISIONAL');
  assert.equal(v.scientificStatus,'UNVERIFIED');
  const vv=finish(t,begin(t,1,changed,'TREND'),changed);
  assert.equal(vv.revision.action,'QUARANTINE');
  assert.ok(vv.advice.every(d=>d.decision!=='PROVISIONAL'));
});

test('agenda surfaces pinned premises without changing a reviewed claim',async ctx=>{
  const {scientificActions}=await import('../src/director/research-controls.mjs');
  const {observeRunSources,recordMemory,reviewMemory}=await import('../src/director/memory.mjs');
  const {protocolMemoryBasis}=await import('../src/director/protocol.mjs');
  const {createDirector}=await import('../src/director/model.mjs');
  const {addTopic}=await import('../src/director/topics.mjs');
  const dir=await mkdtemp(join(tmpdir(),'tital-revision-agenda-'));
  ctx.after(()=>rm(dir,{recursive:true,force:true}));
  const path=join(dir,'scope.json');
  const state={...createDirector({mode:'FIXTURE',now:1000}),domain:'GENERAL'};
  const spec=config(0,'TREND');
  const topic=addTopic(state,{name:'Double peaks',question:spec.question,conditions:spec.conditions},1100);
  const text='Synthetic response uses a fixed calibration.';
  const {sources}=observeRunSources(topic,{id:'simulated',research:{snapshots:[
    {id:'calibration',url:'https://example.org/fixture',content:text,publishDate:'2025-01-01'}]}},1150);
  const claim=recordMemory(topic,{kind:'claim',text,sourceRefs:sources,verdict:'SUPPORTED'},1200);
  reviewMemory(topic,{actor:'fixture',nodeId:claim.nodeId,decision:'APPROVE',reason:'Synthetic fixture',
    expectedVersion:1},1300);
  const before=structuredClone(topic.scientificMemory);
  const pin=protocolMemoryBasis(topic,claim.nodeId);
  for(const [i,f] of [original,changed].entries()){
    const s=config(i,'TREND');s.memoryBasis=[pin];
    finish(topic,construct(topic,s,fit.map(f)),f);
  }
  assert.deepEqual(topic.scientificMemory,before);
  await withStore(path,(_,save)=>save(state));
  const get=()=>scientificActions(path).research_agenda[1]({topicId:topic.id});
  const a=await get();
  assert.equal(a.responseReviews.length,1);
  const lead=a.responseReviews[0];
  assert.equal(lead.action,'QUARANTINE');
  assert.equal(lead.protocolId,'run-1');
  assert.deepEqual(lead.pinnedVersions,[{nodeId:pin.nodeId,version:1}]);
  assert.deepEqual((await get()).responseReviews,a.responseReviews);
  await withStore(path,async saved=>assert.deepEqual(saved.companies[0].scientificMemory,before));
});

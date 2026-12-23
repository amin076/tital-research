import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm,readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {randomUUID} from 'node:crypto';
import {sha256} from '../evaluation/identity.mjs';
import {createDirector,selectTask} from '../src/director/model.mjs';
import {questionForAttempt} from '../src/director/session.mjs';
import {addTopic} from '../src/director/topics.mjs';
import {withStore} from '../src/director/store.mjs';
import {scientificActions} from '../src/director/research-controls.mjs';
import {synchronizeCorrections,recordOutcome,prepareAutonomy,validateAutonomy,configureAutonomy,planNext} from '../src/director/supervisor.mjs';
import {observeRunSources,rememberRun,recordMemory,reviewMemory,reviseMemory,lookupMemoryWrite,inspectMemoryVersion,recallMemory,
  validateMemory,memoryEligibility} from '../src/director/memory.mjs';
import {exercise} from '../scripts/memory-versions.mjs';

const now=Date.parse('2026-09-02T15:00:00Z');
const actor='Synthetic reviewer';
const opts={actor,reason:'Read exact source and scope'};
const sample='The optical gauge recorded eight pulses.';
function report(id,content=sample,claimId='c-'+id){
  const snapshot={id:'scan-'+id,url:'https://gauge.example.org/log',publishDate:'2026-08-01',content,sha256:sha256(content)};
  return {id,research:{snapshots:[snapshot]},findings:[{claimId,verdict:'SUPPORTED',text:sample,
    citations:[{url:snapshot.url,sha256:snapshot.sha256,excerpt:content}]}]};
}
function setup(){
  const state={...createDirector({now}),domain:'GENERAL'};
  const c=addTopic(state,{name:'Optical gauge',question:'How many pulses were measured?',conditions:'Dry chamber'},now);
  const run=report('start');
  const r=rememberRun(c,run,now).findings[0];
  return {state,c,run,r};
}
const change=(r,overrides={})=>({...opts,nodeId:r.nodeId,expectedVersion:r.version,eventId:'correction',
  text:'Eight pulses were recorded only in the dry chamber.',sourceRefs:r.sourceRefs,dependsOn:[],verdict:'SUPPORTED',...overrides});
const approve=(c,r,extra={})=>reviewMemory(c,{...opts,nodeId:r.nodeId,expectedVersion:r.version,decision:'APPROVE',
  writeReceipt:r.writeReceipt,...extra},now+200);
const get=(c,r)=>c.scientificMemory.nodes.find(n=>n.id===r.nodeId);
const roundTrip=x=>JSON.parse(JSON.stringify(x));

for(const store of ['json','sqlite','firestore']){
  const emulator=/^127\.0\.0\.1:\d+$/.test(process.env.FIRESTORE_EMULATOR_HOST??'')&&process.env.GOOGLE_CLOUD_PROJECT==='demo-tital';
  test(store+' memory correction receipts, exact targets and retries survive independent opens',
    {skip:store==='firestore'&&!emulator,timeout:120000},async t=>{
      const dir=await mkdtemp(join(tmpdir(),'tital-versions-'));
      t.after(()=>rm(dir,{recursive:true,force:true}));
      const result=await exercise(store==='firestore'?'firestore:version-'+randomUUID():join(dir,'state.'+store));
      assert.equal(result.total,23);assert.deepEqual(result.failed,[]);assert.equal(result.passed,23);
    });
}

test('receipt lookup survives loss of acknowledgement and gives no approval to a stale or foreign version',()=>{
  const {c,r}=setup();
  const v2=reviseMemory(c,change(r),now+100);
  const restored=roundTrip(c),before=structuredClone(restored);
  const written=lookupMemoryWrite(restored,r.writeReceipt.eventId);
  assert.deepEqual(written.writeReceipt,r.writeReceipt);
  assert.deepEqual([written.version,written.currentVersion,written.historical,written.eligibleNow],[1,2,true,false]);
  assert.deepEqual(lookupMemoryWrite(restored,'correction').writeReceipt,v2.writeReceipt);
  assert.throws(()=>lookupMemoryWrite(restored,'nonexistent'),/Unknown memory write/u);
  assert.throws(()=>approve(restored,written),/Stale/u);
  for(const wrong of [r.writeReceipt,{...v2.writeReceipt,digest:'0'.repeat(64)},setup().r.writeReceipt])
    assert.throws(()=>approve(restored,v2,{writeReceipt:wrong}),/receipt mismatch/u);
  assert.deepEqual(restored,before);
  approve(restored,v2);
  assert.deepEqual(recallMemory(restored,'pulses').claims.map(x=>x.version),[2]);
  const historical=reviewMemory(restored,{...opts,decision:'REJECT',nodeId:r.nodeId,expectedVersion:r.version,
    writeReceipt:r.writeReceipt,eventId:'review-v1'},now+300);
  assert.equal(historical.reviewedVersion,1);
  assert.equal(historical.historical,true);
  assert.equal(recallMemory(restored,'pulses').claims.length,0);
  assert.throws(()=>approve(restored,v2),/Stale/u);
});

test('an exact old observation remains historical after a correction even with a new run ID',()=>{
  const {c,r}=setup();
  const v2=reviseMemory(c,change(r),now+20);approve(c,v2);
  const replay=report('republished');
  c.lessons.push({runId:replay.id,status:'PENDING',text:'Keep the optical window dry.'});
  const observed=rememberRun(c,replay,now+300);
  assert.equal(observed.findings[0].version,1);assert.equal(observed.findings[0].currentVersion,2);
  assert.equal(observed.findings[0].historical,true);
  assert.equal(get(c,r).versions.length,2);
  assert.equal(get(c,observed.derived[0]).versions[0].dependsOn[0].version,1);
  assert.throws(()=>approve(c,observed.derived[0]),/DEPENDENCY_VERSION_SUPERSEDED/u);
  assert.throws(()=>approve(c,observed.findings[0]),/Stale/u);
  assert.deepEqual(recallMemory(c,'pulses').claims.map(x=>x.text),[change(r).text]);
  const before=structuredClone(c);rememberRun(c,replay,now+400);assert.deepEqual(c,before);
});

test('a new write receipt cannot be substituted for another topic at the same node, event and version',()=>{
  const a=setup(),b=setup();
  assert.equal(a.r.nodeId,b.r.nodeId);
  assert.equal(a.r.writeReceipt.eventId,b.r.writeReceipt.eventId);
  assert.notEqual(a.r.writeReceipt.digest,b.r.writeReceipt.digest);
  assert.throws(()=>approve(a.c,b.r),/receipt mismatch/u);
});

test('ambiguous historical claim IDs are refused atomically while the same-run observation remains exact',()=>{
  const {c}=setup();
  const again=report('second','A corrected calibration log.','c-start');
  c.lessons.push({runId:again.id,text:'Use the new calibration.',status:'PENDING',basedOnClaimIds:['c-start']});
  const observed=rememberRun(c,again,now+2);
  assert.equal(get(c,observed.derived[0]).versions[0].dependsOn[0].version,observed.findings[0].version);
  c.lessons.push({runId:'later',text:'Which calibration?',status:'PENDING',basedOnClaimIds:['c-start']});
  const before=structuredClone(c);
  assert.throws(()=>rememberRun(c,{id:'later',research:{snapshots:[]},findings:[]},now+3),/ambiguous claim/u);
  assert.deepEqual(c,before);
});

test('inspection follows pinned versions through a diamond and preserves historical reviews during explicit repair',()=>{
  const {c,r}=setup();approve(c,r);
  const left=recordMemory(c,{kind:'hypothesis',key:'left',text:'The chamber is dry.',dependsOn:[r.nodeId]},now+300);
  const right=recordMemory(c,{kind:'claim',key:'right',text:'The detector was active.',dependsOn:[r.nodeId],verdict:'SUPPORTED'},now+300);
  approve(c,left);approve(c,right);
  const leaf=recordMemory(c,{kind:'lesson',key:'leaf',text:'Check pulses and humidity.',dependsOn:[left.nodeId,right.nodeId]},now+400);
  approve(c,leaf);
  const original=structuredClone(get(c,r).versions[0]);
  const next=reviseMemory(c,change(r),now+500);
  assert.deepEqual(next.changedFields,['text']);
  const before=structuredClone(c);
  const history=inspectMemoryVersion(c,r),current=inspectMemoryVersion(c,next);
  assert.equal(history.historical,true);assert.equal(history.validityNow.eligible,false);
  assert.equal(history.reviews[0].decision,'APPROVE');
  assert.deepEqual(history.dependents.items.map(i=>i.depth),[1,1,2]);
  assert.equal(current.dependents.total,0);
  assert.equal(current.writes[0].revision.reason,opts.reason);
  assert.deepEqual(current.changes,[{field:'text',before:sample,after:change(r).text}]);
  history.record.text='changed locally';current.writes[0].revision.reason='different';assert.deepEqual(c,before);
  assert.throws(()=>inspectMemoryVersion(c,{...next,compareWith:2}),/earlier/u);
  approve(c,next);
  for(const row of [left,right,leaf])assert.equal(memoryEligibility(c,row.nodeId).eligible,false);
  assert.throws(()=>reviseMemory(c,change(left,{eventId:'stale-parent',expectedVersion:2,sourceRefs:[],dependsOn:[{nodeId:r.nodeId,version:1}]})),/Stale.*dependency/u);
  for(const [row,deps] of [[left,[next]],[right,[next]],[leaf,[left,right]]]){
    const node=get(c,row);
    const update=reviseMemory(c,{...opts,nodeId:row.nodeId,expectedVersion:node.currentVersion,
      eventId:'repair-'+node.key,sourceRefs:[],text:node.versions.at(-1).text,verdict:node.versions.at(-1).verdict,
      dependsOn:deps.map(d=>({nodeId:d.nodeId,version:get(c,d).currentVersion}))});
    assert.equal(memoryEligibility(c,row.nodeId).eligible,false);approve(c,update);
  }
  assert.deepEqual(get(c,r).versions[0],original);
  assert.equal(inspectMemoryVersion(c,r).dependents.total,0);
  assert.equal(inspectMemoryVersion(c,next).dependents.total,3);
  assert.equal(recallMemory(c,'pulses').lessons.length,1);
});

test('restoration checks revised content, decision bindings and proposer identity',()=>{
  const {c,r}=setup();const next=reviseMemory(c,change(r));approve(c,next);
  for(const edit of [m=>m.operations.at(-1).revision.reason='tamper',
    m=>m.operations.at(-1).revision.baseVersion=2,m=>m.operations.at(-1).revision.actor='different',
    m=>m.operations.at(-1).eventId='renamed',m=>m.nodes[0].reviews[0].writeReceipt.digest='altered']){
    const altered=roundTrip(c);edit(altered.scientificMemory);assert.throws(()=>validateMemory(altered),/receipt|revision/u);
  }
  const legacy=setup();const op=legacy.c.scientificMemory.operations[0];delete op.origin;
  assert.deepEqual(lookupMemoryWrite(legacy.c,op.eventId).writeReceipt,legacy.r.writeReceipt);
});

test('retried notices do not create new operator events and an inactive source cannot authorize a revision',async t=>{
  const dir=await mkdtemp(join(tmpdir(),'tital-notice-'));t.after(()=>rm(dir,{recursive:true,force:true}));
  const path=join(dir,'state.sqlite'),{state,c,r}=setup();approve(c,r);
  await withStore(path,async(_,save)=>save(state));
  const actions=scientificActions(path);
  const call=(name,data)=>{
    const [schema,run]=actions['research_'+name];
    return run(schema.parse({topicId:c.id,...data}),{actor});
  };
  const notice={...r.sourceRefs[0],kind:'RETRACTION',reason:'Synthetic duplicate log',eventId:'notice'};
  await call('source_notice',notice);
  const snapshot=()=>withStore(path,async s=>s);
  const before=await snapshot();
  assert.equal((await call('source_notice',notice)).result.notice.replayed,true);
  const view=await call('memory',{lookupWrite:r.writeReceipt.eventId,inspectVersion:{nodeId:r.nodeId}});
  assert.equal(view.write.historical,true);
  assert.equal(view.versionDetail.version,2);
  assert.equal(view.versionDetail.record.status,'NEEDS_REVIEW');
  const {actor:unused,...proposed}=change(r,{expectedVersion:2});
  await assert.rejects(call('memory_revision',proposed),/Inactive revision source/u);
  assert.deepEqual(await snapshot(),before);
});

test('a newer source during a recheck cannot be resolved by a result targeting the previous version',()=>{
  const {state,c,r}=setup();approve(c,r);
  const observe=(i)=>observeRunSources(c,report('changed-'+i,'Updated measurement '+i+'.'),now+1000*i);
  observe(1);synchronizeCorrections(state,c,now+1000);
  const gap=c.gaps.find(g=>g.reviewTargetId===r.nodeId);
  const old={id:'outdated',gapId:gap.id,status:'AWAITING_HUMAN_REVIEW',findings:[],
    selection:{reviewTrigger:structuredClone(gap.reviewTrigger)},learning:{freshEvidence:1}};
  observe(2);synchronizeCorrections(state,c,now+2000);
  recordOutcome(state,c,old,now+3000);
  const queue=c.autonomy.queue[0];
  assert.equal(queue.status,'PENDING');assert.equal(queue.targetVersion,3);
  assert.equal(queue.attempts,1);assert.equal(old.supervision.supersededTarget,true);
  assert.equal(validateAutonomy(c).valid,true);
  prepareAutonomy(state,now+4000);
  assert.equal(c.autonomy.queue[0].status,'PENDING');
});

test('a revised hypothesis waits for explicit review, retains its original assessment and needs a new measurement',()=>{
  const {state,c,r,run}=setup();
  approve(c,r);
  const h={id:'hypothesis',originRunId:run.id,statement:'The trace is constant.',prediction:'Eight pulses.',
    falsifier:'A different pulse count.',question:'Is the trace constant?',status:'UNTESTED',basedOnClaimIds:['c-start'],
    assessments:[{runId:'old-trial',verdict:'SUPPORTED'}]};
  c.hypotheses.push(h);
  const proposal=rememberRun(c,run,now+250).derived[0];
  approve(c,proposal);
  const gap={...structuredClone(c.gaps[0]),id:'test-gap',origin:'HYPOTHESIS',hypothesisId:h.id,question:h.question,
    runIds:['old-trial'],attempts:1,
    measurement:{initial:1,final:8,tolerance:0.01},admission:'APPROVED'};
  h.gapId=gap.id;c.gaps.push(gap);
  c.gaps[0].admission='REJECTED';state.reviewTasks=true;
  configureAutonomy(state,c,{enabled:true},actor,now+300);
  const revision=reviseMemory(c,change(proposal,{text:'The trace is constant when dry.',verdict:'UNTESTED',
    hypothesisSpec:{prediction:'Seven pulses.',falsifier:'A dry reading above seven.',question:'Is the dry trace stable?'},
    sourceRefs:[],dependsOn:[{nodeId:r.nodeId,version:r.version}]}),now+350);
  prepareAutonomy(state,now+400);
  assert.equal(selectTask(state,now+401),null);
  assert.equal(planNext(state,c,now+401).action,'WAIT_DUE_TASK');
  approve(c,revision);
  synchronizeCorrections(state,c,now+600);
  assert.equal(h.statement,'The trace is constant when dry.');
  assert.equal(h.prediction,'Seven pulses.');
  assert.equal(h.assessments[0].verdict,'SUPPORTED');
  assert.equal(h.reassessFrom,1);
  assert.equal(gap.question,'Is the dry trace stable?');
  assert.equal(questionForAttempt(gap,0),'Is the trace constant?');
  assert.equal(questionForAttempt(gap,1),'Is the dry trace stable?');
  assert.equal(gap.measurement,undefined);
  assert.equal(gap.previousPlans[0].measurement.final,8);
  assert.equal(gap.admission,'PENDING');
  gap.admission='APPROVED';
  prepareAutonomy(state,now+700);
  assert.equal(selectTask(state,now+701).gap.id,gap.id);
  assert.equal(gap.previousPlans.length,1);
  const restored=roundTrip(c);const before=structuredClone(restored);
  const retry=rememberRun(restored,run,now+800).derived[0];
  assert.equal(retry.version,1);
  assert.deepEqual(restored,before);
  assert.equal(get(c,revision).versions[0].hypothesisSpec.prediction,'Eight pulses.');
  assert.equal(validateMemory(c).valid,true);
});

test('the same development script and expectation keys retain the failed control and both successful receipts',async()=>{
  const digest=sha256(await readFile(new URL('../scripts/memory-versions.mjs',import.meta.url)));
  const reports=await Promise.all(['control','first','results'].map(async name=>
    JSON.parse(await readFile(new URL('../docs/memory-'+name+'.json',import.meta.url),'utf8'))));
  for(const report of reports){
    assert.equal(report.scriptSHA256,digest);
    assert.deepEqual(report.stores.json,report.stores.sqlite);
    assert.deepEqual(Object.keys(report.stores.json.checks),Object.keys(reports[0].stores.json.checks));
    assert.equal(report.stores.json.total,23);
    assert.equal(report.stores.json.checks.stale_approval_rejected,true);
  }
  assert.equal(reports[0].stores.json.passed,13);
  assert.equal(reports[0].stores.json.failed.length,10);
  for(const report of reports.slice(1))assert.equal(report.stores.json.passed,23);
});

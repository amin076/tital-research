import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createDirector,DAY} from '../src/director/model.mjs';
import {addTopic,recall,reviewLesson} from '../src/director/topics.mjs';
import {limits} from '../src/director/general.mjs';
import {tick,humanReview} from '../src/director/engine.mjs';
import {scienceFixture} from '../src/director/science-fixture.mjs';
import {withStore} from '../src/director/store.mjs';
import {applyLineageReview,memoryEligibility,validateMemory,applySourceNotice} from '../src/director/memory.mjs';
import {configureAutonomy,planNext} from '../src/director/supervisor.mjs';
import {cycle,summary,continueTopic} from '../src/director/session.mjs';
import {webAdapter} from '../src/director/modes.mjs';

const T=Date.parse('2026-12-01T00:00:00Z');
function setup(){
 const s={...createDirector({now:T,limits:{tasksPerTick:1}}),domain:'GENERAL',limits:limits(),scientificControls:{schemaVersion:1,requireReviewedLineage:true}};
 const c=addTopic(s,{name:'Circuit evidence',question:'Does doubling resistance halve current?',conditions:'Fixed terminal voltage and temperature'},T);
 return {s,c};
}
const positiveAudit={...scienceFixture,async invoke(role,args,ctx){
 const result=await scienceFixture.invoke(role,args,ctx);
 if(role==='audit')result.value={consistent:true,independent:true,relevantIds:args[0].evidence.map(e=>e.id),reason:'Synthetic reviewer says independent'};
 return result;
}};
async function step(s,adapter,time=T,save=async()=>{},gapId=s.companies[0].gaps[0].id){
 s.companies[0].gaps.find(g=>g.id===gapId).dueAt=new Date(time).toISOString();
 s.companies[0].active=true;
 await tick(s,adapter,save,{clock:()=>time,onlyGapId:gapId});return s.runs.at(-1);
}
function independent(c){
 const sources=c.provenance.sources;
 return applyLineageReview(c,{sourceIds:sources.map(s=>s.id),expectedVersions:Object.fromEntries(sources.map(s=>[s.id,s.latestVersion])),relation:'INDEPENDENT',actor:'reviewer',reason:'Inspected synthetic source origins',eventId:'lineage-independent'},T);
}
test('a positive synthetic verifier cannot replace a version-bound source-independence review',async()=>{
 const {s,c}=setup();let r=await step(s,positiveAudit);
 assert.equal(r.findings[0].verdict,'INSUFFICIENT');
 assert.ok(r.lineageChecks.every(x=>x.status==='UNKNOWN'));
 assert.throws(()=>humanReview(s,r.id,r.findings[0].claimId,'APPROVE','reviewer','Model said yes',T),/non-supported/);
 independent(c);r=await step(s,positiveAudit,T+DAY);
 assert.equal(r.findings[0].verdict,'SUPPORTED');
 assert.equal(r.sourceLineage.status,'REVIEWED_INDEPENDENT');
 humanReview(s,r.id,r.findings[0].claimId,'APPROVE','reviewer','Read exact source evidence',T+DAY);
 assert.equal(summary(r,c).findings[0].currentValidity.eligible,true);
 assert.equal(r.findings[0].currentValidity,undefined,'Reporting must not rewrite historical findings');
});
test('reviewed distinct studies on one repository are not rejected solely for sharing a hostname',async()=>{
 const {s,c}=setup();
 const paths={'https://example.org/lab':'https://example.org/study-a','https://example.com/repeat':'https://example.org/study-b'};
 const adapter={...positiveAudit,async invoke(role,args,context){
  if(role==='fetch'){
   const original=Object.entries(paths).find(([,url])=>url===args[0].url)[0];
   const result=await positiveAudit.invoke(role,[{...args[0],url:original},...args.slice(1)],context);
   return {...result,value:{...result.value,url:args[0].url}};
  }
  const result=await positiveAudit.invoke(role,args,context);
  if(role==='search')return {...result,value:result.value.map(row=>({...row,url:paths[row.url]}))};
  return result;
 }};
 let r=await step(s,adapter);assert.equal(r.findings[0].verdict,'INSUFFICIENT');
 independent(c);r=await step(s,adapter,T+DAY);
 assert.equal(r.findings[0].verdict,'SUPPORTED');assert.equal(r.sourceLineage.status,'REVIEWED_INDEPENDENT');
});
for(const extension of ['json','sqlite'])test('a changed source with no extractable quote invalidates durable memory before reuse: '+extension,async t=>{
 const dir=await mkdtemp(join(tmpdir(),'tital-scientific-'));t.after(()=>rm(dir,{recursive:true,force:true}));
 const path=join(dir,'state.'+extension);let {s,c}=setup();
 await step(s,positiveAudit);independent(c);
 let approved=await step(s,positiveAudit,T+DAY);
 humanReview(s,approved.id,approved.findings[0].claimId,'APPROVE','reviewer','Checked original sources',T+DAY);
 reviewLesson(s,c.id,approved.id,'APPROVE','reviewer','Derived from reviewed measurement',T+DAY);
 assert.equal(recall(c,'voltage current').claims.length,1);
 assert.ok(recall(c,'voltage').lessons.length>0);
 configureAutonomy(s,c,{enabled:true},'reviewer',T+DAY);
 await withStore(path,async(_,save)=>save(s));
 const seen=[];
 const noQuote={...positiveAudit,async invoke(role,args,context){
  if(role==='extract'){seen.push(structuredClone(context.memory));return {tokens:0,value:[]};}
  const result=await positiveAudit.invoke(role,args,context);
  if(role==='fetch'&&args[0].url==='https://example.org/lab')result.value={...result.value,content:'Correction: the voltage instrument used a different calibration. Original inference requires review.'};
  return result;
 }};
 await withStore(path,async(state,save)=>{s=state;c=s.companies[0];await step(s,noQuote,T+2*DAY,save);});
 await withStore(path,async state=>{
  c=state.companies[0];const latest=state.runs.at(-1),history=state.runs.find(r=>r.id===approved.id);
  assert.equal(latest.status,'NO_EVIDENCE');
  assert.ok(latest.fetchedSnapshots.some(d=>d.content.startsWith('Correction:')));
  assert.ok(c.provenance.sources.some(source=>source.latestVersion===2));
  assert.equal(recall(c,'voltage current').claims.length,0);
  assert.equal(recall(c,'voltage').lessons.length,0);
  assert.ok(seen.every(m=>m.claims.length===0&&m.lessons.length===0));
  assert.equal(history.findings[0].humanStatus,'APPROVED','Keep the historical operator decision');
  const validity=summary(history,c).findings[0].currentValidity;
  assert.equal(validity.eligible,false);assert.ok(validity.reasons.some(r=>r.includes('SUPERSEDED')));
  assert.ok(c.autonomy.queue.some(q=>q.targetId===history.findings[0].memoryNodeId&&q.status==='PENDING'));
  assert.equal(validateMemory(c).valid,true);
 });
});
test('the real local profile persists source references without invoking a model',async t=>{
 const dir=await mkdtemp(join(tmpdir(),'tital-local-memory-'));t.after(()=>rm(dir,{recursive:true,force:true}));
 const path=join(dir,'state.json'),adapter=webAdapter('free',{});let modelCalls=0;
 adapter.invoke=async(role,args,ctx)=>{
  if(!['search','fetch'].includes(role)){modelCalls++;throw Error('Model disabled');}
  return scienceFixture.invoke(role,args,ctx);
 };
 const {reports:[r]}=await cycle(path,{question:'How does current change at fixed voltage?',profile:'free',cycles:1},adapter);
 assert.equal(modelCalls,0);assert.equal(r.model,'local-extractive');
 assert.ok(r.findings.length>0&&r.findings.every(f=>f.verdict==='INSUFFICIENT'&&!f.currentValidity.eligible));
 assert.ok(r.findings.every(f=>f.memoryNodeId&&f.citations.every(c=>c.sourceRef.version===1)));
 await withStore(path,async state=>{assert.equal(validateMemory(state.companies[0]).valid,true);assert.equal(recall(state.companies[0],'current').claims.length,0);});
});
test('a paused persisted manager cannot issue a provider call through continuation',async t=>{
 const dir=await mkdtemp(join(tmpdir(),'tital-paused-manager-'));t.after(()=>rm(dir,{recursive:true,force:true}));
 const path=join(dir,'state.sqlite'),{s,c}=setup();
 configureAutonomy(s,c,{enabled:true,paused:true},'reviewer',T);
 await withStore(path,async(_,save)=>save(s));let calls=0;
 const adapter={...scienceFixture,invoke:async()=>{calls++;throw Error('Unexpected call');}};
 const result=await continueTopic(path,{topicId:c.id,cycles:20,profile:'free'},adapter);
 assert.equal(result.next.action,'PAUSED');assert.equal(result.reports.length,0);assert.equal(calls,0);
});
test('legacy approval without source versions cannot enter the first planning call',async()=>{
 const {s,c}=setup();
 c.knowledge.push({text:'Current is proportional to resistance.',status:'PROVISIONAL',observations:[{runId:'old-run',humanStatus:'APPROVED',verdict:'SUPPORTED'}]});
 c.lessons.push({text:'Reuse an unchecked old current rule.',runId:'old-run',status:'APPROVED'});
 let observed;
 const adapter={...scienceFixture,async invoke(role,args,context){if(role==='plan')observed=structuredClone(context.memory);return scienceFixture.invoke(role,args,context);}};
 await step(s,adapter);
 assert.deepEqual(observed.claims,[]);assert.deepEqual(observed.lessons,[]);
 assert.ok(observed.avoid.some(row=>row.reasons.includes('LEGACY_DEPENDENCIES_REQUIRE_REVIEW')));
 assert.ok(c.scientificMemory.migration.legacyNodes>=2);
 assert.equal(c.knowledge[0].memoryReviewRequired,true);
});
test('current source notice, memory validity and a bounded corrective queue survive restart together',async t=>{
 const dir=await mkdtemp(join(tmpdir(),'tital-correction-state-'));t.after(()=>rm(dir,{recursive:true,force:true}));
 const path=join(dir,'state.sqlite'),{s,c}=setup();await step(s,positiveAudit);independent(c);
 const r=await step(s,positiveAudit,T+DAY);humanReview(s,r.id,r.findings[0].claimId,'APPROVE','reviewer','Checked source',T+DAY);
 configureAutonomy(s,c,{enabled:true,maxCorrectionTasks:1},'reviewer',T+DAY);
 const source=c.provenance.sources[0];
 applySourceNotice(c,{sourceId:source.id,version:source.latestVersion,kind:'RETRACTION',actor:'reviewer',reason:'Synthetic retraction receipt',eventId:'notice-retracted'},T+DAY);
 const before=planNext(s,c,T+DAY);assert.equal(before.action,'RECHECK_MEMORY');
 await withStore(path,async(_,save)=>save(s));
 await withStore(path,async state=>{
  const c=state.companies[0],next=planNext(state,c,T+DAY);
  assert.equal(next.targetId,before.targetId);assert.equal(next.conditions,'Fixed terminal voltage and temperature');
  assert.equal(c.autonomy.queue.length,1);
  assert.equal(memoryEligibility(c,r.findings[0].memoryNodeId,r.findings[0].memoryVersion).eligible,false);
  assert.equal(r.findings[0].verdict,'SUPPORTED','A retraction alone is not evidence of the opposite claim');
 });
});

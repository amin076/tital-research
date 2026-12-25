import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {createDirector,validateState} from '../src/director/model.mjs';
import {addTopic} from '../src/director/topics.mjs';
import {limits} from '../src/director/general.mjs';
import {tick} from '../src/director/engine.mjs';
import {scienceFixture} from '../src/director/science-fixture.mjs';
import {scientificActions} from '../src/director/research-controls.mjs';
import {withStore} from '../src/director/store.mjs';

function setup(){
 const state={...createDirector(),domain:'GENERAL',limits:limits(),scientificControls:{schemaVersion:1,requireReviewedLineage:true}};
 const topic=addTopic(state,{name:'Settings validation',question:'Which sensor evidence is independently replicated?',conditions:'Fixed measurement conditions'});
 return {state,topic};
}
const malformed=[null,{},[],false,{schemaVersion:2,requireReviewedLineage:true},{schemaVersion:1,requireReviewedLineage:'false'},
 {schemaVersion:1,requireReviewedLineage:0},{schemaVersion:1},{schemaVersion:1,requireReviewedLineage:true,override:true}];

test('malformed restored scientific authority cannot silently weaken source review',async()=>{
 for(const controls of malformed){
  const {state}=setup();state.scientificControls=controls;
  const before=JSON.stringify(state);let calls=0,saves=0;
  const adapter={...scienceFixture,async invoke(){calls++;throw Error('Provider must not be reached');}};
  assert.throws(()=>validateState(state),/Invalid scientific controls/);
  await assert.rejects(tick(state,adapter,async()=>{saves++;}),/Invalid scientific controls/);
  assert.equal(calls,0);assert.equal(saves,0);assert.equal(JSON.stringify(state),before);
 }
});

test('scientific API controls reject invalid restored settings before reads or writes in both stores',async t=>{
 const directory=await mkdtemp('/tmp/tital-settings-');t.after(()=>rm(directory,{recursive:true,force:true}));
 for(const extension of ['json','sqlite']){
  const path=directory+'/research.'+extension,{state,topic}=setup();
  state.scientificControls={schemaVersion:1};
  await withStore(path,async(_,save)=>save(state));
  const actions=scientificActions(path);
  await assert.rejects(actions.research_memory[1]({topicId:topic.id,includeHistory:false}),/Invalid scientific controls/);
  await assert.rejects(actions.research_autonomy[1]({topicId:topic.id,enabled:true},{actor:'operator'}),/Invalid scientific controls/);
  await withStore(path,async restored=>{
   assert.deepEqual(restored.scientificControls,{schemaVersion:1});
   assert.equal(restored.companies[0].autonomy,undefined);
  });
 }
});

test('explicit boolean settings and legacy absence remain compatible',()=>{
 const {state}=setup();assert.equal(validateState(state),state);
 state.scientificControls.requireReviewedLineage=false;assert.equal(validateState(state),state);
 delete state.scientificControls;assert.equal(validateState(state),state);
});

for(const extension of ['json','sqlite'])test('strict scoped duplicate comparison survives restart in '+extension,async t=>{
 const {observeRunSources,recordMemory,recallMemory}=await import('../src/director/memory.mjs');
 const directory=await mkdtemp('/tmp/tital-attribution-');
 t.after(()=>rm(directory,{recursive:true,force:true}));
 const path=directory+'/state.'+extension,{state,topic}=setup();
 const snapshots=['Reported value 17.','Reported value 17.','Reported value 18.'].map((content,i)=>({
   id:'note'+i,url:'https://s'+i+'.example/data',publishDate:'2025-01-01',content}));
 const [a,b,d]=observeRunSources(topic,{id:'observations',research:{snapshots}}).sources;
 const claim=(text,sourceRefs)=>recordMemory(topic,{kind:'claim',text,sourceRefs,verdict:'SUPPORTED'});
 const pair=claim('Two copies reported 17.',[a,b]),single=claim('Third reported 18.',[d]);
 const unknown=claim('Unreviewed different reports.',[a,d]);
 await withStore(path,(_,save)=>save(state));
 const [schema,run]=scientificActions(path).research_memory_review;
 const review=(r,scope)=>run(schema.parse({topicId:topic.id,nodeId:r.nodeId,expectedVersion:r.version,
    decision:'APPROVE',reviewScope:scope,reason:'Checked reported values',eventId:'review-'+r.nodeId}),{actor:'operator'});
 await assert.rejects(review(pair),/independent/);
 await assert.rejects(review(unknown,'SOURCE_PROVENANCE'),/explicitly reviewed/);
 for(const item of [pair,single])await review(item,'SOURCE_PROVENANCE');
 const lesson=await withStore(path,async(s,save)=>{
   const r=recordMemory(s.companies[0],{kind:'lesson',text:'Compare reported values.',dependsOn:[pair.nodeId,single.nodeId]});
   await save(s);return r;
 });
 await assert.rejects(review(lesson),/SOURCE_PROVENANCE/);
 await review(lesson,'SOURCE_PROVENANCE');
 await withStore(path,async s=>{
   const result=recallMemory(s.companies[0],'reported');
   assert.equal(result.claims.length,2);
   assert.equal(result.lessons.length,1);
   for(const row of [...result.claims,...result.lessons]){
     assert.equal(row.effectiveReviewScope,'SOURCE_PROVENANCE');
     assert.equal(row.sufficientIndependentEvidence,false);
   }
 });
});

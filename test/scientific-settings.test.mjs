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

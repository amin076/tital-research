import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID,randomBytes} from 'node:crypto';
import {contracts,validated} from '../src/director/contracts.mjs';
import {generalAdapter,limits} from '../src/director/general.mjs';
import {createDirector} from '../src/director/model.mjs';
import {addTopic} from '../src/director/topics.mjs';
import {tick,status,humanReview} from '../src/director/engine.mjs';
import {withStore} from '../src/director/store.mjs';
import {scienceFixture} from '../src/director/science-fixture.mjs';

test('ADK role uses Vertex ADC, bounded JSON, scoped credentials and real runner usage',async t=>{
 const env={TITAL_MODEL_BACKEND:'vertex',GOOGLE_CLOUD_PROJECT:'demo-tital',GOOGLE_CLOUD_LOCATION:'australia-southeast1',
  GEMINI_API_KEY:'ignored',TITAL_GEMINI_MODEL:'gemini-test',PARALLEL_API_KEY:'unrelated'};
 const adapter=generalAdapter(env,{getAccessToken:async()=>'mock'});
 let calls=0;
 t.mock.method(globalThis,'fetch',async(url,opt)=>{
  calls++;
  assert.equal(url,'https://australia-southeast1-aiplatform.googleapis.com/v1/projects/demo-tital/locations/australia-southeast1/publishers/google/models/gemini-test:generateContent');
  assert.equal(opt.headers.Authorization,'Bearer mock');
  assert.equal(opt.headers['x-goog-api-key'],undefined);
  const body=JSON.parse(opt.body);
  assert.equal(body.generationConfig.maxOutputTokens,900);
  assert.match(body.systemInstruction.parts[0].text,/primary,challenge/);
  return Response.json({candidates:[{content:{role:'model',parts:[{text:'{"primary":"p","challenge":"c"}'}]}}],usageMetadata:{totalTokenCount:21,promptTokenCount:10}});
 });
 const r=await adapter.invoke('plan',[],{},900);
 assert.equal(r.tokens,21);assert.equal(r.input,10);assert.equal(calls,1);
 assert.equal(validated('plan',r.value).challenge,'c');
});
test('Zod rejects malformed data and undeclared authority on every boundary',()=>{
 assert.equal(Object.keys(contracts).length,12);
 for(const k of Object.keys(contracts))assert.throws(()=>validated(k,{status:'APPROVED'}));
 assert.throws(()=>validated('design',{sameConditions:'true',distinct:true,test:'t',limitations:'none'}));
 assert.throws(()=>validated('plan',{primary:'p',challenge:'q',budget:300}));
});
test('bad model shape fails closed, but accounting is preserved',async()=>{
 const s=make();await tick(s,{...scienceFixture,invoke:async()=>({tokens:42,value:{primary:true}})},async()=>{});
 assert.equal(s.runs[0].status,'FAILED');assert.equal(s.runs[0].tokens,42);assert.equal(s.runs[0].meter[0].invalid,true);
 assert.equal(s.companies[0].knowledge.length,0);
});
function make(){
 const s={...createDirector({limits:{tasksPerTick:1}}),domain:'GENERAL',limits:limits()};
 addTopic(s,{name:'Circuit',question:'What happens to current?',conditions:'Fixed voltage'});
 return s;
}
const emulate=/^(127\.0\.0\.1|localhost):\d+$/.test(process.env.FIRESTORE_EMULATOR_HOST??'')&&process.env.GOOGLE_CLOUD_PROJECT==='demo-tital';
test('Firestore resumes, fences competing writers, persists large runs and review', {skip:!emulate},async()=>{
 const path='firestore:'+randomUUID();
 const data=randomBytes(950000).toString('base64');
 let id,claim;
 await withStore(path,async(s,save)=>{
  assert.equal(s,null);
  const state=make();await save(state);
  await assert.rejects(withStore(path,async()=>assert.fail('duplicate writer')),/busy/);
  await tick(state,scienceFixture,save);
  const r=state.runs[0];id=r.id;claim=r.findings[0].claimId;
  r.large=data;await save(state);
 });
 await withStore(path,async s=>{assert.equal(status(s).pendingHumanClaims,1);assert.equal(status(s).runs,1);});
 await withStore(path,async(s,save)=>{
  assert.equal(s.runs[0].large,data);delete s.runs[0].large;
  humanReview(s,id,claim,'REJECT','Reviewer','Check voltage');await save(s);
 },id);
 await withStore(path,async s=>{assert.equal(status(s).pendingHumanClaims,0);assert.equal(s.runs[0].status,'REVIEWED');},id);
});
test('Firestore keeps paid reservations after interruption and delays retries',{skip:!emulate},async()=>{
 const path='firestore:'+randomUUID();
 await assert.rejects(withStore(path,async(_,save)=>{
  await tick(make(),scienceFixture,async s=>{await save(s);if(s.runs[0]?.calls===1)throw Error('worker stopped');});
 }),/checkpoint/);
 await withStore(path,async(s,save)=>{
  assert.equal(Object.values(s.usage)[0].calls,1);
  assert.equal((await tick(s,scienceFixture,save)).runs.length,0);
  assert.equal(s.runs[0].status,'INTERRUPTED');
 });
});
test('production storage cannot quietly fall back to a local file',async t=>{
 const before=process.env.TITAL_PRODUCTION;
 process.env.TITAL_PRODUCTION='1';
 try{await assert.rejects(withStore('unexpected.sqlite',()=>assert.fail()),/requires firestore/);}
 finally{if(before===undefined)delete process.env.TITAL_PRODUCTION;else process.env.TITAL_PRODUCTION=before;}
});

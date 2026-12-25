import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createDirector} from '../src/director/model.mjs';
import {addTopic} from '../src/director/topics.mjs';
import {limits} from '../src/director/general.mjs';
import {configureAutonomy} from '../src/director/supervisor.mjs';
import {cycle} from '../src/director/session.mjs';
import {withStore} from '../src/director/store.mjs';
import {api} from '../src/director/web-api.mjs';
import {scienceFixture} from '../src/director/science-fixture.mjs';

for(const extension of ['json','sqlite'])test('persisted topic pause blocks session and API research in manual mode: '+extension,async t=>{
 const directory=await mkdtemp(join(tmpdir(),'tital-pause-authority-')),path=join(directory,'state.'+extension);
 let server,url,adapterCalls=0;
 const question='Does current halve when resistance doubles?',conditions='Fixed terminal voltage and temperature';
 const input={question,conditions,cycles:1};
 const state={...createDirector({mode:'FIXTURE',limits:{tasksPerTick:1}}),domain:'GENERAL',limits:limits(),reviewTasks:false,webSession:true,
  scientificControls:{schemaVersion:1,requireReviewedLineage:true}};
 const topic=addTopic(state,{name:'Pause authority',question,conditions});
 configureAutonomy(state,topic,{enabled:false,paused:true},'test-operator');
 await withStore(path,async(_,save)=>save(state));
 const adapter={...scienceFixture,async invoke(...args){adapterCalls++;return scienceFixture.invoke(...args);}};
 const stop=async()=>{if(server){server.closeAllConnections();await new Promise(resolve=>server.close(resolve));server=null;}};
 const start=async()=>{
  server=api({path,adapter,authenticate:async token=>token==='owner'?{uid:'test-owner',key:'test-key',admin:true}:null,grants:{}});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));url='http://127.0.0.1:'+server.address().port;
 };
 t.after(async()=>{await stop();await rm(directory,{recursive:true,force:true});});
 const originalFetch=globalThis.fetch;
 t.mock.method(globalThis,'fetch',(resource,options)=>{
  const target=new URL(resource instanceof Request?resource.url:String(resource));
  assert.equal(target.hostname,'127.0.0.1','Only the local test API is allowed');
  return originalFetch(resource,options);
 });
 const post=async(action,body)=>{
  const response=await fetch(url+'/api/'+action,{method:'POST',headers:{Authorization:'Bearer owner','Content-Type':'application/json'},body:JSON.stringify(body)});
  const result=await response.json();assert.equal(response.status,200,JSON.stringify(result));return result;
 };
 const direct=await cycle(path,input,adapter);
 assert.deepEqual(direct.reports,[]);assert.equal(adapterCalls,0);
 await start();assert.deepEqual((await post('research',input)).reports,[]);assert.equal(adapterCalls,0);
 await stop();await start();
 assert.deepEqual((await post('research',input)).reports,[]);assert.equal(adapterCalls,0);
 await withStore(path,async restored=>{
  assert.equal(restored.companies[0].autonomy.enabled,false);assert.equal(restored.companies[0].autonomy.paused,true);
  assert.equal(restored.companies[0].active,false);assert.equal(restored.runs.length,0);
 });
 // Manual research remains available after an explicit unpause, without
 // requiring the operator to enable automatic scheduling.
 await post('autonomy',{topicId:topic.id,enabled:false,paused:false});
 const resumed=await post('research',input);
 assert.equal(resumed.reports.length,1);assert.ok(adapterCalls>0);
 const beforePause=adapterCalls;
 await post('autonomy',{topicId:topic.id,enabled:true,paused:true});
 assert.deepEqual((await post('research',input)).reports,[]);assert.equal(adapterCalls,beforePause);
 const continued=await post('continue',{topicId:topic.id,profile:'free',cycles:20});
 assert.equal(continued.next.action,'PAUSED');assert.deepEqual(continued.reports,[]);assert.equal(adapterCalls,beforePause);
});

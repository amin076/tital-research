import test from 'node:test';
import assert from 'node:assert/strict';
import {runCloud,encode,decode,connect} from '../src/director/firestore.mjs';
const key='k'.repeat(32);
function memory(){
  let snapshot=null;
  return {load:async()=>structuredClone(snapshot),
    archive:async r=>({name:r.id,generation:'1'}),
    commit:async(state,version,records)=>{
      if((snapshot?.version??null)!==version)throw Error('stale');
      snapshot=structuredClone({state,version:(version??0)+1,records});
    }};
}
test('cloud never silently resets or accepts live state',async()=>{
  const store=memory();
  await assert.rejects(runCloud(store),/missing/);
  await runCloud(store,'init');
  const {state,version}=await store.load();
  await store.commit({...state,mode:'LIVE'},version,[]);
  await assert.rejects(runCloud(store),/Unexpected/);
});
test('concurrent cycles publish only a single memory revision',async()=>{
  const store=memory();
  await runCloud(store,'init');
  const results=await Promise.allSettled([runCloud(store),runCloud(store)]);
  assert.equal(results.filter(x=>x.status==='fulfilled').length,1);
  assert.equal((await runCloud(store,'smoke')).total,1);
  assert.equal((await runCloud(store,'init')).total,1);
  const {records,state}=await store.load();
  assert.equal(records[0].archive.name,records[0].id);
  assert.equal(state.companies[0].hypotheses.length,1);
});
test('integrity failure and failed archive stop progress',async()=>{
  assert.throws(()=>decode(encode({x:1},key),key+'x'),/Integrity/);
  const store=memory();
  await runCloud(store,'init');
  store.archive=async()=>{throw Error('offline')};
  await assert.rejects(runCloud(store),/offline/);
  assert.equal((await store.load()).state.total,0);
});
test('Firestore REST precondition and encrypted transport for API calls',async()=>{
  const id='tital-research-234612f6c9';
  const calls=[];
  const store=await connect({PROJECT_ID:id,DATABASE:'research-memory',DOC_BUCKET:id+'-documents-v2',INTEGRITY_KEY:key},async(url,opts)=>{
    if(url.startsWith('http:'))return Response.json({access_token:'test'});
    calls.push({url,...opts});
    return Response.json({fields:encode({x:1},key),updateTime:'v1'});
  });
  const row=await store.load();
  await store.commit(row.state,row.version,[{id:'example'}]);
  const {writes}=JSON.parse(calls[1].body);
  assert.deepEqual(writes[0].currentDocument,{updateTime:'v1'});
  assert.deepEqual(writes[1].currentDocument,{exists:false});
  assert.ok(calls[1].url.endsWith('/documents:commit'));
});

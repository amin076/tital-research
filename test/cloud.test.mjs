import test from 'node:test';
import assert from 'node:assert/strict';
import {cycle,storage} from '../src/director/cloud.mjs';
function fake(){
  let data;
  return {load:async()=>{if(!data)throw Error('missing');return data;},
    save:async(bytes,gen)=>{
      if(gen!==(data?.generation??'0'))throw Error('stale');
      data={generation:String(Number(gen)+1),bytes};
    }};
}
test('cloud round trip, pause and resume with fresh temporary disk',async()=>{
  const store=fake();
  await assert.rejects(cycle(store),/missing/);
  await cycle(store,'init');
  await assert.rejects(cycle(store,'init'),/stale/);
  assert.equal((await cycle(store)).total,1);
  await cycle(store,'pause');
  assert.equal((await cycle(store)).reason,'PAUSED');
  await cycle(store,'resume');
  assert.equal((await cycle(store)).total,2);
  const old=await store.load();
  assert.equal((await cycle(store,'status')).pending,4);
  assert.equal(await store.load(),old);
});
test('overlapping jobs commit only one history',async()=>{
  const store=fake();
  await cycle(store,'init');
  const result=await Promise.allSettled([cycle(store),cycle(store)]);
  assert.equal(result.filter(x=>x.status==='fulfilled').length,1);
  assert.equal((await cycle(store,'status')).total,1);
});
test('cloud request uses generation preconditions and fails closed on conflicts',async()=>{
  const urls=[];
  const store=storage('test-bucket',async url=>{
    urls.push(url);
    if(url.startsWith('http:'))return Response.json({access_token:'fake'});
    if(url.includes('/upload/'))return new Response(null,{status:412});
    if(url.includes('alt=media'))return new Response('abc');
    return Response.json({generation:'9123456789123456789',size:'3'});
  });
  const old=await store.load();
  await assert.rejects(store.save(old.bytes,old.generation),/412/);
  assert.ok(urls.filter(x=>x.includes('ifGenerationMatch=9123456789123456789')).length===2);
});

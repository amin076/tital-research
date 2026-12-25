import test from 'node:test';
import assert from 'node:assert/strict';
import {emulateMemoryCheck,requireTarget} from '../scripts/verify-cloud-memory.mjs';
import {withStore} from '../src/director/store.mjs';
import {scienceCycle} from '../src/director/science-cycle.mjs';
const emulator=process.env.GOOGLE_CLOUD_PROJECT==='demo-tital'&&/^127\.0\.0\.1:\d+$/.test(process.env.FIRESTORE_EMULATOR_HOST??'');
const auth=token=>({getAccessToken:async()=>token});
test('operator storage check refuses ambiguous, emulator or production runtime configuration',()=>{
 const target={GOOGLE_CLOUD_PROJECT:'tital-research-234612f6c9',DATABASE:'research-memory'};
 requireTarget(target);
 for(const patch of [{GOOGLE_CLOUD_PROJECT:'other'},{PROJECT_ID:'other'},{DATABASE:'(default)'},
    {TITAL_PRODUCTION:'1'},{FIRESTORE_EMULATOR_HOST:'127.0.0.1:9000'},{STORAGE_EMULATOR_HOST:'localhost'}])
   assert.throws(()=>requireTarget({...target,...patch}),/target/);
});
function archiveFixture(onRead=async()=>{}){
 const saved=new Map();let reads=0;
 const transport=async(url,opts)=>{
  const u=new URL(url);
  assert.equal(u.hostname,'storage.googleapis.com');
  assert.equal(opts.redirect,'error');
  if(opts.method==='POST'){
   assert.equal(opts.headers.Authorization,'Bearer fixture-writer');
   assert.equal(u.searchParams.get('ifGenerationMatch'),'0');
   const name=u.searchParams.get('name');
   assert.match(name,/^science-lab\/science-lab-[a-f0-9-]{36}\//);
   assert.ok(!saved.has(name));
   const generation=String(saved.size+1);
   saved.set(name,{generation,bytes:Buffer.from(opts.body)});
   return Response.json({name,generation,size:String(opts.body.length)});
  }
  assert.equal(opts.method,'GET');reads++;
  assert.equal(opts.headers.Authorization,'Bearer fixture-reader');
  const name=decodeURIComponent(u.pathname.split('/o/')[1]);
  const row=saved.get(name);
  for(const k of ['ifGenerationMatch','generation'])assert.equal(u.searchParams.get(k),row.generation);
  await onRead('firestore:'+name.split('/')[1]);
  return new Response(row.bytes,{headers:{'x-goog-generation':row.generation}});
 };
 return {run:()=>emulateMemoryCheck(auth('fixture-writer'),auth('fixture-reader'),transport),
   counts:()=>({writes:saved.size,reads})};
}
test('only disposable SQLite continues after a generation-exact restore',{skip:!emulator},async()=>{
 const fixture=archiveFixture();
 const report=await fixture.run();
 assert.equal(report.live,false);assert.equal(report.releaseAuthorized,false);
 assert.equal(report.corrections,2);assert.ok(report.restored&&report.paused);
 assert.equal(report.runs,1);assert.equal(report.readings,1);
 assert.deepEqual(fixture.counts(),{writes:4,reads:1});
 const status=await scienceCycle('firestore:'+report.workspace,'status');
 assert.equal(status.paused,true);
 assert.equal(status.runs,1);
 assert.equal(status.attempts,1);
 assert.equal(status.receipt.generation,report.generation);
});

test('matching run IDs cannot hide a change to the completed Firestore run',{skip:!emulator},async()=>{
 const fixture=archiveFixture(async path=>{
   await withStore(path,async(state,save,readRun)=>{
     const run=await readRun(state.scienceLab.runIds[0]);
     state.runs.push({...run,reviewNote:'changed after upload'});
     await save(state);
   });
 });
 await assert.rejects(fixture.run(),/Recovered history/);
 assert.deepEqual(fixture.counts(),{writes:4,reads:1});
});

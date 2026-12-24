import test from 'node:test';
import assert from 'node:assert/strict';
import {emulateMemoryCheck,requireTarget} from '../scripts/verify-cloud-memory.mjs';
const emulator=process.env.GOOGLE_CLOUD_PROJECT==='demo-tital'&&/^127\.0\.0\.1:\d+$/.test(process.env.FIRESTORE_EMULATOR_HOST??'');
const auth=token=>({getAccessToken:async()=>token});
test('operator storage check refuses ambiguous, emulator or production runtime configuration',()=>{
 const target={GOOGLE_CLOUD_PROJECT:'tital-research-234612f6c9',DATABASE:'research-memory'};
 requireTarget(target);
 for(const patch of [{GOOGLE_CLOUD_PROJECT:'other'},{PROJECT_ID:'other'},{DATABASE:'(default)'},
    {TITAL_PRODUCTION:'1'},{FIRESTORE_EMULATOR_HOST:'127.0.0.1:9000'},{STORAGE_EMULATOR_HOST:'localhost'}])
   assert.throws(()=>requireTarget({...target,...patch}),/target/);
});
test('storage check restores the pending correction once with a separate reader and paused state',{skip:!emulator},async()=>{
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
  const row=saved.get(decodeURIComponent(u.pathname.split('/o/')[1]));
  for(const k of ['ifGenerationMatch','generation'])assert.equal(u.searchParams.get(k),row.generation);
  return new Response(row.bytes,{headers:{'x-goog-generation':row.generation}});
 };
 const report=await emulateMemoryCheck(auth('fixture-writer'),auth('fixture-reader'),transport);
 assert.equal(report.live,false);assert.equal(report.releaseAuthorized,false);
 assert.equal(report.corrections,2);assert.ok(report.restored&&report.paused);
 assert.equal(report.runs,1);assert.equal(report.readings,1);
 assert.equal(saved.size,4);assert.equal(reads,1);
});

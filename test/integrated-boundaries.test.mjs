import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID,createHash} from 'node:crypto';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {generalAdapter} from '../src/director/general.mjs';
import {scienceCycle,restoreScienceSnapshot,verifyScienceSnapshot} from '../src/director/science-cycle.mjs';
import {scienceFixture} from '../src/director/science-fixture.mjs';
import {tick} from '../src/director/engine.mjs';
import {withStore} from '../src/director/store.mjs';
import {campaign} from '../src/director/campaign.mjs';
const emulator=process.env.GOOGLE_CLOUD_PROJECT==='demo-tital'&&/^127\.0\.0\.1:\d+$/.test(process.env.FIRESTORE_EMULATOR_HOST??'');
const bucket='synthetic-store', workspace='science-lab-'+randomUUID();
const auth=label=>({getAccessToken:async()=>label});
const sha=b=>createHash('sha256').update(b).digest('hex');
const response=(data,generation)=>new Response(data,{headers:{'x-goog-generation':generation}});

test('archive recovery rejects different workspaces, generations, oversized and changed payloads',async()=>{
  const {downloadScienceArchive}=await import('../src/director/research-store.mjs');
  const bytes=Buffer.from('synthetic');
  const receipt={sha:sha(bytes),size:bytes.length,name:'science-lab/'+workspace+'/'+randomUUID()+'-'+sha(bytes)+'.json.gz',generation:'42'};
  let calls=0;
  const read=(r,data,g='42')=>downloadScienceArchive(bucket,workspace,r,auth('reader'),async()=>{calls++;return response(data,g)});
  for(const patch of [{generation:'0'},{sha:'invalid'},{size:50000000},{name:receipt.name.replace(workspace,'another')}])
    await assert.rejects(read({...receipt,...patch},bytes),/receipt/);
  assert.equal(calls,0);
  await assert.rejects(read(receipt,bytes,'43'),/generation/);
  await assert.rejects(read(receipt,Buffer.alloc(20)),/Oversized/);
  await assert.rejects(read(receipt,Buffer.alloc(bytes.length)),/integrity/);
  assert.deepEqual(await read(receipt,bytes),bytes);
});

test('Firestore emulator to synthetic Vertex planning to immutable Storage to local recovery',{skip:!emulator},async t=>{
  const {scienceUpload,downloadScienceArchive}=await import('../src/director/research-store.mjs');
  const dir=await mkdtemp(join(tmpdir(),'tital-integrated-'));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  const path='firestore:'+workspace,store=new Map();
  let calls=0,drop=false,now=Date.parse('2026-05-01T00:00:00Z');
  const clock=()=>++now;
  const env={GOOGLE_CLOUD_PROJECT:'demo-tital',GOOGLE_CLOUD_LOCATION:'australia-southeast1',
    TITAL_MODEL_BACKEND:'vertex',TITAL_GEMINI_MODEL:'gemini-test',PARALLEL_API_KEY:'synthetic'};
  const adapter=generalAdapter(env,auth('plan-only'));
  t.mock.method(globalThis,'fetch',async(url,o)=>{
    assert.equal(url,'https://australia-southeast1-aiplatform.googleapis.com/v1/projects/demo-tital/locations/australia-southeast1/publishers/google/models/gemini-test:generateContent');
    assert.equal(o.headers.Authorization,'Bearer plan-only');
    calls++;
    const {value}=await scienceFixture.invoke('plan',[]);
    return Response.json({candidates:[{content:{role:'model',parts:[{text:JSON.stringify(value)}]}}],
      usageMetadata:{totalTokenCount:21,promptTokenCount:10}});
  });
  const upload=scienceUpload(bucket,auth('create-only'),async(url,o)=>{
    const q=new URL(url).searchParams,name=q.get('name');
    assert.equal(q.get('ifGenerationMatch'),'0');assert.equal(o.headers.Authorization,'Bearer create-only');
    assert.ok(!store.has(name));
    const generation=String(store.size+1);
    store.set(name,{generation,bytes:Buffer.from(o.body)});
    if(drop)throw Error('Synthetic lost acknowledgement');
    return Response.json({name,size:String(o.body.length),generation});
  });
  await scienceCycle(path,'init',{clock,upload});
  await withStore(path,async(state,save)=>{
    const combined={...scienceFixture,invoke:(role,...args)=>role==='plan'?
      adapter.invoke(role,...args):scienceFixture.invoke(role,...args)};
    async function persist(){
      state.scienceLab.runIds=state.runs.map(r=>r.id);
      state.scienceLab.pending=true;
      await save(state);
    }
    await tick(state,combined,persist,{clock});
    assert.equal(state.runs.length,1);assert.equal(state.runs[0].tokens,21);
    assert.equal(state.runs[0].status,'AWAITING_HUMAN_REVIEW');
    await persist();
  });
  drop=true;
  await assert.rejects(scienceCycle(path,'tick',{clock,upload}),/lost acknowledgement/);
  drop=false;
  const saved=await scienceCycle(path,'tick',{clock,upload});
  assert.equal(saved.work,'BACKUP_RETRY');assert.equal(saved.runs,1);assert.equal(calls,1);
  const r=saved.receipt;
  const bytes=await downloadScienceArchive(bucket,workspace,r,auth('read-only'),async(url,o)=>{
    const q=new URL(url);
    assert.equal(o.headers.Authorization,'Bearer read-only');assert.equal(o.redirect,'error');
    assert.equal(q.searchParams.get('generation'),r.generation);
    assert.equal(q.searchParams.get('ifGenerationMatch'),r.generation);
    const obj=store.get(decodeURIComponent(q.pathname.split('/o/')[1]));
    return response(obj.bytes,obj.generation);
  });
  const snapshot=verifyScienceSnapshot(bytes,r);
  assert.equal(snapshot.runs[0].tokens,21);
  const local=join(dir,'copy.sqlite');
  await restoreScienceSnapshot(local,bytes,r);
  const restored=await scienceCycle(local,'status',{clock});
  assert.equal(restored.runs,1);assert.equal(restored.scientificStatus,'UNVERIFIED');
  assert.equal(calls,1);assert.equal(store.size,3);
});

test('campaign reservation persists across Firestore emulator handles',{skip:!emulator},async()=>{
  const path='firestore:science-lab-'+randomUUID();
  const study={policy:'spacing',method:'sensor',regime:'nominal',samples:1,seed:0};
  await campaign(path,'init',{config:{goals:[{id:'measurement',priority:2,study,after:[]}],maximumCost:5}});
  const a=await campaign(path,'tick',{revision:0});
  assert.equal(a.phase,'MEASURE');assert.equal(a.reserved,5);
  await assert.rejects(campaign(path,'tick',{revision:0}),/Stale/);
  assert.equal((await campaign(path,'tick',{revision:1})).spent,1);
});

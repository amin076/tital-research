// Synthetic providers only. Model transport cannot reach the network.
import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {generalAdapter} from '../src/director/general.mjs';
import {validated} from '../src/director/contracts.mjs';
import {scienceCycle,restoreScienceSnapshot} from '../src/director/science-cycle.mjs';
import {withStore} from '../src/director/store.mjs';
import {tick} from '../src/director/engine.mjs';
import {applySourceNotice,memoryEligibility} from '../src/director/memory.mjs';
import {scienceFixture} from '../src/director/science-fixture.mjs';
import {planNext} from '../src/director/supervisor.mjs';

const emulator=process.env.GOOGLE_CLOUD_PROJECT==='demo-tital'&&/^127\.0\.0\.1:\d+$/.test(process.env.FIRESTORE_EMULATOR_HOST??'');
const identity=name=>({getAccessToken:async()=>name});
function syntheticVertex(t){
  const adapter=generalAdapter({GOOGLE_CLOUD_PROJECT:'demo-tital',GOOGLE_CLOUD_LOCATION:'australia-southeast1',
    TITAL_MODEL_BACKEND:'vertex',TITAL_GEMINI_MODEL:'gemini-test',PARALLEL_API_KEY:'synthetic'},identity('test-planner'));
  let active;
  const calls=[];
  t.mock.method(globalThis,'fetch',async(url,opts)=>{
    assert.equal(url,'https://australia-southeast1-aiplatform.googleapis.com/v1/projects/demo-tital/locations/australia-southeast1/publishers/google/models/gemini-test:generateContent');
    assert.equal(opts.headers.Authorization,'Bearer test-planner');
    assert.equal(opts.redirect,'error');
    const body=JSON.parse(opts.body);
    assert.equal(body.generationConfig.responseMimeType,'application/json');
    assert.ok(body.generationConfig.responseJsonSchema);
    assert.ok(active);
    const {role,value}=active;
    active=null;
    calls.push(role);
    return Response.json({candidates:[{finishReason:'STOP',content:{role:'model',parts:[{text:JSON.stringify(value)}]}}],
      usageMetadata:{totalTokenCount:27,promptTokenCount:16}});
  });
  return {calls,adapter:{...scienceFixture,async invoke(role,args,...rest){
    const reply=await scienceFixture.invoke(role,args);
    if(['search','fetch'].includes(role))return reply;
    assert.equal(active==null,true);
    active={role,value:reply.value};
    return adapter.invoke(role,args,...rest);
  }}};
}

test('synthetic Vertex verification and audit contracts can be tested without overriding the lineage gate',async t=>{
  const {adapter,calls}=syntheticVertex(t);
  const evidence=[{id:'bench-a'},{id:'bench-b'}],claim={text:'Synthetic optical observation'};
  for(const [role,args] of [['verify',[claim,evidence]],['audit',[{claim,evidence}]]]){
    const r=await adapter.invoke(role,args,{},1024);
    assert.equal(r.tokens,27);
    const value=validated(role,r.value);
    if(role==='audit')assert.equal(value.independent,false);
  }
  assert.deepEqual(calls,['verify','audit']);
});

test('a full provider cycle persists the unscheduled correction through a lost archive response and a clean restore',
  {skip:!emulator},async t=>{
    const {scienceUpload,downloadScienceArchive}=await import('../src/director/research-store.mjs');
    const workspace='science-lab-'+randomUUID(),path='firestore:'+workspace;
    const dir=await mkdtemp(join(tmpdir(),'tital-integrated-correction-'));
    t.after(()=>rm(dir,{recursive:true,force:true}));
    const local=join(dir,'recovered.sqlite'),bucket='demo-tital-archive',objects=new Map();
    const {adapter,calls}=syntheticVertex(t);
    let now=Date.parse('2026-07-30T01:00:00Z'),drop=false;
    const clock=()=>++now;
    const upload=scienceUpload(bucket,identity('create'),async(url,opts)=>{
      const params=new URL(url).searchParams,name=params.get('name');
      assert.equal(params.get('ifGenerationMatch'),'0');
      assert.equal(opts.headers.Authorization,'Bearer create');
      assert.ok(!objects.has(name));
      const generation=String(objects.size+1);
      objects.set(name,{bytes:Buffer.from(opts.body),generation});
      if(drop)throw Error('Synthetic acknowledgement lost');
      return Response.json({name,size:String(opts.body.length),generation});
    });
    const run=op=>scienceCycle(path,op,{clock,upload});
    await run('init');
    await withStore(path,async(state,save)=>{
      async function persist(){
        state.scienceLab.runIds=state.runs.map(r=>r.id);
        state.scienceLab.pending=true;
        await save(state);
      }
      await tick(state,adapter,persist,{clock});
      const [run]=state.runs;
      assert.equal(run.status,'AWAITING_HUMAN_REVIEW');
      assert.equal(run.tokens,calls.length*27);
      assert.equal(run.findings[0].verdict,'INSUFFICIENT');
      assert.deepEqual(calls,['plan','extract','extract','pattern','theory','alternative','design','claims','reflect']);
      await persist();
    });
    await run('pause');
    const targets=await withStore(path,async(state,save)=>{
      const c=state.companies[0];
      const change=applySourceNotice(c,{sourceId:c.provenance.sources[0].id,version:1,kind:'CORRECTION',
        actor:'fixture-operator',reason:'Synthetic reference meter needs calibration',eventId:'bench-shift'},clock());
      await save(state);
      assert.equal(state.scienceLab.pending,true);
      return change.invalidatedNodeIds;
    });
    assert.equal(targets.length,2);
    drop=true;
    await assert.rejects(run('tick'),/acknowledgement lost/);
    const status=await run('status');
    assert.equal(status.backupPending,true);
    assert.equal(status.receipt,null);
    drop=false;
    const recovered=await run('tick');
    assert.equal(recovered.work,'BACKUP_RETRY');
    const r=recovered.receipt;
    assert.equal(objects.size,4);
    const data=await downloadScienceArchive(bucket,workspace,r,identity('read'),async(url,opts)=>{
      const u=new URL(url),obj=objects.get(decodeURIComponent(u.pathname.split('/o/')[1]));
      assert.equal(opts.headers.Authorization,'Bearer read');
      assert.equal(u.searchParams.get('ifGenerationMatch'),obj.generation);
      return new Response(obj.bytes,{headers:{'x-goog-generation':obj.generation}});
    });
    await restoreScienceSnapshot(local,data,r);
    const check=async state=>{
      const c=state.companies[0];
      assert.equal(state.paused,true);
      assert.deepEqual(c.autonomy.queue.map(q=>q.targetId).sort(),[...targets].sort());
      for(const id of targets)assert.equal(memoryEligibility(c,id).eligible,false);
      assert.ok(c.autonomy.queue.every(q=>c.gaps.find(g=>g.id===q.gapId).admission==='PENDING'));
      assert.equal(state.events.filter(e=>e.type==='MEMORY_RECHECK_QUEUED').length,2);
      assert.equal(planNext(state,c,clock()).action,'PAUSED');
      return {queue:c.autonomy.queue,usage:state.usage,ids:state.scienceLab.runIds};
    };
    assert.deepEqual(await withStore(local,check),await withStore(path,check));
    assert.equal((await scienceCycle(local,'tick',{clock})).work,'PAUSED');
    assert.equal(calls.length,9);
  });

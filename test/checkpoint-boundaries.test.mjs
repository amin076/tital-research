// Fresh development examples only. No closed-study inputs or runners.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash,randomUUID} from 'node:crypto';
import {mkdtemp,rm,readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {withStore} from '../src/director/store.mjs';
import {createDirector} from '../src/director/model.mjs';
import {addTopic} from '../src/director/topics.mjs';
import {configureAutonomy,planNext,validateAutonomy} from '../src/director/supervisor.mjs';
import {observeRunSources,recordMemory,reviewMemory,applySourceNotice,applyLineageReview,memoryEligibility} from '../src/director/memory.mjs';
import {scienceCycle,verifyScienceSnapshot,restoreScienceSnapshot} from '../src/director/science-cycle.mjs';

const T=Date.parse('2026-04-10T04:00:00Z');
const emulator=process.env.GOOGLE_CLOUD_PROJECT==='demo-tital'&&/^127\.0\.0\.1:\d+$/.test(process.env.FIRESTORE_EMULATOR_HOST??'');
async function file(t,ext){
  if(ext==='firestore')return 'firestore:science-lab-'+randomUUID();
  const dir=await mkdtemp(join(tmpdir(),'tital-checkpoint-'));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  return join(dir,'sample.'+ext);
}
function observation(c,station,reading,now){
  const content='Synthetic cobalt glass prism at station '+station+' deflected a beam by '+reading+' degrees.';
  const item={id:'PRISM-'+station+'-'+reading,url:'https://example.org/prism/'+station,
    publishDate:'2026-04-01',content,sha256:createHash('sha256').update(content).digest('hex')};
  const [ref]=observeRunSources(c,{id:'RUN-'+item.id,research:{snapshots:[item]}},now).sources;
  return {sourceId:ref.sourceId,version:ref.version};
}
function prepare(){
  const state={...createDirector({now:T,limits:{maxGapsPerCompany:24}}),domain:'GENERAL',reviewTasks:true};
  const c=addTopic(state,{name:'Prism calibration',question:'How reproducible is the beam deflection?',conditions:'Synthetic fixed incidence'},T);
  configureAutonomy(state,c,{enabled:true,paused:true},'operator',T);
  const a=observation(c,'east',17,T),b=observation(c,'west',17,T);
  const claim=recordMemory(c,{kind:'claim',key:'angle',text:'Two instruments report a deflection of 17 degrees.',
    verdict:'SUPPORTED',sourceRefs:[a,b]},T);
  reviewMemory(c,{nodeId:claim.nodeId,expectedVersion:claim.version,decision:'APPROVE',actor:'operator',reason:'Synthetic baseline'},T);
  const lesson=recordMemory(c,{kind:'lesson',key:'optics',text:'Recheck the prism alignment on this optical bench.',
    dependsOn:[{nodeId:claim.nodeId,version:claim.version}]},T);
  reviewMemory(c,{nodeId:lesson.nodeId,expectedVersion:lesson.version,decision:'APPROVE',actor:'operator',reason:'Linked calibration'},T);
  return {state,a,b,claim,lesson};
}
const changes={
  source_revision:(c)=>observation(c,'east',14,T+1000),
  source_notice:(c,a)=>applySourceNotice(c,{...a,kind:'RETRACTION',actor:'operator',reason:'Instrument recalled',eventId:'prism-withdrawal'},T+1000),
  lineage_revision:(c,a,b)=>applyLineageReview(c,{sourceIds:[a.sourceId,b.sourceId],expectedVersions:{[a.sourceId]:1,[b.sourceId]:1},
    relation:'SHARED_ORIGIN',originId:'prism-bench',eventId:'common-log',reason:'Reused instrument journal',actor:'operator'},T+1000)
};
for(const backend of ['json','sqlite','firestore'])for(const [reason,change] of Object.entries(changes)){
  test(backend+' retains '+reason+' correction and dependent work before any scheduling',{skip:backend==='firestore'&&!emulator},async t=>{
    const path=await file(t,backend);
    const {state,a,b,claim,lesson}=prepare();
    await withStore(path,async(_,save)=>save(state));
    await withStore(path,async(saved,save)=>{
      const c=saved.companies[0];
      change(c,a,b);
      assert.equal(memoryEligibility(c,claim.nodeId).eligible,false);
      assert.equal(memoryEligibility(c,lesson.nodeId).eligible,false);
      await save(saved);
    });
    const original=await withStore(path,async(saved,save)=>{
      const c=saved.companies[0];
      assert.equal(c.autonomy.paused,true);
      assert.equal(validateAutonomy(c).activeTargets,2);
      const q=c.autonomy.queue;
      assert.equal(q.find(r=>r.targetId===claim.nodeId)?.reason,reason);
      assert.ok(q.some(r=>r.targetId===lesson.nodeId));
      for(const row of q)assert.equal(c.gaps.find(g=>g.id===row.gapId).admission,'PENDING');
      assert.equal(saved.events.filter(e=>e.type==='MEMORY_RECHECK_QUEUED').length,2);
      assert.deepEqual(saved.usage,{});
      const expected=structuredClone(q);
      change(c,a,b);
      await save(saved);
      return expected;
    });
    await withStore(path,async saved=>{
      const c=saved.companies[0];
      assert.deepEqual(c.autonomy.queue,original);
      assert.equal(planNext(saved,c,T+2000).action,'PAUSED');
      assert.deepEqual(c.autonomy.queue,original);
      assert.equal(saved.events.filter(e=>e.type==='MEMORY_RECHECK_QUEUED').length,2);
      assert.throws(()=>reviewMemory(c,{nodeId:claim.nodeId,expectedVersion:claim.version,decision:'APPROVE',
        actor:'operator',reason:'Cannot authorize the superseded measurement',eventId:'obsolete'},T+3000));
    });
  });
}

test('an unusable generation cannot close the archive checkpoint or expose an old receipt as current',async t=>{
  const path=await file(t,'sqlite');
  const objects=new Map();
  let generation='1',now=T;
  const run=op=>scienceCycle(path,op,{clock:()=>++now,upload:async(name,bytes)=>{
    objects.set(name,Buffer.from(bytes));
    return {name,generation,size:String(bytes.length)};
  }});
  const initial=await run('init');
  generation='1'.repeat(26);
  await assert.rejects(run('tick'),/receipt/);
  const pending=await run('status');
  assert.equal(pending.backupPending,true);
  assert.equal(pending.receipt,null);
  assert.equal(pending.runs,1);
  assert.equal(pending.attempts,1);
  assert.equal(verifyScienceSnapshot(objects.get(initial.receipt.name),initial.receipt).runs.length,0);
  generation='3';
  const saved=await run('tick');
  assert.equal(saved.work,'BACKUP_RETRY');
  assert.equal(saved.attempts,1);
  assert.equal(saved.runs,1);
  assert.equal(objects.size,3);
  const copy=await file(t,'json');
  await restoreScienceSnapshot(copy,objects.get(saved.receipt.name),saved.receipt);
  assert.equal((await scienceCycle(copy,'status')).attempts,1);
});

test('a review outside the cycle marks the archive pending and round-trips once while paused',async t=>{
  const path=await file(t,'sqlite'),objects=new Map();
  let now=T;
  const run=op=>scienceCycle(path,op,{clock:()=>++now,upload:async(name,bytes)=>{
    objects.set(name,Buffer.from(bytes));
    return {name,size:bytes.length,generation:String(objects.size)};
  }});
  await run('init');await run('tick');await run('pause');
  const notice=()=>withStore(path,async(s,save)=>{
    const c=s.companies[0];
    applySourceNotice(c,{sourceId:c.provenance.sources[0].id,version:1,kind:'CORRECTION',
      reason:'Synthetic photometer reset',actor:'technician',eventId:'detector-reset'},++now);
    await save(s);
  });
  await notice();
  const interim=await run('status');
  assert.equal(interim.backupPending,true);
  assert.equal(interim.receipt,null);
  const saved=await run('tick');
  assert.equal(saved.work,'BACKUP_RETRY');
  assert.equal(saved.runs,1);
  assert.equal(saved.attempts,1);
  const fresh=await file(t,'sqlite');
  await restoreScienceSnapshot(fresh,objects.get(saved.receipt.name),saved.receipt);
  await withStore(fresh,async s=>{
    assert.equal(s.paused,true);
    assert.equal(validateAutonomy(s.companies[0]).activeTargets,2);
  });
  await notice();
  assert.equal((await run('status')).backupPending,false);
  assert.equal((await run('tick')).work,'PAUSED');
  assert.equal(objects.size,4);
});

test('a detached write of provenance alone invalidates the previous snapshot',async t=>{
  const path=await file(t,'json'),objects=new Map();
  const run=op=>scienceCycle(path,op,{clock:()=>T,upload:async(name,bytes)=>{
    objects.set(name,Buffer.from(bytes));
    return {name,size:bytes.length,generation:String(objects.size)};
  }});
  await run('init');await run('tick');
  await withStore(path,async(s,save)=>{
    const copy=structuredClone(s);
    observation(copy.companies[0],'new-control',15,T+100);
    assert.deepEqual(copy.companies[0].scientificMemory,s.companies[0].scientificMemory);
    await save(copy);
  });
  const status=await run('status');
  assert.equal(status.backupPending,true);
  assert.equal(status.receipt,null);
  const retry=await run('tick');
  assert.equal(retry.work,'BACKUP_RETRY');
  const state=verifyScienceSnapshot(objects.get(retry.receipt.name),retry.receipt);
  assert.equal(state.companies[0].provenance.sources.length,3);
  assert.equal(retry.attempts,1);
});

test('retrying an older pending checkpoint archives exactly the recovered correction queue',async t=>{
  const path=await file(t,'json'),objects=new Map();
  const run=op=>scienceCycle(path,op,{clock:()=>T,upload:async(name,bytes)=>{
    objects.set(name,Buffer.from(bytes));
    return {name,size:bytes.length,generation:String(objects.size)};
  }});
  await run('init');await run('tick');
  // Historical layout after an invalidation but before the next planner tick.
  const older=JSON.parse(await readFile(path)),c=older.companies[0];
  applySourceNotice(c,{sourceId:c.provenance.sources[0].id,version:1,kind:'RETRACTION',
    reason:'Reference withdrawn',actor:'operator',eventId:'earlier-withdrawal'},T+10);
  assert.equal(c.autonomy.queue.length,0);
  older.scienceLab.pending=true;
  await writeFile(path,JSON.stringify(older));
  const retry=await run('tick');
  const copy=verifyScienceSnapshot(objects.get(retry.receipt.name),retry.receipt);
  const saved=JSON.parse(await readFile(path));
  assert.equal(retry.work,'BACKUP_RETRY');
  assert.equal(retry.runs,1);
  assert.equal(retry.attempts,1);
  assert.equal(saved.companies[0].autonomy.queue.length,2);
  assert.deepEqual(copy.companies[0].autonomy.queue,saved.companies[0].autonomy.queue);
});

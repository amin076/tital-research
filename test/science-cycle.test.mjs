import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';
import {scienceCycle,restoreScienceSnapshot,verifyScienceSnapshot} from '../src/director/science-cycle.mjs';
import {withStore} from '../src/director/store.mjs';
const emulator=process.env.FIRESTORE_EMULATOR_HOST?.startsWith('127.0.0.1:')&&process.env.GOOGLE_CLOUD_PROJECT==='demo-tital';

for(const backend of ['json','sqlite','firestore']){
  test(backend+' science worker recovers a lost upload without repeating research or measurements',
    {skip:backend==='firestore'&&!emulator},async t=>{
    const dir=await mkdtemp(join(tmpdir(),'tital-cycle-'));
    t.after(()=>rm(dir,{force:true,recursive:true}));
    const path=backend==='firestore'?'firestore:science-lab-'+randomUUID():join(dir,'lab.'+backend);
    let now=Date.parse('2026-01-01T00:00:00Z'),failure=false;
    const objects=new Map();
    const store=async(name,bytes)=>{
      assert.ok(!objects.has(name));
      objects.set(name,Buffer.from(bytes));
      if(failure)throw Error('Acknowledgement lost');
      return {name,size:String(bytes.length),generation:String(objects.size)};
    };
    let upload=store;
    if(backend==='firestore'){
      const {scienceUpload}=await import('../src/director/research-store.mjs');
      upload=scienceUpload('demo-tital-documents-v2',{getAccessToken:async()=>'test-only'},async(url,options)=>{
        const q=new URL(url).searchParams;
        assert.equal(q.get('ifGenerationMatch'),'0');
        assert.equal(options.redirect,'error');
        return Response.json(await store(q.get('name'),options.body));
      });
    }
    const run=op=>scienceCycle(path,op,{clock:()=>now,upload});
    await assert.rejects(run('tick'),/Explicit/);
    await run('init');
    await assert.rejects(run('init'),/already initialized/);
    failure=true;
    await assert.rejects(run('tick'),/Acknowledgement lost/);
    const pending=await run('status');
    assert.equal(pending.backupPending,true);
    assert.equal(pending.attempts,1);
    assert.equal(pending.runs,1);
    failure=false;
    const recovered=await run('tick');
    assert.equal(recovered.work,'BACKUP_RETRY');
    assert.equal(recovered.runs,1);
    assert.equal(recovered.attempts,1);
    assert.equal(recovered.backupPending,false);
    assert.equal(recovered.review.APPROVED,0);
    assert.ok(recovered.review.PENDING>0);
    await run('pause');
    assert.equal((await run('tick')).attempts,1);
    await run('resume');
    await run('tick');
    const completed=await run('tick');
    assert.equal(completed.attempts,3);
    assert.equal(completed.next.settingCoverage.required,true);
    assert.equal(completed.next.settingCoverage.distinctValues,3);
    assert.deepEqual(completed.next.settingCoverage.mismatches,[]);
    assert.equal(completed.next.familyWitness.status,'UNIQUE_ONLY_WITHIN_NOMINAL_SET');
    assert.equal(completed.next.status,'BUDGET_EXHAUSTED');
    assert.equal(completed.scientificStatus,'UNVERIFIED');
    const count=objects.size;
    assert.equal((await run('tick')).attempts,3);
    assert.equal(objects.size,count);
    const bytes=objects.get(completed.receipt.name),state=verifyScienceSnapshot(bytes,completed.receipt);
    assert.equal(state.runs.length,1);
    assert.equal(state.runs[0].research.snapshots.length,2);
    assert.ok(state.runs[0].comparison.primary.prediction);
    assert.ok(state.runs[0].comparison.primary.falsifier);
    assert.equal(state.runs[0].status,'AWAITING_HUMAN_REVIEW');
    assert.equal(state.companies[0].protocols.records[0].cost,3);
    assert.equal(state.companies[0].autonomy.outcomes.length,1);
    assert.throws(()=>verifyScienceSnapshot(bytes.subarray(1),completed.receipt),/digest/);
    const target=join(dir,'restore.sqlite');
    await restoreScienceSnapshot(target,bytes,completed.receipt);
    await assert.rejects(restoreScienceSnapshot(target,bytes,completed.receipt),/replace/);
    const restored=await scienceCycle(target,'status');
    assert.deepEqual(restored.next,completed.next);
    assert.deepEqual(restored.review,completed.review);
    assert.equal(restored.runs,1);
  });
}
test('lab refuses production addresses, stale receipts and fixture changes',async t=>{
  await assert.rejects(scienceCycle('firestore:web-research','init'),/Isolated/);
  await assert.rejects(scienceCycle('firestore:science-lab-sample','init'),/Archive/);
  const dir=await mkdtemp(join(tmpdir(),'tital-cycle-'));
  t.after(()=>rm(dir,{force:true,recursive:true}));
  const path=join(dir,'lab.json');
  await assert.rejects(scienceCycle(path,'init',{upload:async()=>({name:'other'})}),/receipt/);
  assert.equal((await scienceCycle(path,'status')).backupPending,true);
  await withStore(path,async(s,save)=>{s.mode='LIVE';await save(s);});
  await assert.rejects(scienceCycle(path,'tick'),/Unexpected/);
});

test('SQLite snapshot includes runs outside the five-row working set',async t=>{
 const dir=await mkdtemp(join(tmpdir(),'tital-history-'));
 t.after(()=>rm(dir,{recursive:true,force:true}));
 const path=join(dir,'history.sqlite');
 let bytes,now=Date.parse('2026-01-01T00:00:00Z');
 const run=op=>scienceCycle(path,op,{clock:()=>now,upload:async(name,data)=>{
   bytes=data;
   return {name,size:data.length,generation:'1'};
 }});
 await run('init');
 for(let i=0;i<8;i++){
   await run('tick');
   now+=32*86400000;
 }
 const last=await run('backup');
 assert.ok(last.runs>5);
 const state=verifyScienceSnapshot(bytes,last.receipt);
 assert.equal(state.runs.length,last.runs);
 assert.equal(state.companies[0].protocols.records[0].attempts.length,3);
 assert.equal(new Set(state.runs.map(r=>r.id)).size,last.runs);
});

test('agenda groups repeated lessons only for display and separates dependency versions',async t=>{
 const {scientificActions}=await import('../src/director/research-controls.mjs');
 const {observeRunSources,recordMemory}=await import('../src/director/memory.mjs');
 const dir=await mkdtemp(join(tmpdir(),'tital-groups-'));
 t.after(()=>rm(dir,{recursive:true,force:true}));
 const path=join(dir,'lab.json');
 await scienceCycle(path,'init');
 const topicId=await withStore(path,async(s,save)=>{
   const c=s.companies[0];
   const [ref]=observeRunSources(c,{id:'r',research:{snapshots:[{id:'reading',url:'https://example.org/reading',
     content:'An experimental reading.',publishDate:'2025-01-01'}]}}).sources;
   const claims=['First value.','Second value.'].map(text=>recordMemory(c,{kind:'claim',text,verdict:'SUPPORTED',sourceRefs:[ref]}));
   for(const [i,parent] of [claims[0],claims[0],claims[1]].entries())
     recordMemory(c,{kind:'lesson',key:'lesson-'+i,text:'Check measurement.',dependsOn:[parent.nodeId]});
   await save(s);
   return c.id;
 });
 const agenda=await scientificActions(path).research_agenda[1]({topicId});
 const lessons=agenda.reviewGroups.filter(row=>row.kind==='lesson');
 assert.deepEqual(lessons.map(row=>row.items.length).sort(),[1,2]);
 assert.equal(agenda.review.PENDING,5);
 assert.equal(agenda.review.APPROVED,0);
 assert.equal(new Set(lessons.flatMap(row=>row.items.map(i=>i.nodeId))).size,3);
});

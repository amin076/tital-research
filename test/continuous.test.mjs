import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createDirector,addCompany,DAY} from '../src/director/model.mjs';
import {tick,humanReview,status,claimKey} from '../src/director/engine.mjs';
import {withStore} from '../src/director/store.mjs';
import {directorFixture} from '../src/director/fixture.mjs';

const start=Date.parse('2025-02-01T00:00:00Z');
async function database(t) {
  const dir=await mkdtemp(join(tmpdir(),'continuous-'));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  const path=join(dir,'research.sqlite');
  const state=createDirector({now:start,limits:{maxRuns:2,tasksPerTick:1}});
  addCompany(state,{name:'Test',market:'FAKE',ticker:'T'},start);
  await withStore(path,(_,save)=>save(state));
  return path;
}

test('restart every day, retain old reviews beyond the working window',async t=>{
  const path=await database(t);
  let first;
  for(let i=0;i<205;i++){
    await withStore(path,async(s,save)=>{
      const result=await tick(s,directorFixture,save,{clock:()=>start+i*DAY});
      assert.equal(result.runs.length,1);
      first??=result.runs[0];
      assert.equal(status(s).runs,i+1);
    });
  }
  await withStore(path,async(s,save)=>{
    assert.equal(status(s).pendingHumanClaims,410);
    const r=s.runs.find(x=>x.id===first);
    assert.ok(r.research.snapshots.length);
    humanReview(s,first,r.findings[0].claimId,'REJECT','Reviewer','Incorrect');
    await save(s);
  },first);
  await withStore(path,s=>{
    assert.equal(status(s).pendingHumanClaims,409);
    assert.equal(status(s).runs,205);
  });
});

test('abrupt process exit releases writer and retains committed reservation',async t=>{
  const path=await database(t);
  const result=spawnSync(process.execPath,['--input-type=module','-e',`
    import {withStore} from './src/director/store.mjs';
    import {tick} from './src/director/engine.mjs';
    import {directorFixture} from './src/director/fixture.mjs';
    await withStore(process.argv[1],(s,save)=>tick(s,{...directorFixture,
      search:async()=>process.exit(77)},save,{clock:()=>${start}}));
  `,path],{timeout:10000});
  assert.equal(result.status,77,result.stderr.toString());
  await withStore(path,async(s,save)=>{
    await assert.rejects(withStore(path,()=>{}),/locked/);
    assert.equal(s.usage['2025-02-01'].calls,1);
    await tick(s,directorFixture,save,{clock:()=>start});
    assert.equal(s.runs[0].status,'INTERRUPTED');
    assert.equal(s.runs[1].status,'AWAITING_HUMAN_REVIEW');
    assert.notEqual(s.runs[0].gapId,s.runs[1].gapId);
  });
});

test('rejected evidence leaves the active reflection memory',async()=>{
  const s=createDirector({now:start,limits:{tasksPerTick:1}});
  const c=addCompany(s,{name:'Test',market:'FAKE',ticker:'T'},start);
  await tick(s,directorFixture,async()=>{},{clock:()=>start});
  const r=s.runs[0], f=r.findings.find(x=>x.verdict==='SUPPORTED');
  humanReview(s,r.id,f.claimId,'REJECT','Reviewer','Bad inference');
  assert.equal(c.knowledge.find(x=>x.text===f.text).status,'REJECTED');
  let input;
  await tick(s,{...directorFixture,reflect:async x=>{input=x;return {gaps:[],hypotheses:[]};}},async()=>{},{clock:()=>start+DAY});
  assert.ok(!input.priorKnowledge.some(x=>x.text===f.text));
});
test('financial keys keep signs, decimals, percentages and currency',()=>{
  assert.equal(new Set(['-5%','5%','5','5.0','5 0','$5','€5'].map(claimKey)).size,7);
});

test('read API snapshot can access history while the writer holds the slot',async t=>{
  const {readSnapshot}=await import('../src/director/sqlite.mjs');
  const path=await database(t);
  await withStore(path,async(s,save)=>{
    await tick(s,directorFixture,save,{clock:()=>start});
    const id=s.runs[0].id;
    assert.equal(status(readSnapshot(path,'/v1/status')).pendingHumanClaims,2);
    assert.equal(readSnapshot(path,'/v1/runs').runs.length,1);
    assert.equal(readSnapshot(path,'/v1/runs/'+id).runs[0].id,id);
  });
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {campaign,restoreCampaign} from '../src/director/campaign.mjs';
const goal=(id,priority,after=[],samples=1)=>({id,priority,after,
  study:{method:'sensor',regime:'nominal',policy:'spacing',samples,seed:7}});
async function workspace(t){
  const root=await mkdtemp(join(tmpdir(),'tital-campaign-'));
  t.after(()=>rm(root,{force:true,recursive:true}));
  return join(root,'lab.sqlite');
}
const tick=(path,r)=>campaign(path,'tick',{revision:r.revision});
test('goals wait for prerequisites and affordable complete trials, with stale tick protection',async t=>{
  const path=await workspace(t);
  const config={maximumCost:13,goals:[goal('later',10,['primary']),goal('other',1),goal('primary',5)]};
  const start=await campaign(path,'init',{config});
  assert.equal(start.next,'primary');
  let s=await tick(path,start);
  assert.equal(s.reserved,5);assert.equal(s.spent,0);
  await assert.rejects(tick(path,start),/Stale/);
  assert.deepEqual(await campaign(path,'status'),s);
  for(let i=1;i<20;i++){
    s=await tick(path,s);
    assert.ok(s.spent+s.reserved<=s.maximumCost);
    if(i===9)assert.equal(s.next,'later');
  }
  assert.equal(s.phase,'BUDGET_HELD');
  assert.equal(s.completed,2);
  assert.equal(s.remaining,3);
  assert.deepEqual(await tick(path,s),s);
});

test('a trusted checkpoint resumes the outstanding reservation and never overwrites history',async t=>{
  const path=await workspace(t),target=path+'.new.sqlite';
  let s=await campaign(path,'init',{config:{maximumCost:5,goals:[goal('a',1)]}});
  for(let i=0;i<7;i++)s=await tick(path,s);
  const {bytes,receipt}=await campaign(path,'snapshot');
  assert.equal(s.phase,'MEASURE');
  await assert.rejects(restoreCampaign(target,bytes,{...receipt,revision:6}),/revision/);
  await assert.rejects(restoreCampaign(target,bytes.subarray(0,-2),receipt),/digest/);
  assert.deepEqual(await restoreCampaign(target,bytes,receipt),s);
  await assert.rejects(restoreCampaign(target,bytes,receipt),/replace/);
  const paused=await campaign(target,'pause',{revision:s.revision});
  assert.deepEqual(await tick(target,paused),paused);
  s=await campaign(target,'resume',{revision:paused.revision});
  for(let i=0;i<3;i++)s=await tick(target,s);
  assert.equal(s.spent,5);assert.equal(s.phase,'COMPLETE');
  assert.equal((await campaign(path,'status')).spent,3);
  assert.equal(s.modelCalls,0);
});
test('invalid graphs, production aliases and incomplete trial budgets cannot consume a reading',async t=>{
  const path=await workspace(t);
  for(const goals of [[goal('a',1,['b'])],[goal('a',2,['b']),goal('b',2,['a'])],[goal('a',1),goal('a',1)]])
    await assert.rejects(campaign(path,'init',{config:{maximumCost:5,goals}}));
  await assert.rejects(campaign('firestore:web-research','init'),/emulator/);
  const s=await campaign(path,'init',{config:{maximumCost:4,goals:[goal('low',1)]}});
  assert.equal(s.phase,'BUDGET_HELD');
  assert.equal(s.spent,0);
});

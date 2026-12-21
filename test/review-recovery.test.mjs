import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {mkdtemp,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {createDirector,addCompany,DAY} from '../src/director/model.mjs';
import {tick,humanReview} from '../src/director/engine.mjs';
import {withStore} from '../src/director/store.mjs';

// Public historical numbers in a synthetic document. No external requests.
const bhp=JSON.parse(readFileSync(new URL('./fy25.json',import.meta.url))).companies.find(c=>c.ticker==='BHP');
const start=Date.parse(bhp.filed)+DAY;
const content=JSON.stringify({accession:bhp.accn,periods:bhp.years});
const replay={
  mode:'FIXTURE',
  search:async()=>[{url:'https://example.org/bhp-replay',title:'BHP annual snapshot',publishDate:bhp.filed}],
  fetch:async source=>({...source,content}),
  extract:async()=>[{excerpt:content,interpretation:'Annual observations',strength:'HIGH',uncertainty:null}],
  claims:async(q,ev)=>[{text:'The annual change is entirely due to volume.',evidenceIds:[ev[0].id],
    confidence:'LOW',uncertainty:'Attribution needs independent evidence'}],
  verify:async()=>({verdict:'INSUFFICIENT',supportIds:[],oppositionIds:[],reason:'Totals do not establish causation.'})
};
const unavailable={...replay,search:async()=>{throw Error('Offline simulated outage')}};
function setup(){
  const state=createDirector({now:start,limits:{maxRuns:2,tasksPerTick:1}});
  const c=addCompany(state,{name:bhp.name,ticker:bhp.ticker,market:'ASX'},start);
  // Isolate the revenue question without overriding scheduler eligibility.
  for(const gap of c.gaps.slice(1))gap.dueAt=new Date(start+90*DAY).toISOString();
  return state;
}
const attempt=(s,save,now,adapter=replay)=>tick(s,adapter,save,{clock:()=>now});
const reject=(s,r,now)=>humanReview(s,r.id,r.findings[0].claimId,'REJECT','Reviewer','Unsupported attribution',now);

test('archived BHP rejection survives a failed refresh, restart and second outage',async t=>{
  const dir=await mkdtemp(join(tmpdir(),'bhp-retest-'));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  const path=join(dir,'memory.sqlite');
  const original=await withStore(path,async(_,save)=>{
    const s=setup();
    await attempt(s,save,start);
    assert.equal(s.runs[0].coverage.status,'PARTIAL');
    return s.runs[0];
  });
  const refresh=start+3*DAY;
  await withStore(path,async(s,save)=>{
    await attempt(s,save,refresh,unavailable);
    assert.equal(s.runs.at(-1).status,'FAILED');
  });
  const retry=await withStore(path,async(s,save)=>{
    const gap=s.companies[0].gaps[0],due=gap.dueAt;
    reject(s,s.runs.find(r=>r.id===original.id),refresh+1);
    assert.equal(gap.status,'CONTESTED');
    assert.equal(gap.dueAt,due);
    assert.equal(gap.reviewTrigger.runId,original.id);
    assert.equal(s.companies[0].knowledge[0].status,'REJECTED');
    assert.deepEqual(s.events.find(e=>e.type==='REVIEW_FOLLOWUP').gapIds,[gap.id]);
    await save(s);
    return Date.parse(due);
  },original.id);
  const next=await withStore(path,async(s,save)=>{
    assert.ok(!s.runs.some(r=>r.id===original.id));
    assert.equal((await attempt(s,save,retry-1)).reason,'NO_DUE_TASKS');
    await attempt(s,save,retry,unavailable);
    assert.equal(s.runs.at(-1).strategy,'challenge');
    assert.equal(s.runs.at(-1).status,'FAILED');
    return Date.parse(s.companies[0].gaps[0].dueAt);
  });
  await withStore(path,async(s,save)=>{
    await attempt(s,save,next);
    const run=s.runs.at(-1);
    assert.equal(run.strategy,'challenge');
    assert.equal(run.selection.reviewTrigger.claimId,original.findings[0].claimId);
    assert.equal(run.status,'AWAITING_HUMAN_REVIEW');
    assert.equal(run.findings[0].humanStatus,'PENDING');
    assert.equal(run.learning.novelDocuments,0);
    assert.equal(run.learning.novelClaims,0);
    assert.equal(s.companies[0].gaps[0].reviewTrigger,undefined);
  });
});

test('a newer completed assessment supersedes an older review trigger',async()=>{
  const s=setup(),save=async()=>{};
  await attempt(s,save,start);
  await attempt(s,save,start+3*DAY);
  const gap=s.companies[0].gaps[0];
  assert.equal(gap.lastCoverage.runId,s.runs[1].id);
  const before=structuredClone(gap);
  reject(s,s.runs[0],start+3*DAY+1);
  assert.deepEqual(gap,before);
});

test('daily budget deferral with zero failures retains its deadline on late rejection',async()=>{
  const s=setup(),save=async()=>{},now=start+3*DAY;
  await attempt(s,save,start);
  s.policy.dailyCalls=1;
  await attempt(s,save,now);
  const gap=s.companies[0].gaps[0],due=gap.dueAt;
  assert.equal(s.runs.at(-1).status,'BUDGET_DEFERRED');
  assert.equal(gap.failures,0);
  assert.ok(Date.parse(due)>now+1);
  reject(s,s.runs[0],now+1);
  assert.equal(gap.dueAt,due);
  assert.equal(gap.reviewTrigger.runId,s.runs[0].id);
});

test('late review after recovery keeps the interruption cooldown and reserved search',async()=>{
  const s=setup(),save=async()=>{},now=start+3*DAY;
  await attempt(s,save,start);
  let persisted;
  s.policy.maxRuns=3;
  // Replay the last durable state immediately before a provider call.
  await assert.rejects(attempt(s,async state=>{
    if(state.runs.at(-1).calls===1){
      persisted=structuredClone(state);
      throw Error('Simulated worker loss');
    }
  },now),/Durable checkpoint failed/);
  const result=await attempt(persisted,save,now+1);
  assert.equal(result.reason,'NO_DUE_TASKS');
  assert.equal(persisted.runs.at(-1).status,'INTERRUPTED');
  const gap=persisted.companies[0].gaps[0],due=gap.dueAt;
  const usage=structuredClone(persisted.usage);
  reject(persisted,persisted.runs[0],now+2);
  assert.equal(gap.reviewTrigger.runId,persisted.runs[0].id);
  assert.equal(gap.dueAt,due);
  assert.deepEqual(persisted.usage,usage);
});

test('legacy gaps without lastCoverage still reopen the most recent result',async()=>{
  const s=setup();
  await attempt(s,async()=>{},start);
  const gap=s.companies[0].gaps[0];
  delete gap.lastCoverage;
  reject(s,s.runs[0],start+1);
  assert.equal(gap.status,'CONTESTED');
  assert.equal(Date.parse(gap.dueAt),start+1);
});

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

test('origin rejection triggers an auditable retest with a fresh assessment window',async()=>{
  const s=createDirector({now:start,limits:{tasksPerTick:1}});
  const c=addCompany(s,{name:'Test',market:'FAKE',ticker:'T'},start);
  const cycle=(time,adapter=directorFixture)=>tick(s,adapter,async()=>{},{clock:()=>time});
  await cycle(start);
  await cycle(start+DAY);
  const h=c.hypotheses[0], original=s.runs[0];
  assert.equal(h.status,'CHALLENGED');
  const now=start+DAY+100;
  humanReview(s,original.id,h.basedOnClaimIds[0],'REJECT','Reviewer','Weak inference',now);
  assert.equal(h.status,'NEEDS_RETEST');
  const gap=c.gaps.find(g=>g.id===h.gapId);
  assert.equal(Date.parse(gap.dueAt),now);
  assert.equal(h.assessments.length,1);
  await cycle(now,{...directorFixture,verify:async(claim,ev)=>claim.falsifier?
    {verdict:'INSUFFICIENT',supportIds:[],oppositionIds:[],reason:'No corroboration'}:
    directorFixture.verify(claim,ev)});
  assert.equal(s.runs.at(-1).gapId,h.gapId);
  assert.equal(s.runs.at(-1).selection.reviewTrigger.runId,original.id);
  assert.equal(h.status,'INSUFFICIENT');
  assert.equal(h.assessments.length,2);
  assert.equal(h.assessments[0].verdict,'CONTRADICTED');
  assert.equal(gap.reviewTrigger,undefined);
});

test('rejection preserves provider cooldown, approval does not invalidate a hypothesis',async()=>{
  const s=createDirector({now:start,limits:{tasksPerTick:1}});
  const c=addCompany(s,{name:'Test',market:'FAKE',ticker:'T'},start);
  await tick(s,directorFixture,async()=>{},{clock:()=>start});
  const h=c.hypotheses[0],r=s.runs[0],gap=c.gaps.find(g=>g.id===h.gapId);
  humanReview(s,r.id,r.findings.find(f=>f.verdict==='SUPPORTED').claimId,'APPROVE','Reviewer','Verified',start);
  assert.equal(h.status,'UNTESTED');
  gap.failures=1;
  const due=gap.dueAt;
  humanReview(s,r.id,h.basedOnClaimIds[0],'REJECT','Reviewer','Bad attribution',start);
  assert.equal(gap.dueAt,due);
  assert.equal(h.status,'NEEDS_RETEST');
});

test('BHP sibling hosts keep the gap on the unresolved schedule after restart',async t=>{
  // Synthetic documents only. Exercise host attribution, not financial facts.
  const path=await database(t);
  const originals=await directorFixture.search();
  const docs=await Promise.all(originals.map(async (src,i)=>({
    ...await directorFixture.fetch(src),
    url:i?'https://news.bhp.com/survey':'https://reports.bhp.com/filing'
  })));
  const adapter={...directorFixture,
    search:async()=>docs.map(({url,title,publishDate})=>({url,title,publishDate})),
    fetch:async src=>docs.find(d=>d.url===src.url),
    claims:async (...args)=>(await directorFixture.claims(...args)).slice(0,1)
  };
  await withStore(path,(s,save)=>tick(s,adapter,save,{clock:()=>start}));
  await withStore(path,async s=>{
    const gap=s.companies[0].gaps.find(g=>g.lastCoverage);
    assert.equal(gap.lastCoverage.claims[0].reason,'POSSIBLE_REPUBLICATION');
    assert.equal(gap.status,'PARTIAL');
    assert.equal(Date.parse(gap.dueAt),start+s.policy.unresolvedDays*DAY);
  });
});

test('two fetch slots prefer an outside source over another BHP host',async()=>{
  const s=createDirector({now:start,limits:{maxSources:2,tasksPerTick:1}});
  addCompany(s,{name:'Test',market:'FAKE',ticker:'T'},start);
  const [filing,survey]=await directorFixture.search();
  const rows=[{...filing,url:'https://reports.bhp.com/filing'},
    {...filing,url:'https://news.bhp.com/filing',title:'Second fictional filing'},survey];
  const fetched=[];
  const adapter={...directorFixture,search:async()=>rows,fetch:async src=>{
    fetched.push(src.url);
    return {...await directorFixture.fetch(src.url===survey.url?survey:filing),url:src.url};
  }};
  await tick(s,adapter,async()=>{},{clock:()=>start});
  assert.deepEqual(fetched,[rows[0].url,survey.url]);
  assert.equal(s.runs[0].status,'AWAITING_HUMAN_REVIEW');
});

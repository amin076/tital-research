import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {localQuotes,webAdapter} from '../src/director/modes.mjs';
import {PASSAGE_BOUNDARY as cut} from '../src/director/retrieval.mjs';
import {panel} from '../scripts/retention-panel.mjs';
import {challenges} from '../scripts/retention-challenges.mjs';

const q='Did the portable lens unit BL-73 improve transmission in the morning measurement?';
const main='The portable lens unit BL-73 achieved 12 percent greater transmission in the morning measurement.';
const pointer='The portable lens unit BL-73 specification lists transmission figures for the morning measurement.';
const adverse='The evening audit found no significant gain for BL-73.';
const limit='For BL-73 only the central aperture was illuminated.';
function pick(question,parts,policy='balanced',peerExcerpts=[]){
  const text=parts.join(cut);
  const excerpts=localQuotes(question,text,{localRepetition:policy,peerExcerpts});
  assert.ok(excerpts.length<=2&&excerpts.every(e=>e.strength==='LOW'&&e.excerpt.length<=480&&
    text.includes(e.excerpt)&&!e.excerpt.includes('[passage boundary]')));
  return excerpts.map(e=>e.excerpt);
}

test('only an unambiguous anchored counter-observation or limitation can replace a redundant pointer',()=>{
  for(const wanted of [adverse,limit]){
    for(const parts of [[main,pointer,wanted],[wanted,main,pointer],[pointer,wanted,main]]){
      assert.deepEqual(pick(q,parts,'coverage'),[main,pointer]);
      assert.deepEqual(pick(q,parts),[main,wanted]);
    }
  }
  for(const other of [pointer.replace('figures','23 figures'),pointer.replace('lists','lists no'),
    pointer.replace('lists','lists only'),pointer.replace('lists','lists ۸'),
    pointer.replace('figures','sixteen figures')]){
    const input=[main,other,adverse];
    assert.deepEqual(pick(q,input),pick(q,input,'coverage'));
  }
  const tied=[main,pointer,limit,adverse];
  assert.deepEqual(pick(q,tied),pick(q,tied,'coverage'));
});

test('sample identity is scoped. Keep explicit comparisons, exclude a different serial and never copy a peer',()=>{
  const mismatch=main.replace('BL-73','BL-74');
  assert.deepEqual(pick(q,[mismatch],'balanced',[main]),[]);
  const both='Transmission of lens unit BL-74 exceeded the result of BL-73 by two percent.';
  assert.deepEqual(pick(q,[both]),[both]);
  assert.deepEqual(pick(q,[main,mismatch]),[main]);
  assert.deepEqual(pick(q,[main,pointer,adverse.replace('BL-73','BL-74')]),[main,pointer]);
  assert.deepEqual(pick(q,['## Lens BL-74\nTransmission of the portable lens unit fell by three percent.']),[]);
  const future='The next laboratory would measure transmission of the portable lens unit BL-73.';
  assert.deepEqual(pick(q,[future]),[]);
  assert.deepEqual(pick(q,[main,future]),[main]);
  assert.deepEqual(pick(q,[main,pointer,'~~~\n'+adverse+'\n~~~']),[main,pointer]);
});

test('named-site controls do not suppress same-source contrasts or match across an explicit boundary',()=>{
  const question='What was the evening tidal range at station Grove?';
  const foreign='The evening tidal range at station Mill was 3 metres.';
  const local='At station Grove the evening tidal range was 2 metres.';
  assert.deepEqual(pick(question,[foreign]),[]);
  const comparison='The evening tidal range at station Grove exceeded station Mill by one metre.';
  assert.deepEqual(pick(question,[comparison]),[comparison]);
  assert.deepEqual(pick(question,[foreign,local]),[local]);
  assert.deepEqual(pick(question,[local,'Both were derived from the same photograph.']),[local]);
});

test('preserve measurements and negative observations in catalogues, and remove pure navigation in mixed prose',()=>{
  const query='What was the diameter reported for the kiln sample KD-26?';
  const size='The catalogue lists forty samples with a diameter above 20 millimetres for kiln KD-26.';
  const caveat='The index lists no evidence for the kiln sample KD-26 diameter.';
  const link='The index lists the diameter report for the kiln sample KD-26.';
  assert.deepEqual(pick(query,[size]),[size]);
  assert.deepEqual(pick(query,[caveat]),[caveat]);
  assert.deepEqual(pick(query,[size+' '+link+' '+caveat]).sort(),[size,caveat].sort());
});

test('new mode requires an explicit free non-neural profile',()=>{
  const env={TITAL_LOCAL_EVIDENCE:'balanced-v1'};
  assert.equal(webAdapter('free',env).evidencePolicy,'balanced-v1');
  assert.equal(webAdapter('free',{}).evidencePolicy,undefined);
  for(const options of [{TITAL_LOCAL_GENERATOR:'flan-t5-small'},
    {TITAL_FREE_TIER_CONFIRMED:'yes',TITAL_FREE_GEMINI_KEY:'dummy'}])
    assert.throws(()=>webAdapter('free',{...env,...options}),/extractive/);
  assert.throws(()=>webAdapter('economy',env),/extractive/);
});

test('development receipts reconcile with synthetic inputs and retained failures',()=>{
  const read=name=>JSON.parse(readFileSync(new URL('../docs/'+name+'.json',import.meta.url)));
  const digest=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
  for(const [name,inputs] of [['retention-panel',panel()],['retention-contrast',challenges()]]){
    const data=read(name);
    assert.equal(digest(inputs.map(({id,question,sources})=>({id,question,sources}))),data.inputSHA256);
    assert.equal(digest(inputs.map(c=>c.gold)),data.annotationsSHA256);
    const results=data.arms['balanced-v1'].all;
    assert.equal(results.n,inputs.length);
    assert.equal(results.structural,results.n);
    assert.equal(results.complete,results.n);
    assert.equal(results.cited,results.relevant);
    assert.equal(results.negativeSource+results.boilerplate+results.modelAttempts+results.modelCalls+results.networkAttempts,0);
    assert.deepEqual(data.comparison['balanced-v1'].support_lost,[]);
    assert.equal(data.comparison['balanced-v1'].changedPassage,0);
    for(const row of inputs){
      const source=id=>row.sources.find(s=>s.id===id);
      assert.equal(row.sources.length,new Set(row.sources.map(s=>s.url)).size);
      for(const span of row.gold.requiredSpans){
        assert.notEqual(span.sourceId,row.gold.negative);
        assert.equal(source(span.sourceId).content.split(span.text).length,2);
      }
    }
  }
  assert.equal(read('retention-first').arms['balanced-v1'].failed.length,4);
  assert.equal(read('retention-second').regression.failures.length,4);
  const replay=read('retention-regression');
  assert.equal(replay.complete,288);
  assert.equal(replay.retained,697);
});

test('the actual cycle abstains on all irrelevant sources and still records the fetched revision',async t=>{
  const {mkdtemp,readFile,rm}=await import('node:fs/promises');
  const {tmpdir}=await import('node:os');
  const {join}=await import('node:path');
  const {cycle}=await import('../src/director/session.mjs');
  const dir=await mkdtemp(join(tmpdir(),'tital-qualification-'));
  t.after(()=>rm(dir,{force:true,recursive:true}));
  const path=join(dir,'run.json');
  const source={url:'https://optics.example.org/sample',title:'Transmission measurement',publishDate:'2025-03-12'};
  const adapter=webAdapter('free',{TITAL_LOCAL_EVIDENCE:'balanced-v1'});
  const calls=[];
  adapter.invoke=async(role)=>{
    calls.push(role);
    if(role==='search')return {tokens:0,value:[source]};
    if(role==='fetch')return {tokens:0,value:{...source,content:main.replace('BL-73','BL-74')}};
    throw Error('Unexpected external operation');
  };
  const receipt=await cycle(path,{profile:'free',question:q,cycles:1},adapter);
  const state=JSON.parse(await readFile(path,'utf8')),last=state.runs.at(-1);
  assert.equal(receipt.reports[0].costs.cycle.calls,0);
  assert.ok(calls.every(k=>k==='fetch'||k==='search'));
  assert.equal(last.status,'NO_EVIDENCE');
  assert.equal(last.fetchedSnapshots.length,1);
  assert.equal(last.findings?.length??0,0);
  assert.equal(last.research.evidence.length,0);
  assert.ok(last.incidents.length&&last.incidents.every(i=>i.code==='EMPTY'));
});

// Exercise every topic through the real cycle, independent of saved scores.
// Vary layout and source order across topics to keep CI work bounded.
test('fresh offline cycles retain both citations on one layout of every development topic',async t=>{
  const {mkdtemp,readFile,writeFile,rm}=await import('node:fs/promises');
  const {tmpdir}=await import('node:os');
  const {join}=await import('node:path');
  const {fileURLToPath}=await import('node:url');
  const {spawnSync}=await import('node:child_process');
  const {assess}=await import('../scripts/retention-check.mjs');
  const dir=await mkdtemp(join(tmpdir(),'tital-clip-'));
  t.after(()=>rm(dir,{force:true,recursive:true}));
  const forms=(data,n)=>data.filter((_,i)=>i%n===Math.floor(i/n)%n);
  const subset=[...forms(panel(),4),...forms(challenges(),2)];
  assert.equal(new Set(subset.map(c=>c.clusterId)).size,40);
  const input=join(dir,'input.json'),out=join(dir,'out'),policy='balanced-v1';
  await writeFile(input,JSON.stringify(subset.map(({id,question,sources})=>({id,question,sources}))));
  const runner=fileURLToPath(new URL('../scripts/retention-runner.mjs',import.meta.url));
  const job=spawnSync(process.execPath,[runner,input,out,policy],{env:{PATH:process.env.PATH},encoding:'utf8'});
  assert.equal(job.status,0,job.stderr);
  for(const c of subset){
    const r=assess(c,JSON.parse(await readFile(join(out,c.id+'.json'),'utf8')),policy);
    assert.ok(r.complete&&r.structural,c.id);
    assert.equal(r.cited,r.relevant,c.id);
    assert.equal(r.negativeSource+r.boilerplate,0,c.id);
  }
});

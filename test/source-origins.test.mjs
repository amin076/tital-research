import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {assessOrigins} from '../scripts/origin-check.mjs';
import {createDirector,DAY} from '../src/director/model.mjs';
import {addTopic} from '../src/director/topics.mjs';
import {limits} from '../src/director/general.mjs';
import {tick} from '../src/director/engine.mjs';
import {scienceFixture} from '../src/director/science-fixture.mjs';
import {observeRunSources,applyLineageReview,recordMemory,reviewMemory,memoryEligibility,validateMemory} from '../src/director/memory.mjs';
import * as origins from '../src/director/provenance.mjs';
import {sha256} from '../evaluation/identity.mjs';
const T=Date.parse('2026-04-01T00:00:00Z');
function add(c,id,content){
  const snapshot={id,url:'https://'+id+'.example.org/data',publishDate:'2026-02-01',content,sha256:sha256(content)};
  const [r]=observeRunSources(c,{id,research:{snapshots:[snapshot]}},T).sources;
  return {sourceId:r.sourceId,version:r.version};
}
const operator={actor:'synthetic reviewer',reason:'Checked the acquisition record'};
const independent=(c,refs,eventId='pair')=>applyLineageReview(c,{sourceIds:refs.map(r=>r.sourceId),expectedVersions:refs,
  eventId,...operator,relation:'INDEPENDENT'},T+10);

test('a reviewed pair in the input cannot endorse a single cited source',async()=>{
  const s={...createDirector({now:T,limits:{tasksPerTick:1}}),domain:'GENERAL',limits:limits(),
    scientificControls:{schemaVersion:1,requireReviewedLineage:true}};
  const c=addTopic(s,{name:'Circuit audit',question:'How did the current change?',conditions:'Constant voltage'},T);
  const adapter={...scienceFixture,async invoke(role,args,ctx){
    const out=await scienceFixture.invoke(role,args,ctx);
    if(role==='claims')out.value[0].evidenceIds=out.value[0].evidenceIds.slice(0,1);
    if(role==='verify')out.value.supportIds=out.value.supportIds.slice(0,1);
    if(role==='audit')out.value={consistent:true,independent:true,relevantIds:args[0].evidence.map(x=>x.id),reason:'Synthetic favorable audit'};
    return out;
  }};
  async function run(now){
    c.active=true;c.gaps[0].dueAt=new Date(now).toISOString();
    await tick(s,adapter,async()=>{},{clock:()=>now,onlyGapId:c.gaps[0].id});
    return s.runs.at(-1);
  }
  await run(T);independent(c,c.provenance.sources.map(x=>({sourceId:x.id,version:x.latestVersion})));
  const r=await run(T+DAY);
  assert.equal(r.status,'AWAITING_HUMAN_REVIEW');
  assert.equal(r.findings[0].verdict,'INSUFFICIENT');
  assert.equal(r.audits.at(-1).citedLineage.sourceCount,1);
  assert.equal(r.audits.at(-1).pass,false);
});

test('a newly observed two-link origin path quarantines approved knowledge across restoration',()=>{
  const c={};const a=add(c,'alpha','First note.'),b=add(c,'beta','Second note.');
  independent(c,[a,b]);
  const stored=recordMemory(c,{kind:'claim',text:'A repeated measurement.',verdict:'SUPPORTED',sourceRefs:[a,b]},T+20);
  reviewMemory(c,{nodeId:stored.nodeId,expectedVersion:1,decision:'APPROVE',...operator},T+30);
  const bridge=add(c,'bridge','Original source: https://alpha.example.org/data\nDerived from: https://beta.example.org/data');
  const restored=JSON.parse(JSON.stringify(c));
  assert.equal(validateMemory(restored).valid,true);
  assert.equal(memoryEligibility(restored,stored.nodeId).eligible,false);
  const before=JSON.stringify(restored);
  const report=origins.inspectSourceLineage(restored,[a,b]);
  assert.equal(report.assessment.status,'NEEDS_REVIEW');
  assert.equal(report.paths[0].steps.length,2);
  assert.ok(report.paths[0].steps.every(s=>s.sourceRefs.some(r=>r.sourceId===bridge.sourceId)));
  assert.equal(report.pairwiseWitness.length,0);
  assert.equal(JSON.stringify(restored),before);
});

test('reviewed independence is not transitive, even when the two endpoints share no hints',()=>{
  const c={},refs=['red','green','blue'].map(k=>add(c,k,'Distinct record '+k));
  independent(c,refs.slice(0,2),'ab');independent(c,refs.slice(1),'bc');
  const ask=()=>origins.inspectSourceLineage(c,refs);
  assert.equal(ask().pairwiseWitness.length,2);
  independent(c,[refs[0],refs[2]],'ac');
  assert.equal(ask().pairwiseWitness.length,3);
  assert.deepEqual(ask(),origins.inspectSourceLineage(c,refs.toReversed()));
  assert.throws(()=>origins.inspectSourceLineage(c,[refs[0],refs[0]]),/distinct/u);
});

test('the original 27 expectations are retained and no common origin grants independence',async()=>{
  const report=async name=>JSON.parse(await readFile(new URL('../docs/origin-'+name+'.json',import.meta.url),'utf8'));
  const control=await report('control'),results=await report('results');
  assert.equal(control.scriptSHA256,sha256(await readFile(new URL('../scripts/origin-check.mjs',import.meta.url))));
  assert.equal(control.scriptSHA256,results.scriptSHA256);
  assert.equal(control.passed,13);assert.equal(control.failed.length,14);
  assert.deepEqual(assessOrigins(),results.rows);
  assert.deepEqual(results.failed,[]);assert.equal(results.passed,27);
});

test('legacy snapshot retry is stable and altered new copy signals fail validation',()=>{
  const c={};
  const x={id:'row',url:'https://example.org/a',content:'A short original entry.',publishDate:'2026-01-02'};
  origins.observeSource(c,x,{},T);
  const version=c.provenance.sources[0].versions[0],event=c.provenance.observations[0];
  delete version.copySignals;
  event.fingerprint=sha256(JSON.stringify({url:x.url,sha256:version.sha256,publishDate:x.publishDate,hints:[],snapshotId:x.id,runId:null}));
  const before=JSON.stringify(c);
  assert.ok(origins.observeSource(c,x,{},T+1).replayed);assert.equal(JSON.stringify(c),before);
  assert.equal(origins.observeSource(c,{...x,id:'same'}, {},T+2).version,1);
  origins.observeSource(c,{...x,id:'edited',content:'Updated text.'},{},T+3);
  c.provenance.sources[0].versions[1].copySignals=['0'.repeat(64)];
  assert.throws(()=>origins.validateProvenance(c),/does not match/u);
});

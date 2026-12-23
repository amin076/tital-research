import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm,readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {InMemoryTransport} from '@modelcontextprotocol/sdk/inMemory.js';
import {McpServer} from '@modelcontextprotocol/sdk/server/mcp.js';
import {z} from 'zod';
import {directorServer} from '../src/director/mcp.mjs';
import {parallelTool} from '../src/director/parallel-mcp.mjs';
import {withStore} from '../src/director/store.mjs';
import {limits} from '../src/director/general.mjs';
import {createDirector,DAY} from '../src/director/model.mjs';
import {bootstrapWorkspace} from '../src/director/probe.mjs';
import {addTopic} from '../src/director/topics.mjs';
import {tick,humanReview} from '../src/director/engine.mjs';
import {scienceFixture} from '../src/director/science-fixture.mjs';
import {applySourceNotice,applyLineageReview} from '../src/director/memory.mjs';
test('stdio tool policy and round trip via real MCP peers',async t=>{
 const d=await mkdtemp(join(tmpdir(),'tital-')),db=join(d,'state.sqlite');
 t.after(()=>rm(d,{recursive:true,force:true}));
 await withStore(db,(_,save)=>save({...createDirector(),domain:'GENERAL',limits:limits()}));
 for(const edit of [false,true]){
   const server=directorServer(db,{edit,execute:edit});
   const client=new Client({name:'test',version:'1'});
   const [a,b]=InMemoryTransport.createLinkedPair();await server.connect(b);await client.connect(a);
   try{
    const tools=(await client.listTools()).tools;
    const allowed=['research_agenda','research_memory','research_next_observation','research_questions','research_recall','research_run','research_status'];
    if(edit)allowed.push('research_topic','research_hypothesis','research_tick');
    assert.deepEqual(tools.map(t=>t.name).sort(),allowed.sort());
    assert.equal(tools.find(t=>t.name==='research_agenda').annotations.readOnlyHint,true);
    const call=async(name,args={})=>{
      const r=await client.callTool({name,arguments:args});
      assert.ok(!r.isError);return JSON.parse(r.content[0].text);
    };
    assert.equal((await call('research_status')).domain,'GENERAL');
    if(!edit)continue;
    const c=await call('research_topic',{name:'Physics',conditions:'Fixed voltage',question:'How does current change?'});
    const agenda=await call('research_agenda',{topicId:c.id});
    assert.equal(agenda.schedule.action,'MANUAL');
    assert.equal(agenda.scientificStatus,'UNVERIFIED');
    await call('research_hypothesis',{topicId:c.id,statement:'Current halves',prediction:'2 A',falsifier:'4 A',question:'Test double resistance'});
    assert.equal((await call('research_questions',{topicId:c.id})).length,2);
    const r=await call('research_tick');
    assert.ok((await call('research_run',{runId:r.runs[0]})).findings.length);
   }finally{await client.close();await server.close();}
 }
});
test('read-only stdio reports current memory invalidity alongside preserved historical approval',async t=>{
 const d=await mkdtemp(join(tmpdir(),'tital-stdio-validity-')),db=join(d,'state.json');
 t.after(()=>rm(d,{recursive:true,force:true}));
 const now=Date.parse('2026-12-01T00:00:00Z');
 const state={...createDirector({now,limits:{tasksPerTick:1}}),domain:'GENERAL',limits:limits(),scientificControls:{schemaVersion:1,requireReviewedLineage:true}};
 const company=addTopic(state,{name:'Instrument response',question:'How does current change?',conditions:'Fixed terminal voltage'},now);
 const adapter={...scienceFixture,async invoke(role,args,context){
  const out=await scienceFixture.invoke(role,args,context);
  if(role==='audit')out.value={consistent:true,independent:true,relevantIds:args[0].evidence.map(e=>e.id),reason:'Synthetic reviewer assertion, checked separately by lineage control'};
  return out;
 }};
 await tick(state,adapter,async()=>{},{clock:()=>now});
 const sourceIds=company.provenance.sources.map(source=>source.id);
 applyLineageReview(company,{sourceIds,expectedVersions:Object.fromEntries(company.provenance.sources.map(source=>[source.id,source.latestVersion])),relation:'INDEPENDENT',actor:'local operator',reason:'Reviewed the separate synthetic origins',eventId:'stdio-origin-review'},now+1);
 const gap=company.gaps[0];gap.dueAt=new Date(now+DAY).toISOString();company.active=true;
 const execution=await tick(state,adapter,async()=>{},{clock:()=>now+DAY,onlyGapId:gap.id});
 const run=state.runs.find(row=>row.id===execution.runs[0]),finding=run.findings.find(row=>row.verdict==='SUPPORTED');
 assert.ok(finding);
 humanReview(state,run.id,finding.claimId,'APPROVE','local operator','Reviewed the synthetic observation',now+DAY);
 const ref=finding.citations[0].sourceRef;
 applySourceNotice(company,{...ref,kind:'RETRACTION',actor:'local operator',reason:'The synthetic source was retracted',eventId:'stdio-source-retraction'},now+DAY+1);
 await withStore(db,async(_,save)=>save(state));
 const before=await readFile(db,'utf8'),server=directorServer(db),client=new Client({name:'stdio-current-validity-test',version:'1'});
 const [a,b]=InMemoryTransport.createLinkedPair();await server.connect(b);await client.connect(a);
 try{
  const listed=(await client.listTools()).tools;
  assert.equal(listed.find(tool=>tool.name==='research_memory').annotations.readOnlyHint,true);
  assert.equal(listed.some(tool=>tool.name==='research_memory_review'),false,'Read-only stdio must not acquire a scientific approval authority');
  const result=await client.callTool({name:'research_run',arguments:{runId:run.id}});assert.equal(!!result.isError,false);
  const report=JSON.parse(result.content[0].text),read=report.findings.find(row=>row.claimId===finding.claimId);
  assert.equal(read.humanStatus,'APPROVED');assert.equal(read.currentValidity.eligible,false);
  assert.ok(read.currentValidity.reasons.some(reason=>reason.includes('SOURCE_RETRACTION_NOTICE')));
  const memory=await client.callTool({name:'research_memory',arguments:{topicId:company.id,includeHistory:true}});assert.equal(!!memory.isError,false);
  const view=JSON.parse(memory.content[0].text);
  assert.ok(view.memory.pendingReview.some(node=>node.nodeId===finding.memoryNodeId));
  assert.ok(view.history.nodes.find(node=>node.id===finding.memoryNodeId).reviews.some(review=>review.decision==='APPROVE'));
  assert.equal(await readFile(db,'utf8'),before,'Inspecting current validity must preserve historical store bytes');
 }finally{await client.close();await server.close();}
});
test('MCP exact URL check never substitutes another document',async()=>{
 const server=new McpServer({name:'provider',version:'1'});
 server.registerTool('web_fetch',{inputSchema:{urls:z.array(z.string()),full_content:z.boolean()}},async()=>({content:[{type:'text',text:JSON.stringify({results:[{url:'https://example.org/b',full_content:'Wrong page'}]})}]}));
 const [a,b]=InMemoryTransport.createLinkedPair();await server.connect(b);
 await assert.rejects(parallelTool('fetch',{url:'https://example.org/a'},undefined,a),/exact/);
 await server.close();
});
test('cloud bootstrap creates a paused workspace only once',{skip:process.env.GOOGLE_CLOUD_PROJECT!=='demo-tital'||process.env.FIRESTORE_EMULATOR_HOST!=='127.0.0.1:8791'},async()=>{
 process.env.TITAL_WORKSPACE='bootstrap-test';
 const expected={ready:true,paused:true};
 assert.deepEqual(await bootstrapWorkspace(),expected);
 assert.deepEqual(await bootstrapWorkspace(),expected);
});

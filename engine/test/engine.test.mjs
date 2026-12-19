import test from 'node:test';
import assert from 'node:assert/strict';
import {research,roles} from '../engine.mjs';
import {openMemory} from '../memory.mjs';
import {provider} from '../providers.mjs';
import {parallel} from '../tools.mjs';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {McpServer} from '@modelcontextprotocol/sdk/server/mcp.js';
import {InMemoryTransport} from '@modelcontextprotocol/sdk/inMemory.js';
import {z} from 'zod';
const ids=['e1'],both=['e1','e2'];
function setup(){
 const calls=[];
 const answers={
 plan:{question:'Does extending a pendulum change period?',scope:'small angles'},
 search:{queries:['pendulum period length','pendulum period mass']},
 pattern:{pattern:'Longer period at greater length',confounder:'mass',ids},
 primary:{statement:'Period scales with square root of length',ratio:null,prediction:'Doubling length increases period',falsifier:'Unchanged period',ids},
 rival:{statement:'Only mass matters',ratio:1,prediction:'Period unchanged at fixed mass',falsifier:'Change with length alone',ids},
 design:{discriminates:true,test:'Hold mass fixed and double length',difference:'Ratio sqrt(2) versus one',limitations:'Idealisation'},
 critic:{challenge:'Check independent fixed mass measurements',query:'pendulum fixed mass period',ids},
 judge:{primary:'consistent',rival:'contrary',primaryIds:both,rivalIds:both,reason:'Length varied at fixed mass'},
 reflect:{gap:'Damping unknown',next:'Repeat with varying drag',lesson:'Record amplitude'}
 };
 const model={name:'scripted',async generate({role,data}){
  calls.push({role,data});
  if(role==='extract')return {value:{quotes:data.documents.map(d=>({doc:d.id,quote:d.body}))}};
  return {value:answers[role]};
 }};
 let i=0;
 const tools={async search(){i++;return [{url:'https://example.org/'+i,origin:'lab'+i,body:i===1?'Longer length increased period.':'Fixed mass, longer period.'}]},
 async measure(){return {method:'Ideal pendulum equation, 1 m to 2 m',result:String(Math.sqrt(2)),source:'analytical model, not independent evidence'}}};
 return {calls,answers,config:{topic:'Pendulum',scope:'physics',models:{default:model},tools}};
}
test('two passes, distinct roles, reviewed memory and no fabricated token counts',async()=>{
 const memory=openMemory(':memory:');
 const {config}=setup();const r=await research({...config,memory});
 assert.equal(r.status,'PROVISIONAL');assert.equal(new Set(r.log.map(x=>x.role)).size,roles.length);
 assert.equal(r.searches,2);assert.equal(r.log.length,11);assert.equal(r.log[0].usage,null);
 assert.equal(memory.recall(r.key)[0].lesson,undefined);memory.approve(r.id);
 const b=setup();await research({...b.config,memory});assert.ok(b.calls[0].data.history[0].lesson);
 assert.equal(memory.recall('another').length,0);memory.close();
});
test('reject false evidence, repeated hypotheses and overspending',async()=>{
 for(const [change,message] of [[x=>x.answers.primary.ids=['missing'],/Unknown evidence/],[x=>x.answers.rival=x.answers.primary,/Duplicate/],[x=>x.config.maxCalls=1,/budget/],[x=>x.config.models.extract={generate:async()=>({value:{quotes:[{doc:'d1',quote:'invented'}]}})},/Unverified/]]){
  const x=setup();change(x);await assert.rejects(research(x.config),message);
 }
});
test('shared origin cannot corroborate',async()=>{
 const {config}=setup(),f=config.tools.search;
 config.tools.search=async()=>[ {...(await f())[0],origin:'same'} ];
 assert.equal((await research(config)).status,'INSUFFICIENT');
});
test('real MCP protocol over memory transport with simulated provider',async()=>{
 const client=new Client({name:'test',version:'1'}),server=new McpServer({name:'mock',version:'1'});
 server.registerTool('web_search',{inputSchema:{objective:z.string(),search_queries:z.array(z.string())}},async()=>({content:[{type:'text',text:JSON.stringify({results:[{url:'https://example.org/',excerpts:['observed'],origin:'untrusted'}]})}]}));
 const [a,b]=InMemoryTransport.createLinkedPair();await server.connect(a);await client.connect(b);
 try{const [d]=await parallel(client).search({objective:'test',queries:['test']});assert.equal(d.body,'observed');assert.equal(d.origin,undefined)}
 finally{await client.close();await server.close()}
});
test('four model adapters capture provider usage with mocked HTTP',async()=>{
 for(const kind of ['gemini','anthropic','openai','local']){
 const text='{"a":1}',usage={total:5};
 const p=provider({kind,key:'fake',url:'http://localhost:8080/v1/chat/completions',model:'test',request:async()=>Response.json({usage,candidates:[{content:{parts:[{text}]}}],content:[{type:'text',text}],choices:[{message:{content:text}}]})});
 assert.deepEqual(await p.generate({system:'test'}),{value:{a:1},usage});
 }
});
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
test('SQLite reopening retains completed and failed attempts separately',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'titan-')),file=join(dir,'runs.db');
 let m=openMemory(file);
 try{
  const r=await research({...setup().config,memory:m});m.close();m=openMemory(file);
  assert.equal(m.get(r.id).observation.result,String(Math.sqrt(2)));
  await assert.rejects(research({...setup().config,memory:m,maxCalls:2}),/budget/);
  assert.deepEqual(m.recall(r.key).map(x=>x.status),['FAILED','PROVISIONAL']);
 }finally{m.close();rmSync(dir,{recursive:true,force:true})}
});
test('second topic routes a different verifier and a host-controlled numerical experiment',async()=>{
 const {config,answers}=setup();
 config.topic='Does halving the step improve the integral of x squared over [0,1]?';
 config.scope='numerical-analysis';
 const integrate=n=>Array.from({length:n},(_,i)=>((i+.5)/n)**2/n).reduce((a,b)=>a+b,0);
 let i=0;
 config.tools.search=async()=>[{origin:++i===1?'simulation':'theorem',url:'https://example.org/'+i,body:i===1?'Midpoint samples approximate a quadratic integral.':'For constant second derivative midpoint error scales as h squared.'}];
 Object.assign(answers,{
 plan:{question:config.topic,scope:config.scope},search:{queries:['midpoint rule convergence','quadratic quadrature error']},
 pattern:{pattern:'Midpoint error shrinks',confounder:'roundoff',ids},
 primary:{statement:'Quadratic convergence',ratio:0.25,prediction:'Error drops fourfold',falsifier:'Error drops twofold',ids},
 rival:{statement:'Linear convergence',ratio:0.5,prediction:'Error drops twofold',falsifier:'Error drops fourfold',ids},
 design:{discriminates:true,test:'Compare 8 and 16 panels',difference:'Ratio 4 or 2',limitations:'Only x squared'},
 critic:{challenge:'Find exact error',query:'midpoint error theorem',ids},
 reflect:{gap:'Other functions',next:'Try cubics',lesson:'Check precision'}});
 config.tools.measure=async()=>({method:'Midpoint sum vs exact integral',source:'local computation',result:String((1/3-integrate(8))/(1/3-integrate(16)))});
 config.models.judge={name:'numerical-check',async generate({data}){
  assert.ok(Math.abs(Number(data.observation.result)-4)<1e-9);
  return {value:{primary:'consistent',rival:'contrary',primaryIds:both,rivalIds:both,reason:'Computed ratio near four'}};
 }};
 const r=await research(config);
 assert.equal(r.verdict.rival,'contrary');assert.ok(r.log.some(x=>x.model==='numerical-check'));
});
test('pre-registered measurement overrides a misleading model verdict',async()=>{
 const {config}=setup();
 Object.assign(config.tools,{
  predictions:()=>({unit:'ratio',primary:1,rival:2}),
  measure:()=>({unit:'ratio',method:'first',source:'instrument',samples:[1,2,3],result:'2'}),
  replicate:()=>({unit:'ratio',method:'second',source:'other',result:'2'}),
  claims:()=>[true,false].map((value,i)=>({id:'e'+(i+1),value,unit:'boolean',context:'trial',metric:'changed'}))
 });
 const r=await research(config);
 assert.equal(r.status,'CONTESTED');assert.equal(r.review.replication.status,'AGREES');
 assert.equal(r.review.stats.sd,1);assert.equal(r.review.conflicts[0].kind,'opposition');
 assert.equal(r.review.knowledge.documents.length,2);
 assert.equal(r.review.causal.decision,'NO_CAUSAL_INFERENCE');
 assert.deepEqual(r.review.numeric.disagreements,['primary','rival']);
 assert.ok(r.evaluation.needsReview);
});
test('independent replication failure blocks provisional result',async()=>{
 const {config}=setup();
 config.tools.measure=()=>({unit:'s',result:'4',method:'timer',source:'A'});
 config.tools.replicate=()=>({unit:'s',result:'2',method:'video',source:'B'});
 assert.equal((await research(config)).status,'CONTESTED');
});
test('one duplicate can be repaired within the explicit budget',async()=>{
 const {config,answers}=setup();
 config.models.rival={name:'repair',generate:async({data})=>({value:data.rejectedDuplicate?answers.rival:answers.primary})};
 const r=await research(config);assert.equal(r.log.length,12);
});
test('quantitative gate handles both hypothesis orders and differing units',async()=>{
 const {adjudicate,contradictions,statistics}=await import('../specialists.mjs');
 const {default:cases}=await import('../bench/cases.json',{with:{type:'json'}});
 for(const [i,x] of cases.entries()){
  const measurement={result:String(x.readings[1]/x.readings[0]),unit:'ratio'};
  const expected=i===1?{primary:'contrary',rival:'consistent'}:{primary:'consistent',rival:'contrary'};
  const spec={unit:'ratio',primary:x.ratios[0],rival:x.ratios[1]};
  assert.deepEqual(adjudicate(measurement,spec,expected,0).expected,expected);
  assert.equal(adjudicate(measurement,{...spec,unit:'seconds'},expected,0),null);
 }
 const fact={id:'a',metric:'period',context:'trial 1',unit:'s',value:1};
 assert.equal(contradictions([{id:'a'}],[fact,{...fact,value:3,context:'trial 2'}]).length,0);
 assert.equal(contradictions([{id:'a'}],[fact,{...fact,value:3}]).length,1);
 assert.equal(statistics({samples:[2]}).sd,null);
});
test('same current ratio under different mechanisms triggers one retry before design',async()=>{
 const {answers,config,calls}=setup();
 config.topic='Double resistance at fixed voltage';
 answers.primary={...answers.primary,statement:'Ohm law',prediction:'Current halves',ratio:0.5};
 answers.rival={...answers.rival,statement:'Drift velocity drops',prediction:'Current decreases by 50 percent',ratio:0.5};
 await assert.rejects(research(config),/Duplicate rival/);
 assert.equal(calls.filter(x=>x.role==='rival').length,2);
 assert.ok(!calls.some(x=>x.role==='design'));
});
test('non-discriminating designs and overlapping locked intervals stop before measurement',async()=>{
 for(const qualitative of [true,false]){
  const {answers,config}=setup();
  if(qualitative) answers.design.discriminates=false;
  else Object.assign(config.tools,{predictions:()=>({unit:'ratio',primary:1,rival:1.2}),tolerance:0.1});
  config.tools.measure=()=>assert.fail('should not measure');
  await assert.rejects(research(config),qualitative?/cannot distinguish/:/overlap/);
 }
});
test('distinct ratios in the same direction pass but one origin remains insufficient',async()=>{
 const {answers,config}=setup();
 Object.assign(answers.primary,{ratio:2,prediction:'Period doubles'});
 Object.assign(answers.rival,{ratio:4,prediction:'Period quadruples',statement:'Linear relationship'});
 const search=config.tools.search;
 config.tools.search=async q=>(await search(q)).map(d=>({...d,origin:'shared'}));
 assert.equal((await research(config)).status,'INSUFFICIENT');
});

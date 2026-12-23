import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm,readFile} from 'node:fs/promises';
import {withStore} from '../src/director/store.mjs';
import {createDirector} from '../src/director/model.mjs';
import {addTopic} from '../src/director/topics.mjs';
import {scientificActions} from '../src/director/research-controls.mjs';
import {observeRunSources,recordMemory,reviewMemory,applySourceNotice} from '../src/director/memory.mjs';
import {registerProtocol,nextObservation} from '../src/director/protocol.mjs';

const T=Date.parse('2026-01-01T00:00:00Z');
const base={left:'voltage',right:'heat',via:['current','color'],context:['dry chamber']};
async function fixture(t){
 const dir=await mkdtemp('/tmp/tital-link-');t.after(()=>rm(dir,{recursive:true,force:true}));
 const path=dir+'/lab.json',state={...createDirector(),domain:'GENERAL'};
 const c=addTopic(state,{name:'Circuit',question:'Which conditions matter?',conditions:'dry chamber'},T);
 const refs=observeRunSources(c,{id:'run',research:{snapshots:['first','second','first','other'].map((name,i)=>({
   id:'sensor'+i,url:'https://lab'+i+'.example.org/log',content:'Synthetic table '+name,publishDate:'2025-01-01'}))}},T).sources;
 function add(text,index,scope='SCIENTIFIC_CLAIM',verdict='SUPPORTED'){
   const r=recordMemory(c,{kind:'claim',text,verdict,sourceRefs:[refs[index]]},T);
   if(scope)reviewMemory(c,{nodeId:r.nodeId,expectedVersion:r.version,decision:'APPROVE',actor:'operator',
     reviewScope:scope,reason:'Synthetic development only'},T);
 }
 add('In the dry chamber voltage varied with current.',0);
 const read=async input=>{
   await withStore(path,(_,save)=>save(state));
   const before=await readFile(path,'utf8');
   const [schema,handler]=scientificActions(path).research_memory;
   const result=await handler(schema.parse({topicId:c.id,...input}));
   assert.equal(await readFile(path,'utf8'),before);
   return result;
 };
 return {c,refs,add,read,preview:async(bridge=base)=>(await read({bridge})).links};
}

test('two reviewed co-mentions yield only a test question and recheckable protocol premises',async t=>{
 const {c,refs,add,read,preview}=await fixture(t);
 add('In the dry chamber current varied with heat.',1);
 const before=JSON.stringify(c);
 const a=await preview(),[p,q]=a.proposals;
 assert.equal(a.scientificStatus,'UNVERIFIED');assert.equal(p.status,'QUESTION_ONLY');
 assert.equal(p.reviewedIndependentPairExists,false);
 assert.equal(p.memoryBasis.length,2);assert.ok(q.issues.includes('MISSING_LEFT'));
 assert.equal((await read({clauses:p.premises})).citationAudit.intact,2);
 assert.deepEqual(await preview(),a);
 assert.equal(JSON.stringify(c),before);
 const member=(id,b)=>({id,clusterId:id,sha256:b.repeat(64),availableAt:'2025-10-15T00:00:00Z'});
 const spec={id:'circuit',conditions:c.conditions,question:p.question,asOf:new Date(T).toISOString(),memoryBasis:p.memoryBasis,
   method:{id:'synthetic',implementationSHA256:'a'.repeat(64)},maximumAttempts:3,maximumCost:3,
   partitions:{development:[member('d','b')],evaluation:[member('e','c')]},
   observations:['low','high'].map(id=>({id,metric:'heat',unit:'J',cost:1,tolerance:.05})),
   hypotheses:[{id:'response',statement:'Increasing',predictions:{low:1,high:2}},
     {id:'null',statement:'Constant',predictions:{low:1,high:1}}]};
 registerProtocol(c,spec,'operator',T);
 applySourceNotice(c,{...refs[1],kind:'RETRACTION',reason:'Synthetic correction',actor:'operator'},T+1);
 assert.equal(nextObservation(c,spec.id).status,'REVIEW_PROTOCOL_BASIS');
 assert.equal((await preview()).proposals[0].status,'REVIEW_REQUIRED');
 assert.equal((await read({clauses:p.premises})).citationAudit.intact,1);
});
test('shared origin, attribution, conflicting and directly mentioned endpoints cannot earn new links',async t=>{
 const {add,preview}=await fixture(t);
 add('In the dry chamber current and heat varied.',2);
 assert.deepEqual((await preview()).proposals[0].issues,['NO_TRACEABLE_PAIR_WITH_DISJOINT_GROUPS']);
 add('In a wet chamber current and heat varied.',1);
 assert.equal((await preview()).proposals[0].status,'REVIEW_REQUIRED');
 add('A dry chamber report mentions heat and current.',1,'SOURCE_PROVENANCE');
 add('In another dry chamber current and heat were uncorrelated.',1);
 assert.ok((await preview()).proposals[0].issues.includes('INSPECT_NON_SCIENTIFIC_OR_CONFLICTING_MATCH'));
 add('In the dry chamber heat may track voltage.',3,null,'MIXED');
 assert.ok((await preview()).proposals.every(p=>p.issues.includes('INSPECT_DIRECT_MATCH')&&!p.memoryBasis));
});
test('incomplete display windows remain explicit and repeated or unscoped concepts are rejected',async t=>{
 const {add,preview}=await fixture(t);
 for(let i=0;i<6;i++)add('In dry chamber run '+i+' current varied with heat.',1);
 assert.deepEqual((await preview()).proposals[0].issues,['INCOMPLETE_REVIEWED_WINDOW']);
 for(const patch of [{context:[]},{via:['voltage']},{via:['applied voltage']},{via:['dry chamber sensor']},{via:['a','b','c','d']},{via:['x','x']},{extra:true}])
   await assert.rejects(preview({...base,...patch}));
});

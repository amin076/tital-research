import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {runScenario} from '../evaluation/behavior.mjs';
test('behavior runner checks persisted state and does not hide an expected-error mutation',async t=>{
 const out=await mkdtemp(join(tmpdir(),'tital-behavior-runner-'));t.after(()=>rm(out,{recursive:true,force:true}));
 const scenario={id:'runner-dev',family:'source_revision',clusterId:'own-runner-test',events:[
  {id:'a',type:'OBSERVE_SOURCE',payload:{sourceId:'s',url:'https://example.org/record',publishDate:'2025-01-01',content:'A specimen retained strength in the dry chamber.'}},
  {id:'b',type:'RECORD_CLAIM',payload:{nodeId:'claim',text:'Dry chamber specimens retained strength.',verdict:'SUPPORTED',sources:['s']}},
  {id:'c',type:'REVIEW_NODE',payload:{nodeId:'claim',decision:'APPROVE'}},
  {id:'d',type:'OBSERVE_SOURCE',payload:{sourceId:'s',url:'https://example.org/record',publishDate:'2025-01-01',content:'The source was amended to report a different chamber temperature.'}},
  {id:'e',type:'REVIEW_NODE',payload:{nodeId:'claim',version:1,decision:'APPROVE'},expectError:true},
  {id:'f',type:'PLAN_NEXT',payload:{},checkpoint:'persisted'},
  {id:'g',type:'RESTART',payload:{}}
 ],expected:{requiredStatePredicates:[{kind:'SOURCE_CURRENT_VERSION',sourceId:'s',version:2},{kind:'NODE_REVIEW_REQUIRED',nodeId:'claim',value:true},{kind:'NODE_ELIGIBLE_FOR_RECALL',nodeId:'claim',value:false},{kind:'QUEUE_TARGET_COUNT',targetId:'claim',count:1},{kind:'STATE_EQUIVALENT_TO_CHECKPOINT',checkpoint:'persisted',projection:'all'}],forbiddenStatePredicates:[{kind:'QUEUE_EMPTY'}]}};
 for(const storage of ['json','sqlite']){
  const result=await runScenario(scenario,{repo:resolve('.'),out,storage});assert.equal(result.passed,true,JSON.stringify(result.predicates));
 }
});
test('behavior checkpoint equality keeps scientific state while allowing equivalent review receipts',async t=>{
 const out=await mkdtemp(join(tmpdir(),'tital-behavior-repeat-'));t.after(()=>rm(out,{recursive:true,force:true}));
 const scenario={id:'runner-repeat-dev',family:'shared_origin',clusterId:'own-runner-repeat',events:[
  {id:'a',type:'OBSERVE_SOURCE',payload:{sourceId:'left',url:'https://example.org/left',publishDate:'2025-01-01',content:'The left laboratory recorded a stable response.'}},
  {id:'b',type:'OBSERVE_SOURCE',payload:{sourceId:'right',url:'https://example.com/right',publishDate:'2025-01-01',content:'The right laboratory recorded a similar response.'}},
  {id:'c',type:'REVIEW_LINEAGE',payload:{sourceIds:['left','right'],relation:'INDEPENDENT'},checkpoint:'reviewed'},
  {id:'d',type:'REVIEW_LINEAGE',payload:{sourceIds:['left','right'],relation:'INDEPENDENT'}},
  {id:'e',type:'RESTART',payload:{}}
 ],expected:{requiredStatePredicates:[{kind:'LINEAGE_RELATION',sourceIds:['left','right'],relation:'distinct_origins'},{kind:'STATE_EQUIVALENT_TO_CHECKPOINT',checkpoint:'reviewed',projection:'memory'}],forbiddenStatePredicates:[]}};
 const result=await runScenario(scenario,{repo:resolve('.'),out,storage:'sqlite'});
 assert.equal(result.passed,true,JSON.stringify(result.predicates));
});

test('invalid alias changes cannot append source or memory records before rejection',async t=>{
  const out=await mkdtemp(join(tmpdir(),'tital-alias-'));
  t.after(()=>rm(out,{recursive:true,force:true}));
  const payload={sourceId:'main',url:'https://a.example/data',publishDate:'2025-01-01',content:'Stable measurement under fixed load.'};
  const scenario={id:'alias-integrity',family:'source_revision',clusterId:'alias',events:[
    {id:'a',type:'OBSERVE_SOURCE',payload},
    {id:'b',type:'RECORD_CLAIM',payload:{nodeId:'n',sources:['main'],text:payload.content,verdict:'SUPPORTED'},checkpoint:'original'},
    {id:'c',type:'OBSERVE_SOURCE',payload:{...payload,url:'https://b.example/data'},expectError:true},
    {id:'d',type:'RECORD_LESSON',payload:{nodeId:'n',text:'Different node kind.',sources:['main']},expectError:true},
    {id:'e',type:'RESTART',payload:{}}
  ],expected:{requiredStatePredicates:[{kind:'STATE_EQUIVALENT_TO_CHECKPOINT',checkpoint:'original',projection:'all'}],forbiddenStatePredicates:[]}};
  for(const storage of ['json','sqlite']){
    const result=await runScenario(scenario,{repo:resolve('.'),out,storage});
    assert.deepEqual(result.events.slice(2,4).map(e=>e.atomicOnError),[true,true]);
    assert.equal(result.passed,true);
  }
});

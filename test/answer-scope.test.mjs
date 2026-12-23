import test from 'node:test';
import assert from 'node:assert/strict';
import {auditAnswerScope,observeRunSources,recordMemory,reviewMemory,applySourceNotice} from '../src/director/memory.mjs';
import {protocolMemoryBasis} from '../src/director/protocol.mjs';

function fixture(){
 const c={knowledge:[],hypotheses:[],lessons:[]};
 const facts=['Load A is 6 mA.','Load B is 2 mA.','Supply is 3 V.'].map((text,i)=>{
   const id='bench'+i;
   const [source]=observeRunSources(c,{id,research:{snapshots:[{id,content:text,
     url:'https://'+id+'.example/report',publishDate:'2026-01-01'}]}},1000).sources;
   const {nodeId,version}=recordMemory(c,{kind:'claim',text,verdict:'SUPPORTED',sourceRefs:[source]},1001);
   reviewMemory(c,{nodeId,expectedVersion:version,decision:'APPROVE',actor:'curator',reason:'Synthetic statement'},1002);
   return {id,text,pin:protocolMemoryBasis(c,nodeId),sourceRefs:[{sourceId:source.sourceId,version:1}]};
 });
 return {c,facts};
}
test('all facts can be reported with no valid citation, independently of order or id',()=>{
 const {c,facts:[a,b]}=fixture(),saved=structuredClone(c);
 const answer=[{...b,id:a.id,sourceRefs:a.sourceRefs},{...a,id:b.id,sourceRefs:b.sourceRefs}];
 const r=auditAnswerScope(c,{required:[a,b],answer});
 assert.equal(r.statementRecall,1);
 assert.equal(r.boundRecall,0);
 assert.equal(r.answerBindingRate,0);
 assert.equal(r.currentReviewMatches,2);
 assert.equal(r.status,'REVIEW_REQUIRED');
 assert.deepEqual(c,saved);
});
test('all 64 subset pairs preserve explicit omissions, extras and undefined rates',()=>{
 const {c,facts}=fixture();
 const subset=n=>facts.filter((_,i)=>n&(1<<i));
 for(let i=0;i<8;i++)for(let j=0;j<8;j++){
   const required=subset(i),answer=subset(j).reverse();
   const r=auditAnswerScope(c,{required,answer});
   assert.equal(r.missing.length,subset(i&~j).length);
   assert.equal(r.outside.length,subset(j&~i).length);
   assert.ok(r.outside.every(x=>x.bound));
   assert.equal(r.answerBindingRate,j?1:null);
   assert.equal(r.statementRecall,i?subset(i&j).length/required.length:null);
   assert.equal(r.boundRecall,r.statementRecall);
   assert.equal(r.status,i!==j?'REVIEW_REQUIRED':i?'INVENTORY_MATCH':'NO_FINDINGS_EXPECTED');
 }
});
test('no response cannot hide obsolete references or an invalid scoring authority',()=>{
 const {c,facts:[a,b]}=fixture();
 assert.throws(()=>auditAnswerScope(c,{answer:[]}));
 assert.throws(()=>auditAnswerScope(c,{required:[],answer:[a,a]}));
 applySourceNotice(c,{...a.sourceRefs[0],kind:'CORRECTION',actor:'curator',reason:'Updated benchmark'},2000);
 for(const answer of [[],[b]]){
   const r=auditAnswerScope(c,{required:[a,b],answer});
   assert.equal(r.status,'INVALID_INVENTORY');
   assert.equal(r.blocked.length,1);
   assert.equal(r.statementRecall,null);
   assert.equal(r.boundRecall,null);
   assert.equal(r.answerBindingRate,null);
 }
});

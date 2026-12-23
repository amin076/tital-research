import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {observeRunSources,recordMemory,reviewMemory,applyLineageReview,applySourceNotice,memoryEligibility,recallMemory} from '../src/director/memory.mjs';
for(const kind of ['CORRECTION','RETRACTION']) test(`intermediary ${kind} queues dependent knowledge for review`,()=>{
 const c={knowledge:[],hypotheses:[],lessons:[]};
 const snapshots=['a','b','bridge'].map(id=>({id,url:`https://${id}.example/report`,content:`Original acquisition record ${id}.`,publishDate:'2026-01-01',sha256:createHash('sha256').update(`Original acquisition record ${id}.`).digest('hex')}));
 const [a,b,bridge]=observeRunSources(c,{id:'run1',research:{snapshots}},1000).sources;
 for(const refs of [[a,bridge],[bridge,b]]) applyLineageReview(c,{sourceIds:refs.map(r=>r.sourceId),expectedVersions:refs,relation:'SHARED_ORIGIN',originId:'one-study',actor:'Amin',reason:'Checked original records'},1100);
 const claim=recordMemory(c,{kind:'claim',text:'The acquisition accounts share one origin.',verdict:'SUPPORTED',sourceRefs:[a,b]},1200);
 const approve=r=>reviewMemory(c,{nodeId:r.nodeId,expectedVersion:r.version,decision:'APPROVE',reviewScope:'SOURCE_PROVENANCE',actor:'Amin',reason:'Checked attribution'},1300);
 approve(claim);
 const lesson=recordMemory(c,{kind:'lesson',text:'Treat the acquisition accounts as one origin.',dependsOn:[claim.nodeId]},1400);approve(lesson);
 const history=structuredClone(c.scientificMemory.nodes.find(n=>n.id===claim.nodeId).versions[0]);
 const result=applySourceNotice(c,{sourceId:bridge.sourceId,version:bridge.version,kind,actor:'Amin',reason:'Intermediary is invalid'},1500);
 assert.deepEqual(new Set(result.invalidatedNodeIds),new Set([claim.nodeId,lesson.nodeId]));
 const restored=JSON.parse(JSON.stringify(c));
 for(const r of [claim,lesson]) assert.equal(memoryEligibility(restored,r.nodeId).eligible,false);
 assert.equal(recallMemory(restored,'acquisition').claims.length,0);
 assert.deepEqual(restored.scientificMemory.nodes.find(n=>n.id===claim.nodeId).versions[0],history);
 const before=JSON.stringify(restored);
 applySourceNotice(restored,{sourceId:bridge.sourceId,version:bridge.version,kind,actor:'Amin',reason:'Intermediary is invalid'},1600);
 assert.equal(JSON.stringify(restored),before);
});

function reports(contents){
  const c={knowledge:[],hypotheses:[],lessons:[]};
  const snapshots=contents.map((content,i)=>({id:'s'+i,url:'https://s'+i+'.example/report',content,
    publishDate:'2026-01-01',sha256:createHash('sha256').update(content).digest('hex')}));
  return [c,...observeRunSources(c,{id:'run1',research:{snapshots}},1000).sources];
}
const approve=(c,r)=>reviewMemory(c,{nodeId:r.nodeId,expectedVersion:r.version,decision:'APPROVE',
  actor:'Amin',reason:'Checked current accounts'},1400);

test('identical reports stay discoverable for lineage repair without corroboration',()=>{
  const [c,a,b]=reports(['Seven pulses.','Seven pulses.']);
  const claim=recordMemory(c,{kind:'claim',text:'Pulse counts agree.',verdict:'SUPPORTED',sourceRefs:[a,b]},1200);
  assert.throws(()=>approve(c,claim),/SOURCE_LINEAGE_UNRESOLVED/);
  recordMemory(c,{kind:'lesson',text:'Later comparison.',dependsOn:[claim.nodeId]},1500);
  const saved=JSON.parse(JSON.stringify(c)),result=recallMemory(saved,'Pulse',{limit:1});
  assert.deepEqual(saved,c);
  assert.equal(result.claims.length+result.lessons.length,0);
  assert.equal(result.avoid[0].nodeId,claim.nodeId);
  const [group]=result.avoid[0].lineageReview;
  assert.equal(group.origin,'UNRESOLVED');
  assert.equal(group.independentCorroboration,false);
  assert.deepEqual(group.reasons,['IDENTICAL_CONTENT']);
  assert.equal(group.sourceRefs.length,2);
});

test('a reviewed parent covers only its own group and loses authority on correction',()=>{
  const [c,a,b,d,e]=reports(['First account.','Second account.','Context.','Context.']);
  applyLineageReview(c,{sourceIds:[a.sourceId,b.sourceId],expectedVersions:[a,b],
    relation:'SHARED_ORIGIN',originId:'series',actor:'Amin',reason:'One acquisition'},1100);
  const parent=recordMemory(c,{kind:'claim',text:'Two accounts.',verdict:'SUPPORTED',sourceRefs:[a,b]},1200);
  approve(c,parent);
  const lesson=recordMemory(c,{kind:'lesson',text:'Keep context.',sourceRefs:[d],dependsOn:[parent.nodeId]},1400);
  approve(c,lesson);
  const bad=recordMemory(c,{kind:'lesson',text:'Extra copy.',sourceRefs:[d,e],dependsOn:[parent.nodeId]},1400);
  assert.throws(()=>approve(c,bad),/SOURCE_LINEAGE_UNRESOLVED/);
  const saved=JSON.parse(JSON.stringify(c));
  const [row]=recallMemory(saved,'context').lessons;
  assert.equal(row.nodeId,lesson.nodeId);
  assert.equal(row.sufficientIndependentEvidence,false);
  applySourceNotice(saved,{sourceId:b.sourceId,version:b.version,kind:'CORRECTION',actor:'Amin',reason:'Changed'},1500);
  assert.equal(recallMemory(saved,'context').lessons.length,0);
});

test('operator may attribute exact copies without approving independence or an unrestricted lesson',()=>{
  const [c,a,b,d]=reports(['Eight records.','Eight records.','Nine records.']);
  const claim=recordMemory(c,{kind:'claim',text:'Both reports list eight records.',verdict:'SUPPORTED',sourceRefs:[a,b]},1200);
  const attribute=r=>reviewMemory(c,{nodeId:r.nodeId,expectedVersion:r.version,decision:'APPROVE',
    reviewScope:'SOURCE_PROVENANCE',actor:'Amin',reason:'Checked the reported counts only'},1400);
  assert.throws(()=>approve(c,claim),/SOURCE_LINEAGE_UNRESOLVED/);
  attribute(claim);
  const lesson=recordMemory(c,{kind:'lesson',text:'Compare reported records only.',dependsOn:[claim.nodeId],sourceRefs:[d]},1400);
  assert.throws(()=>approve(c,lesson),/SOURCE_PROVENANCE/);
  attribute(lesson);
  const saved=JSON.parse(JSON.stringify(c));
  const result=recallMemory(saved,'records');
  assert.equal(result.claims.length,1);
  assert.equal(result.lessons.length,1);
  for(const item of [...result.claims,...result.lessons]){
    assert.equal(item.effectiveReviewScope,'SOURCE_PROVENANCE');
    assert.equal(item.sufficientIndependentEvidence,false);
    assert.equal(item.currentLineageBasis.reviewedSharedOrigin,false);
    assert.equal(item.reviewedEffectiveSourceGroupCount,0);
  }
  assert.throws(()=>approve(saved,claim),/SOURCE_LINEAGE_UNRESOLVED/);
  applySourceNotice(saved,{sourceId:a.sourceId,version:a.version,kind:'RETRACTION',actor:'Amin',reason:'Removed'},1600);
  assert.equal(recallMemory(saved,'records').claims.length,0);
  assert.equal(recallMemory(saved,'records').lessons.length,0);
});

import {auditClaimBindings} from '../src/director/memory.mjs';
import {protocolMemoryBasis} from '../src/director/protocol.mjs';
test('swapping the two citations in a fully reviewed answer cannot borrow support',()=>{
 const [c,a,b]=reports(['At ten seconds the sensor had 12 pulses.','At twenty seconds it had 21 pulses.']);
 function clause(id,text,r){
   const claim=recordMemory(c,{kind:'claim',text,verdict:'SUPPORTED',sourceRefs:[r]},1200);
   approve(c,claim);
   return {id,text,pin:protocolMemoryBasis(c,claim.nodeId),sourceRefs:[{sourceId:r.sourceId,version:r.version}]};
 }
 const x=clause('first','12 pulses at 10 s.',a),y=clause('second','21 pulses at 20 s.',b);
 const original=JSON.stringify(c);
 assert.equal(auditClaimBindings(c,[x,y]).intact,2);
 const swapped=[{...x,sourceRefs:y.sourceRefs},{...y,sourceRefs:x.sourceRefs}];
 const report=auditClaimBindings(c,swapped);
 assert.equal(report.withCurrentReview,2);
 assert.equal(report.withCitations,2);
 assert.equal(report.intact,0);
 assert.equal(report.status,'REVIEW_REQUIRED');
 assert.deepEqual(auditClaimBindings(JSON.parse(original),swapped),report);
 assert.equal(JSON.stringify(c),original);
 const empty=auditClaimBindings({},[{id:'open',text:x.text,sourceRefs:[]}]);
 assert.equal(empty.withCurrentReview,0);
 assert.equal(empty.intact,0);
 assert.equal(empty.status,'REVIEW_REQUIRED');
 assert.throws(()=>auditClaimBindings(c,[]));
});
test('a full reviewed source set survives reordering but no omission, padding or duplicate',()=>{
 const [c,a,b]=reports(['Shared record part A.','Shared record part B.']);
 applyLineageReview(c,{sourceIds:[a.sourceId,b.sourceId],expectedVersions:[a,b],
    relation:'SHARED_ORIGIN',originId:'study',actor:'operator',reason:'Two parts of a study'},1100);
 const text='The two logs cover the same trial.';
 const claim=recordMemory(c,{kind:'claim',text,verdict:'SUPPORTED',sourceRefs:[a,b]},1200);
 approve(c,claim);
 const pin=protocolMemoryBasis(c,claim.nodeId);
 const audit=sourceRefs=>auditClaimBindings(c,[{id:'trial',text,pin,sourceRefs}]);
 assert.equal(audit([b,a]).intact,1);
 for(const refs of [[a],[b],[a,b,a],[a,b,{sourceId:'unknown',version:1}],[]]){
   const result=audit(refs);
   assert.equal(result.intact,0);
   assert.equal(result.references,refs.length);
   assert.equal(result.rows[0].citations.length,refs.length);
 }
 reviewMemory(c,{nodeId:claim.nodeId,expectedVersion:1,decision:'APPROVE',actor:'operator',
   eventId:'other',reason:'New decision on the same version'},1500);
 const out=audit([a,b]);
 assert.equal(out.withCurrentReview,1);
 assert.equal(out.intact,0);
 assert.ok(out.rows[0].issues.includes('REVIEW_CHANGED'));
});

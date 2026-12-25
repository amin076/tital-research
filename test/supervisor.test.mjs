import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createDirector,DAY,selectTask} from '../src/director/model.mjs';
import {addTopic,decideTask} from '../src/director/topics.mjs';
import {observeRunSources,recordMemory,reviewMemory,applySourceNotice,memoryStatus} from '../src/director/memory.mjs';
import {configureAutonomy,synchronizeCorrections,planNext,recordOutcome,prepareAutonomy,validateAutonomy,supervisorStatus} from '../src/director/supervisor.mjs';
const T=Date.parse('2026-01-01T00:00:00Z'), hash=x=>createHash('sha256').update(x).digest('hex');
function setup(){const s={...createDirector({now:T}),domain:'GENERAL'},c=addTopic(s,{name:'Material test',question:'Does the specimen remain stable?',conditions:'Fixed temperature and load'},T);return {s,c};}
function source(c,content='The specimen retained strength in the dry chamber.',runId='run-1'){
 return observeRunSources(c,{id:runId,research:{snapshots:[{id:'doc-'+runId,url:'https://example.org/material',content,sha256:hash(content),publishDate:'2025-01-01'}]}},T).sources[0];
}
function reviewed(c,ref,key='strength'){
 const n=recordMemory(c,{kind:'claim',key,text:'The specimen remains stable in the dry chamber.',verdict:'SUPPORTED',sourceRefs:[{sourceId:ref.sourceId,version:ref.version}]},T);
 reviewMemory(c,{nodeId:n.nodeId,expectedVersion:n.version,decision:'APPROVE',actor:'reviewer',reason:'Checked synthetic source'},T);return n;
}
test('unreviewed fresh memory does not create a spurious source-correction loop',()=>{
 const {s,c}=setup(),ref=source(c);recordMemory(c,{kind:'claim',text:'The specimen remains stable.',verdict:'INSUFFICIENT',sourceRefs:[ref]},T);
 synchronizeCorrections(s,c,T);assert.equal(c.autonomy.queue.length,0);assert.equal(c.gaps.length,1);
});
test('correction creates one bounded recheck and remains idempotent across restart',()=>{
 let {s,c}=setup();const ref=source(c),node=reviewed(c,ref);configureAutonomy(s,c,{enabled:true},'operator',T);
 applySourceNotice(c,{sourceId:ref.sourceId,version:1,kind:'CORRECTION',actor:'operator',reason:'Dry-only population',eventId:'notice1'},T);
 const first=planNext(s,c,T);assert.equal(first.action,'RECHECK_MEMORY');assert.equal(first.targetId,node.nodeId);assert.equal(first.conditions,c.conditions);
 const count=c.gaps.length;s=JSON.parse(JSON.stringify(s));c=s.companies[0];
 planNext(s,c,T);planNext(s,c,T);assert.equal(c.gaps.length,count);assert.equal(c.autonomy.queue.length,1);
});
test('separate corrected nodes with identical text retain separate dependency targets',()=>{
 const {s,c}=setup(),ref=source(c);const a=reviewed(c,ref,'first-assessment'),b=reviewed(c,ref,'second-assessment');
 applySourceNotice(c,{sourceId:ref.sourceId,version:1,kind:'CORRECTION',actor:'operator',reason:'Changed calibration',eventId:'notice1'},T);
 synchronizeCorrections(s,c,T);assert.equal(c.autonomy.queue.length,2);assert.equal(new Set(c.autonomy.queue.map(x=>x.gapId)).size,2);
 assert.deepEqual(new Set(c.autonomy.queue.map(x=>x.targetId)),new Set([a.nodeId,b.nodeId]));
});
test('operator pause, task admission and daily budgets override automatic research',()=>{
 const {s,c}=setup();configureAutonomy(s,c,{enabled:true,paused:true},'operator',T);prepareAutonomy(s,T);assert.equal(c.active,false);assert.equal(planNext(s,c,T).action,'PAUSED');
 configureAutonomy(s,c,{paused:false},'operator',T);s.usage['2026-01-01']={calls:s.policy.dailyCalls};assert.equal(planNext(s,c,T).action,'WAIT_BUDGET');
 s.usage={};c.gaps[0].admission='PENDING';assert.equal(planNext(s,c,T).action,'WAIT_DUE_TASK');
});
test('repeated unproductive runs cause persisted cooldown, not rejection of a hypothesis',()=>{
 const {s,c}=setup();configureAutonomy(s,c,{enabled:true,maxUnproductiveRuns:2},'operator',T);
 const run=id=>({id,gapId:c.gaps[0].id,status:'NO_EVIDENCE',learning:{freshEvidence:0},research:{snapshots:[]}});
 recordOutcome(s,c,run('run-a'),T);recordOutcome(s,c,run('run-b'),T);
 assert.equal(c.autonomy.phase,'WAITING_NEW_EVIDENCE');assert.equal(planNext(s,c,T).action,'WAIT_NEW_EVIDENCE');
 assert.ok(c.autonomy.outcomes.every(x=>x.scientificConclusion==='UNRESOLVED'));
 recordOutcome(s,c,run('run-b'),T);assert.equal(c.autonomy.outcomes.length,2);
 prepareAutonomy(s,T+s.policy.unresolvedDays*DAY);assert.equal(c.active,true);
});
test('a completed recheck awaits memory review and does not disappear on a pending revision',()=>{
 const {s,c}=setup();let ref=source(c);const node=reviewed(c,ref);configureAutonomy(s,c,{enabled:true},'operator',T);
 ref=source(c,'A corrected sample still retained strength, under dry conditions.','run-2');const next=planNext(s,c,T);
 recordOutcome(s,c,{id:'recheck',gapId:next.gapId,status:'AWAITING_HUMAN_REVIEW',learning:{freshEvidence:1}},T);
 const replacement=recordMemory(c,{kind:'claim',key:'strength',text:'The corrected specimen remains stable only in dry conditions.',verdict:'SUPPORTED',sourceRefs:[ref]},T);
 synchronizeCorrections(s,c,T);assert.equal(c.autonomy.queue[0].status,'AWAITING_REVIEW');
 reviewMemory(c,{nodeId:node.nodeId,expectedVersion:replacement.version,decision:'APPROVE',actor:'reviewer',reason:'Checked new synthetic version'},T);
 synchronizeCorrections(s,c,T);assert.equal(c.autonomy.queue[0].status,'RESOLVED');assert.equal(memoryStatus(c).counts.APPROVED,1);
});
test('source corrections never erase an existing provider backoff',()=>{
 const {s,c}=setup(),ref=source(c);reviewed(c,ref);source(c,'Corrected material data.','run-2');synchronizeCorrections(s,c,T);
 const item=c.autonomy.queue[0],gap=c.gaps.find(x=>x.id===item.gapId);gap.failures=2;gap.dueAt=new Date(T+DAY).toISOString();
 source(c,'Second corrected material data.','run-3');synchronizeCorrections(s,c,T);assert.equal(Date.parse(gap.dueAt),T+DAY);
});
test('invalid autonomy settings fail without creating a manager or changing topic activity',()=>{
 const {s,c}=setup(),before=JSON.stringify(c);assert.throws(()=>configureAutonomy(s,c,{enabled:true,maxCorrectionTasks:0},'operator',T));assert.equal(JSON.stringify(c),before);
});
test('the ordinary worker does not repeat a correction awaiting operator review',()=>{
 const {s,c}=setup(),ref=source(c);reviewed(c,ref);configureAutonomy(s,c,{enabled:true},'operator',T);
 source(c,'A revised material observation.','run-2');const next=planNext(s,c,T);
 recordOutcome(s,c,{id:'recheck',gapId:next.gapId,status:'AWAITING_HUMAN_REVIEW',learning:{freshEvidence:1}},T);
 c.gaps[0].admission='REJECTED';c.gaps.find(g=>g.id===next.gapId).dueAt=new Date(T).toISOString();
 assert.equal(selectTask(s,T+10*DAY),null);
 assert.equal(planNext(s,c,T+10*DAY).action,'WAIT_DUE_TASK');
});
test('a new source revision does not erase the operator rejection of a corrective task',()=>{
 let {s,c}=setup();const ref=source(c);reviewed(c,ref);s.reviewTasks=true;configureAutonomy(s,c,{enabled:true},'operator',T);
 source(c,'First revision of the source.','run-2');synchronizeCorrections(s,c,T);let gap=c.gaps.find(g=>g.origin==='MEMORY_CORRECTION');
 assert.equal(gap.admission,'PENDING');decideTask(s,c.id,gap.id,'REJECT','operator','Outside approved scope',T);
 assert.equal(gap.admissionReview.decision,'REJECT');const gapId=gap.id;
 s=JSON.parse(JSON.stringify(s));c=s.companies[0];gap=c.gaps.find(g=>g.id===gapId);s.reviewTasks=false;
 source(c,'Second revision of the source.','run-3');synchronizeCorrections(s,c,T);
 assert.equal(gap.admission,'REJECTED');
 assert.notEqual(planNext(s,c,T).gapId,gap.id);
 configureAutonomy(s,c,{paused:true},'operator',T);source(c,'A revision while the operator has paused the topic.','run-4');prepareAutonomy(s,T);
 assert.equal(gap.admission,'REJECTED');assert.equal(c.active,false);assert.equal(planNext(s,c,T).action,'PAUSED');assert.equal(selectTask(s,T),null);
});

test('a legacy rejection without a stored decision survives restart and a review-policy change',()=>{
 let {s,c}=setup();reviewed(c,source(c));s.reviewTasks=true;configureAutonomy(s,c,{enabled:true},'operator',T);
 source(c,'The first corrected legacy acquisition.','run-2');synchronizeCorrections(s,c,T);let gap=c.gaps.find(g=>g.origin==='MEMORY_CORRECTION');
 decideTask(s,c.id,gap.id,'REJECT','operator','The corrective task is outside scope',T);
 delete gap.admissionReview.decision;const gapId=gap.id;
 s=JSON.parse(JSON.stringify(s));c=s.companies[0];s.reviewTasks=false;gap=c.gaps.find(g=>g.id===gapId);
 source(c,'A later correction does not authorize the rejected task.','run-3');synchronizeCorrections(s,c,T);
 assert.equal(gap.admission,'REJECTED');assert.equal(gap.admissionReview.decision,undefined,'Preserve the original historical receipt');
 assert.notEqual(planNext(s,c,T).gapId,gapId);c.gaps[0].admission='REJECTED';assert.equal(selectTask(s,T),null);
});

function candidateQueue(){
 const {s,c}=setup();reviewed(c,source(c));configureAutonomy(s,c,{enabled:true},'operator',T);
 const ref=source(c,'The revised specimen result applies only to a dry chamber.','run-2'),next=planNext(s,c,T);
 const candidate=recordMemory(c,{kind:'claim',text:'The revised result applies only to a dry chamber.',verdict:'SUPPORTED',sourceRefs:[ref],runId:'recheck',claimId:'candidate-claim'},T);
 recordOutcome(s,c,{id:'recheck',gapId:next.gapId,status:'AWAITING_HUMAN_REVIEW',learning:{freshEvidence:1},findings:[{claimId:'candidate-claim',memoryNodeId:candidate.nodeId,memoryVersion:candidate.version,verdict:'SUPPORTED'}]},T);
 return {s,c,candidate};
}

test('a restored string false cannot enable autonomous research',()=>{
 const {s,c}=setup();configureAutonomy(s,c,{enabled:false},'operator',T);
 const restored=JSON.parse(JSON.stringify(s));restored.companies[0].autonomy.enabled='false';const before=JSON.stringify(restored);
 assert.throws(()=>prepareAutonomy(restored,T));assert.equal(restored.companies[0].active,false);assert.equal(JSON.stringify(restored),before);
 assert.throws(()=>planNext(restored,restored.companies[0],T));assert.equal(JSON.stringify(restored),before);
});

test('malformed restored authority, queue references and histories fail before every scheduler read or mutation',()=>{
 const {s}=candidateQueue();
 const cases=[
  ['string authority',c=>c.autonomy.enabled='false'],
  ['string pause',c=>c.autonomy.paused='false'],
  ['invalid phase',c=>c.autonomy.phase='RUN_UNBOUNDED'],
  ['invalid stagnation limit',c=>c.autonomy.maxUnproductiveRuns=21],
  ['invalid queue bound',c=>c.autonomy.maxCorrectionTasks=0],
  ['negative stagnation count',c=>c.autonomy.unproductive=-1],
  ['invalid wake date',c=>c.autonomy.nextWakeAt='2026-02-30T00:00:00Z'],
  ['unknown queue state',c=>c.autonomy.queue[0].status='APPROVED'],
  ['unknown target',c=>c.autonomy.queue[0].targetId='unrelated-node'],
  ['unknown target version',c=>c.autonomy.queue[0].targetVersion=999],
  ['unknown gap',c=>c.autonomy.queue[0].gapId='unrelated-gap'],
  ['wrong gap origin',c=>c.gaps.find(g=>g.id===c.autonomy.queue[0].gapId).origin='OPERATOR'],
  ['mismatched gap target',c=>c.gaps.find(g=>g.id===c.autonomy.queue[0].gapId).reviewTargetId='other-target'],
  ['invalid due date',c=>c.gaps[0].dueAt='tomorrow'],
  ['invalid queue date',c=>c.autonomy.queue[0].createdAt='yesterday'],
  ['inverted queue chronology',c=>c.autonomy.queue[0].updatedAt='2025-01-01T00:00:00Z'],
  ['duplicate active target',c=>c.autonomy.queue.push(structuredClone(c.autonomy.queue[0]))],
  ['attempt count mismatch',c=>c.autonomy.queue[0].attempts++],
  ['missing attempt result',c=>c.autonomy.outcomes=[]],
  ['duplicate attempt identity',c=>c.autonomy.outcomes.push(structuredClone(c.autonomy.outcomes[0]))],
  ['wrong latest attempt',c=>c.autonomy.queue[0].lastRunId='other-run'],
  ['unknown outcome gap',c=>c.autonomy.outcomes[0].gapId='other-gap'],
  ['unsupported automatic conclusion',c=>c.autonomy.outcomes[0].scientificConclusion='VERIFIED'],
  ['mismatched procedural feedback',c=>c.autonomy.outcomes[0].feedback='TECHNICAL_FAILURE'],
  ['malformed source hash',c=>c.autonomy.outcomes[0].sourceHashes=['not-a-sha256']],
  ['unknown candidate',c=>c.autonomy.queue[0].candidates[0].nodeId='unrelated-node'],
  ['unknown candidate version',c=>c.autonomy.queue[0].candidates[0].version=999],
  ['unrelated candidate run',c=>c.autonomy.queue[0].candidates[0].runId='other-run'],
  ['automatic candidate approval',c=>c.autonomy.queue[0].candidates[0].status='APPROVED'],
  ['duplicate candidate',c=>c.autonomy.queue[0].candidates.push(structuredClone(c.autonomy.queue[0].candidates[0]))],
  ['missing resolution date',c=>c.autonomy.queue[0].status='RESOLVED'],
  ['unsupported schema',c=>c.autonomy.schemaVersion=2]
 ];
 for(const [label,alter] of cases){
  const restored=JSON.parse(JSON.stringify(s)),c=restored.companies[0];alter(c);const before=JSON.stringify(restored);
  for(const operation of [()=>validateAutonomy(c),()=>supervisorStatus(c),()=>prepareAutonomy(restored,T),()=>planNext(restored,c,T),
   ()=>synchronizeCorrections(restored,c,T),()=>configureAutonomy(restored,c,{enabled:false},'operator',T),
   ()=>recordOutcome(restored,c,{id:'another-run',gapId:c.gaps[0].id,status:'NO_EVIDENCE',learning:{freshEvidence:0}},T)]){
   assert.throws(operation,undefined,label);assert.equal(JSON.stringify(restored),before,label+' must not be coerced or partly repaired');
  }
 }
});

test('all restored topics are validated before any topic can be activated',()=>{
 const {s,c}=setup();configureAutonomy(s,c,{enabled:true},'operator',T);c.active=false;
 const other=addTopic(s,{name:'Second specimen',question:'Does the second specimen repeat?',conditions:'Same chamber'},T);
 configureAutonomy(s,other,{enabled:false},'operator',T);other.autonomy.enabled='false';
 const before=JSON.stringify(s);assert.throws(()=>prepareAutonomy(s,T));assert.equal(c.active,false);assert.equal(JSON.stringify(s),before);
});

test('review candidates survive restoration as proposals without exposing mutable scheduler state',()=>{
 const {s,candidate}=candidateQueue(),restored=JSON.parse(JSON.stringify(s)),c=restored.companies[0];
 assert.equal(validateAutonomy(c).valid,true);
 const result=supervisorStatus(c),proposal=result.queue[0].candidates[0];
 assert.equal(proposal.nodeId,candidate.nodeId);assert.equal(proposal.version,candidate.version);assert.equal(proposal.status,'PROPOSED_FOR_REVIEW');
 assert.equal(memoryStatus(c).counts.APPROVED,0);assert.equal(memoryStatus(c).counts.PENDING,1);
 proposal.status='APPROVED';assert.equal(c.autonomy.queue[0].candidates[0].status,'PROPOSED_FOR_REVIEW');
 c.gaps[0].admission='REJECTED';assert.equal(planNext(restored,c,T+10*DAY).action,'WAIT_DUE_TASK');assert.equal(selectTask(restored,T+10*DAY),null);
});

test('lowering a correction bound below existing active work fails atomically',()=>{
 const {s,c}=setup(),ref=source(c);reviewed(c,ref,'first');reviewed(c,ref,'second');
 source(c,'A corrected material acquisition.','run-2');synchronizeCorrections(s,c,T);assert.equal(c.autonomy.queue.length,2);
 const before=JSON.stringify(s);assert.throws(()=>configureAutonomy(s,c,{maxCorrectionTasks:1},'operator',T),/exceeds configured bound/);assert.equal(JSON.stringify(s),before);
});

test('a resolved target may have later corrective work without duplicating active targets',()=>{
 const {s,c}=setup();reviewed(c,source(c));configureAutonomy(s,c,{enabled:true},'operator',T);
 const revised=source(c,'A revised dry-chamber measurement.','run-2');planNext(s,c,T);
 const replacement=recordMemory(c,{kind:'claim',key:'strength',text:'The revised specimen is stable only under dry conditions.',verdict:'SUPPORTED',sourceRefs:[revised]},T);
 reviewMemory(c,{nodeId:replacement.nodeId,expectedVersion:replacement.version,decision:'APPROVE',actor:'reviewer',reason:'Checked the current synthetic record'},T);
 synchronizeCorrections(s,c,T);assert.equal(c.autonomy.queue[0].status,'RESOLVED');
 source(c,'A second corrected dry-chamber measurement.','run-3');synchronizeCorrections(s,c,T);
 const validation=validateAutonomy(JSON.parse(JSON.stringify(c)));assert.equal(validation.queue,2);assert.equal(validation.activeTargets,1);
 assert.equal(c.autonomy.queue[0].status,'RESOLVED');assert.equal(c.autonomy.queue[1].status,'PENDING');
});

test('invalid outcome metadata does not append procedural history or change scheduling',()=>{
 const {s,c}=candidateQueue(),before=JSON.stringify(s);
 const malformed={id:'invalid-outcome',gapId:c.autonomy.queue[0].gapId,status:'AWAITING_HUMAN_REVIEW',learning:{freshEvidence:1},
  findings:[{memoryNodeId:'unknown-node',memoryVersion:1,claimId:'unknown-claim',verdict:'SUPPORTED'}]};
 assert.throws(()=>recordOutcome(s,c,malformed,T));assert.equal(JSON.stringify(s),before);assert.equal(malformed.supervision,undefined);
 assert.throws(()=>recordOutcome(s,c,{id:'bad-clock',gapId:c.gaps[0].id,status:'NO_EVIDENCE'},1e20),/clock/);assert.equal(JSON.stringify(s),before);
});

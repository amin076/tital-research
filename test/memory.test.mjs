import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {observeRunSources,rememberRun,recordMemory,reviewMemory,applySourceNotice,applyLineageReview,migrateMemory,memoryStatus,memoryEligibility,recallMemory,validateMemory} from '../src/director/memory.mjs';
import {sourceIndependence} from '../src/director/provenance.mjs';
import {createDirector} from '../src/director/model.mjs';
import {addTopic} from '../src/director/topics.mjs';
import {synchronizeCorrections} from '../src/director/supervisor.mjs';

const hash=value=>createHash('sha256').update(value).digest('hex');
const company=()=>({knowledge:[],hypotheses:[],lessons:[]});
const snapshot=(id,content='The calibrated sensor recorded 20 pulses.',url='https://first.example/data')=>({id,url,content,publishDate:'2026-01-01',sha256:hash(content)});
const run=(id,snapshots=[snapshot('snapshot-'+id)])=>({id,research:{snapshots},findings:snapshots.map((s,i)=>({claimId:'claim-'+id+'-'+i,text:'The calibrated sensor recorded 20 pulses.',verdict:'SUPPORTED',humanStatus:'PENDING',citations:[{url:s.url,sha256:s.sha256,excerpt:s.content}]}))});
const approve=(c,record,extra={})=>reviewMemory(c,{nodeId:record.nodeId,expectedVersion:record.version,decision:'APPROVE',actor:'Amin',reason:'Reviewed evidence and fixed conditions',...extra},2000);
const current=(c,id)=>c.scientificMemory.nodes.find(x=>x.id===id);
function observedClaim() {
  const c=company(),r=run('r1');const observed=observeRunSources(c,r,1000);
  const claim=recordMemory(c,{kind:'claim',text:r.findings[0].text,verdict:'SUPPORTED',sourceRefs:observed.sources,runId:r.id,claimId:r.findings[0].claimId},1100);
  return {c,r,observed,claim};
}

test('remembered model findings remain pending even if the payload claims approval',()=>{
  const c=company(),r=run('r1');r.findings[0].humanStatus='APPROVED';
  const saved=rememberRun(c,r,1000);
  assert.equal(saved.findings[0].status,'PENDING');assert.equal(recallMemory(c,'sensor pulses').claims.length,0);
  assert.ok(r.findings[0].memoryNodeId);assert.equal(r.findings[0].memoryVersion,1);assert.equal(r.findings[0].citations[0].sourceRef.version,1);
});

test('explicit supported-memory review enables recall with source lineage, without changing historical version',()=>{
  const {c,claim}=observedClaim(), original=structuredClone(current(c,claim.nodeId).versions[0]);
  approve(c,claim);const result=recallMemory(c,'sensor pulses');assert.equal(result.claims.length,1);assert.equal(result.claims[0].sourceRefs.length,1);
  assert.equal(result.claims[0].source,'r1');assert.deepEqual(current(c,claim.nodeId).versions[0],original);assert.equal(current(c,claim.nodeId).reviews.length,1);
});

test('changed source invalidates claim, hypothesis, child claim and lesson transitively',()=>{
  const {c,r,claim}=observedClaim();approve(c,claim);
  c.knowledge.push({text:r.findings[0].text,status:'PROVISIONAL',observations:[{humanStatus:'APPROVED',verdict:'SUPPORTED'}]});
  const child=recordMemory(c,{kind:'claim',text:'Sensor pulses remain below the test threshold.',verdict:'SUPPORTED',dependsOn:[claim.nodeId]},2100);approve(c,child);
  c.hypotheses.push({id:'hyp-1',statement:'A stable counter predicts repeatable pulses.',status:'UNTESTED'});
  const hypothesis=recordMemory(c,{kind:'hypothesis',key:'hyp-1',text:c.hypotheses[0].statement,dependsOn:[child.nodeId]},2200);
  c.lessons.push({runId:'r1',text:'Check pulse units before comparing counters.',status:'PENDING'});
  const lesson=recordMemory(c,{kind:'lesson',key:'r1:'+c.lessons[0].text,text:c.lessons[0].text,dependsOn:[child.nodeId]},2300);approve(c,lesson);
  const historical=structuredClone(current(c,claim.nodeId).versions[0]), knowledgeReference=c.knowledge[0], hypothesisReference=c.hypotheses[0];
  const changed=observeRunSources(c,run('r2',[snapshot('revised','Correction: the calibrated sensor recorded 18 pulses.')]),3000);
  assert.deepEqual(new Set(changed.invalidatedNodeIds),new Set([claim.nodeId,child.nodeId,hypothesis.nodeId,lesson.nodeId]));
  assert.equal(c.knowledge[0],knowledgeReference);assert.equal(c.hypotheses[0],hypothesisReference);
  assert.equal(c.knowledge[0].memoryReviewRequired,true);assert.equal(c.hypotheses[0].status,'NEEDS_REVIEW');assert.equal(c.lessons[0].status,'NEEDS_REVIEW');
  assert.equal(recallMemory(c,'sensor pulses units').claims.length,0);assert.equal(recallMemory(c,'sensor pulses units').lessons.length,0);
  assert.deepEqual(current(c,claim.nodeId).versions[0],historical);assert.equal(memoryStatus(c).counts.NEEDS_REVIEW,4);
});

test('correction is observed even when a later extraction has no surviving finding',()=>{
  const {c,claim}=observedClaim();approve(c,claim);
  const corrected=run('r2',[snapshot('s2','A correction supersedes the previous pulse measurement.')]);corrected.findings=[];
  const result=observeRunSources(c,corrected,3000);
  assert.ok(result.invalidatedNodeIds.includes(claim.nodeId));assert.equal(memoryEligibility(c,claim.nodeId).eligible,false);
});

test('idempotent run replay does not create evidence versions or renew stale claims',()=>{
  const c=company(),r=run('r1');const first=rememberRun(c,r,1000);approve(c,first.findings[0]);
  const before=JSON.stringify(c);rememberRun(c,r,2100);assert.equal(JSON.stringify(c),before);
  observeRunSources(c,run('r2',[snapshot('s2','A corrected source records 18 pulses.')]),3000);
  const after=JSON.stringify(c);const replay=rememberRun(c,r,4000);
  assert.equal(JSON.stringify(c),after);assert.equal(replay.findings[0].version,1);assert.equal(r.findings[0].memoryVersion,1);assert.equal(memoryEligibility(c,replay.findings[0].nodeId).eligible,false);
});

test('old approval and even a current-version approval cannot renew a superseded source',()=>{
  const {c,claim}=observedClaim();const review={eventId:'review-original'};approve(c,claim,review);
  observeRunSources(c,run('r2',[snapshot('s2','A corrected pulse count.')]),3000);
  const before=JSON.stringify(c);assert.throws(()=>approve(c,claim,review),/Stale memory/);assert.equal(JSON.stringify(c),before);
  assert.throws(()=>approve(c,{...claim,version:current(c,claim.nodeId).currentVersion}),/SOURCE_VERSION_SUPERSEDED/);assert.equal(JSON.stringify(c),before);
});

test('fresh evidence creates a new reviewable version while preserving old corrections',()=>{
  const {c,r,claim}=observedClaim();approve(c,claim);
  const fresh=run('r2',[snapshot('s2','The new calibration independently supports the same pulse statement.')]);
  observeRunSources(c,fresh,3000);const stored=rememberRun(c,fresh,3100).findings[0];
  assert.equal(stored.nodeId,claim.nodeId);assert.ok(stored.version>claim.version);assert.equal(recallMemory(c,'sensor').claims.length,0);
  approve(c,stored);assert.equal(recallMemory(c,'sensor').claims[0].sourceRefs[0].version,2);
  assert.ok(current(c,claim.nodeId).versions.some(x=>x.status==='NEEDS_REVIEW'));
});

test('explicit retraction invalidates dependents once without declaring them false',()=>{
  const {c,claim,observed}=observedClaim();approve(c,claim);
  const input={sourceId:observed.sources[0].sourceId,version:1,kind:'RETRACTION',actor:'Amin',reason:'Publisher retracted the acquisition report',eventId:'retraction-a'};
  applySourceNotice(c,input,3000);const before=JSON.stringify(c);const replay=applySourceNotice(c,input,4000);
  assert.equal(JSON.stringify(c),before);assert.equal(replay.notice.replayed,true);assert.equal(memoryStatus(c).counts.NEEDS_REVIEW,1);
  assert.equal(current(c,claim.nodeId).versions.at(-1).verdict,'SUPPORTED');assert.equal(memoryEligibility(c,claim.nodeId).eligible,false);
});

test('legacy approved memory migrates conservatively and retains original observations',()=>{
  const c=company();const observation={runId:'old',humanStatus:'APPROVED',verdict:'SUPPORTED'};
  c.knowledge.push({text:'Old sensor result.',status:'PROVISIONAL',observations:[observation]});
  c.lessons.push({text:'Old lesson.',runId:'old',status:'APPROVED'});
  const original=structuredClone(c.knowledge[0].observations);migrateMemory(c,1000);
  assert.equal(c.knowledge[0].status,'NEEDS_REVIEW');assert.equal(c.lessons[0].memoryReviewRequired,true);assert.deepEqual(c.knowledge[0].observations,original);
  assert.equal(recallMemory(c,'Old sensor lesson').claims.length,0);assert.equal(recallMemory(c,'Old sensor lesson').lessons.length,0);
  const before=JSON.stringify(c);migrateMemory(c,2000);assert.equal(JSON.stringify(c),before);
});

test('malformed run snapshot and dependency reject the whole memory transaction',()=>{
  const {c}=observedClaim();const before=JSON.stringify(c);
  const valid=snapshot('valid','A new valid acquisition.','https://other.example/data');const bad={...snapshot('bad'),sha256:'f'.repeat(64)};
  assert.throws(()=>observeRunSources(c,run('bad-run',[valid,bad]),2000),/hash mismatch/);assert.equal(JSON.stringify(c),before);
  assert.throws(()=>recordMemory(c,{kind:'lesson',text:'A dependent lesson.',dependsOn:['unknown-node']},2100),/Unknown memory/);assert.equal(JSON.stringify(c),before);
});

test('rejected human review quarantines existing dependent lessons and cannot be undone by replay',()=>{
  const {c,claim}=observedClaim();approve(c,claim,{eventId:'approve-a'});
  const lesson=recordMemory(c,{kind:'lesson',text:'Compare sensor pulse intervals.',dependsOn:[claim.nodeId]},2100);approve(c,lesson);
  reviewMemory(c,{nodeId:claim.nodeId,expectedVersion:1,decision:'REJECT',actor:'Amin',reason:'The claimed scope is wrong',eventId:'reject-a'},3000);
  assert.equal(memoryStatus(c).counts.REJECTED,1);assert.equal(memoryStatus(c).counts.NEEDS_REVIEW,1);
  assert.equal(recallMemory(c,'sensor pulse').claims.length,0);assert.throws(()=>approve(c,claim,{eventId:'approve-a'}),/superseded/);
});

test('versioned dependency graph can have node-level cycles without looping during invalidation',()=>{
  const {c,observed,claim}=observedClaim();
  const b=recordMemory(c,{kind:'claim',key:'B',text:'A dependent pulse statement B.',verdict:'SUPPORTED',dependsOn:[claim.nodeId]},1300);
  recordMemory(c,{kind:'claim',key:c.scientificMemory.nodes.find(x=>x.id===claim.nodeId).key,text:'A revised pulse statement A.',verdict:'SUPPORTED',sourceRefs:observed.sources,dependsOn:[b.nodeId]},1400);
  assert.equal(validateMemory(c).valid,true);
  const result=applySourceNotice(c,{sourceId:observed.sources[0].sourceId,version:1,kind:'CORRECTION',actor:'Amin',reason:'Corrected acquisition',eventId:'cycle-notice'},2000);
  assert.equal(result.invalidatedNodeIds.length,2);assert.equal(memoryStatus(c).counts.NEEDS_REVIEW,2);
  const malformed=structuredClone(c);const a=malformed.scientificMemory.nodes.find(x=>x.id===claim.nodeId),bn=malformed.scientificMemory.nodes.find(x=>x.id===b.nodeId);
  a.versions[0].dependsOn=[{nodeId:bn.id,version:1}];assert.throws(()=>validateMemory(malformed),/Cyclic/);
});

test('serialized restoration retains eligibility and every original version',()=>{
  const {c,claim}=observedClaim();approve(c,claim);
  const restored=JSON.parse(JSON.stringify(c));assert.equal(validateMemory(restored).valid,true);assert.deepEqual(recallMemory(restored,'sensor pulses'),recallMemory(c,'sensor pulses'));
  applySourceNotice(restored,{sourceId:restored.provenance.sources[0].id,version:1,kind:'CORRECTION',actor:'Amin',reason:'Corrected record'},3000);
  assert.equal(recallMemory(JSON.parse(JSON.stringify(restored)),'sensor').claims.length,0);assert.equal(recallMemory(c,'sensor').claims.length,1);
});

test('unsupported claims and ungrounded lessons cannot receive trusted-memory approval',()=>{
  const {c,observed}=observedClaim();
  const unsupported=recordMemory(c,{kind:'claim',text:'A speculative pulse explanation.',verdict:'INSUFFICIENT',sourceRefs:observed.sources},1200);
  assert.throws(()=>approve(c,unsupported),/CLAIM_NOT_SUPPORTED/);
  const lesson=recordMemory(c,{kind:'lesson',text:'An ungrounded lesson.',sourceRefs:observed.sources},1300);assert.throws(()=>approve(c,lesson),/LESSON_WITHOUT_REVIEWED_BASIS/);
});

test('derived lesson waits for explicit basis approval then needs its own review',()=>{
  const {c,claim}=observedClaim();const lesson=recordMemory(c,{kind:'lesson',text:'Review sensor pulse units.',dependsOn:[claim.nodeId]},1200);
  assert.throws(()=>approve(c,lesson),/DEPENDENCY_NOT_APPROVED/);approve(c,claim);
  assert.equal(recallMemory(c,'sensor pulse').lessons.length,0);approve(c,lesson);assert.equal(recallMemory(c,'sensor pulse').lessons.length,1);
});

test('record and review operation IDs cannot be reused for different content',()=>{
  const {c,observed}=observedClaim();const input={kind:'claim',text:'A distinct pulse result.',verdict:'SUPPORTED',sourceRefs:observed.sources,eventId:'stable-event'};
  const recorded=recordMemory(c,input,1200), before=JSON.stringify(c);assert.throws(()=>recordMemory(c,{...input,text:'A different result.'},1300),/event reused/);assert.equal(JSON.stringify(c),before);
  approve(c,recorded,{eventId:'review-stable'});const reviewed=JSON.stringify(c);assert.throws(()=>approve(c,recorded,{eventId:'review-stable',reason:'A different reason'}),/event reused/);assert.equal(JSON.stringify(c),reviewed);
});

test('rememberRun links reflection hypotheses and lessons to exact finding versions',()=>{
  const c=company(),r=run('r1');observeRunSources(c,r,1000);
  c.hypotheses.push({id:'hyp-a',statement:'A rival sensor interpretation.',basedOnClaimIds:[r.findings[0].claimId],originRunId:r.id,status:'UNTESTED'});
  c.lessons.push({runId:r.id,text:'Review sensor calibration.',status:'PENDING'});
  const result=rememberRun(c,r,1200);assert.equal(result.derived.length,2);
  const all=c.scientificMemory.nodes;assert.ok(all.filter(x=>x.kind!=='claim').every(x=>x.versions.at(-1).dependsOn[0].nodeId===result.findings[0].nodeId));
  assert.ok(c.lessons[0].memoryNodeId);assert.ok(c.hypotheses[0].memoryNodeId);
});

test('new shared-origin review invalidates previously approved corroboration and descendants',()=>{
  const c=company(),a=snapshot('a','A first sensor acquisition.','https://first.example/data'),b=snapshot('b','A second sensor acquisition.','https://second.example/data');
  const refs=observeRunSources(c,run('r1',[a,b]),1000).sources;
  const review={sourceIds:refs.map(x=>x.sourceId),expectedVersions:refs,actor:'Amin',reason:'Checked acquisition lineage'};
  applyLineageReview(c,{...review,relation:'INDEPENDENT'},1100);
  const claim=recordMemory(c,{kind:'claim',text:'Two acquisitions corroborate sensor stability.',verdict:'SUPPORTED',sourceRefs:refs},1200);approve(c,claim);
  const lesson=recordMemory(c,{kind:'lesson',text:'Reuse the corroborated sensor setting.',dependsOn:[claim.nodeId]},1300);approve(c,lesson);
  const result=applyLineageReview(c,{...review,relation:'SHARED_ORIGIN',originId:'actual-shared-acquisition',eventId:'lineage-correction'},3000);
  assert.deepEqual(new Set(result.invalidatedNodeIds),new Set([claim.nodeId,lesson.nodeId]));assert.equal(recallMemory(c,'sensor stability').claims.length,0);
  const before=JSON.stringify(c);applyLineageReview(c,{...review,relation:'SHARED_ORIGIN',originId:'actual-shared-acquisition',eventId:'lineage-correction'},4000);assert.equal(JSON.stringify(c),before);
  assert.throws(()=>approve(c,{...claim,version:current(c,claim.nodeId).currentVersion}),/SOURCE_LINEAGE_UNRESOLVED/);
  applyLineageReview(c,{...review,relation:'INDEPENDENT',reason:'A new independence assertion'},5000);
  assert.equal(recallMemory(c,'sensor stability').claims.length,0);assert.equal(sourceIndependence(c,[{url:a.url,sha256:a.sha256},{url:b.url,sha256:b.sha256}]).sufficientIndependentEvidence,true);
  assert.equal(memoryEligibility(c,claim.nodeId).eligible,false);assert.equal(memoryEligibility(c,lesson.nodeId).eligible,false);
});

test('first explicit lineage resolution binds the approval receipt without rewriting a pending proposal',()=>{
  const c=company(),refs=observeRunSources(c,run('r1',[snapshot('a','A first measured response.','https://a.example/data'),snapshot('b','A second measured response.','https://b.example/data')]),1000).sources;
  const claim=recordMemory(c,{kind:'claim',text:'The response estimates are retained with their source records.',verdict:'SUPPORTED',sourceRefs:refs},1100);
  const proposal=structuredClone(current(c,claim.nodeId).versions[0]);
  const change=applyLineageReview(c,{sourceIds:refs.map(x=>x.sourceId),expectedVersions:refs,relation:'INDEPENDENT',actor:'Amin',reason:'Checked acquisition records'},1200);
  assert.deepEqual(change.invalidatedNodeIds,[]);assert.equal(current(c,claim.nodeId).currentVersion,1);
  const available=memoryEligibility(c,claim.nodeId);assert.equal(available.initialLineageResolutionAvailable,true);assert.equal(available.lineageBasisMatchesCurrent,false);
  reviewMemory(c,{nodeId:claim.nodeId,expectedVersion:1,decision:'APPROVE',reviewScope:'SCIENTIFIC_CLAIM',actor:'Amin',reason:'Reviewed the resolved current evidence'},1300);
  assert.deepEqual(current(c,claim.nodeId).versions[0],proposal);
  const approved=memoryEligibility(c,claim.nodeId);assert.equal(approved.eligible,true);assert.equal(approved.reviewScope,'SCIENTIFIC_CLAIM');
  assert.equal(approved.lineageBasisMatchesCurrent,true);assert.equal(approved.lineageBasis.sufficientIndependentEvidence,true);
});

test('an explicitly reviewed shared-origin statement is one-origin memory and survives an unrelated source',()=>{
  const c=company(),refs=observeRunSources(c,run('r1',[snapshot('a','An original specimen register.','https://a.example/data'),snapshot('b','A reworded specimen register.','https://b.example/data')]),1000).sources;
  const relation={sourceIds:refs.map(x=>x.sourceId),expectedVersions:refs,relation:'SHARED_ORIGIN',originId:'acquisition-a',actor:'Amin',reason:'Checked the original register'};
  applyLineageReview(c,{...relation,eventId:'shared-1'},1100);
  const claim=recordMemory(c,{kind:'claim',text:'The register accounts describe one acquisition origin.',verdict:'SUPPORTED',sourceRefs:refs},1200);
  reviewMemory(c,{nodeId:claim.nodeId,expectedVersion:1,decision:'APPROVE',reviewScope:'SOURCE_PROVENANCE',actor:'Amin',reason:'Review of attributed provenance, not independent corroboration'},1300);
  const before=structuredClone(current(c,claim.nodeId).versions);
  observeRunSources(c,run('r2',[snapshot('other','A different laboratory note.','https://c.example/data')]),1400);
  applyLineageReview(c,{...relation,eventId:'shared-2',reason:'Unchanged acquisition relation confirmed'},1500);
  assert.deepEqual(current(c,claim.nodeId).versions,before);
  const recalled=recallMemory(JSON.parse(JSON.stringify(c)),'register acquisition').claims[0];
  assert.equal(recalled.reviewScope,'SOURCE_PROVENANCE');assert.equal(recalled.effectiveSourceGroupCount,1);
  assert.equal(recalled.reviewedEffectiveSourceGroupCount,1);assert.equal(recalled.sufficientIndependentEvidence,false);
  assert.equal(recalled.lineageBasisMatchesCurrent,true);
});

test('source-provenance scope is mandatory across claim and lesson dependencies',()=>{
  const {c,claim}=observedClaim();approve(c,claim,{reviewScope:'SOURCE_PROVENANCE',eventId:'source-account-review'});
  const lesson=recordMemory(c,{kind:'lesson',text:'Use the sensor account only within its recorded scope.',dependsOn:[claim.nodeId]},2100);
  for(const reviewScope of [undefined,'SCIENTIFIC_CLAIM']){
    const before=JSON.stringify(c);
    assert.throws(()=>approve(c,lesson,{reviewScope,eventId:'unrestricted-lesson-review'}),/DEPENDENCY_REVIEW_SCOPE_REQUIRED:SOURCE_PROVENANCE/);
    assert.equal(JSON.stringify(c),before,'A failed scope review must be atomic');
  }
  approve(c,lesson,{reviewScope:'SOURCE_PROVENANCE',eventId:'attributed-lesson-review'});
  const child=recordMemory(c,{kind:'claim',text:'The sensor account reports a bounded pulse observation.',verdict:'SUPPORTED',dependsOn:[lesson.nodeId]},2200);
  assert.throws(()=>approve(c,child),/DEPENDENCY_REVIEW_SCOPE_REQUIRED:SOURCE_PROVENANCE/);
  approve(c,child,{reviewScope:'SOURCE_PROVENANCE',eventId:'attributed-child-review'});
  const grandchild=recordMemory(c,{kind:'lesson',text:'Retain the sensor observation as an attributed account.',dependsOn:[child.nodeId]},2300);
  assert.throws(()=>approve(c,grandchild,{reviewScope:'SCIENTIFIC_CLAIM'}),/DEPENDENCY_REVIEW_SCOPE_REQUIRED:SOURCE_PROVENANCE/);
  approve(c,grandchild,{reviewScope:'SOURCE_PROVENANCE',eventId:'attributed-grandchild-review'});
  const restored=JSON.parse(JSON.stringify(c));assert.equal(validateMemory(restored).valid,true);
  const recalled=recallMemory(restored,'sensor account',{limit:20});
  assert.equal(recalled.claims.length,2);assert.equal(recalled.lessons.length,2);
  for(const row of [...recalled.claims,...recalled.lessons]){
    assert.equal(row.reviewScope,'SOURCE_PROVENANCE');assert.equal(row.effectiveReviewScope,'SOURCE_PROVENANCE');
    assert.equal(row.sufficientIndependentEvidence,false);assert.equal(row.effectiveSourceGroupCount,1);
  }
  assert.deepEqual(memoryEligibility(restored,grandchild.nodeId).scopeRestrictedDependencies,[{nodeId:child.nodeId,version:child.version}]);
});

test('restored unscoped descendants are quarantined without rewriting historical approvals',()=>{
  const {c,claim}=observedClaim();approve(c,claim,{reviewScope:'SOURCE_PROVENANCE',eventId:'restricted-root'});
  const lesson=recordMemory(c,{kind:'lesson',text:'Retain the sensor source account.',dependsOn:[claim.nodeId]},2100);approve(c,lesson,{reviewScope:'SOURCE_PROVENANCE',eventId:'legacy-lesson'});
  const child=recordMemory(c,{kind:'lesson',text:'Compare only the stated sensor account.',dependsOn:[lesson.nodeId]},2200);approve(c,child,{reviewScope:'SOURCE_PROVENANCE',eventId:'legacy-child'});
  // Old deployments accepted these receipts without recording the inherited
  // restriction. Preserve that exact history while denying scientific reuse.
  delete current(c,lesson.nodeId).reviews[0].reviewScope;
  current(c,child.nodeId).reviews[0].reviewScope='SCIENTIFIC_CLAIM';
  const restored=JSON.parse(JSON.stringify(c)),beforeRead=JSON.stringify(restored);
  const original=structuredClone(restored.scientificMemory.nodes.map(node=>({id:node.id,versions:node.versions,reviews:node.reviews})));
  assert.equal(validateMemory(restored).valid,true);
  for(const item of [lesson,child]){
    const outcome=memoryEligibility(restored,item.nodeId);
    assert.equal(outcome.eligible,false);assert.equal(outcome.status,'NEEDS_REVIEW');assert.equal(outcome.effectiveReviewScope,'SOURCE_PROVENANCE');
    assert.ok(outcome.reasons.some(reason=>reason.startsWith('DEPENDENCY_REVIEW_SCOPE_REQUIRED:SOURCE_PROVENANCE:')));
  }
  assert.equal(memoryEligibility(restored,lesson.nodeId).reviewScope,null);
  assert.equal(memoryEligibility(restored,child.nodeId).reviewScope,'SCIENTIFIC_CLAIM');
  assert.equal(recallMemory(restored,'sensor account').lessons.length,0);assert.equal(JSON.stringify(restored),beforeRead);
  migrateMemory(restored,3000);
  for(const saved of original){
    const node=current(restored,saved.id);
    assert.deepEqual(node.versions.slice(0,saved.versions.length),saved.versions);assert.deepEqual(node.reviews,saved.reviews);
  }
  assert.equal(current(restored,lesson.nodeId).currentVersion,2);assert.equal(current(restored,child.nodeId).currentVersion,2);
  const migrated=JSON.stringify(restored);migrateMemory(restored,3100);assert.equal(JSON.stringify(restored),migrated);
  assert.throws(()=>approve(restored,lesson,{eventId:'legacy-lesson'}),/Stale memory approval/);
  assert.equal(recallMemory(JSON.parse(JSON.stringify(restored)),'sensor account').lessons.length,0);
});

test('changing review scope quarantines descendants and a later wider review cannot resurrect them',()=>{
  const {c,claim}=observedClaim();approve(c,claim,{eventId:'ordinary-claim'});
  const lesson=recordMemory(c,{kind:'lesson',text:'Review the sensor pulse units.',dependsOn:[claim.nodeId]},2100);approve(c,lesson,{eventId:'ordinary-lesson'});
  const child=recordMemory(c,{kind:'lesson',text:'Compare the sensor pulse units carefully.',dependsOn:[lesson.nodeId]},2200);approve(c,child,{eventId:'ordinary-child'});
  const original=structuredClone([current(c,lesson.nodeId).reviews,current(c,child.nodeId).reviews]);
  assert.equal(memoryEligibility(c,lesson.nodeId).reviewScope,null);assert.equal(memoryEligibility(c,lesson.nodeId).effectiveReviewScope,'SCIENTIFIC_CLAIM');
  approve(c,claim,{reviewScope:'SOURCE_PROVENANCE',eventId:'narrowed-claim'});
  for(const item of [lesson,child]){
    const outcome=memoryEligibility(c,item.nodeId);assert.equal(outcome.eligible,false);assert.equal(outcome.status,'NEEDS_REVIEW');
    assert.equal(outcome.effectiveReviewScope,'SOURCE_PROVENANCE');
  }
  assert.throws(()=>approve(c,lesson,{eventId:'ordinary-lesson'}),/Stale memory approval/);
  approve(c,claim,{reviewScope:'SCIENTIFIC_CLAIM',eventId:'wider-claim'});
  assert.equal(recallMemory(c,'sensor pulse').lessons.length,0);
  assert.equal(memoryEligibility(c,lesson.nodeId).status,'NEEDS_REVIEW');
  assert.deepEqual([current(c,lesson.nodeId).reviews,current(c,child.nodeId).reviews],original);
  const before=JSON.stringify(c);approve(c,claim,{reviewScope:'SCIENTIFIC_CLAIM',eventId:'wider-claim'});assert.equal(JSON.stringify(c),before);
});

test('rejection and a new source-account version do not renew scoped dependent lessons',()=>{
  const {c,claim,observed}=observedClaim();approve(c,claim,{reviewScope:'SOURCE_PROVENANCE',eventId:'account-approved'});
  const lesson=recordMemory(c,{kind:'lesson',key:'scoped-lesson',text:'Use the sensor account within its stated bounds.',dependsOn:[claim.nodeId]},2100);approve(c,lesson,{reviewScope:'SOURCE_PROVENANCE'});
  const child=recordMemory(c,{kind:'lesson',text:'Compare the bounded sensor account.',dependsOn:[lesson.nodeId]},2200);approve(c,child,{reviewScope:'SOURCE_PROVENANCE'});
  const history=structuredClone(current(c,claim.nodeId).reviews[0]);
  reviewMemory(c,{nodeId:claim.nodeId,expectedVersion:claim.version,decision:'REJECT',actor:'Amin',reason:'The account needs a narrower attribution',eventId:'rejected-account'},3000);
  assert.equal(memoryEligibility(c,claim.nodeId).effectiveReviewScope,'SOURCE_PROVENANCE');
  assert.equal(recallMemory(c,'sensor account').lessons.length,0);
  assert.throws(()=>approve(c,{...lesson,version:current(c,lesson.nodeId).currentVersion},{reviewScope:'SOURCE_PROVENANCE'}),/DEPENDENCY_NOT_APPROVED/);
  const revised=recordMemory(c,{kind:'claim',key:current(c,claim.nodeId).key,text:'The source reports 20 sensor pulses only for its stated calibration.',verdict:'SUPPORTED',sourceRefs:observed.sources,eventId:'narrowed-account'},3100);
  approve(c,revised,{reviewScope:'SOURCE_PROVENANCE',eventId:'revised-account-approved'});
  assert.deepEqual(current(c,claim.nodeId).reviews[0],history);assert.equal(recallMemory(c,'sensor account').lessons.length,0);
  assert.throws(()=>approve(c,{...lesson,version:current(c,lesson.nodeId).currentVersion},{reviewScope:'SOURCE_PROVENANCE'}),/DEPENDENCY_VERSION_SUPERSEDED/);
  const updated=recordMemory(c,{kind:'lesson',key:'scoped-lesson',text:'Use the sensor account within its stated bounds.',dependsOn:[{nodeId:revised.nodeId,version:revised.version}]},3200);
  assert.throws(()=>approve(c,updated),/DEPENDENCY_REVIEW_SCOPE_REQUIRED:SOURCE_PROVENANCE/);
  approve(c,updated,{reviewScope:'SOURCE_PROVENANCE',eventId:'revised-lesson-approved'});
  const restored=JSON.parse(JSON.stringify(c));assert.equal(memoryEligibility(restored,updated.nodeId).eligible,true);
  assert.equal(memoryEligibility(restored,child.nodeId).eligible,false);
  assert.deepEqual(recallMemory(restored,'sensor account').lessons.map(row=>row.nodeId),[lesson.nodeId]);
});

test('reversing reviewed shared provenance quarantines the statement and its lesson without allowing equivalent rebinding',()=>{
  const c=company(),refs=observeRunSources(c,run('r1',[snapshot('a','The first original record.','https://a.example/data'),snapshot('b','The second original record.','https://b.example/data')]),1000).sources;
  const review={sourceIds:refs.map(x=>x.sourceId),expectedVersions:refs,actor:'Amin',reason:'Inspected original acquisition'};
  applyLineageReview(c,{...review,relation:'SHARED_ORIGIN',originId:'one-acquisition'},1100);
  const input={kind:'claim',key:'origin-statement',text:'The accounts share one acquisition origin.',verdict:'SUPPORTED',sourceRefs:refs,eventId:'original-description'};
  const claim=recordMemory(c,input,1200);approve(c,claim);
  const lesson=recordMemory(c,{kind:'lesson',text:'Treat the register pair as one attributed account.',dependsOn:[claim.nodeId]},1300);approve(c,lesson);
  const history=structuredClone(current(c,claim.nodeId).versions[0]);
  const changed=applyLineageReview(c,{...review,relation:'INDEPENDENT',eventId:'revised-origins'},3000);
  assert.deepEqual(new Set(changed.invalidatedNodeIds),new Set([claim.nodeId,lesson.nodeId]));
  assert.deepEqual(current(c,claim.nodeId).versions[0],history);
  const v=current(c,claim.nodeId).currentVersion;
  recordMemory(c,input,3100);recordMemory(c,{...input,eventId:'equivalent-observation'},3200);
  assert.equal(current(c,claim.nodeId).currentVersion,v);assert.equal(recallMemory(c,'acquisition').claims.length,0);
  assert.throws(()=>approve(c,{...claim,version:v}),/SOURCE_LINEAGE_BASIS_CHANGED/);
  const before=JSON.stringify(c);applyLineageReview(c,{...review,relation:'INDEPENDENT',eventId:'revised-origins'},3300);assert.equal(JSON.stringify(c),before);
});

test('a genuinely revised shared-origin synthesis can be approved while the lesson on its older version stays quarantined',()=>{
  const c=company(),refs=observeRunSources(c,run('r1',[snapshot('a','First acquisition description.','https://a.example/data'),snapshot('b','Second acquisition description.','https://b.example/data')]),1000).sources;
  const review={sourceIds:refs.map(x=>x.sourceId),expectedVersions:refs,actor:'Amin',reason:'Checked source lineage'};
  applyLineageReview(c,{...review,relation:'INDEPENDENT'},1100);
  const claim=recordMemory(c,{kind:'claim',key:'synthesis',text:'The response has two reviewed acquisition origins.',verdict:'SUPPORTED',sourceRefs:refs},1200);approve(c,claim);
  const lesson=recordMemory(c,{kind:'lesson',text:'Use the two-origin response synthesis.',dependsOn:[claim.nodeId]},1300);approve(c,lesson);
  applyLineageReview(c,{...review,relation:'SHARED_ORIGIN',originId:'corrected-acquisition'},3000);
  const replacement=recordMemory(c,{kind:'claim',key:'synthesis',text:'The response accounts now refer to one reviewed acquisition origin.',verdict:'SUPPORTED',sourceRefs:refs},3100);
  reviewMemory(c,{nodeId:replacement.nodeId,expectedVersion:replacement.version,decision:'APPROVE',reviewScope:'SOURCE_PROVENANCE',actor:'Amin',reason:'Reviewed the corrected attribution'},3200);
  assert.equal(memoryEligibility(c,claim.nodeId).eligible,true);assert.equal(memoryEligibility(c,claim.nodeId).sufficientIndependentEvidence,false);
  assert.equal(memoryEligibility(c,lesson.nodeId).eligible,false);assert.equal(current(c,lesson.nodeId).versions.at(-1).dependsOn[0].version,claim.version);
});

test('old multi-source approvals without captured lineage are quarantined without rewriting history',()=>{
  const c=company(),refs=observeRunSources(c,run('r1',[snapshot('a','A first response.','https://a.example/data'),snapshot('b','A second response.','https://b.example/data')]),1000).sources;
  const claim=recordMemory(c,{kind:'claim',text:'The response is described in both accounts.',verdict:'SUPPORTED',sourceRefs:refs},1100);approve(c,claim);
  for(const version of current(c,claim.nodeId).versions)delete version.lineageBasis;
  for(const review of current(c,claim.nodeId).reviews)delete review.lineageBasis;
  for(const operation of c.scientificMemory.operations)delete operation.lineageBasisFingerprint;
  const history=structuredClone(current(c,claim.nodeId).versions[0]);
  assert.equal(memoryEligibility(c,claim.nodeId).eligible,false);assert.equal(memoryEligibility(c,claim.nodeId).status,'NEEDS_REVIEW');
  migrateMemory(c,3000);assert.deepEqual(current(c,claim.nodeId).versions[0],history);assert.equal(current(c,claim.nodeId).currentVersion,2);
  const before=JSON.stringify(c);migrateMemory(c,4000);assert.equal(JSON.stringify(c),before);
});

test('malformed scopes and altered lineage snapshots are rejected before mutation',()=>{
  const {c,claim}=observedClaim(),before=JSON.stringify(c);
  assert.throws(()=>reviewMemory(c,{nodeId:claim.nodeId,expectedVersion:claim.version,decision:'APPROVE',actor:'Amin',reason:'Invalid declared scope',reviewScope:'AUTOMATIC_TRUTH'},1200),/review scope/);
  assert.equal(JSON.stringify(c),before);
  const altered=structuredClone(c);current(altered,claim.nodeId).versions[0].lineageBasis.fingerprint='0'.repeat(64);
  assert.throws(()=>recordMemory(altered,{kind:'claim',text:'A new source statement.',sourceRefs:[]},1300),/basis assessment/);
});

test('new intermediary source can reveal prior two-source dependence without changing either source',()=>{
  const c=company(),a=snapshot('a','Study ID: A\nA sensor count.','https://first.example/data'),b=snapshot('b','Dataset ID: C\nA second sensor count.','https://second.example/data');
  const refs=observeRunSources(c,run('r1',[a,b]),1000).sources;
  const claim=recordMemory(c,{kind:'claim',text:'Two independent sensor series agree.',verdict:'SUPPORTED',sourceRefs:refs},1200);approve(c,claim);
  const bridge=snapshot('bridge','Study ID: A\nDataset ID: C\nCombined acquisition registry.','https://third.example/data');
  const change=observeRunSources(c,run('r2',[bridge]),2000);
  assert.ok(change.invalidatedNodeIds.includes(claim.nodeId));assert.equal(current(c,claim.nodeId).versions.at(-1).status,'NEEDS_REVIEW');
});

test('explicit snapshot origin metadata merges source lineage only as an untrusted hint',()=>{
  const c=company(),a=snapshot('a','First wording of the measured pulse count.','https://a.example/measurement'),b=snapshot('b','A differently written account of the pulse measurement.','https://b.example/measurement');
  a.origin={kind:'study',id:'shared-pulse-acquisition'};b.origin={kind:'study',id:'shared-pulse-acquisition'};
  observeRunSources(c,run('metadata',[a,b]),1000);
  const assessment=sourceIndependence(c,[{url:a.url,sha256:a.sha256},{url:b.url,sha256:b.sha256}]);
  assert.equal(assessment.provisionalGroupCount,1);assert.equal(assessment.sufficientIndependentEvidence,false);
  assert.ok(c.provenance.sources.every(source=>source.versions[0].originHints[0].trust==='SOURCE_HINT'));
  assert.equal(c.provenance.sources[0].versions[0].sha256,hash(a.content));
  const before=JSON.stringify(c),malformed={...snapshot('bad'),origin:{kind:'invalid',id:'a'}};
  assert.throws(()=>observeRunSources(c,run('bad',[malformed]),2000),/Invalid source origin/);assert.equal(JSON.stringify(c),before);
});

test('unrelated approved lesson is not silently injected into recall',()=>{
  const {c,claim}=observedClaim();approve(c,claim);
  const lesson=recordMemory(c,{kind:'lesson',text:'Verify chemical storage temperatures.',dependsOn:[claim.nodeId]},1200);approve(c,lesson);
  assert.equal(recallMemory(c,'sensor pulse counter').lessons.length,0);
});

test('shared-origin review through an intermediary invalidates a previously independent pair',()=>{
  const c=company(),snapshots=[snapshot('a','First acquisition.','https://a.example/data'),snapshot('b','Reworded first acquisition.','https://b.example/data'),snapshot('c','Allegedly independent acquisition.','https://c.example/data')];
  const refs=observeRunSources(c,run('r1',snapshots),1000).sources;
  const review=(selected,relation,originId)=>({sourceIds:selected.map(x=>x.sourceId),expectedVersions:selected,relation,originId,actor:'Amin',reason:'Checked source acquisition lineage'});
  applyLineageReview(c,review(refs.slice(0,2),'SHARED_ORIGIN','first-acquisition'),1100);
  applyLineageReview(c,review([refs[0],refs[2]],'INDEPENDENT'),1200);
  const claim=recordMemory(c,{kind:'claim',text:'Two sensor acquisitions corroborate the result.',verdict:'SUPPORTED',sourceRefs:[refs[0],refs[2]]},1300);approve(c,claim);
  const correction=applyLineageReview(c,review(refs.slice(1),'SHARED_ORIGIN','same-acquisition-after-all'),3000);
  assert.ok(correction.invalidatedNodeIds.includes(claim.nodeId));assert.equal(recallMemory(c,'sensor result').claims.length,0);
});

test('persisted review actor, historical edge version and operation fingerprint are validated',()=>{
  const {c,claim}=observedClaim();approve(c,claim);
  const badActor=structuredClone(c);current(badActor,claim.nodeId).reviews[0].actor='director-policy';assert.throws(()=>validateMemory(badActor),/automated/);
  const lesson=recordMemory(c,{kind:'lesson',text:'Inspect sensor range.',dependsOn:[claim.nodeId]},1300);
  const badEdge=structuredClone(c);delete current(badEdge,lesson.nodeId).versions[0].dependsOn[0].version;assert.throws(()=>validateMemory(badEdge),/dependency version/);
  const altered=structuredClone(c);current(altered,claim.nodeId).versions[0].text='Altered content';assert.throws(()=>validateMemory(altered),/does not match/);
});

test('known duplicate-source corroboration cannot be approved by resetting its memory record',()=>{
  const c=company(),a=snapshot('a','Original source: https://origin.example/study\nFirst account.','https://first.example/data'),b=snapshot('b','Original source: https://origin.example/study\nAnother account.','https://second.example/data');
  const refs=observeRunSources(c,run('r1',[a,b]),1000).sources;
  const finding=recordMemory(c,{kind:'claim',text:'The sources independently replicate the result.',verdict:'SUPPORTED',sourceRefs:refs},1200);
  assert.equal(finding.status,'NEEDS_REVIEW');assert.throws(()=>approve(c,finding),/SOURCE_LINEAGE_UNRESOLVED/);
  const fresh=recordMemory(c,{kind:'claim',text:'The sources independently replicate the result.',verdict:'SUPPORTED',sourceRefs:refs,runId:'r2'},1300);
  assert.equal(fresh.status,'NEEDS_REVIEW');assert.throws(()=>approve(c,fresh),/SOURCE_LINEAGE_UNRESOLVED/);
});

test('historical negative review remains valid and quarantines the newer same-claim memory once',()=>{
  const {c,claim,observed}=observedClaim();
  const newer=recordMemory(c,{kind:'claim',key:current(c,claim.nodeId).key,text:'The calibrated sensor recorded 20 pulses under the stated conditions.',verdict:'SUPPORTED',sourceRefs:observed.sources,runId:'r2',claimId:'r2-claim'},1400);approve(c,newer);
  const lesson=recordMemory(c,{kind:'lesson',text:'Use the calibrated pulse scale.',dependsOn:[newer.nodeId]},1500);approve(c,lesson);
  const input={nodeId:claim.nodeId,expectedVersion:claim.version,decision:'REJECT',actor:'Amin',reason:'Original observation interpreted the scale incorrectly',eventId:'reject-original-observation'};
  const review=reviewMemory(c,input,3000);
  assert.equal(review.reviewedVersion,1);assert.equal(review.historical,true);assert.equal(review.status,'NEEDS_REVIEW');assert.ok(review.version>newer.version);
  assert.equal(current(c,claim.nodeId).versions.at(-1).verdict,'SUPPORTED');assert.equal(current(c,lesson.nodeId).versions.at(-1).status,'NEEDS_REVIEW');
  assert.equal(current(c,claim.nodeId).reviews.find(x=>x.eventId===input.eventId).version,1);
  const before=JSON.stringify(c);assert.equal(reviewMemory(c,input,4000).replayed,true);assert.equal(JSON.stringify(c),before);
  assert.throws(()=>approve(c,claim),/Stale memory/);
});

test('new assessment revision invalidates descendants even with unchanged source bytes',()=>{
  const {c,claim,observed}=observedClaim();approve(c,claim);
  const lesson=recordMemory(c,{kind:'lesson',text:'Record sensor pulse units.',dependsOn:[claim.nodeId]},1300);approve(c,lesson);
  const next=recordMemory(c,{kind:'claim',key:current(c,claim.nodeId).key,text:'The calibrated sensor recorded 21 pulses.',verdict:'SUPPORTED',sourceRefs:observed.sources,runId:'another-run'},1500);
  assert.equal(next.version,2);assert.equal(current(c,lesson.nodeId).versions.at(-1).status,'NEEDS_REVIEW');assert.equal(c.provenance.sources[0].versions.length,1);
  approve(c,next);assert.throws(()=>approve(c,{...lesson,version:current(c,lesson.nodeId).currentVersion}),/DEPENDENCY_VERSION_SUPERSEDED/);
  const updated=recordMemory(c,{kind:'lesson',text:'Record sensor pulse units.',dependsOn:[{nodeId:claim.nodeId,version:next.version}]},2500);approve(c,updated);
  assert.equal(recallMemory(c,'sensor pulse units').lessons.length,1);
});

test('identical evidence in another run preserves the scientific version and hypothesis without correction tasks',()=>{
  const state={...createDirector(),domain:'GENERAL'};
  const c=addTopic(state,{name:'Pulse sensor',question:'How many pulses were measured?',conditions:'Fixed calibration'},1000);
  const first=run('first'),second=run('second');
  observeRunSources(c,first,1000);
  c.hypotheses.push({id:'stable-hypothesis',statement:'The counter remains calibrated.',prediction:'Repeated readings agree.',falsifier:'Readings drift.',question:'Does calibration persist?',originRunId:first.id,basedOnClaimIds:[first.findings[0].claimId],status:'UNTESTED'});
  const saved=rememberRun(c,first,1100);approve(c,saved.findings[0]);
  const claimVersion=structuredClone(current(c,saved.findings[0].nodeId).versions[0]);
  const hypothesis=c.hypotheses[0],hypothesisVersions=current(c,hypothesis.memoryNodeId).versions.length;
  hypothesis.status='INSUFFICIENT';
  c.lessons.push({runId:second.id,text:'Compare pulse sensor calibration.',status:'PENDING',basedOnClaimIds:[second.findings[0].claimId]});
  const next=rememberRun(c,second,3000);
  assert.equal(next.findings[0].version,saved.findings[0].version);assert.equal(next.findings[0].equivalent,true);
  assert.deepEqual(current(c,saved.findings[0].nodeId).versions,[claimVersion]);
  assert.equal(current(c,hypothesis.memoryNodeId).versions.length,hypothesisVersions);assert.equal(hypothesis.status,'INSUFFICIENT');
  assert.equal(memoryStatus(c).counts.NEEDS_REVIEW,0);assert.equal(recallMemory(c,'pulse sensor').claims.length,1);
  const origin=c.scientificMemory.operations.find(op=>op.eventId===`finding:${second.id}:${second.findings[0].claimId}`).origin;
  assert.deepEqual(origin,{runId:second.id,claimId:second.findings[0].claimId,legacy:false});
  synchronizeCorrections(state,c,3000);assert.equal(c.autonomy.queue.length,0);assert.equal(c.gaps.filter(g=>g.origin==='MEMORY_CORRECTION').length,0);
  const restored=JSON.parse(JSON.stringify(c));assert.equal(validateMemory(restored).valid,true);
  const before=JSON.stringify(c);rememberRun(c,second,4000);assert.equal(JSON.stringify(c),before);
});

test('hypothesis prediction changes revise its scientific record and invalidate dependent lessons',()=>{
  const {c,claim}=observedClaim();approve(c,claim);
  const input={kind:'hypothesis',key:'prediction-sensitive',text:'The counter is stable.',dependsOn:[claim.nodeId],hypothesisSpec:{prediction:'20 pulses',falsifier:'A different pulse count',question:'Is the count stable?'}};
  const h=recordMemory(c,input,2100);approve(c,h);
  const lesson=recordMemory(c,{kind:'lesson',text:'Use the stable sensor counter.',dependsOn:[h.nodeId]},2200);approve(c,lesson);
  const repeated=recordMemory(c,{...input,runId:'another-run'},2300);assert.equal(repeated.version,h.version);assert.equal(current(c,lesson.nodeId).currentVersion,1);
  const revised=recordMemory(c,{...input,runId:'revised-run',hypothesisSpec:{...input.hypothesisSpec,prediction:'21 pulses'}},2400);
  assert.equal(revised.version,h.version+1);assert.equal(current(c,lesson.nodeId).versions.at(-1).status,'NEEDS_REVIEW');
  assert.equal(current(c,h.nodeId).versions[0].hypothesisSpec.prediction,'20 pulses');assert.equal(validateMemory(JSON.parse(JSON.stringify(c))).valid,true);
});

test('duplicate observation cannot restore a rejected or correction-quarantined assessment',()=>{
  const {c,claim,observed}=observedClaim();
  reviewMemory(c,{nodeId:claim.nodeId,expectedVersion:claim.version,decision:'REJECT',actor:'Amin',reason:'The observation overstates the scope'},2100);
  const input={kind:'claim',text:'The calibrated sensor recorded 20 pulses.',verdict:'SUPPORTED',sourceRefs:observed.sources,runId:'again'};
  const duplicate=recordMemory(c,input,2200);assert.equal(duplicate.version,claim.version);assert.equal(duplicate.status,'REJECTED');
  const d=company(),first=rememberRun(d,run('r1'),1000).findings[0];approve(d,first);
  applySourceNotice(d,{sourceId:d.provenance.sources[0].id,version:1,kind:'CORRECTION',actor:'Amin',reason:'Calibration changed'},2300);
  const version=current(d,first.nodeId).currentVersion;
  const repeated=recordMemory(d,input,2400);assert.equal(repeated.version,version);assert.equal(repeated.status,'NEEDS_REVIEW');assert.equal(recallMemory(d,'sensor pulses').claims.length,0);
});

test('observation receipt origin is audited independently of the immutable scientific version',()=>{
  const {c,claim,observed}=observedClaim();
  recordMemory(c,{kind:'claim',text:'The calibrated sensor recorded 20 pulses.',verdict:'SUPPORTED',sourceRefs:observed.sources,runId:'r2',claimId:'new-claim'},1200);
  assert.equal(current(c,claim.nodeId).versions.length,1);
  const altered=structuredClone(c);altered.scientificMemory.operations.at(-1).origin.claimId='tampered';assert.throws(()=>validateMemory(altered),/does not match/);
  const originalOnly=structuredClone(c);originalOnly.scientificMemory.operations.pop();delete originalOnly.scientificMemory.operations[0].origin;
  assert.equal(validateMemory(originalOnly).valid,true);
});

test('a later supported observation cannot silently bury an active contrary observation',()=>{
  const {c,claim,observed}=observedClaim();
  const contrary=recordMemory(c,{kind:'claim',text:'The calibrated sensor recorded 20 pulses.',verdict:'CONTRADICTED',sourceRefs:observed.sources,runId:'contrary-run'},1300);
  const later=recordMemory(c,{kind:'claim',text:'The calibrated sensor recorded 20 pulses.',verdict:'SUPPORTED',sourceRefs:observed.sources,runId:'later-run'},1400);
  assert.equal(later.status,'NEEDS_REVIEW');assert.throws(()=>approve(c,later),/CONFLICTING_ACTIVE_OBSERVATIONS/);
  const rejected=reviewMemory(c,{nodeId:claim.nodeId,expectedVersion:contrary.version,decision:'REJECT',actor:'Amin',reason:'Contrary interpretation used the wrong scale'},1500);
  approve(c,{nodeId:claim.nodeId,version:rejected.version});assert.equal(recallMemory(c,'sensor pulses').claims.length,1);
});

import {inspectMemoryFacets} from '../src/director/memory.mjs';
test('rare facets and conflicting records have distinct queues regardless of rank',()=>{
 const {c,claim,observed}=observedClaim();
 approve(c,claim);
 const add=(text,verdict='SUPPORTED')=>recordMemory(c,{kind:'claim',text,verdict,sourceRefs:observed.sources},3000);
 for(let i=1;i<=8;i++)approve(c,add('A sensor recorded '+i+' pulses during calibration.'));
 const warning=add('A sensor recorded 3 pulses under load.','MIXED');
 const narrow=add('A sensor recorded 4 pulses under load.');
 approve(c,narrow,{reviewScope:'SOURCE_PROVENANCE'});
 const before=JSON.stringify(c);
 const q=[{id:'count',phrases:['sensor','pulses']},{id:'rare',phrases:['under load','4 pulses']},
   {id:'absent',phrases:['under load','8 pulses']}];
 const report=inspectMemoryFacets(c,q);
 const [a,b,d]=report.facets;
 assert.equal(a.groups.reviewed.total,9);
 assert.equal(a.groups.reviewed.items.length,5);
 assert.equal(a.groups.conflict.items[0].nodeId,warning.nodeId);
 assert.equal(a.action,'REVIEW_CONFLICT');
 assert.equal(b.action,'SEEK_EVIDENCE');
 assert.equal(b.groups.attribution.items[0].nodeId,narrow.nodeId);
 assert.equal(b.groups.reviewed.total,0);
 assert.equal(d.action,'SEEK_EVIDENCE');
 assert.deepEqual(inspectMemoryFacets(JSON.parse(before),q),report);
 assert.equal(JSON.stringify(c),before);
});
test('memory inspection preserves units, sign, decimal values and exact version after withdrawal',()=>{
 const {c,observed}=observedClaim();
 const item=recordMemory(c,{kind:'claim',text:'فشار -2.5 MPa ثبت شد',sourceRefs:observed.sources,verdict:'SUPPORTED'},1200);
 approve(c,item);
 const q=['-2.5 MPa','2.5 MPa','-2.5 mPa','5 MPa','فشار'].map((phrase,i)=>({id:String(i),phrases:[phrase]}));
 assert.deepEqual(inspectMemoryFacets(c,q).facets.map(f=>f.groups.reviewed.total),[1,0,0,0,1]);
 applySourceNotice(c,{...observed.sources[0],kind:'RETRACTION',actor:'reviewer',reason:'Wrong sensor',eventId:'notice'},3100);
 const [withdrawn]=inspectMemoryFacets(c,q).facets;
 assert.equal(withdrawn.groups.reviewed.total,0);
 assert.equal(withdrawn.action,'CHECK_BLOCKED');
 assert.equal(withdrawn.groups.blocked.items[0].version,current(c,item.nodeId).currentVersion);
 assert.throws(()=>inspectMemoryFacets(c,[q[0],q[0]]));
 assert.throws(()=>inspectMemoryFacets(c,[{id:'missing',phrases:['?']}]));
});

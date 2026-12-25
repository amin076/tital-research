import {createHash} from 'node:crypto';
import {z} from 'zod';
import {addGap, DAY, event, iso, textField, priority, norm} from './model.mjs';
import {memoryStatus,validateMemory,memoryEligibility} from './memory.mjs';

const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const defaults = Object.freeze({enabled:false,paused:false,maxUnproductiveRuns:3,maxCorrectionTasks:20});
const terminal = new Set(['RESOLVED','CANCELLED']);
const safeNow = now => { if (!Number.isFinite(now)||!Number.isFinite(new Date(now).getTime())) throw Error('Invalid supervisor clock'); return now; };
const key=z.string().min(1).max(200).refine(value=>value===value.trim()), time=z.iso.datetime(), count=z.int().nonnegative();
const phases=z.enum(['MANUAL','READY','PAUSED','WAITING_NEW_EVIDENCE','WAITING_BUDGET']);
const candidatePolicy='Review relation to the original target before proposing a replacement; this is not automatic approval.';
const candidateSchema=z.strictObject({nodeId:key,version:z.int().positive(),runId:key,claimId:key,
  verdict:z.enum(['SUPPORTED','CONTRADICTED','MIXED','INSUFFICIENT']),status:z.literal('PROPOSED_FOR_REVIEW'),policy:z.literal(candidatePolicy)});
const queueSchema=z.strictObject({targetId:key,gapId:key,createdAt:time,attempts:count,runIds:z.array(key),
  reason:z.enum(['source_revision','source_notice','lineage_revision']),revisionKey:z.string().regex(/^[a-f0-9]{64}$/),targetVersion:z.int().positive(),
  status:z.enum(['PENDING','AWAITING_REVIEW','RESOLVED','CANCELLED']),updatedAt:time,resolvedAt:time.optional(),lastRunId:key.optional(),candidates:z.array(candidateSchema).optional()});
const outcomeSchema=z.strictObject({runId:key,gapId:key,at:time,execution:z.enum(['FAILED','INTERRUPTED','BUDGET_DEFERRED','NO_EVIDENCE','AWAITING_HUMAN_REVIEW']),
  scientificConclusion:z.enum(['REQUIRES_REVIEW','UNRESOLVED']),feedback:z.enum(['BUDGET_WAIT','TECHNICAL_FAILURE','NEW_UNVERIFIED_EVIDENCE','NO_NEW_EVIDENCE']),
  freshEvidence:count,sourceHashes:z.array(z.string().regex(/^[a-f0-9]{64}$/))});
const autonomySchema=z.strictObject({schemaVersion:z.literal(1),enabled:z.boolean(),paused:z.boolean(),maxUnproductiveRuns:z.int().min(1).max(20),
  maxCorrectionTasks:z.int().min(1).max(100),phase:phases,queue:z.array(queueSchema),outcomes:z.array(outcomeSchema),unproductive:count,nextWakeAt:time.nullable()});
const emptyManager=()=>({schemaVersion:1,...defaults,phase:'MANUAL',queue:[],outcomes:[],unproductive:0,nextWakeAt:null});
const feedbackFor=(execution,fresh)=>execution==='BUDGET_DEFERRED'?'BUDGET_WAIT':['FAILED','INTERRUPTED'].includes(execution)?'TECHNICAL_FAILURE':fresh>0?'NEW_UNVERIFIED_EVIDENCE':'NO_NEW_EVIDENCE';
const conclusionFor=execution=>execution==='AWAITING_HUMAN_REVIEW'?'REQUIRES_REVIEW':'UNRESOLVED';

/** Validate restored scheduler authority and references without repairing or coercing it. */
export function validateAutonomy(company) {
  if(!company||typeof company!=='object'||Array.isArray(company))throw Error('Invalid supervisor topic');
  if(company.autonomy===undefined)return {valid:true,managed:false,queue:0};
  const control=autonomySchema.parse(company.autonomy);
  if(typeof company.active!=='boolean'||!Array.isArray(company.gaps))throw Error('Invalid supervisor topic state');
  const gaps=new Map();
  for(const gap of company.gaps){
    key.parse(gap.id);time.parse(gap.createdAt);time.parse(gap.dueAt);
    if(gap.lastAttemptAt!=null)time.parse(gap.lastAttemptAt);
    if(gaps.has(gap.id))throw Error('Duplicate supervisor gap identity');
    if(gap.supervisorResolved!==undefined&&typeof gap.supervisorResolved!=='boolean')throw Error('Invalid resolved-gap flag');
    if(gap.admission!==undefined&&!['PENDING','APPROVED','REJECTED'].includes(gap.admission))throw Error('Invalid gap admission');
    gaps.set(gap.id,gap);
  }
  if(control.queue.length)validateMemory(company);
  const nodes=new Map((company.scientificMemory?.nodes??[]).map(node=>[node.id,node])),outcomes=new Map();
  for(const outcome of control.outcomes){
    if(outcomes.has(outcome.runId)||!gaps.has(outcome.gapId))throw Error('Invalid or duplicate supervisor outcome reference');
    if(outcome.feedback!==feedbackFor(outcome.execution,outcome.freshEvidence)||outcome.scientificConclusion!==conclusionFor(outcome.execution))throw Error('Invalid stored procedural feedback');
    if(new Set(outcome.sourceHashes).size!==outcome.sourceHashes.length)throw Error('Duplicate outcome source hash');
    outcomes.set(outcome.runId,outcome);
  }
  const activeTargets=new Set(),activeGaps=new Set();
  for(const item of control.queue){
    const node=nodes.get(item.targetId),gap=gaps.get(item.gapId);
    if(!node?.versions.some(version=>version.version===item.targetVersion))throw Error('Unknown corrective memory target or version');
    if(!gap||gap.origin!=='MEMORY_CORRECTION'||gap.reviewTargetId!==item.targetId)throw Error('Invalid corrective gap reference');
    if(Date.parse(item.updatedAt)<Date.parse(item.createdAt)||item.resolvedAt&&Date.parse(item.resolvedAt)<Date.parse(item.createdAt))throw Error('Invalid corrective task chronology');
    if(item.status==='RESOLVED'&&!item.resolvedAt)throw Error('Resolved corrective task requires its timestamp');
    if(item.attempts!==item.runIds.length||new Set(item.runIds).size!==item.runIds.length||item.lastRunId!==item.runIds.at(-1))throw Error('Invalid corrective attempt history');
    for(const runId of item.runIds)if(outcomes.get(runId)?.gapId!==item.gapId)throw Error('Unknown corrective outcome reference');
    const candidates=new Set();
    for(const candidate of item.candidates??[]){
      const proposed=nodes.get(candidate.nodeId),identity=JSON.stringify([candidate.nodeId,candidate.version,candidate.claimId]);
      if(proposed?.kind!=='claim'||!proposed.versions.some(version=>version.version===candidate.version)||candidate.runId!==item.lastRunId||candidates.has(identity))throw Error('Invalid corrective candidate reference');
      candidates.add(identity);
    }
    if(!terminal.has(item.status)){
      if(activeTargets.has(item.targetId)||activeGaps.has(item.gapId))throw Error('Duplicate active corrective target');
      activeTargets.add(item.targetId);activeGaps.add(item.gapId);
    }
  }
  if(activeTargets.size>control.maxCorrectionTasks)throw Error('Active correction queue exceeds configured bound');
  return {valid:true,managed:true,queue:control.queue.length,activeTargets:activeTargets.size};
}
function manager(company) {
  validateAutonomy(company);
  if(company.autonomy===undefined){const control=emptyManager();validateAutonomy({...company,autonomy:control});company.autonomy=control;}
  return company.autonomy;
}
export function configureAutonomy(state,company,input,actor,now=Date.now()) {
  safeNow(now); actor=textField(actor,'operator',100);
  if (!state.companies.includes(company) || state.domain!=='GENERAL' || !input || typeof input!=='object' || Array.isArray(input)) throw Error('Invalid autonomy configuration');
  const allowed=new Set(Object.keys(defaults));
  for(const [key,value] of Object.entries(input)) {
    if(!allowed.has(key)) throw Error('Unknown autonomy option');
    if(['enabled','paused'].includes(key)) { if(typeof value!=='boolean') throw Error('Expected boolean autonomy option'); }
    else if(!Number.isInteger(value)||value<1||value>(key==='maxUnproductiveRuns'?20:100)) throw Error('Invalid autonomy bound');
  }
  validateAutonomy(company);
  const next={...(company.autonomy??emptyManager()),...input};
  next.phase=next.paused?'PAUSED':next.enabled?'READY':'MANUAL';
  validateAutonomy({...company,autonomy:next});
  const control=company.autonomy??={};Object.assign(control,next);
  company.active=control.enabled&&!control.paused;
  event(state,'AUTONOMY_CONFIGURED',{topicId:company.id,actor,settings:Object.fromEntries([...allowed].map(k=>[k,control[k]]))},now);
  return supervisorStatus(company);
}
function reasonFor(node) {
  const reasons=(node.reasons??[]).map(x=>typeof x==='string'?x:JSON.stringify(x)).join(' ').toLowerCase();
  return /lineage|origin|independen/.test(reasons)?'lineage_revision':/retract|notice|correct/.test(reasons)?'source_notice':'source_revision';
}
function revisionKey(node) {
  return digest({version:node.version,reasons:node.reasons,sourceRefs:node.sourceRefs});
}
// Proposals do not change the experiment already presented to an operator.
// A reviewed replacement starts a new assessment window. Keep the preceding
// measurement and admission in history without applying them to a new test.
function synchronizeHypotheses(state,company,now){
  const memory=company.scientificMemory;
  if(!memory)return;
  const edited=new Set(memory.operations.filter(o=>o.revision&&o.revision.baseVersion<o.version).map(o=>o.nodeId));
  for(const h of company.hypotheses??[]){
    if(!edited.has(h.memoryNodeId))continue;
    const gap=company.gaps.find(g=>g.id===h.gapId&&g.hypothesisId===h.id);
    if(!gap)continue;
    const node=memory.nodes.find(n=>n.id===h.memoryNodeId&&n.kind==='hypothesis'&&n.key===h.id);
    if(!node)throw Error('Unknown revised hypothesis');
    const record=node.versions.at(-1),spec=record.hypothesisSpec;
    const validity=memoryEligibility(company,node.id);
    if(!validity.eligible||validity.effectiveReviewScope!=='SCIENTIFIC_CLAIM'){
      gap.memoryHold='REVIEW_REVISED_HYPOTHESIS';continue;
    }
    if(![record.text,spec?.prediction,spec?.falsifier,spec?.question].every(x=>x&&x.length<=500&&norm(x))){
      gap.memoryHold='REVISED_TEST_REQUIRES_OPERATOR';continue;
    }
    const key=norm(spec.question);
    if(company.gaps.some(g=>g.id!==gap.id&&g.key===key)){
      gap.memoryHold='DUPLICATE_REVISED_QUESTION';continue;
    }
    delete gap.memoryHold;
    if(h.appliedMemoryVersion===record.version){
      if(h.statement!==record.text||h.question!==spec.question||h.prediction!==spec.prediction||
         h.falsifier!==spec.falsifier||gap.question!==spec.question)throw Error('Revised hypothesis projection mismatch');
      continue;
    }
    const previous={runCount:gap.runIds.length,version:h.appliedMemoryVersion??h.memoryReceipt?.version??null,statement:h.statement,
      question:gap.question,prediction:h.prediction,falsifier:h.falsifier,status:h.status,replacedAt:iso(now)};
    for(const k of ['measurement','admission','admissionReview'])if(gap[k]!==undefined)previous[k]=structuredClone(gap[k]);
    (gap.previousPlans??=[]).push(previous);
    Object.assign(h,{statement:record.text,key:record.text,...spec,appliedMemoryVersion:record.version,
      reassessFrom:h.assessments.length,status:'UNTESTED'});
    delete h.ratio;
    Object.assign(gap,{key,question:spec.question,reason:('Test falsifiable hypothesis: '+record.text).slice(0,500),status:'UNKNOWN'});
    delete gap.measurement;
    if(gap.admission!=='REJECTED'){
      delete gap.admissionReview;
      if(state.reviewTasks||gap.admission)gap.admission='PENDING';
    }
    if(!gap.failures)gap.dueAt=iso(Math.min(Date.parse(gap.dueAt),now));
    event(state,'HYPOTHESIS_REVISION_APPLIED',{topicId:company.id,nodeId:node.id,version:record.version,gapId:gap.id},now);
  }
}

/** System-generated rechecks are bounded; a queued task never approves a claim. */
export function synchronizeCorrections(state,company,now=Date.now()) {
  safeNow(now);validateAutonomy(company);
  const allPending=memoryStatus(company).pendingReview??[], pending=allPending.filter(node=>node.status==='NEEDS_REVIEW'), control=manager(company);
  synchronizeHypotheses(state,company,now);
  return reconcileQueue(state,company,now,allPending,pending,control);
}

// Checkpoint the correction and memory together. No scheduling, hypothesis
// edits, authorization decisions, provider calls or budget changes here.
export function checkpointCorrections(state,company) {
  const control=company.autonomy,memory=company.scientificMemory;
  if(!control?.enabled||!memory)return;
  validateAutonomy(company);
  const allPending=memoryStatus(company).pendingReview;
  const pending=allPending.filter(node=>node.status==='NEEDS_REVIEW');
  if(!pending.length&&!control.queue.some(row=>!terminal.has(row.status)))return;
  // Use the event clock, including in a synthetic run with a frozen clock.
  const now=Math.max(Date.parse(memory.events.at(-1)?.at??memory.migration.at),
    ...control.queue.filter(row=>!terminal.has(row.status)).map(row=>Date.parse(row.updatedAt)));
  reconcileQueue(state,company,safeNow(now),allPending,pending,control);
  validateAutonomy(company);
}
function reconcileQueue(state,company,now,allPending,pending,control) {
  const wanted=new Map(allPending.map(node=>[node.nodeId,node]));
  for(const item of control.queue) if(!terminal.has(item.status)&&!wanted.has(item.targetId)) {
    item.status='RESOLVED';item.resolvedAt=iso(now);
    const gap=company.gaps.find(g=>g.id===item.gapId);
    if(gap?.origin==='MEMORY_CORRECTION') { gap.supervisorResolved=true; gap.admission='REJECTED'; }
  }
  for(const item of control.queue) {
    const node=wanted.get(item.targetId);
    if(node&&node.status!=='NEEDS_REVIEW'&&!terminal.has(item.status)){
      if(item.targetVersion!==node.version)delete item.candidates;
      item.status='AWAITING_REVIEW';item.targetVersion=node.version;
    }
  }
  for(const node of pending) {
    let item=control.queue.find(row=>row.targetId===node.nodeId&&!terminal.has(row.status));
    const key=revisionKey(node);
    if(item?.revisionKey===key) continue;
    const reason=reasonFor(node);
    if(!item) {
      if(control.queue.filter(row=>!terminal.has(row.status)).length>=control.maxCorrectionTasks) break;
      const question=('Recheck the source versions and scope supporting: '+node.text).slice(0,500);
      let gap=company.gaps.find(g=>g.reviewTargetId===node.nodeId);
      if(!gap) {
        gap=addGap(state,company,{question,reason:'Re-evaluate invalidated memory; preserve original conditions and do not treat a source correction as proof of the opposite.',importance:5,origin:'MEMORY_CORRECTION',reviewTargetId:node.nodeId,dueAt:now},now);
        if(!gap) continue;
        gap.reviewTargetId=node.nodeId;
      }
      item={targetId:node.nodeId,gapId:gap.id,createdAt:iso(now),attempts:0,runIds:[]};
      control.queue.push(item);
    }
    if(item.targetVersion!==node.version)delete item.candidates;
    Object.assign(item,{reason,revisionKey:key,targetVersion:node.version,status:'PENDING',updatedAt:iso(now)});
    const gap=company.gaps.find(g=>g.id===item.gapId);
    if(gap) {
      // A newer source does not renew operator authorization. Older review
      // receipts omitted decision, so retain their explicit rejected state.
      // Supervisor-only resolution may be reopened for genuinely new work.
      const rejected=gap.admissionReview?.decision==='REJECT'||(gap.admission==='REJECTED'&&
        gap.admissionReview?.decision===undefined&&(!!gap.admissionReview||gap.supervisorResolved!==true));
      const question=('Recheck the source versions and scope supporting: '+node.text).slice(0,500);
      if(gap.question!==question){
        (gap.previousPlans??=[]).push({question:gap.question,runCount:gap.runIds.length,replacedAt:iso(now)});
        gap.question=question;
      }
      gap.key=norm(gap.question)+'|memory:'+node.nodeId;
      gap.status='CONTESTED';delete gap.supervisorResolved;
      gap.admission=rejected?'REJECTED':state.reviewTasks?'PENDING':undefined;
      gap.reviewTrigger={targetId:node.nodeId,version:node.version,reason,at:iso(now)};
      if(!gap.failures) gap.dueAt=iso(Math.min(Date.parse(gap.dueAt),now));
    }
    control.unproductive=0;control.nextWakeAt=null;
    event(state,'MEMORY_RECHECK_QUEUED',{topicId:company.id,targetId:node.nodeId,gapId:item.gapId,reason},now);
  }
  return supervisorStatus(company);
}
export function prepareAutonomy(state,now=Date.now()) {
  safeNow(now);
  // Validate all restored topics first; a bad later topic must not partly
  // activate or modify earlier topics in this scheduling pass.
  for(const company of state.companies){
    validateAutonomy(company);
    if(company.scientificMemory){validateMemory(company);if(company.autonomy===undefined)validateAutonomy({...company,autonomy:emptyManager()});}
  }
  for(const company of state.companies) {
    if(company.scientificMemory) synchronizeCorrections(state,company,now);
    const control=company.autonomy;
    // A stored pause remains authoritative in manual mode too. A session can
    // mark a topic active while reopening its question; disabling automation
    // must not turn that activation into permission to bypass an existing pause.
    if(control?.paused) company.active=false;
    else if(control?.enabled) company.active=!control.nextWakeAt||Date.parse(control.nextWakeAt)<=now;
  }
}
export function planNext(state,company,now=Date.now()) {
  synchronizeCorrections(state,company,now);
  const control=manager(company);
  if(state.paused||control.paused) return {action:'PAUSED',reason:'Operator pause is authoritative'};
  if(!control.enabled) return {action:'MANUAL',reason:'Autonomy has not been enabled for this topic'};
  if((state.usage[iso(now).slice(0,10)]?.calls??0)>=state.policy.dailyCalls) return {action:'WAIT_BUDGET',reason:'Daily call budget exhausted'};
  if(control.nextWakeAt&&Date.parse(control.nextWakeAt)>now) return {action:'WAIT_NEW_EVIDENCE',nextWakeAt:control.nextWakeAt};
  const due=company.gaps.filter(g=>!g.supervisorResolved&&!g.memoryHold&&!['PENDING','REJECTED'].includes(g.admission)&&Date.parse(g.dueAt)<=now);
  const corrections=control.queue.filter(x=>x.status==='PENDING');
  const ordinary=due.filter(g=>g.origin!=='MEMORY_CORRECTION').sort((a,b)=>priority(b,now)-priority(a,now)||a.createdAt.localeCompare(b.createdAt)||a.id.localeCompare(b.id));
  const ordered=[...corrections.map(x=>due.find(g=>g.id===x.gapId)).filter(Boolean),...ordinary];
  const gap=ordered[0];
  return gap?{action:gap.origin==='MEMORY_CORRECTION'?'RECHECK_MEMORY':'RESEARCH',gapId:gap.id,targetId:gap.reviewTargetId??null,question:gap.question,conditions:company.conditions,reason:gap.reason}:
    {action:'WAIT_DUE_TASK',pendingReview:control.queue.filter(x=>x.status==='AWAITING_REVIEW').length};
}
/** Feedback records behavior; it is not a model-generated scientific lesson. */
export function recordOutcome(state,company,run,now=Date.now()) {
  safeNow(now);validateAutonomy(company);
  const control=structuredClone(company.autonomy??emptyManager());
  if(control.outcomes.some(x=>x.runId===run.id)) return supervisorStatus(company);
  const bounded=run.status==='BUDGET_DEFERRED';
  const fresh=run.learning?.freshEvidence??((run.learning?.novelDocuments??0)+(run.learning?.novelClaims??0));
  const outcome={runId:run.id,gapId:run.gapId,at:iso(now),execution:run.status,
    scientificConclusion:conclusionFor(run.status),feedback:feedbackFor(run.status,fresh),freshEvidence:fresh,sourceHashes:[...new Set((run.research?.snapshots??[]).map(x=>x.sha256))]};
  control.outcomes.push(outcome);
  const item=control.queue.find(x=>x.gapId===run.gapId&&!terminal.has(x.status));
  const selected=run.selection?.reviewTrigger;
  const supersededTarget=!!item&&!!selected?.targetId&&
    (selected.targetId!==item.targetId||selected.version!==item.targetVersion);
  if(item) {
    item.attempts++;item.runIds.push(run.id);
    item.lastRunId=run.id;
    // A source may change while the worker is reading it. Preserve the
    // attempt, but it cannot put the new target on hold or supply candidates.
    if(supersededTarget)delete item.candidates;
    else{
      item.status=run.status==='AWAITING_HUMAN_REVIEW'?'AWAITING_REVIEW':'PENDING';
      item.candidates=(run.findings??[]).filter(f=>f.memoryNodeId).map(f=>({nodeId:f.memoryNodeId,version:f.memoryVersion,runId:run.id,claimId:f.claimId,verdict:f.verdict,
        status:'PROPOSED_FOR_REVIEW',policy:candidatePolicy}));
    }
  }
  if(!bounded&&!supersededTarget) control.unproductive=fresh>0?0:control.unproductive+1;
  if(control.enabled&&!control.paused&&control.unproductive>=control.maxUnproductiveRuns) {
    control.phase='WAITING_NEW_EVIDENCE';control.nextWakeAt=iso(now+state.policy.unresolvedDays*DAY);
  } else control.phase=control.paused?'PAUSED':bounded?'WAITING_BUDGET':control.enabled?'READY':'MANUAL';
  validateAutonomy({...company,autonomy:control});
  company.autonomy=control;
  if(control.phase==='WAITING_NEW_EVIDENCE')for(const gap of company.gaps)if(!gap.failures&&Date.parse(gap.dueAt)<Date.parse(control.nextWakeAt))gap.dueAt=control.nextWakeAt;
  run.supervision={feedback:outcome.feedback,scientificConclusion:outcome.scientificConclusion,phase:control.phase,
    ...(supersededTarget?{supersededTarget:true,selectedVersion:selected.version,currentVersion:item.targetVersion}:{})};
  event(state,'PROCEDURAL_FEEDBACK',{topicId:company.id,...run.supervision,runId:run.id},now);
  return supervisorStatus(company);
}
export function supervisorStatus(company) {
  validateAutonomy(company);
  const c=company.autonomy;
  if(!c) return {enabled:false,phase:'MANUAL',queue:[],outcomes:0};
  return {enabled:c.enabled,paused:c.paused,phase:c.phase,nextWakeAt:c.nextWakeAt,unproductive:c.unproductive,
    heldHypotheses:company.gaps.filter(g=>g.memoryHold).map(g=>({gapId:g.id,hypothesisId:g.hypothesisId,reason:g.memoryHold})),
    queue:c.queue.map(({targetId,gapId,reason,status,targetVersion,attempts,lastRunId,candidates})=>({targetId,gapId,reason,status,targetVersion,attempts,lastRunId,candidates:structuredClone(candidates)})),outcomes:c.outcomes.length,
    learningScope:'Reviewed scientific memory is separate from automatic procedural feedback; no model weights or application code are modified.'};
}

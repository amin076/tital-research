import {z} from 'zod';
import {studyReport} from './study-report.mjs';
import {studyStatus} from './study.mjs';
import {withStore} from './store.mjs';
import {event,validateState} from './model.mjs';
import {facetTokens,auditAnswerScope,inspectRepeatedClaims,auditClaimBindings,compareClaimBindings,inspectMemoryFacets,memoryEligibility,memoryStatus,lookupMemoryWrite,inspectMemoryVersion,reviseMemory,reviewMemory,applySourceNotice,applyLineageReview} from './memory.mjs';
import {inspectSourceLineage,lineageReviewGroups,sourceVersionStatus,sourceIndependence,sourceLineageBasis} from './provenance.mjs';
import {configureAutonomy,planNext,synchronizeCorrections,supervisorStatus} from './supervisor.mjs';
import {protocolMemoryBasis,scalingInput,proposeScaling,protocolInput,executionInput,registerProtocol,recordExecution,nextObservation,protocolStatus} from './protocol.mjs';

const topicId=z.string().regex(/^CO-[a-f0-9-]{36}$/), sourceId=z.string().regex(/^SOURCE-[a-f0-9]{32}$/), nodeId=z.string().regex(/^MEMORY-[a-f0-9]{32}$/);
const version=z.int().positive(), reason=z.string().trim().min(1).max(2000), eventId=z.string().trim().min(1).max(160);
const sourceRef=z.strictObject({sourceId,version}), dependency=z.strictObject({nodeId,version});
const writeReceipt=z.strictObject({nodeId,version,eventId:z.string().min(1).max(500),digest:z.string().regex(/^[a-f0-9]{64}$/)});
const clauseInput=z.strictObject({id:z.string().trim().min(1).max(80),text:z.string().trim().min(1).max(5000),
      pin:z.strictObject({nodeId,version,approvalEventId:z.string().min(1).max(500),approvedAt:z.iso.datetime(),
        lineageFingerprint:z.string().regex(/^[a-f0-9]{64}$/)}).optional(),
      sourceRefs:z.array(sourceRef).max(32)});
const phrase=z.string().trim().min(1).max(160);
const hypothesisSpec=z.strictObject({prediction:z.string().trim().min(1).max(5000),falsifier:z.string().trim().min(1).max(5000),question:z.string().trim().min(1).max(5000)});
const actor=identity=>{if(!identity?.actor)throw Error('Explicit authenticated operator required');return identity.actor;};
export const mutatingScientificTools=new Set(['research_source_notice','research_lineage_review','research_memory_review','research_memory_revision','research_autonomy','research_plan_next','research_register_protocol','research_record_execution','research_continue']);

// Attribute a single duplicated document or compare reviewed accounts.
// The core rechecks exact versions, review scopes, conflicts and lineage.
function attributedBasis(company,node,record,basis){
 if(basis.groups.length===1&&!basis.reviewedRelations.length){
  const [group]=lineageReviewGroups(company,record.sourceRefs);
  return group?.exactCopies===true;
 }
 if(node.kind!=='lesson'||!record.dependsOn.length)return false;
 const covered=new Set();
 for(const ref of record.dependsOn){
  const parent=memoryEligibility(company,ref.nodeId,ref.version);
  if(!parent.eligible||parent.effectiveReviewScope!=='SOURCE_PROVENANCE')return false;
  for(const source of parent.currentLineageBasis.sourceRefs)covered.add(source.sourceId+'@'+source.version);
 }
 return record.sourceRefs.filter(source=>!covered.has(source.sourceId+'@'+source.version)).length<=1;
}

// Presentation only. Distinct records still require separate decisions.
// Even a one-version difference in evidence or parent breaks the group.
function reviewGroups(rows,company){
  const nodes=new Map((company.scientificMemory?.nodes??[]).map(n=>[n.id,n]));
  const groups=new Map();
  for(const row of rows){
    const {nodeId,version,...detail}=row;
    const record=nodes.get(nodeId).versions.at(-1);
    const key=row.kind==='lesson'&&row.status==='PENDING'&&row.dependsOn.length?
      JSON.stringify([detail,record.verdict,record.lineageBasis?.fingerprint]):nodeId;
    if(!groups.has(key))groups.set(key,{...detail,items:[]});
    groups.get(key).items.push({nodeId,version});
  }
  return [...groups.values()];
}

// Keep a review lead visible even after a later compatible measurement.
// A reviewed claim can change only through the ordinary review path.
function responseReviews(company,protocols){
  const leads=[];
  for(const [index,row] of protocols.entries()){
    const v=row.next.induction;
    if(!v?.revision?.closed||!v.revision.reviewRequired)continue;
    const mechanism=company.protocols.records[index].spec.scaling.induction.mechanism;
    const {revision}=v;
    leads.push({protocolId:row.id,series:mechanism.series,epoch:mechanism.epoch,
      policy:mechanism.peaks.revision,action:revision.action,
      event:v.frozen.search.peak.change.event,scopeVersion:revision.state.version,
      earlierAnchor:v.frozen.search.peak.change.previous.anchor,
      pinnedVersions:revision.reviewPins,forecastSHA256:v.forecastSHA256,
      scientificStatus:'UNVERIFIED'});
  }
  return leads.length?{responseReviews:leads}:{};
}

export function scientificActions(path){
 const manual=c=>{if(c.study)throw Error('Only the study worker can append experiments');return c;};
 const access=(write,fn)=>async(input,identity)=>withStore(path,async(state,save)=>{
  validateState(state);
  const company=state?.companies.find(c=>c.id===input.topicId);
  if(!company||state.domain!=='GENERAL')throw Error('Unknown research topic');
  const result=await fn(state,company,input,identity);
  if(write)await save(state);
  return result;
 });
 return {
  research_agenda:[z.strictObject({topicId}),access(false,(s,c)=>{
    // Scheduling can enqueue repairs. Preview on a copy, so a read never
    // authorizes a correction, an experiment, or a provider request.
    if(s.scienceLab?.version===2){
      const study=studyStatus(s);
      return {study,synthesis:studyReport(s),schedule:{action:study.phase},protocols:protocolStatus(c),pins:[],
        review:memoryStatus(c).counts,scientificStatus:'UNVERIFIED',scope:'Only the study reservation determines the next measured input.'};
    }
    const draft=structuredClone(s),topic=draft.companies.find(item=>item.id===c.id);
    const schedule=planNext(draft,topic);
    const protocols=protocolStatus(c),memory=memoryStatus(c);
    const pins=[];
    for(const node of c.scientificMemory?.nodes??[]){
      const review=node.reviews.findLast(r=>r.version===node.currentVersion);
      if(review?.decision!=='APPROVE')continue;
      const status=memoryEligibility(c,node.id);
      if(status.eligible&&status.effectiveReviewScope==='SCIENTIFIC_CLAIM')
        pins.push({kind:node.kind,text:node.versions.at(-1).text,pin:protocolMemoryBasis(c,node.id)});
    }
    return {schedule,protocols,pins,...responseReviews(c,protocols),review:memory.counts,reviewGroups:reviewGroups(memory.pendingReview,c),
      blockedProtocols:protocols.filter(p=>p.next.status==='REVIEW_PROTOCOL_BASIS').map(p=>p.id),
      scientificStatus:'UNVERIFIED',scope:'Read-only preview. Pins record reviewed premises, not tested conclusions.'};
  }),'Preview manager decisions, corrections, experiment holds and exact reviewed memory references.'],
  research_memory:[z.strictObject({topicId,includeHistory:z.boolean().default(false),
    inspectLineage:z.array(sourceRef).min(2).max(20).optional(),
    lookupWrite:z.string().trim().min(1).max(500).optional(),
    inspectVersion:z.strictObject({nodeId,version:version.optional(),compareWith:version.optional()}).optional(),
    answerScope:z.strictObject({required:z.array(clauseInput).max(32),answer:z.array(clauseInput).max(32)}).optional(),
    checkRepeats:z.boolean().optional(),
    bridge:z.strictObject({left:phrase,right:phrase,via:z.array(phrase).min(1).max(3),context:z.array(phrase).min(1).max(4)}).optional(),
    clauses:z.array(clauseInput).min(1).max(32).optional(),
    revision:z.strictObject({before:z.array(clauseInput).min(1).max(32),after:z.array(clauseInput).max(32)}).optional(),
    facets:z.array(z.strictObject({id:z.string().trim().min(1).max(80),
      phrases:z.array(z.string().trim().min(1).max(160)).min(1).max(6)})).min(1).max(8).optional()}),access(false,(_,company,input)=>({
   memory:memoryStatus(company),supervisor:supervisorStatus(company),protocols:protocolStatus(company),
   sources:(company.provenance?.sources??[]).map(s=>({id:s.id,url:s.url,currentVersion:s.latestVersion,status:sourceVersionStatus(company,{sourceId:s.id,version:s.latestVersion}),versions:s.versions})),
   ...(input.inspectLineage?{lineage:inspectSourceLineage(company,input.inspectLineage)}:{}),
   ...(input.lookupWrite?{write:lookupMemoryWrite(company,input.lookupWrite)}:{}),
   ...(input.inspectVersion?{versionDetail:inspectMemoryVersion(company,input.inspectVersion)}:{}),
   ...(input.answerScope?{scopeAudit:auditAnswerScope(company,input.answerScope)}:{}),
   ...(input.checkRepeats?{repeatedClaims:inspectRepeatedClaims(company)}:{}),
   ...(input.clauses?{citationAudit:auditClaimBindings(company,input.clauses)}:{}),
   ...(input.revision?{revisionAudit:compareClaimBindings(company,input.revision)}:{}),
   ...(input.bridge?{links:previewLinks(company,input.bridge)}:{}),
   ...(input.facets?{coverage:inspectMemoryFacets(company,input.facets)}:{}),
   ...(input.includeHistory?{history:company.scientificMemory,provenance:company.provenance}:{}),
  })),'Inspect current validity, immutable memory/source versions and pending corrections. inspectLineage explains dependency paths and directly reviewed independent sets. lookupWrite retrieves a committed receipt by event ID. inspectVersion compares fields against an earlier version and traces exact dependencies. An optional bridge request previews untested research questions from reviewed co-mentions. answerScope checks emitted clauses against a separate reviewed inventory. checkRepeats flags exact restatements linked to inactive source versions. Optional clauses check exact reviewed citation bindings. A revision compares original and revised bindings including deletions. Optional facets return separate reviewed, attribution-only and warning pointers.'],
  research_source_notice:[z.strictObject({topicId,sourceId,version,kind:z.enum(['CORRECTION','RETRACTION']),reason,eventId}),access(true,(s,c,i,who)=>{
   const result=applySourceNotice(c,{...i,actor:actor(who)});
   if(!result.notice.replayed){
     synchronizeCorrections(s,c);event(s,'SOURCE_NOTICE_RECORDED',{topicId:c.id,sourceId:i.sourceId,version:i.version,kind:i.kind,actor:who.actor},Date.now());
   }
   return {result,memory:memoryStatus(c),supervisor:supervisorStatus(c)};
  }),'Record an operator-identified source correction/retraction and quarantine dependent memory; not proof of the opposite claim.'],
  research_lineage_review:[z.strictObject({topicId,sourceIds:z.array(sourceId).min(2).max(20),expectedVersions:z.record(sourceId,version),relation:z.enum(['SHARED_ORIGIN','INDEPENDENT']),originId:z.string().min(1).max(2000).optional(),reason,eventId}),access(true,(s,c,i,who)=>{
   const result=applyLineageReview(c,{...i,actor:actor(who)});
   synchronizeCorrections(s,c);return {result,memory:memoryStatus(c),supervisor:supervisorStatus(c)};
  }),'Review source lineage against exact current versions; newly discovered dependency invalidates affected corroboration.'],
  research_memory_review:[z.strictObject({topicId,nodeId,expectedVersion:version,writeReceipt:writeReceipt.optional(),decision:z.enum(['APPROVE','REJECT']),reviewScope:z.enum(['SCIENTIFIC_CLAIM','SOURCE_PROVENANCE']).optional(),reason,eventId}),access(true,(s,c,i,who)=>{
   if(i.decision==='APPROVE'){
    const node=c.scientificMemory?.nodes.find(n=>n.id===i.nodeId),record=node?.versions.find(v=>v.version===i.expectedVersion);
    if(i.reviewScope==='SOURCE_PROVENANCE'){
     if(!['claim','lesson'].includes(node?.kind)||!record?.sourceRefs.length)throw Error('Source-provenance review requires a cited claim or lesson version');
     const basis=sourceLineageBasis(c,record.sourceRefs);
     const active=record.sourceRefs.every(ref=>sourceVersionStatus(c,ref).active);
     if(!active||!(record.sourceRefs.length===1||basis.reviewedSharedOrigin||basis.sufficientIndependentEvidence||attributedBasis(c,node,record,basis)))
      throw Error('Source-provenance review requires active sources with an explicitly reviewed basis');
     // The core still checks version/basis changes and quarantine. This scope
     // records an attributed source account, never independent corroboration.
    }else if(s.scientificControls?.requireReviewedLineage&&node?.kind==='claim'&&record){
     const citations=record.sourceRefs.map(ref=>({...sourceVersionStatus(c,ref),sourceRef:ref}));
     if(!sourceIndependence(c,citations).sufficientIndependentEvidence)throw Error('Current reviewed independent source lineage required');
    }
   }
   const result=reviewMemory(c,{...i,actor:actor(who)});if(!result.replayed)synchronizeCorrections(s,c);return {result,memory:memoryStatus(c)};
  }),'Review the exact memory version. An optional writeReceipt must match that version and topic. A receipt never authorizes stale approval. Default scientific-claim approval requires reviewed independence. Explicit SOURCE_PROVENANCE records an attributed or reviewed shared-origin account without certifying independent corroboration. Stale sources, dependencies and approvals remain blocked.'],
  research_memory_revision:[z.strictObject({topicId,nodeId,expectedVersion:version,text:z.string().trim().min(1).max(5000),verdict:z.enum(['SUPPORTED','CONTRADICTED','MIXED','INSUFFICIENT','UNTESTED']),sourceRefs:z.array(sourceRef).max(64),dependsOn:z.array(dependency).max(64),hypothesisSpec:hypothesisSpec.optional(),reason,eventId}),access(true,(s,c,i,who)=>{
   const reviewer=actor(who);
   const result=reviseMemory(c,{...i,actor:reviewer});
   if(!result.replayed){
     event(s,'MEMORY_REVISION_PROPOSED',{topicId:c.id,nodeId:i.nodeId,version:result.version,actor:reviewer,reason:i.reason,
       baseVersion:result.baseVersion,eventId:i.eventId,changedFields:result.changedFields},Date.now());
     synchronizeCorrections(s,c);
   }
   return {result,memory:memoryStatus(c)};
  }),'Propose a replacement memory version with explicit current evidence. This does not approve it or delete old history.'],
  research_autonomy:[z.strictObject({topicId,enabled:z.boolean().optional(),paused:z.boolean().optional(),maxUnproductiveRuns:z.int().min(1).max(20).optional(),maxCorrectionTasks:z.int().min(1).max(100).optional()}),access(true,(s,c,{topicId:_,...settings},who)=>configureAutonomy(s,c,settings,actor(who))),'Configure bounded autonomous task selection, correction handling and stagnation cooldown.'],
  research_plan_next:[z.strictObject({topicId}),access(true,(s,c)=>planNext(s,manual(c))),'Persist corrective work and explain the next bounded action without making a provider call.'],
  research_propose_scaling:[z.strictObject({topicId,design:scalingInput}),access(false,(_,c,i)=>{
   if(i.design.conditions!==c.conditions)throw Error('Use the fixed topic conditions');
   return proposeScaling(i.design);
  }),'Draft response models from a development reference. SEGMENTED_RESPONSE_V3 accepts panelIds for automatic fit selection or explicit fitIds. Freeze nonlinear rivals before challenges. No registration or approval.'],
  research_register_protocol:[z.strictObject({topicId,protocol:protocolInput}),access(true,(_,c,i,who)=>registerProtocol(manual(c),i.protocol,actor(who))),'Register immutable conditions, methods, partitions, prediction contrasts and budgets before experiment outcomes.'],
  research_record_execution:[z.strictObject({topicId,execution:executionInput}),access(true,(_,c,i,who)=>recordExecution(manual(c),i.execution,actor(who))),'Record an execution receipt and check registered metadata separately from scientific validity; does not run arbitrary code.'],
  research_next_observation:[z.strictObject({topicId,protocolId:z.string().min(1).max(100),comparePortfolio:z.boolean().optional()}),access(false,(_,c,i)=>nextObservation(c,i.protocolId,{comparePortfolio:i.comparePortfolio})),'Choose among registered observations by numerical prediction separation per declared cost; comparePortfolio optionally previews a budgeted set for registered question groups. No truth probability is claimed.']
 };
}

// Explore missing links in reviewed prose. A co-mention is useful for asking
// questions but cannot establish the sign, direction, or existence of an effect.
function previewLinks(company,request){
  const {left,right,via,context}=request;
  const terms=[left,right,...via,...context].map(facetTokens);
  for(const [i,a] of terms.entries())for(const [j,b] of terms.entries()){
    if(i!==j&&a.some((_,k)=>b.every((t,h)=>a[k+h]===t)))throw Error('Overlapping bridge terms');
  }
  const facets=[{id:'direct',phrases:[left,right,...context]}];
  for(const [i,term] of via.entries()){
    facets.push({id:'left'+i,phrases:[left,term,...context]},{id:'right'+i,phrases:[term,right,...context]});
  }
  const coverage=inspectMemoryFacets(company,facets);
  const [direct,...sides]=coverage.facets;
  const nodes=new Map(company.scientificMemory?.nodes.map(n=>[n.id,n])??[]);
  const warnings=g=>g.conflict.total+g.blocked.total+g.attribution.total;
  const clause=(item,id)=>{
    const row=nodes.get(item.nodeId).versions.find(v=>v.version===item.version);
    return {id,text:row.text,sourceRefs:structuredClone(row.sourceRefs),pin:protocolMemoryBasis(company,item.nodeId)};
  };
  const proposals=via.map((term,i)=>{
    const a=sides[2*i].groups,b=sides[2*i+1].groups;
    const issues=[];
    if(Object.values(direct.groups).some(g=>g.total))issues.push('INSPECT_DIRECT_MATCH');
    if(warnings(a)+warnings(b))issues.push('INSPECT_NON_SCIENTIFIC_OR_CONFLICTING_MATCH');
    if(!a.reviewed.total)issues.push('MISSING_LEFT');
    if(!b.reviewed.total)issues.push('MISSING_RIGHT');
    if(a.reviewed.omitted+b.reviewed.omitted)issues.push('INCOMPLETE_REVIEWED_WINDOW');
    const result={via:term,issues,status:'REVIEW_REQUIRED'};
    if(issues.length)return result;
    // At most 25 pairs per supplied term. No Cartesian vote counts.
    for(const x of a.reviewed.items)for(const y of b.reviewed.items){
      if(x.nodeId===y.nodeId)continue;
      const first=clause(x,'left'),second=clause(y,'right');
      const refs=[...first.sourceRefs,...second.sourceRefs];
      if(refs.length>128||first.sourceRefs.length>32||second.sourceRefs.length>32)continue;
      const ids=side=>new Set(side.sourceRefs.map(r=>r.sourceId));
      const l=ids(first),r=ids(second);
      const basis=sourceLineageBasis(company,refs);
      if(!l.size||!r.size||basis.groups.some(g=>g.some(id=>l.has(id))&&g.some(id=>r.has(id))))continue;
      const premises=[first,second];
      if(auditClaimBindings(company,premises).intact!==2)continue;
      return {...result,status:'QUESTION_ONLY',premises,
        sourceGroups:basis.groups,reviewedIndependentPairExists:basis.sufficientIndependentEvidence,
        memoryBasis:premises.map(row=>row.pin),conditions:company.conditions,
        question:'Under '+context.join(' / ')+', does '+left+' predict '+right+' through '+term+'?',
        alternatives:['No reproducible association','A common cause affects both endpoints','The proposed intermediate does not explain the association'],
        requiredTest:'Specify units, direction, control, independent measurements and a rejection criterion before testing.'};
    }
    issues.push('NO_TRACEABLE_PAIR_WITH_DISJOINT_GROUPS');
    return result;
  });
  return {scientificStatus:'UNVERIFIED',request:structuredClone(request),coverage,proposals,
    scope:'Current reviewed co-mentions only. Absence of a match does not establish novelty. Group separation is not proof of independence. Inspect negation, time, context and confounding before designing any test.'};
}

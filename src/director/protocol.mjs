import {inductionInput,selectFitTriple,validateInduction,inductionIssues,inductionPreview} from './induction.mjs';
import {mechanismLessons,lessonsInput} from './mechanisms.mjs';
import {expansionDraft,expansionIssues,expansionPreview} from './expansion.mjs';
import {adjustmentDesign,auditAdjustment} from './causal-audit.mjs';
import {createHash} from 'node:crypto';
import {isDeepStrictEqual} from 'node:util';
import {z} from 'zod';
import {memoryEligibility} from './memory.mjs';

const text=z.string().trim().min(1).max(500), key=text.max(100), sha=z.string().regex(/^[a-f0-9]{64}$/);
const member=z.strictObject({id:key,clusterId:key,sha256:sha,availableAt:z.iso.datetime(),
  ancestorSHA256s:z.array(sha).max(64).optional()});
// Predictions are conditional on a positive ratio scale and a fixed reference.
// Only the registered development datum is available to this generator.
const scalingBasis=z.strictObject({
  kind:z.enum(['RATIO_SCALE_V1','RATIO_SCALE_V2','RATIO_SCALE_V3']),
  requireRuntimeSetting:z.literal(true).optional(),
  induction:inductionInput.optional(),
  discovery:z.literal('FROZEN_SHAPES_V1').optional(),
  sharedGainError:z.number().positive().lt(1).optional(),
  powerArithmetic:z.literal('BASIC_POWERS_V1').optional(),
  powers:z.array(z.number().min(-12).max(12)).max(2).optional(),inputMetric:key,inputUnit:key,
  reference:z.strictObject({memberId:key,x:z.number().positive(),y:z.number().positive()}),
  levels:z.array(z.strictObject({observationId:key,x:z.number().positive()})).min(1).max(20)
});
const memoryPin=z.strictObject({
  nodeId:z.string().regex(/^MEMORY-[a-f0-9]{32}$/),version:z.int().positive(),
  approvalEventId:text,approvedAt:z.iso.datetime(),lineageFingerprint:sha
});
export const protocolInput=z.strictObject({
  expansion:z.strictObject({kind:z.literal('RESIDUAL_EXPANSION_V1'),parentId:key,
    parentSHA256:sha,prefixSHA256:sha,fitIds:z.array(key).min(3).max(18),probes:z.array(key).min(2).max(16)
  }).optional(),
  questionDesign:z.strictObject({
    mechanism:text,assumption:text,falsifier:text,failureUpdate:text,
    targets:z.array(z.strictObject({hypothesisId:key,group:key})).min(2).max(8),
    comparisons:z.array(z.strictObject({id:key,baselineId:key,treatmentId:key,adjustment:adjustmentDesign.optional()})).min(1).max(20).optional()
  }).optional(),
  memoryBasis:z.array(memoryPin).min(1).max(16).optional(),
  id:key,question:text,conditions:text,asOf:z.iso.datetime(),method:z.strictObject({id:key,implementationSHA256:sha}),
  observations:z.array(z.strictObject({id:key,metric:key,unit:key,cost:z.number().positive(),tolerance:z.number().nonnegative()})).min(1).max(20),
  hypotheses:z.array(z.strictObject({id:key,statement:text,predictions:z.record(key,z.number())})).min(2).max(8),
  partitions:z.strictObject({development:z.array(member).max(10000),evaluation:z.array(member).max(10000)}),
  maximumAttempts:z.int().min(1).max(1000),maximumCost:z.number().positive(),scaling:scalingBasis.optional()
});
export const executionInput=z.strictObject({
  id:key,protocolId:key,protocolSHA256:sha,observationId:key,methodId:key,implementationSHA256:sha,
  conditions:text,partition:z.enum(['development','evaluation']),exitCode:z.int(),cost:z.number().nonnegative(),
  inputData:z.array(member).max(10000),
  result:z.strictObject({metric:key,unit:key,value:z.number()}).nullable(),
  fittedOnIds:z.array(key).max(10000).default([]),
  setting:z.strictObject({metric:key,unit:key,value:z.number().positive()}).optional(),
  forecastSHA256:sha.optional(),
  experimentSHA256:sha.optional(),
  runtimeSetting:z.strictObject({metric:key,unit:key,value:z.number()}).optional()
});
const hash=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const unique=values=>new Set(values).size===values.length;
const stamp=now=>{if(!Number.isFinite(now))throw Error('Invalid protocol clock');return new Date(now).toISOString();};
const scope='Checks registered metadata and numerical agreement. Does not establish implementation fidelity, measurement validity, independence, causality or truth.';
const conformanceSchema=z.enum(['NEEDS_REVIEW','MATCHES_REGISTERED_METADATA']);
const attemptSchema=z.strictObject({
  id:key,sha256:sha,receipt:executionInput,at:z.iso.datetime(),actor:text,conformance:conformanceSchema,issues:z.array(key),
  consistency:z.array(z.strictObject({hypothesisId:key,result:z.enum(['CONSISTENT','INCONSISTENT'])})),
  scientificStatus:z.literal('UNVERIFIED'),scope:z.literal(scope)
});
const registeredSchema=z.strictObject({lessons:lessonsInput.optional(),id:key,sha256:sha,spec:protocolInput,registeredAt:z.iso.datetime(),actor:text,attempts:z.array(attemptSchema),cost:z.number().nonnegative()});
const registeredEvent=z.strictObject({type:z.literal('PROTOCOL_REGISTERED'),id:key,sha256:sha,actor:text,at:z.iso.datetime()});
const executionEvent=z.strictObject({type:z.literal('EXECUTION_RECORDED'),protocolId:key,executionId:key,at:z.iso.datetime(),conformance:conformanceSchema});
const ledgerSchema=z.strictObject({schemaVersion:z.literal(1),records:z.array(registeredSchema),events:z.array(z.discriminatedUnion('type',[registeredEvent,executionEvent]))});
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function ledger(company) {
  if(!company||typeof company!=='object'||Array.isArray(company))throw Error('Invalid protocol topic');
  return company.protocols??{schemaVersion:1,records:[],events:[]};
}
const plannedFit=inductionInput.omit({fitIds:true}).extend({
  kind:z.literal('SEGMENTED_RESPONSE_V3'),panelIds:z.array(key).min(5).max(20)
});
export const scalingInput=protocolInput.omit({hypotheses:true,expansion:true}).extend({
  scaling:scalingBasis.extend({induction:z.union([inductionInput,plannedFit]).optional()})
});

// Keep native power arithmetic for unmarked historical registrations.
// Engines can disagree on the last bit of e.g. 3.5 ** -2. New explicitly
// marked designs use elementary operations for the default power basis.
function basicPower(r,p){
  if(p===0.5)return Math.sqrt(r);
  if(p===0)return 1;
  if(p===1)return r;
  if(p===2)return r*r;
  if(p===-1)return 1/r;
  if(p===-2)return 1/(r*r);
  throw Error('Unsupported basic power');
}

function scalingHypotheses(spec) {
  const {reference,levels,inputMetric,inputUnit}=spec.scaling;
  const source=spec.partitions.development.find(row=>row.id===reference.memberId);
  if(!source||Date.parse(source.availableAt)>Date.parse(spec.asOf))
    throw Error('Scaling reference must be available development data');
  const first=spec.observations[0];
  if(spec.observations.some(o=>o.unit!==first.unit||o.metric!==first.metric))
    throw Error('Scaling observations require one response metric and unit');
  const byId=new Map(levels.map(row=>[row.observationId,row.x]));
  if(byId.size!==levels.length||byId.size!==spec.observations.length||
     spec.observations.some(o=>!byId.has(o.id)))
    throw Error('Scaling levels must match observation IDs exactly');
  const extended=spec.scaling.kind==='RATIO_SCALE_V3';
  const basic=spec.scaling.powerArithmetic==='BASIC_POWERS_V1';
  if(basic&&(!extended||spec.scaling.powers!==undefined))throw Error('Basic arithmetic requires the default V3 power set');
  if(spec.scaling.discovery&&(!extended||!spec.scaling.requireRuntimeSetting||
    new Set([reference.x,...levels.map(l=>l.x)]).size!==levels.length+1))
    throw Error('Discovery requires V3 measured, distinct, non-reference settings');
  if(!extended&&spec.scaling.sharedGainError!==undefined)throw Error("Shared gain requires V3");
  if(!extended&&spec.scaling.powers!==undefined)throw Error('Custom powers require V3');
  const models=[['constant',0],['proportional',1],['inverse',-1],['quadratic',2]];
  if(extended){
    const powers=spec.scaling.powers??[0.5,-2];
    for(const power of powers){
      if(models.some(row=>row[1]===power))throw Error('Duplicate scaling power');
      models.push(['power-'+power,power]);
    }
    // Fixed dimensionless shape parameters. No outcome fitting.
    models.push(['saturating',null,r=>2*(r/(1+r)),'2r/(1+r)'],
      ['affine',null,r=>(1+r)/2,'(1+r)/2']);
  }
  return models.map(([id,power,shape,formula])=>{
    const predictions=Object.fromEntries(spec.observations.map(o=>{
      const ratio=byId.get(o.id)/reference.x;
      if(extended&&(!Number.isFinite(ratio)||ratio<=0))throw Error('Invalid scaling ratio');
      const y=reference.y*(shape?shape(ratio):basic?basicPower(ratio,power):ratio**power);
      if(!Number.isFinite(y)||y<=0)throw Error('Scaling prediction outside numeric range');
      return [o.id,y];
    }));
    if(shape)return {id,statement:first.metric+' response ratio = '+formula+', where r is the input/reference ratio.',predictions};
    return {id,statement:first.metric+' varies with '+inputMetric+' ('+inputUnit+') to power '+power+' relative to the registered reference.',predictions};
  });
}

/** Read-only candidate protocol. No measurements are executed or approved. */
export function proposeScaling(input) {
  const design=scalingInput.parse(input);
  let fitDesign;
  if(design.scaling.induction?.panelIds){
    const {panelIds,...fixed}=design.scaling.induction;
    if(fixed.discrimination||fixed.mechanism)throw Error('Targeted design requires explicit fit IDs');
    const choices=design.scaling.levels.filter(l=>panelIds.includes(l.observationId));
    if(choices.length!==panelIds.length)throw Error('Expected distinct registered panel IDs');
    fitDesign=selectFitTriple(choices,design.scaling.reference.x,ids=>{
      if(fixed.diagnostics){
        const {checks,probes}=fixed.diagnostics;
        const cost=id=>design.observations.find(o=>o.id===id)?.cost??Infinity;
        return !ids.some(id=>checks.includes(id)||probes.includes(id))&&
          [...ids,...checks].reduce((v,id)=>v+cost(id),0)+Math.min(...probes.map(cost))<=design.maximumCost;
      }
      const cost=design.observations.filter(o=>ids.includes(o.id)).reduce((a,o)=>a+o.cost,0);
      const rest=design.observations.filter(o=>!ids.includes(o.id)).map(o=>o.cost).sort((a,b)=>a-b);
      return cost+rest[0]+rest[1]<=design.maximumCost;
    });
    design.scaling.induction={...fixed,fitIds:fitDesign.fitIds};
  }
  const protocol=protocolInput.parse({...design,hypotheses:scalingHypotheses(design)});
  validateSpecification(protocol);
  const draft={spec:protocol,sha256:hash(protocol),cost:0,attempts:[]};
  const next=protocol.memoryBasis?{status:'CHECK_MEMORY_BEFORE_REGISTRATION'}:currentPlan({},draft);
  return {protocol,next,...(fitDesign?{fitDesign}:{}),scientificStatus:'UNVERIFIED',
    falsifier:'A comparable response outside the registered absolute tolerance conflicts with that prediction.',
    limitations:design.scaling.induction?'Bounded sparse regression. Frozen development forecasts only. No identification or scientific approval.':design.scaling.kind==='RATIO_SCALE_V3'?'Registered powers and fixed affine and saturation shapes only. No uncertainty propagation or causal inference.':'Four fixed power laws on positive ratio scales. Treat the reference as fixed. No uncertainty propagation or causal inference.'};
}

// A successor cannot be supplied as an arbitrary prediction set. Derive
// its exact registration again from the prior immutable ledger, including
// the failed reading. This also protects the inherited memory pins.
function validateSpecification(spec,prior=[]) {
  if(spec.expansion){
    const parent=prior.find(p=>p.id===spec.expansion.parentId);
    if(!parent?.spec.scaling?.induction?.discrimination||parent.spec.expansion||
       parent.sha256!==spec.expansion.parentSHA256)throw Error('Missing expansion parent');
    const draft=expansionDraft(parent,inductionPreview(parent));
    if(!draft?.proposal||!isDeepStrictEqual(protocolInput.parse(draft.proposal),spec))
      throw Error('Expansion differs from exhausted parent or generated forecasts');
  }
  if(spec.memoryBasis?.some(pin=>Date.parse(pin.approvedAt)>Date.parse(spec.asOf)))throw Error('Memory review after protocol cutoff');
  if(spec.memoryBasis&&!unique(spec.memoryBasis.map(ref=>ref.nodeId)))throw Error('Duplicate protocol memory basis');
  if(spec.scaling?.induction)validateInduction(spec);
  if(spec.scaling&&!spec.expansion&&!isDeepStrictEqual(spec.hypotheses,scalingHypotheses(spec)))
    throw Error('Predictions differ from the declared scaling design');
  if(spec.questionDesign){
    const {targets}=spec.questionDesign;
    const members=new Set(targets.map(t=>t.hypothesisId));
    if(members.size!==targets.length||members.size!==spec.hypotheses.length||
       spec.hypotheses.some(h=>!members.has(h.id))||new Set(targets.map(t=>t.group)).size<2)
      throw Error('Question design must partition all registered hypotheses into at least two groups');
    const comparisons=spec.questionDesign.comparisons??[];
    if(!unique(comparisons.map(c=>c.id))||!unique(comparisons.map(c=>JSON.stringify([c.baselineId,c.treatmentId].sort()))))
      throw Error('Duplicate registered comparison');
    const settings=new Map(spec.scaling?.levels.map(l=>[l.observationId,l.x]));
    for(const {baselineId,treatmentId,adjustment} of comparisons){
      if(adjustment)auditAdjustment(adjustment);
      const a=spec.observations.find(o=>o.id===baselineId),b=spec.observations.find(o=>o.id===treatmentId);
      if(!a||!b||a===b||a.unit!==b.unit||a.metric!==b.metric)
        throw Error('A comparison needs distinct observations with the same metric and unit');
      if(spec.scaling&&(!spec.scaling.requireRuntimeSetting||settings.get(a.id)===settings.get(b.id)))
        throw Error('Scaling comparison requires distinct measured settings');
    }
  }
  const observations=new Set(spec.observations.map(x=>x.id));
  if(!unique(spec.observations.map(x=>x.id))||!unique(spec.hypotheses.map(x=>x.id)))throw Error('Duplicate protocol identity');
  for(const h of spec.hypotheses) if(Object.keys(h.predictions).length!==observations.size||Object.keys(h.predictions).some(k=>!observations.has(k)))throw Error('Every hypothesis needs one registered prediction for each observation');
  const dev=spec.partitions.development, held=spec.partitions.evaluation;
  if(!unique([...dev,...held].map(x=>x.id)))throw Error('Partition identity overlap');
  const clusters=new Set(dev.map(x=>x.clusterId));
  if(held.some(x=>clusters.has(x.clusterId)))throw Error('Dependent clusters cross partitions');
  const hashes=new Set(dev.map(x=>x.sha256));
  if(held.some(x=>hashes.has(x.sha256)))throw Error('Identical artifact content crosses development/evaluation partitions');
  checkAncestry([...dev,...held]);
}

// An opt-in declaration of all upstream item digests. A shared ancestor
// puts two records in the same dependence cluster, including within a split.
// Keep legacy declarations unchanged and make no inference for absent ancestry.
function checkAncestry(rows) {
  if(!rows.some(x=>x.ancestorSHA256s!==undefined))return;
  const parents=new Map(),cluster=new Map();
  for(const {sha256,clusterId,ancestorSHA256s:list} of rows){
    if(!list)throw Error('All partition members must declare ancestry');
    if(list.includes(sha256)||list.some((d,i)=>i>0&&list[i-1]>=d))
      throw Error('Ancestry must exclude self and use sorted distinct digests');
    if(parents.has(sha256)&&!isDeepStrictEqual(parents.get(sha256),list))
      throw Error('Conflicting ancestry for the same artifact');
    parents.set(sha256,list);
    for(const digest of [sha256,...list]){
      if(cluster.has(digest)&&cluster.get(digest)!==clusterId)
        throw Error('Shared evidence ancestry across distinct clusters');
      cluster.set(digest,clusterId);
    }
  }
  for(const list of parents.values()){
    const set=new Set(list);
    for(const d of list)if(parents.get(d)?.some(p=>!set.has(p)))
      throw Error('Ancestry must include all registered upstream items');
  }
}
function markInputs(used,attempt) {
  if(attempt.receipt.partition==='evaluation')used.add('evaluation-opened');
  if(attempt.conformance!=='MATCHES_REGISTERED_METADATA')return;
  used.add('setting:'+attempt.receipt.observationId);
  for(const member of attempt.receipt.inputData){
    used.add('cluster:'+member.clusterId);
    used.add('content:'+member.sha256);
  }
}
function assessExecution(protocol,receipt,used,first,history) {
  const spec=protocol.spec, observation=spec.observations.find(x=>x.id===receipt.observationId), issues=[];
  const targeted=spec.scaling?.induction?.discrimination||spec.scaling?.induction?.mechanism;
  if(receipt.experimentSHA256&&!spec.expansion&&(!targeted||history.length<spec.scaling.induction.fitIds.length))
    issues.push('UNREGISTERED_EXPERIMENT');
  if(spec.expansion)issues.push(...expansionIssues(protocol,receipt,history));
  else if(spec.scaling?.induction)issues.push(...inductionIssues(protocol,receipt,history));
  else if(spec.scaling?.discovery&&receipt.partition==='development'){
    if(first){
      if(receipt.forecastSHA256!==hash(freezeShapes(protocol,first)))issues.push('FORECAST_MISSING_OR_CHANGED');
      if(used.has('setting:'+receipt.observationId))issues.push('DEVELOPMENT_SETTING_ALREADY_SEEN');
    }else if(receipt.forecastSHA256)issues.push('PREMATURE_FORECAST');
    if(used.has('evaluation-opened'))issues.push('DEVELOPMENT_AFTER_EVALUATION');
  }else if(receipt.forecastSHA256)issues.push('UNREGISTERED_FORECAST');
  if(receipt.protocolSHA256!==protocol.sha256)issues.push('PROTOCOL_CHANGED');
  if(receipt.methodId!==spec.method.id||receipt.implementationSHA256!==spec.method.implementationSHA256)issues.push('METHOD_MISMATCH');
  if(receipt.conditions!==spec.conditions)issues.push('CONDITIONS_CHANGED');
  if(receipt.exitCode!==0)issues.push('EXECUTION_FAILED');
  if(!observation)issues.push('UNREGISTERED_OBSERVATION');
  if(!receipt.result)issues.push('NO_RESULT');
  else if(observation&&(receipt.result.metric!==observation.metric||receipt.result.unit!==observation.unit))issues.push('METRIC_OR_UNIT_MISMATCH');
  if(!unique(receipt.inputData.map(x=>x.id)))issues.push('DUPLICATE_INPUT');
  const partition=new Map(spec.partitions[receipt.partition].map(x=>[x.id,x]));
  if(receipt.inputData.some(x=>partition.get(x.id)?.clusterId!==x.clusterId))issues.push('UNREGISTERED_OR_WRONG_PARTITION_INPUT');
  if(receipt.inputData.some(x=>partition.get(x.id)?.sha256!==x.sha256||partition.get(x.id)?.availableAt!==x.availableAt))issues.push('INPUT_VERSION_OR_AVAILABILITY_CHANGED');
  if(receipt.inputData.some(x=>!isDeepStrictEqual(partition.get(x.id)?.ancestorSHA256s,x.ancestorSHA256s)))
    issues.push('INPUT_ANCESTRY_CHANGED');
  if(receipt.inputData.some(x=>Date.parse(x.availableAt)>Date.parse(spec.asOf)))issues.push('FUTURE_INFORMATION');
  const training=new Map(spec.partitions.development.map(x=>[x.id,x]));
  if(receipt.fittedOnIds.some(id=>!training.has(id)))issues.push('FIT_OUTSIDE_DEVELOPMENT');
  if(receipt.fittedOnIds.some(id=>Date.parse(training.get(id)?.availableAt)>Date.parse(spec.asOf)))issues.push('FUTURE_FIT_INFORMATION');
  if(spec.scaling){
    const ref=spec.scaling.reference.memberId;
    if(spec.scaling.kind!=='RATIO_SCALE_V1'&&receipt.inputData.some(x=>
      used.has('cluster:'+x.clusterId)||used.has('content:'+x.sha256)))issues.push('SCALING_REUSED_INPUT');
    const calibration=spec.partitions.development.find(x=>x.id===ref);
    const level=spec.scaling.levels.find(x=>x.observationId===receipt.observationId);
    if(!level||receipt.setting?.metric!==spec.scaling.inputMetric||
       receipt.setting?.unit!==spec.scaling.inputUnit||receipt.setting?.value!==level.x)
      issues.push('SCALING_SETTING_MISMATCH');
    // Preserve an unsuccessful measurement instead of silently treating
    // a requested input as the actual value observed in the computation.
    if(spec.scaling.requireRuntimeSetting&&!receipt.runtimeSetting)issues.push('NO_RUNTIME_SETTING');
    if(receipt.runtimeSetting&&(!level||receipt.runtimeSetting.metric!==spec.scaling.inputMetric||
       receipt.runtimeSetting.unit!==spec.scaling.inputUnit||receipt.runtimeSetting.value!==level.x))
      issues.push('RUNTIME_SETTING_MISMATCH');
    if(!receipt.fittedOnIds.includes(ref))issues.push('SCALING_REFERENCE_NOT_DECLARED');
    if(!receipt.inputData.length||receipt.inputData.some(x=>x.id===ref||x.clusterId===calibration.clusterId||x.sha256===calibration.sha256))
      issues.push('SCALING_REQUIRES_NEW_OBSERVATION');
  }
  if(!spec.scaling&&(receipt.setting||receipt.runtimeSetting))issues.push('UNREGISTERED_SETTING');
  const conformance=issues.length?'NEEDS_REVIEW':'MATCHES_REGISTERED_METADATA';
  const consistency=conformance==='MATCHES_REGISTERED_METADATA'?spec.hypotheses.map(h=>({hypothesisId:h.id,
    result:Math.abs(receipt.result.value-h.predictions[observation.id])<=observation.tolerance?'CONSISTENT':'INCONSISTENT'})):[];
  return {conformance,issues,consistency,scientificStatus:'UNVERIFIED',scope};
}
function eventKey(event) {
  return event.type==='PROTOCOL_REGISTERED'?JSON.stringify([event.type,event.id]):JSON.stringify([event.type,event.protocolId,event.executionId]);
}
/** Persisted derived fields are audited against immutable inputs before reuse. */
export function validateProtocols(company) {
  const state=ledgerSchema.parse(ledger(company));
  if(!isDeepStrictEqual(state,ledger(company)))throw Error('Stored protocol ledger requires canonical fields');
  const ids=new Set(), expectedEvents=new Map();let attempts=0;
  const prior=[];
  for(const protocol of state.records) {
    if(ids.has(protocol.id)||protocol.id!==protocol.spec.id)throw Error('Invalid or duplicate stored protocol ID');
    ids.add(protocol.id);validateSpecification(protocol.spec,prior);
    if(protocol.spec.scaling?.induction?.mechanism||protocol.lessons){
      const at=state.events.findIndex(e=>e.type==='PROTOCOL_REGISTERED'&&e.id===protocol.id);
      const expected=mechanismLessons(protocol.spec,prior,state.events.slice(0,at),protocol.registeredAt,inductionPreview);
      if(!isDeepStrictEqual(expected,protocol.lessons))throw Error('Historical mechanism lessons changed');
    }
    prior.push(protocol);
    if(hash(protocol.spec)!==protocol.sha256)throw Error('Stored protocol identity changed');
    const registered={type:'PROTOCOL_REGISTERED',id:protocol.id,sha256:protocol.sha256,actor:protocol.actor,at:protocol.registeredAt};
    expectedEvents.set(eventKey(registered),registered);
    const attemptIds=new Set(), used=new Set();let cost=0,first;
    for(const attempt of protocol.attempts) {
      if(attemptIds.has(attempt.id)||attempt.id!==attempt.receipt.id||attempt.receipt.protocolId!==protocol.id)throw Error('Invalid or duplicate stored execution ID');
      attemptIds.add(attempt.id);attempts++;
      if(hash(attempt.receipt)!==attempt.sha256)throw Error('Stored execution receipt identity changed');
      const expected=assessExecution(protocol,attempt.receipt,used,first,(protocol.spec.scaling?.induction||protocol.spec.expansion)?protocol.attempts.slice(0,attemptIds.size-1):undefined);
      if(!first&&attempt.receipt.partition==='development'&&expected.conformance==='MATCHES_REGISTERED_METADATA')first=attempt;
      markInputs(used,attempt);
      for(const field of ['conformance','issues','consistency','scientificStatus','scope'])if(!same(attempt[field],expected[field]))throw Error('Stored execution assessment changed: '+field);
      cost+=attempt.receipt.cost;
      const recorded={type:'EXECUTION_RECORDED',protocolId:protocol.id,executionId:attempt.id,at:attempt.at,conformance:attempt.conformance};
      expectedEvents.set(eventKey(recorded),recorded);
    }
    if(!Number.isFinite(cost)||cost!==protocol.cost)throw Error('Stored experiment cost ledger mismatch');
    if(protocol.attempts.length>protocol.spec.maximumAttempts||cost>protocol.spec.maximumCost)throw Error('Stored experiment budget exceeded');
  }
  const seen=new Set();
  for(const event of state.events) {
    const key=eventKey(event),expected=expectedEvents.get(key);
    if(seen.has(key)||!expected||!same(event,expected))throw Error('Invalid stored protocol event history');
    seen.add(key);
  }
  if(seen.size!==expectedEvents.size)throw Error('Incomplete stored protocol event history');
  return {valid:true,protocols:state.records.length,attempts};
}
// Bind an experiment to exact operator decisions. Corrections suspend new
// use, while the historical ledger and idempotent receipt replay remain valid.
export function protocolMemoryBasis(company,nodeId){
  const node=company.scientificMemory?.nodes.find(n=>n.id===nodeId);
  if(!node)throw Error('Missing protocol memory node');
  const version=node.currentVersion,outcome=memoryEligibility(company,nodeId,version);
  if(!outcome.eligible||outcome.effectiveReviewScope!=='SCIENTIFIC_CLAIM')
    throw Error('Protocol requires current scientific review');
  const approval=node.reviews.findLast(r=>r.version===version);
  return memoryPin.parse({nodeId,version,approvalEventId:approval.eventId,approvedAt:approval.at,
    lineageFingerprint:outcome.currentLineageBasis.fingerprint});
}
function blockedMemory(company,spec){
  const blocked=[];
  for(const pin of spec.memoryBasis??[]){
    let current;
    try{current=protocolMemoryBasis(company,pin.nodeId);}
    catch{blocked.push({...pin,reason:'REVIEW_REQUIRED'});continue;}
    if(!isDeepStrictEqual(pin,current))blocked.push({...pin,reason:'MEMORY_BASIS_CHANGED'});
  }
  return blocked;
}
function requireCurrentBasis(company,spec){
  if(spec.memoryBasis&&(spec.conditions!==company.conditions||blockedMemory(company,spec).length))
    throw Error('Protocol memory basis requires review');
}
export function registerProtocol(company,input,actor,now=Date.now()) {
  validateProtocols(company);
  const spec=protocolInput.parse(input), operator=text.parse(actor), at=stamp(now);
  validateSpecification(spec,ledger(company).records);
  const old=ledger(company).records.find(x=>x.id===spec.id), fingerprint=hash(spec);
  if(old) {if(old.sha256===fingerprint)return structuredClone(old);throw Error('Registered protocol is immutable; create a new version identifier');}
  requireCurrentBasis(company,spec);
  const row={id:spec.id,sha256:fingerprint,spec:structuredClone(spec),registeredAt:at,actor:operator,attempts:[],cost:0};
  const state=structuredClone(ledger(company));
  const lessons=mechanismLessons(spec,state.records,state.events,at,inductionPreview);
  if(lessons)row.lessons=lessonsInput.parse(lessons);
  state.records.push(row);state.events.push({type:'PROTOCOL_REGISTERED',id:row.id,sha256:fingerprint,actor:operator,at});
  validateProtocols({protocols:state});company.protocols=state;
  return structuredClone(row);
}
// A single survivor can still coincide with an unmodelled curve. Suggest an
// unused setting away from previous observations on a dimensionless log scale.
// This is a prospective challenge for review, never automatic confirmation.
function freshInput(protocol){
  const {spec}=protocol;
  const used=new Set();
  for(const attempt of protocol.attempts)markInputs(used,attempt);
  const calibration=spec.partitions.development.find(x=>x.id===spec.scaling.reference.memberId);
  return spec.partitions.development.some(x=>x.clusterId!==calibration.clusterId&&x.sha256!==calibration.sha256&&
      !used.has('cluster:'+x.clusterId)&&!used.has('content:'+x.sha256)&&Date.parse(x.availableAt)<=Date.parse(spec.asOf));
}
function scalingChallenge(protocol, measured, survivor) {
  const {spec}=protocol;
  if(!spec.scaling||spec.scaling.kind==='RATIO_SCALE_V1'||!freshInput(protocol))return null;
  const {reference,levels,inputMetric,inputUnit}=spec.scaling;
  const prior=[reference.x,...levels.filter(l=>measured.has(l.observationId)).map(l=>l.x)];
  const choices=[];
  for(const {observationId,x} of levels){
    if(measured.has(observationId)||prior.includes(x))continue;
    const observation=spec.observations.find(o=>o.id===observationId);
    if(protocol.cost+observation.cost>spec.maximumCost)continue;
    const distance=Math.min(...prior.map(value=>Math.abs(Math.log(x)-Math.log(value))));
    if(!(distance>0))continue;
    choices.push({observationId,setting:{metric:inputMetric,unit:inputUnit,value:x},
      expected:survivor.predictions[observationId],metric:observation.metric,unit:observation.unit,
      tolerance:observation.tolerance,cost:observation.cost,distance});
  }
  choices.sort((a,b)=>b.distance-a.distance||a.cost-b.cost||a.observationId.localeCompare(b.observationId));
  if(!choices.length)return null;
  return {...choices[0],hypothesisId:survivor.id,protocolSHA256:protocol.sha256,
    conditions:spec.conditions,requiresReview:true,
    scope:'Farthest affordable unused log-scale setting from prior settings. Require fresh input and review. Agreement cannot prove the law.'};
}
function proposeObservation(protocol) {
  if(protocol.attempts.length>=protocol.spec.maximumAttempts||protocol.cost>=protocol.spec.maximumCost)return {status:'BUDGET_EXHAUSTED'};
  const matching=protocol.attempts.filter(x=>x.conformance==='MATCHES_REGISTERED_METADATA');
  const measured=new Set(matching.map(x=>x.receipt.observationId));
  // Never use evaluation outcomes to adapt the hypothesis set. Only
  // development observations with an explicit input can constrain planning.
  const basis=matching.filter(x=>x.receipt.partition==='development'&&x.receipt.inputData.length);
  const remaining=protocol.spec.hypotheses.filter(h=>basis.every(attempt=>
    attempt.consistency.some(row=>row.hypothesisId===h.id&&row.result==='CONSISTENT')));
  const planning={
    compatibleHypothesisIds:remaining.map(h=>h.id),
    developmentAttemptIds:basis.map(x=>x.id),
    scientificStatus:'UNVERIFIED'
  };
  if(!remaining.length)return {status:'REVIEW_CONFLICTING_PREDICTIONS',...planning};
  if(remaining.length===1){
    const challenge=scalingChallenge(protocol,measured,remaining[0]);
    return {status:'REVIEW_SINGLE_REMAINING_HYPOTHESIS',...planning,...(challenge?{challenge}:{})};
  }
  const candidates=protocol.spec.observations.filter(x=>!measured.has(x.id)&&x.cost+protocol.cost<=protocol.spec.maximumCost).map(observation=>{
    let separatedPairs=0;
    remaining.forEach((a,i)=>{for(const b of remaining.slice(i+1))if(Math.abs(a.predictions[observation.id]-b.predictions[observation.id])>2*observation.tolerance)separatedPairs++;});
    return {observationId:observation.id,separatedPairs,cost:observation.cost,score:separatedPairs/observation.cost};
  }).sort((a,b)=>b.score-a.score||a.observationId.localeCompare(b.observationId));
  if(!candidates.length)return {status:'NO_ADMISSIBLE_OBSERVATION',...planning};
  if(!candidates[0].separatedPairs)return {status:'NEEDS_DISCRIMINATING_OBSERVATION',...planning,candidates};
  return {status:'PROPOSED',...planning,...candidates[0],conditions:protocol.spec.conditions,protocolSHA256:protocol.sha256,
    scope:'Separation of registered numerical predictions per declared cost; no learned probability or expected information gain is claimed.'};
}
// Invert the registered absolute tolerances for y=y0*(x/x0)^p.
// This diagnostic never adds a post-hoc candidate to the registered set.
function powerSensitivity({spec,attempts}){
  const {reference}=spec.scaling;
  const basis=attempts.filter(a=>a.conformance==='MATCHES_REGISTERED_METADATA'&&
    a.receipt.partition==='development'&&a.receipt.inputData.length);
  const result={developmentAttemptIds:basis.map(a=>a.id),domain:[-12,12],
    scientificStatus:'UNVERIFIED',scope:'Fixed calibration and exact input. Descriptive exponent bounds only, not a confidence interval or a registered prediction.'};
  return {...result,...sensitivityBounds(spec,basis,-12,12,receipt=>{
    const ratio=receipt.setting.value/reference.x;
    return {prediction:p=>reference.y*ratio**p,direction:ratio<1?-1:1};
  })};
}

// Intersect constraints on ONE parameter across all measurements. Each
// signed residual must be nondecreasing over the supplied interval.
function sensitivityBounds(spec,basis,min,max,model){
  let lower=min,upper=max;
  for(const {receipt} of basis){
    const {tolerance}=spec.observations.find(o=>o.id===receipt.observationId);
    const {prediction,direction}=model(receipt);
    if([lower,upper].some(p=>!Number.isFinite(prediction(p))||prediction(p)<=0))
      return {status:'NUMERIC_LIMIT'};
    const residual=p=>(prediction(p)-receipt.result.value)*direction;
    if(residual(lower)>tolerance||residual(upper)<-tolerance)return {status:'CONFLICT'};
    if(residual(lower)<-tolerance){
      let outside=lower,inside=upper;
      for(let i=0;i<96;i++){
        const mid=(outside+inside)/2;
        if(mid===outside||mid===inside)break;
        if(residual(mid)<-tolerance)outside=mid;
        else inside=mid;
      }
      lower=inside;
    }
    if(residual(lower)>tolerance)return {status:'NUMERIC_LIMIT'};
    if(residual(upper)>tolerance){
      let inside=lower,outside=upper;
      for(let i=0;i<96;i++){
        const mid=(outside+inside)/2;
        if(mid===outside||mid===inside)break;
        if(residual(mid)>tolerance)outside=mid;
        else inside=mid;
      }
      upper=inside;
    }
  }
  return {status:lower===min&&upper===max?'UNCONSTRAINED':'BOUNDED',lower,upper};
}

function gainSensitivity({spec,attempts}){
  const error=spec.scaling.sharedGainError;
  const basis=attempts.filter(a=>a.conformance==='MATCHES_REGISTERED_METADATA'&&
    a.receipt.partition==='development'&&a.receipt.inputData.length);
  return {
    scientificStatus:'UNVERIFIED',developmentAttemptIds:basis.map(a=>a.id),
    scope:'One response gain relative to the reference across all development readings. Diagnostic only. Nominal scores are unchanged. Robust design uses interval separation.',
    hypotheses:spec.hypotheses.map(h=>({id:h.id,
      ...sensitivityBounds(spec,basis,1-error,1+error,receipt=>({
        prediction:gain=>gain*h.predictions[receipt.observationId],direction:1
      }))
    }))
  };
}
// A point estimate can discriminate two models even when their feasible
// response intervals overlap. Retain both views and never relax scoring.
function robustDesign(protocol,gain){
  const {spec,cost,attempts}=protocol;
  const possible=gain.hypotheses.filter(h=>h.status!=='CONFLICT');
  const summary={possibleIds:possible.map(h=>h.id),requiresReview:true,scientificStatus:'UNVERIFIED'};
  const stop=status=>({...summary,status});
  if(possible.some(h=>h.status==='NUMERIC_LIMIT'))return stop('NUMERIC_LIMIT');
  if(!possible.length)return stop('REVIEW_CONFLICTING_PREDICTIONS');
  if(attempts.length>=spec.maximumAttempts||cost>=spec.maximumCost)return stop('BUDGET_EXHAUSTED');
  if(!freshInput(protocol))return stop('NEEDS_FRESH_INPUT');
  const measured=new Set(attempts.filter(a=>a.conformance==='MATCHES_REGISTERED_METADATA')
    .map(a=>a.receipt.observationId));
  if(possible.length===1){
    const h=spec.hypotheses.find(h=>h.id===possible[0].id);
    const challenge=scalingChallenge(protocol,measured,h);
    return {...stop('REVIEW_SINGLE_REMAINING_HYPOTHESIS'),challenge};
  }
  const candidates=[];
  for(const o of spec.observations){
    if(measured.has(o.id)||cost+o.cost>spec.maximumCost)continue;
    const intervals=possible.map(bound=>{
      const y=spec.hypotheses.find(h=>h.id===bound.id).predictions[o.id];
      return {id:bound.id,low:y*bound.lower-o.tolerance,high:y*bound.upper+o.tolerance};
    });
    if(intervals.some(r=>!Number.isFinite(r.high)||!Number.isFinite(r.low)))return stop('NUMERIC_LIMIT');
    let pairs=0;
    for(const [i,a] of intervals.entries())for(const b of intervals.slice(i+1)){
      if(a.high<b.low||b.high<a.low)pairs++;
    }
    candidates.push({observationId:o.id,separatedPairs:pairs,score:pairs/o.cost,cost:o.cost,intervals});
  }
  candidates.sort((a,b)=>b.score-a.score||a.cost-b.cost||a.observationId.localeCompare(b.observationId));
  if(!candidates.length)return stop('NO_ADMISSIBLE_OBSERVATION');
  if(!candidates[0].separatedPairs)return stop('NEEDS_DISCRIMINATING_OBSERVATION');
  return {...summary,status:'PROPOSED',...candidates[0]};
}
// A read-only, static comparison. No outcome from an evaluation partition
// narrows the hypotheses. A pair is counted once even across many settings.
function portfolio(protocol,plan) {
  const {spec,attempts,cost}=protocol, design=spec.questionDesign;
  const result={scientificStatus:'UNVERIFIED',requiresReview:true,protocolSHA256:protocol.sha256,
    scope:'Prediction separation within the frozen candidate set. Does not select a true model or authorize execution.'};
  const stop=status=>({...result,status});
  if(plan.status==='REVIEW_PROTOCOL_BASIS')return stop(plan.status);
  if(!design)return stop('NO_REGISTERED_QUESTION_DESIGN');
  const current=plan.robustDesign??plan;
  if(current.status!=='PROPOSED')return stop(current.status);
  const ids=plan.robustDesign?current.possibleIds:plan.compatibleHypothesisIds;
  const classes=new Map(design.targets.map(t=>[t.hypothesisId,t.group]));
  const pairs=[];
  for(const [i,a] of ids.entries())for(const b of ids.slice(i+1))
    if(classes.get(a)!==classes.get(b))pairs.push([a,b]);
  if(!pairs.length)return stop('REVIEW_SINGLE_REMAINING_GROUP');
  const gains=new Map((plan.gainSensitivity?.hypotheses??[]).map(x=>[x.id,x]));
  const measured=new Set(attempts.filter(a=>a.conformance==='MATCHES_REGISTERED_METADATA')
    .map(a=>a.receipt.observationId));
  const inputs=freshDevelopmentInputs(protocol);
  if(!inputs.length)return stop('NEEDS_FRESH_INPUT');
  const slots=Math.min(inputs.length,spec.maximumAttempts-attempts.length);
  const options=[];
  for(const o of spec.observations){
    if(measured.has(o.id)||cost+o.cost>spec.maximumCost)continue;
    const bounds=new Map();
    for(const id of ids){
      const y=spec.hypotheses.find(h=>h.id===id).predictions[o.id];
      const g=gains.get(id);
      const low=y*(g?.lower??1)-o.tolerance,high=y*(g?.upper??1)+o.tolerance;
      if(!Number.isFinite(low)||!Number.isFinite(high))return stop('NUMERIC_LIMIT');
      bounds.set(id,{low,high});
    }
    // protocolInput limits us to eight hypotheses and thus 28 bits.
    let mask=0;
    pairs.forEach(([a,b],i)=>{
      const x=bounds.get(a),y=bounds.get(b);
      if(x.high<y.low||y.high<x.low)mask|=1<<i;
    });
    if(mask)options.push({id:o.id,cost:o.cost,mask});
  }
  // Maximum coverage with a budget and a cap on distinct development inputs.
  // Ties prefer lower cost, then fewer settings, then registration order.
  const size=bits=>{let n=0;for(;bits;bits&=bits-1)n++;return n;};
  function solve(eligible){
    let best={ids:[],mask:0,count:0,total:cost};
    const suffix=Array(options.length+1).fill(0);
    for(let j=options.length-1;j>=0;j--)suffix[j]=suffix[j+1]|(options[j].mask&eligible);
    const picked=[];
    function search(start,total,mask){
      const count=size(mask);
      if(count>best.count || count===best.count && (total<best.total ||
         total===best.total&&picked.length<best.ids.length))
        best={ids:[...picked],mask,count,total};
      if(picked.length>=slots||size(mask|suffix[start])<best.count)return;
      for(let j=start;j<options.length;j++){
        const o=options[j],next=total+o.cost,combined=mask|(o.mask&eligible);
        if(next>spec.maximumCost||combined===mask)continue;
        if(next<=total)throw Error('Unrepresentable incremental cost');
        picked.push(o.id);search(j+1,next,combined);picked.pop();
      }
    }
    search(0,cost,0);
    return best;
  }
  const best=solve((1<<pairs.length)-1);
  // Multiple derivations can produce one prediction pattern. The second
  // comparison removes multiplicity only within the same registered group.
  // Keep the original estimand and every ID, even if the optimum changes.
  const grouped=new Map();
  for(const id of ids){
    const h=spec.hypotheses.find(x=>x.id===id),g=gains.get(id);
    const signature=JSON.stringify([classes.get(id),g?.lower??1,g?.upper??1,
      spec.observations.map(o=>h.predictions[o.id])]);
    if(!grouped.has(signature))grouped.set(signature,[]);
    grouped.get(signature).push(id);
  }
  const patterns=[...grouped.values()],representatives=new Set(patterns.map(row=>row[0]));
  const uniquePairs=pairs.reduce((mask,[a,b],i)=>representatives.has(a)&&representatives.has(b)?
    mask|(1<<i):mask,0);
  const alternative=patterns.length===ids.length?best:solve(uniquePairs);
  const patternAudit={
    scope:'One pair per distinct prediction pattern across target groups. Equal forecasts do not establish identical mechanisms or posterior weights.',
    patterns,targetPairs:size(uniquePairs),originalPlanSeparated:size(best.mask&uniquePairs),
    separatedPairs:alternative.count,projectedTotalCost:alternative.total,
    observationIds:alternative.ids,planChanged:!isDeepStrictEqual(best.ids,alternative.ids)
  };
  return {...result,status:best.count?'PROPOSED':'NEEDS_DISCRIMINATING_OBSERVATION',
    basis:plan.robustDesign?'SHARED_GAIN_INTERVALS':'NOMINAL_INTERVALS',
    targets:structuredClone(design.targets),developmentAttemptIds:[...(plan.gainSensitivity??plan).developmentAttemptIds],
    question:spec.question,conditions:spec.conditions,failureUpdate:design.failureUpdate,
    projectedTotalCost:best.total,steps:best.ids.map((observationId,i)=>({observationId,inputId:inputs[i]})),
    patternAudit,separatedPairs:best.count,targetPairs:pairs.length,unresolved:pairs.filter((_,i)=>!(best.mask&(1<<i)))};
}

// Match clusters to distinct artifacts. Simply taking the smaller of the
// two set sizes overestimates available independent inputs when aliases exist.
// Stop after enough matches for the registered observations (at most 20).
function freshDevelopmentInputs(protocol){
  const {spec,attempts}=protocol, used=new Set();
  for(const a of attempts)markInputs(used,a);
  const ref=spec.partitions.development.find(x=>x.id===spec.scaling?.reference.memberId);
  const edges=new Map(),assigned=new Map();
  for(const d of spec.partitions.development){
    if(Date.parse(d.availableAt)>Date.parse(spec.asOf)||d.clusterId===ref?.clusterId||
       d.sha256===ref?.sha256||used.has('cluster:'+d.clusterId)||used.has('content:'+d.sha256))continue;
    if(!edges.has(d.clusterId))edges.set(d.clusterId,[]);
    edges.get(d.clusterId).push(d);
  }
  function match(cluster,visited){
    if(visited.has(cluster))return false;
    visited.add(cluster);
    for(const item of edges.get(cluster)){
      const prior=assigned.get(item.sha256);
      if(!prior||match(prior.clusterId,visited)){
        assigned.set(item.sha256,item);return true;
      }
    }
    return false;
  }
  for(const cluster of edges.keys()){
    match(cluster,new Set());
    if(assigned.size===spec.observations.length)break;
  }
  return [...assigned.values()].map(d=>d.id);
}

// A constructive ambiguity check, not a fitted candidate or a new test.
// For positive f, f*(1 + .1*d/(1+d)) agrees at all observed settings,
// where d is distance in log input to the nearest such setting.
// It can violate other physical constraints. It is never scored as evidence.
function familyWitness(protocol,plan){
  if(!protocol.spec.scaling||plan.status==='REVIEW_PROTOCOL_BASIS')return null;
  const {spec,attempts}=protocol;
  const basis=attempts.filter(a=>a.conformance==='MATCHES_REGISTERED_METADATA'&&
    a.receipt.partition==='development'&&a.receipt.inputData.length);
  if(!basis.length)return null;
  const candidates=spec.hypotheses.filter(h=>basis.every(a=>
    a.consistency.some(row=>row.hypothesisId===h.id&&row.result==='CONSISTENT')));
  if(candidates.length!==1)return null;
  const model=candidates[0],{levels,reference}=spec.scaling;
  const anchors=[...new Set([reference.x,...basis.map(a=>a.receipt.setting.value)])];
  const occupied=new Set(attempts.filter(a=>a.conformance==='MATCHES_REGISTERED_METADATA')
    .map(a=>a.receipt.observationId));
  let example=null,largest=0;
  for(const {x,observationId} of levels){
    if(occupied.has(observationId)||anchors.includes(x))continue;
    const distance=Math.min(...anchors.map(v=>Math.abs(Math.log(x)-Math.log(v))));
    const registered=model.predictions[observationId];
    const alternative=registered*(1+.1*distance/(1+distance));
    if(distance>largest&&Number.isFinite(alternative)&&alternative!==registered){
      largest=distance;
      const {unit,tolerance}=spec.observations.find(o=>o.id===observationId);
      example={observationId,x,registered,alternative,unit,tolerance,
        separatedAtNominalTolerance:alternative-registered>2*tolerance};
    }
  }
  return {status:'UNIQUE_ONLY_WITHIN_NOMINAL_SET',scientificStatus:'UNVERIFIED',
    hypothesisId:model.id,developmentAttemptIds:basis.map(a=>a.id),
    anchors,inputUnit:spec.scaling.inputUnit,example,
    expression:'f(x) * (1 + 0.1*d/(1+d)), d = min over anchors a of abs(log(x) - log(a))',
    scope:'Illustrative positive continuous alternative with identical nominal predictions at the anchors. Ignores further physical restrictions and gain uncertainty. No new measurement authorized.'};
}

// Separate engineering outcomes from design evidence. This is recomputed
// from the validated ledger, never a learned rule or a change to the record.
function developmentFeedback(protocol,plan) {
  const {spec,attempts}=protocol;
  const result={scientificStatus:'UNVERIFIED',excludedEvaluation:0,executionFailures:[],
    protocolMismatches:[],missingInputs:[],development:[],scope:'Diagnostic pointers only. No approval or automatic policy update.'};
  if(plan.status==='REVIEW_PROTOCOL_BASIS')return {...result,status:plan.status};
  let possible=spec.hypotheses.map(h=>h.id);
  for(const a of attempts){
    if(a.receipt.partition!=='development'){result.excludedEvaluation++;continue;}
    if(a.receipt.exitCode!==0){result.executionFailures.push(a.id);continue;}
    if(a.conformance!=='MATCHES_REGISTERED_METADATA'){result.protocolMismatches.push(a.id);continue;}
    if(!a.receipt.inputData.length){result.missingInputs.push(a.id);continue;}
    const before=possible;
    possible=before.filter(id=>a.consistency.some(x=>x.hypothesisId===id&&x.result==='CONSISTENT'));
    result.development.push({attemptId:a.id,observationId:a.receipt.observationId,
      nominallyExcluded:before.filter(id=>!possible.includes(id))});
  }
  const registered=spec.questionDesign;
  const status=!result.development.length?'NO_USABLE_DEVELOPMENT_RESULT':
    !possible.length?'REVIEW_NOMINAL_CONFLICT':possible.length===1?'CHECK_MODEL_FAMILY':'UNRESOLVED';
  return {...result,status,nominalCandidates:possible,
    ...(registered&&status==='REVIEW_NOMINAL_CONFLICT'?{
      assumptionForReview:registered.assumption,proposedUpdate:registered.failureUpdate
    }:{})};
}

// Audit only preregistered single-reading contrasts. Do not silently pick
// among repeats, use an evaluation outcome, or import a historical baseline.
function contrastAudit({spec,attempts}) {
  const eligible=attempts.filter(a=>a.conformance==='MATCHES_REGISTERED_METADATA'&&
    a.receipt.partition==='development'&&a.receipt.inputData.length);
  const rows=spec.questionDesign.comparisons.map(({id,baselineId,treatmentId,adjustment})=>{
    const arms=[baselineId,treatmentId].map(observationId=>({
      observationId,readings:eligible.filter(a=>a.receipt.observationId===observationId)
    }));
    const row={id,...(adjustment?{adjustmentAudit:auditAdjustment(adjustment)}:{}),arms:arms.map(a=>({observationId:a.observationId,attemptIds:a.readings.map(r=>r.id)}))};
    if(arms.some(a=>!a.readings.length))return {...row,status:'MISSING_ARM'};
    if(arms.some(a=>a.readings.length>1))return {...row,status:'UNPLANNED_REPLICATION'};
    const [a,b]=arms.map(arm=>arm.readings[0].receipt);
    const overlapping=a.inputData.some(x=>b.inputData.some(y=>x.clusterId===y.clusterId||x.sha256===y.sha256));
    if(overlapping)return {...row,status:'SHARED_INPUT_REQUIRES_PAIRED_DESIGN'};
    const left=spec.observations.find(o=>o.id===baselineId),right=spec.observations.find(o=>o.id===treatmentId);
    const delta=b.result.value-a.result.value,radius=left.tolerance+right.tolerance;
    const span=[delta-radius,delta+radius];
    if(!span.every(Number.isFinite))return {...row,status:'NUMERIC_LIMIT'};
    // Tolerance is an agreement rule for predictions, not a measurement
    // error bound. Use it only to assess nominal model separation.
    const predicted=spec.hypotheses.map(h=>h.predictions[treatmentId]-h.predictions[baselineId]);
    const spread=Math.max(...predicted)-Math.min(...predicted);
    if(!Number.isFinite(spread)||!Number.isFinite(2*radius))return {...row,status:'NUMERIC_LIMIT'};
    return {...row,status:'OBSERVED',metric:left.metric,unit:left.unit,delta,
      anyNominalSeparation:spread>2*radius};
  });
  return {rows,status:rows.every(r=>r.status==='OBSERVED')?'ALL_CONTRASTS_RECORDED':'REVIEW_REQUIRED',
    scientificStatus:'UNVERIFIED',scope:'Signed treatment minus baseline values. Single reading per arm. Nominal separation ignores gain and tests whether any candidate pair differs. No significance, causal or independence claim.'};
}

// Distinguish planned, observed and admissible coverage. Missing levels
// can be intentional for an adaptive design. This is not a completion gate.
function settingCoverage({spec,attempts}){
  const rows=attempts.filter(a=>a.receipt.partition==='development');
  const matching=rows.filter(a=>a.conformance==='MATCHES_REGISTERED_METADATA'&&a.receipt.runtimeSetting);
  const covered=new Set(matching.map(a=>a.receipt.observationId));
  const unrecorded=rows.filter(a=>!a.receipt.runtimeSetting).map(a=>a.id);
  const mismatches=rows.filter(a=>a.issues.includes('RUNTIME_SETTING_MISMATCH')).map(a=>a.id);
  return {required:!!spec.scaling.requireRuntimeSetting,unrecorded,mismatches,
    covered:[...covered],distinctValues:new Set(matching.map(a=>a.receipt.runtimeSetting.value)).size,
    remaining:spec.scaling.levels.map(l=>l.observationId).filter(id=>!covered.has(id)),
    scientificStatus:'UNVERIFIED',scope:'Development only. Reported run-time values do not authenticate the instrument or establish a baseline.'};
}

// Optional prequential model expansion. Fix the rule at registration, fit
// once on the first eligible development point, then freeze predictions
// for *every* untouched level. Later measurements never tune the formulas.
function freezeShapes(protocol,first){
  const {spec,sha256}=protocol;
  const {levels,reference}=spec.scaling;
  const basis={protocolSHA256:sha256,rule:spec.scaling.discovery,
    fittedOn:first.id,receiptSHA256:first.sha256,referenceId:reference.memberId};
  const r=first.receipt.runtimeSetting.value/reference.x;
  const y=first.receipt.result.value/reference.y;
  const reject=reason=>({...basis,status:reason,candidates:[]});
  if(![r,y].every(v=>Number.isFinite(v)&&v>0)||Math.abs(r-1)<1e-6)return reject('UNUSABLE_ANCHOR');
  const variants=[
    ['linear-response','1+b*(r-1)',(y-1)/(r-1),(t,b)=>1+b*(t-1)],
    ['log-response','1+b*log(r)',(y-1)/Math.log(r),(t,b)=>1+b*Math.log(t)],
    ['reciprocal-response','1+b*(1/r-1)',(y-1)/(1/r-1),(t,b)=>1+b*(1/t-1)],
    ['power-response','r^b',Math.log(y)/Math.log(r),(t,b)=>t**b]
  ];
  const candidates=[],excluded=[];
  for(const [id,formula,b,shape] of variants){
    const predictions=Object.fromEntries(levels.map(l=>[l.observationId,
      reference.y*shape(l.x/reference.x,b)]));
    if(!Number.isFinite(b)||!Object.values(predictions).every(v=>Number.isFinite(v)&&v>0)){
      excluded.push({id,reason:'OUTSIDE_POSITIVE_NUMERIC_DOMAIN'});continue;
    }
    const aliases=[...spec.hypotheses,...candidates].filter(h=>levels.every(({observationId:k})=>{
      const a=predictions[k],v=h.predictions[k];
      return Math.abs(v-a)<=1e-12*Math.max(a,v);
    })).map(h=>h.id);
    if(aliases.length){excluded.push({id,reason:'SAME_REGISTERED_GRID',aliases});continue;}
    candidates.push({id,formula,coefficient:b,predictions});
  }
  return {...basis,candidates,excluded,status:candidates.length?'FROZEN':'NO_DISTINCT_PREDICTION'};
}

function shapePreview(protocol){
  const {attempts,spec}=protocol;
  const rows=attempts.filter(a=>a.receipt.partition==='development'&&
    a.conformance==='MATCHES_REGISTERED_METADATA'&&a.receipt.inputData.length);
  const base={scientificStatus:'UNVERIFIED',
    scope:'Conditional response ratio with fixed reference, ignoring gain uncertainty. Development proposals only. Matching a prediction does not identify its mechanism.'};
  if(attempts.some(a=>a.receipt.partition==='evaluation'))return {...base,status:'DEVELOPMENT_CLOSED'};
  if(!rows.length)return {...base,status:'NEEDS_FIRST_READING'};
  const frozen=freezeShapes(protocol,rows[0]),forecastSHA256=hash(frozen);
  const scored=rows.slice(1).map(({receipt:r,id})=>{
    const k=r.observationId,obs=spec.observations.find(o=>o.id===k);
    return {attemptId:id,observationId:k,results:frozen.candidates.map(h=>{
      const predicted=h.predictions[k],error=Math.abs(predicted-r.result.value);
      return {id:h.id,predicted,withinTolerance:error<=obs.tolerance};
    })};
  });
  const remaining=frozen.candidates.filter(h=>scored.every(a=>a.results.some(x=>x.id===h.id&&x.withinTolerance)));
  const registered=spec.hypotheses.filter(h=>rows.every(a=>a.consistency.some(x=>x.hypothesisId===h.id&&x.result==='CONSISTENT')));
  const used=new Set(rows.map(a=>a.receipt.observationId));
  const rivals=[...remaining,...registered];
  const options=[];
  if(remaining.length&&attempts.length<spec.maximumAttempts)for(const o of spec.observations){
    if(used.has(o.id)||o.cost+protocol.cost>spec.maximumCost)continue;
    // Require at least one fresh development input. Actual correspondence
    // to the chosen setting must still be checked on the next receipt.
    const values=rivals.map(h=>h.predictions[o.id]);
    let separated=0;
    values.forEach((v,i)=>{if(i<remaining.length)for(const w of values.slice(i+1))
      if(Math.abs(v-w)>2*o.tolerance)separated++;});
    const spread=Math.max(...values)-Math.min(...values);
    options.push({observationId:o.id,separated,spread,cost:o.cost});
  }
  options.sort((a,b)=>b.separated-a.separated||b.spread-a.spread||a.cost-b.cost);
  const prior=attempts.filter(a=>a.conformance==='MATCHES_REGISTERED_METADATA').flatMap(a=>a.receipt.inputData);
  const ref=spec.partitions.development.find(x=>x.id===spec.scaling.reference.memberId);
  const fresh=spec.partitions.development.some(x=>Date.parse(x.availableAt)<=Date.parse(spec.asOf)&&
    ![ref,...prior].some(y=>y.clusterId===x.clusterId||y.sha256===x.sha256));
  return {...base,...frozen,forecastSHA256,scored,remaining:remaining.map(h=>h.id),
    registered:registered.map(h=>h.id),challenge:fresh&&options.length?options[0]:null};
}

export function nextObservation(company,protocolId,{comparePortfolio=false}={}) {
  validateProtocols(company);
  const protocol=ledger(company).records.find(x=>x.id===key.parse(protocolId));
  if(!protocol)throw Error('Unknown protocol');
  const plan=currentPlan(company,protocol);
  if(!comparePortfolio||plan.induction||protocol.spec.expansion)return plan;
  const witness=familyWitness(protocol,plan);
  return {...plan,portfolio:portfolio(protocol,plan),feedback:developmentFeedback(protocol,plan),
    ...(protocol.spec.questionDesign?.comparisons&&plan.status!=='REVIEW_PROTOCOL_BASIS'?{contrastAudit:contrastAudit(protocol)}:{}),
    ...(protocol.spec.scaling&&plan.status!=='REVIEW_PROTOCOL_BASIS'?{settingCoverage:settingCoverage(protocol)}:{}),
    ...(witness?{familyWitness:witness}:{})};
}
function currentPlan(company,protocol){
  const blocked=blockedMemory(company,protocol.spec);
  if(blocked.length||protocol.spec.memoryBasis&&protocol.spec.conditions!==company.conditions)
    return {status:'REVIEW_PROTOCOL_BASIS',blocked,scientificStatus:'UNVERIFIED'};
  if(protocol.spec.expansion)return {...expansionPreview(protocol),protocolSHA256:protocol.sha256};
  if(protocol.spec.scaling?.induction){
    const induction=inductionPreview(protocol);
    if(protocol.spec.scaling.induction.discrimination&&induction.remaining?.length===0){
      const child=company.protocols?.records.find(p=>p.spec.expansion?.parentId===protocol.id);
      induction.expansion=child?{status:'REGISTERED',protocolId:child.id}:expansionDraft(protocol,induction);
    }
    return {status:induction.status,induction,protocolSHA256:protocol.sha256,scientificStatus:'UNVERIFIED'};
  }
  const plan=proposeObservation(protocol);
  if(protocol.spec.scaling?.kind!=='RATIO_SCALE_V3')return plan;
  const gain=protocol.spec.scaling.sharedGainError?gainSensitivity(protocol):null;
  return {...plan,powerSensitivity:powerSensitivity(protocol),
    ...(protocol.spec.scaling.discovery?{discovery:shapePreview(protocol)}:{}),
    ...(gain?{gainSensitivity:gain,robustDesign:robustDesign(protocol,gain)}:{})};

}
export function recordExecution(company,input,actor,now=Date.now()) {
  validateProtocols(company);
  const receipt=executionInput.parse(input), operator=text.parse(actor), at=stamp(now);
  const state=structuredClone(ledger(company)), protocol=state.records.find(x=>x.id===receipt.protocolId);
  if(!protocol)throw Error('Unknown protocol');
  const fingerprint=hash(receipt), previous=protocol.attempts.find(x=>x.id===receipt.id);
  if(previous) {if(previous.sha256===fingerprint)return structuredClone(previous);throw Error('Conflicting execution replay');}
  requireCurrentBasis(company,protocol.spec);
  if(state.records.some(p=>p.spec.expansion?.parentId===protocol.id))
    throw Error('Expansion parent is frozen');
  if(protocol.attempts.length>=protocol.spec.maximumAttempts||protocol.cost+receipt.cost>protocol.spec.maximumCost)throw Error('Registered experiment budget exceeded');
  const used=new Set();
  for(const attempt of protocol.attempts)markInputs(used,attempt);
  const first=protocol.attempts.find(a=>a.receipt.partition==='development'&&a.conformance==='MATCHES_REGISTERED_METADATA');
  const assessment=assessExecution(protocol,receipt,used,first,protocol.attempts);
  const row={id:receipt.id,sha256:fingerprint,receipt:structuredClone(receipt),at,actor:operator,...assessment};
  protocol.attempts.push(row);protocol.cost+=receipt.cost;
  state.events.push({type:'EXECUTION_RECORDED',protocolId:protocol.id,executionId:row.id,at,conformance:row.conformance});
  validateProtocols({protocols:state});company.protocols=state;
  return structuredClone(row);
}
export function protocolStatus(company) {
  validateProtocols(company);
  return ledger(company).records.map(p=>({id:p.id,sha256:p.sha256,registeredAt:p.registeredAt,attempts:p.attempts.length,cost:p.cost,
    failures:p.attempts.filter(x=>x.receipt.exitCode!==0).length,needsReview:p.attempts.filter(x=>x.issues.length).length,next:currentPlan(company,p)}));
}

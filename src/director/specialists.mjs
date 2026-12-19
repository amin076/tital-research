import {z} from 'zod';
const label=z.string().trim().min(1).max(900);
const measurement=z.object({method:label,result:label,source:label,
 samples:z.array(z.number()).min(1).max(5000).optional(),unit:label.optional(),
 design:z.enum(['observational','randomized','analytical']).optional()});
const fact=z.object({id:label,metric:label,context:label,unit:label,value:z.union([z.number(),z.boolean()])});
export function provenance(evidence){
 const origins=new Set(),digests=new Set();
 return evidence.map(e=>{
  const duplicate=digests.has(e.digest)||origins.has(e.origin);
  const grade=!e.origin?0:duplicate?1:2;
  if(e.origin)origins.add(e.origin);digests.add(e.digest);
  return {id:e.id,grade,reason:!grade?'unknown lineage':duplicate?'shared source':'distinct declared lineage'};
 });
}
export function contradictions(evidence,records=[],tolerance=0){
 z.number().nonnegative().parse(tolerance);
 const claims=z.array(fact).max(64).parse(records);
 if(claims.some(c=>!evidence.some(e=>e.id===c.id)))throw Error('Unknown claim reference');
 const issues=[];
 claims.forEach((a,i)=>{for(const b of claims.slice(i+1)){
  if(a.metric!==b.metric||a.context!==b.context||a.unit!==b.unit||typeof a.value!==typeof b.value)continue;
  if(typeof a.value==='boolean'?a.value!==b.value:Math.abs(a.value-b.value)>tolerance)
   issues.push({a,b,kind:typeof a.value==='boolean'?'opposition':'numeric'});
 }});
 return issues;
}
export function statistics(observation){
 const xs=observation?.samples;
 if(!xs)return null;
 const n=xs.length,mean=xs.reduce((s,x)=>s+x/n,0);
 const sd=n>1?Math.sqrt(xs.reduce((s,x)=>s+(x-mean)**2,0)/(n-1)):null;
 if(!Number.isFinite(mean)||sd!==null&&!Number.isFinite(sd))throw Error('Statistics overflow');
 return {n,mean,sd,standardErrorIID:sd===null?null:sd/Math.sqrt(n)};
}
export function causalReview(observation,pattern){
 const design=observation?.design??'unspecified';
 return {design,confounder:pattern.confounder,decision:design==='randomized'?'REVIEW_RANDOMIZATION_AND_ATTRITION':design==='analytical'?'MODEL_ASSUMPTIONS_ONLY':'NO_CAUSAL_INFERENCE'};
}
export async function experiment(tools,input){
 return tools.measure?measurement.parse(await tools.measure(input)):null;
}
export async function reproduce(tools,observation,input,tolerance){
 if(!observation||!tools.replicate)return {status:'NOT_RUN'};
 const second=measurement.parse(await tools.replicate(input));
 if(!observation.unit||second.unit!==observation.unit||second.method===observation.method)return {status:'INCOMPARABLE',second};
 const [a,b]=[observation,second].map(x=>Number(x.result));
 if(!Number.isFinite(a)||!Number.isFinite(b))return {status:'INCOMPARABLE',second};
 return {status:Math.abs(a-b)<=tolerance?'AGREES':'DISAGREES',second};
}
export function knowledge(history,evidence){
 return {previous:history.map(r=>r.id),documents:[...new Set(evidence.map(x=>x.digest))],
  origins:[...new Set(evidence.map(x=>x.origin).filter(Boolean))],reviewedLessons:history.filter(r=>r.lesson).length};
}
export function evaluateCycle({log,review,verdict,status}){
 const flags=[];
 if(review.numeric?.disagreements.length)flags.push('model contradicts measurement');
 if(status==='INSUFFICIENT')flags.push('weak corroboration');
 if(review.conflicts.length)flags.push('conflicting evidence');
 if(review.replication.status==='DISAGREES')flags.push('failed replication');
 if(verdict.primary===verdict.rival)flags.push('non-discriminating verdict');
 if(!review.observation)flags.push('no measurement');
 return {flags,requests:log.length,unknownUsage:log.filter(x=>!x.usage).length,needsReview:flags.length>0};
}
export const specialists={provenance,contradictions,statistics,causalReview,experiment,reproduce,knowledge,evaluateCycle};

// Only host-registered predictions with matching units can veto a model judgement.
export function adjudicate(observation,predictions,verdict,tolerance){
 if(!observation||!predictions)return null;
 const spec=z.strictObject({unit:label,primary:z.number(),rival:z.number()}).parse(predictions);
 const observed=Number(observation.result);
 if(spec.unit!==observation.unit||!Number.isFinite(observed))return null;
 const expected={},disagreements=[];
 for(const k of ['primary','rival']){
  expected[k]=Math.abs(observed-spec[k])<=tolerance?'consistent':'contrary';
  if(verdict[k]!==expected[k])disagreements.push(k);
 }
 return {expected,disagreements,observed,unit:spec.unit,tolerance};
}


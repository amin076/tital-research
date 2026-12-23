// Opt-in, bounded symbolic regression for positive ratio scales.
// Nothing in the protocol is executable source code. Only the fitting prefix
// can enter this grammar. Later measurements may eliminate, never refit.
import {createHash} from 'node:crypto';
import {z} from 'zod';
import {transferInput,validateTransfer,transferPreview} from './transfer.mjs';

export const inductionInput=z.strictObject({
  kind:z.literal('SPARSE_RESPONSE_V1'),
  fitIds:z.array(z.string().trim().min(1).max(100)).min(3).max(8),
  transfer:transferInput.optional()
});

const sha=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const ok='MATCHES_REGISTERED_METADATA';
const sum=a=>a.reduce((x,y)=>x+y,0);
const dot=(x,y)=>sum(x.map((v,i)=>v*y[i]));
const positive=x=>Number.isFinite(x)&&x>0;

export function validateInduction(spec){
  const s=spec.scaling,{fitIds}=s.induction;
  const all=s.levels.map(l=>l.observationId);
  if(s.kind!=='RATIO_SCALE_V3'||s.discovery||s.sharedGainError!==undefined||
     !s.requireRuntimeSetting||new Set(fitIds).size!==fitIds.length||
     new Set([s.reference.x,...s.levels.map(l=>l.x)]).size!==all.length+1||
     fitIds.some(k=>!all.includes(k)))throw Error('Requires distinct V3 settings, actual inputs and a fixed reference');
  if(s.induction.transfer)validateTransfer(spec);
  const dev=new Map(spec.partitions.development.map(m=>[m.id,m]));
  const inputs=[s.reference.memberId,...all].map(id=>dev.get(id));
  if(inputs.some(m=>!m||Date.parse(m.availableAt)>Date.parse(spec.asOf))||
     new Set(inputs.map(m=>m.clusterId)).size!==inputs.length||
     new Set(inputs.map(m=>m.sha256)).size!==inputs.length)
    throw Error('Induction needs a distinct available development input for each setting');
  const costs=spec.observations.filter(o=>!fitIds.includes(o.id)).map(o=>o.cost).sort((a,b)=>a-b);
  const fitCost=sum(spec.observations.filter(o=>fitIds.includes(o.id)).map(o=>o.cost));
  if(costs.length<2||fitCost+costs[0]+costs[1]>spec.maximumCost||fitIds.length+2>spec.maximumAttempts)
    throw Error('Reserve at least two post-fit checks');
  if(spec.observations.some(o=>o.tolerance<=0)||s.levels.some(({x})=>{
    const r=x/s.reference.x;
    return !(r>=1e-4&&r<=1e4&&Math.abs(r-1)>1e-6);
  }))throw Error('Outside induction numeric domain');
}

// At most two terms. Orthogonalize the second column, rejecting nearly
// parallel directions instead of letting an unstable fit dominate a probe.
function fit(columns,y){
  const [a,b]=columns,aa=dot(a,a);
  if(!(aa>1e-18))return null;
  const base=dot(a,y)/aa;
  if(!b)return [base];
  const slope=dot(a,b)/aa;
  const orth=b.map((v,i)=>v-slope*a[i]),q=dot(orth,orth);
  if(!(q>1e-10*dot(b,b)&&q>1e-18))return null;
  const second=dot(orth,y)/q;
  return [base-second*slope,second];
}

function expressions(grid){
  const atoms=[
    ['r-1',r=>r-1],['log(r)',Math.log],['1/r-1',r=>1/r-1],
    ['sqrt(r)-1',r=>Math.sqrt(r)-1],['(r-1)/(r+1)',r=>(r-1)/(r+1)]
  ];
  const terms=[...atoms];
  // Build products rather than specifying a list of generating laws.
  for(const [i,[left,f]] of atoms.entries())for(const [right,g] of atoms.slice(i))
    terms.push(['('+left+')*('+right+')',r=>f(r)*g(r)]);
  // Fixed knots use only the declared design, never the errors.
  for(const knot of [...grid].sort((a,b)=>a-b).slice(1,-1)){
    const hinge=x=>Math.max(0,x-knot);
    terms.push(['max(0,r-'+knot+')-max(0,1-'+knot+')',r=>hinge(r)-hinge(1)]);
  }
  return terms.map(([term,f])=>({term,values:grid.map(f)}));
}

export function freezeInduction(protocol,prefix) {
  const {spec}=protocol,{reference,levels,induction}=spec.scaling;
  const n=induction.fitIds.length;
  if(prefix.length<n||prefix.slice(0,n).some((a,i)=>a.conformance!==ok||
    a.receipt.partition!=='development'||a.receipt.observationId!==induction.fitIds[i]))
    throw Error('Invalid induction prefix');
  const rows=prefix.slice(0,n),keys=levels.map(l=>l.observationId);
  const grid=levels.map(l=>l.x/reference.x),indices=induction.fitIds.map(id=>keys.indexOf(id));
  const ratios=rows.map(a=>a.receipt.result.value/reference.y);
  const tolerances=keys.map(k=>spec.observations.find(o=>o.id===k).tolerance);
  const terms=expressions(grid),families=[],rejected={singular:0,degenerate:0,domain:0,fit:0};
  function consider(expression,values,coefficients=[],basis=[],registeredId=null){
    if(!values.every(positive)){rejected.domain++;return;}
    if(indices.some((i,k)=>Math.abs(values[i]-rows[k].receipt.result.value)>tolerances[i])){
      rejected.fit++;return;
    }
    families.push({id:'law-'+families.length,expression,coefficients,basis,registeredId,
      predictions:Object.fromEntries(keys.map((k,i)=>[k,values[i]]))});
  }
  for(const h of spec.hypotheses)consider(h.statement,keys.map(k=>h.predictions[k]),[],[],h.id);
  const y=ratios.map(v=>v-1);
  function tryTerms(items){
    const beta=fit(items.map(t=>indices.map(i=>t.values[i])),y);
    if(!beta){rejected.singular++;return;}
    if(beta.some(x=>!Number.isFinite(x)||Math.abs(x)<1e-10)){rejected.degenerate++;return;}
    const values=grid.map((_,i)=>reference.y*(1+sum(items.map((t,j)=>beta[j]*t.values[i]))));
    consider('1+'+items.map((t,i)=>'b'+i+'*('+t.term+')').join('+'),values,beta,items.map(t=>t.term));
  }
  for(const t of terms)tryTerms([t]);
  const power=fit([indices.map(i=>Math.log(grid[i]))],ratios.map(Math.log));
  if(power?.every(Number.isFinite))consider('r^b0',grid.map(r=>reference.y*r**power[0]),power,['power']);
  else rejected.domain++;
  for(const [i,left] of terms.entries())for(const right of terms.slice(i+1))tryTerms([left,right]);
  return {kind:induction.kind,protocolSHA256:protocol.sha256,fit:rows.map(a=>({id:a.id,sha256:a.sha256})),
    convention:'Generated expressions give y/y0 at r=x/x0. Fixed reference, no gain or correlated error inference.',
    rejected,families};
}

export function inductionIssues(protocol,r,history){
  const {fitIds}=protocol.spec.scaling.induction;
  const issues=[],index=history.length;
  if(r.partition!=='development'||history.some(a=>a.receipt.partition!=='development'||a.conformance!==ok))
    issues.push('INDUCTION_CLOSED');
  if(index<fitIds.length&&r.observationId!==fitIds[index])issues.push('INDUCTION_PREFIX_ORDER');
  if(history.some(a=>a.receipt.observationId===r.observationId))issues.push('INDUCTION_REPEATED_SETTING');
  const obs=protocol.spec.observations.find(o=>o.id===r.observationId);
  if(obs?.cost!==r.cost)issues.push('INDUCTION_COST_MISMATCH');
  if(!positive(r.result?.value)||!positive(r.result.value/protocol.spec.scaling.reference.y))issues.push('INDUCTION_DOMAIN');
  if(r.inputData.length!==1||r.inputData[0].id!==r.observationId)issues.push('INDUCTION_INPUT_SETTING');
  const post=index>=fitIds.length;
  const expected=[protocol.spec.scaling.reference.memberId,...(post?fitIds:[])];
  if(r.fittedOnIds.length!==expected.length||expected.some(id=>!r.fittedOnIds.includes(id)))
    issues.push('INDUCTION_FIT_LINEAGE');
  if(!post&&r.forecastSHA256)issues.push('PREMATURE_FORECAST');
  if(post&&!issues.includes('INDUCTION_CLOSED')&&r.forecastSHA256!==sha(freezeInduction(protocol,history)))
    issues.push('FORECAST_MISSING_OR_CHANGED');
  return issues;
}

// Different expressions can have identical predictions. Coalesce only
// identical vectors for design, retaining the full list of explanations.
function design(models,options,settings,measured){
  const patterns=[...new Map(models.map(h=>[JSON.stringify(h.predictions),h])).values()];
  return options.map(o=>{
    const sorted=patterns.map(h=>h.predictions[o.id]).sort((a,b)=>a-b);
    let separated=0,left=0;
    for(const [i,x] of sorted.entries()){
      while(left<i&&x-sorted[left]>2*o.tolerance)left++;
      separated+=left;
    }
    const novelty=Math.min(...measured.map(x=>Math.abs(Math.log(settings.get(o.id)/x))));
    return {observationId:o.id,cost:o.cost,separated,patterns:patterns.length,novelty,
      score:separated/o.cost};
  }).sort((a,b)=>b.score-a.score||b.novelty-a.novelty||a.cost-b.cost);
}

export function inductionPreview(protocol){
  const {spec,attempts}=protocol;
  const {fitIds}=spec.scaling.induction,n=fitIds.length;
  const base={scientificStatus:'UNVERIFIED',scope:'Development only. Finite expressions and observed checks cannot identify the mechanism.'};
  if(attempts.some(a=>a.receipt.partition!=='development'||a.conformance!==ok))
    return {...base,status:'REVIEW_EXECUTION',issues:attempts.flatMap(a=>a.issues)};
  if(attempts.length<n)return {...base,status:'FIT',observationId:fitIds[attempts.length],
    fittedOnIds:[spec.scaling.reference.memberId]};
  const frozen=freezeInduction(protocol,attempts);
  const checks=attempts.slice(n).map(({receipt:r,id})=>{
    const k=r.observationId,tolerance=spec.observations.find(o=>o.id===k).tolerance;
    const rejected=frozen.families.filter(h=>Math.abs(h.predictions[k]-r.result.value)>tolerance).map(h=>h.id);
    return {id,observationId:k,rejected};
  });
  const rejected=new Set(checks.flatMap(a=>a.rejected));
  const live=frozen.families.filter(h=>!rejected.has(h.id));
  const used=attempts.map(a=>a.receipt.observationId);
  const settings=new Map(spec.scaling.levels.map(l=>[l.observationId,l.x]));
  const remaining=spec.observations.filter(o=>!used.includes(o.id));
  const available=attempts.length<spec.maximumAttempts?remaining.filter(o=>{
    let cost=protocol.cost+o.cost;
    if(!checks.length)cost+=Math.min(...remaining.filter(b=>b!==o).map(b=>b.cost));
    return cost<=spec.maximumCost;
  }):[];
  const options=design(live,available,settings,[spec.scaling.reference.x,...used.map(id=>settings.get(id))]);
  const status=!live.length?'CONFLICT':checks.length<2?'NEEDS_CHALLENGE':
    live.length===1?'SINGLE_UNVERIFIED':'AMBIGUOUS';
  const transfer=spec.scaling.induction.transfer?transferPreview(protocol,frozen):null;
  return {...base,...(transfer?{transfer}:{}),status,frozen,forecastSHA256:sha(frozen),checks,remaining:live.map(h=>h.id),
    fittedOnIds:[spec.scaling.reference.memberId,...fitIds],options,observationId:options[0]?.observationId??null,
    nextQuestion:!live.length?'Which assumption, calibration or family failed?':
      live.length===1?'Does an omitted mechanism match these settings?':'Which new setting can separate the remaining laws?'};
}

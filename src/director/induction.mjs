// Opt-in, bounded symbolic regression for positive ratio scales.
// Nothing in the protocol is executable source code. Only the fitting prefix
// can enter this grammar. Later measurements may eliminate, never refit.
import {createHash} from 'node:crypto';
import {z} from 'zod';
import {extendMechanisms,mechanismInput,validateMechanism,mechanismPreview} from './mechanisms.mjs';
import {planRivals} from './rivals.mjs';
import {transferInput,validateTransfer,transferPreview} from './transfer.mjs';

export const inductionInput=z.strictObject({
  kind:z.enum(['SPARSE_RESPONSE_V1','COMPOSED_RESPONSE_V2','SEGMENTED_RESPONSE_V3']),
  fitIds:z.array(z.string().trim().min(1).max(100)).min(3).max(8),
  // Preserve earlier receipts. A forecast-only target must not create a fitted hinge.
  knotSource:z.literal('FIT_ONLY').optional(),
  // Explicitly version this development option so old receipts replay verbatim.
  emptyFit:z.literal('RECOMPOSE_V1').optional(),
  transfer:transferInput.optional(),
  mechanism:mechanismInput.optional(),
  discrimination:z.strictObject({
    kind:z.literal('TARGETED_RIVALS_V1'),
    probes:z.array(z.string().trim().min(1).max(100)).min(2).max(16)
  }).optional(),
  diagnostics:z.strictObject({
    checks:z.array(z.string().trim().min(1).max(100)).length(2),
    probes:z.array(z.string().trim().min(1).max(100)).min(1).max(14)
  }).optional()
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
  if(s.induction.knotSource&&(s.induction.kind!=='SEGMENTED_RESPONSE_V3'||s.induction.mechanism||
     s.induction.diagnostics||s.induction.discrimination||s.induction.transfer))
    throw Error('Fit-only knots require the standalone V3 forecast');
  if(s.induction.emptyFit&&(s.induction.knotSource!=='FIT_ONLY'||fitIds.length!==3))
    throw Error('Recomposition requires the standalone fit-only design with three readings');
  if(s.induction.mechanism)validateMechanism(spec,all);
  const design=s.induction.discrimination;
  if(design){
    const {probes}=design,ids=[...fitIds,...probes];
    if(s.induction.kind!=='SEGMENTED_RESPONSE_V3'||fitIds.length!==3||s.induction.diagnostics||
       s.induction.transfer||new Set(ids).size!==ids.length||ids.some(id=>!all.includes(id))||
       ids.length>=all.length)throw Error('Targeted design requires three fixed inputs, distinct probes and held targets');
    const cost=id=>spec.observations.find(o=>o.id===id)?.cost??Infinity;
    const [a,b]=probes.map(cost).sort((x,y)=>x-y);
    if(sum(fitIds.map(cost))+a+b>spec.maximumCost||spec.maximumAttempts<5)
      throw Error('Reserve two post-fit probes separately from targets');
    if(probes.some(id=>!Number.isFinite(1e7/cost(id))))
      throw Error('Probe cost outside numerical range');
  }
  if(s.induction.transfer)validateTransfer(spec);
  const dev=new Map(spec.partitions.development.map(m=>[m.id,m]));
  const inputs=[s.reference.memberId,...all].map(id=>dev.get(id));
  if(inputs.some(m=>!m||Date.parse(m.availableAt)>Date.parse(spec.asOf))||
     new Set(inputs.map(m=>m.clusterId)).size!==inputs.length||
     new Set(inputs.map(m=>m.sha256)).size!==inputs.length)
    throw Error('Induction needs a distinct available development input for each setting');
  const d=s.induction.diagnostics;
  if(d){
    const used=[...fitIds,...d.checks,...d.probes];
    if(s.induction.kind!=='SEGMENTED_RESPONSE_V3'||used.some(id=>!all.includes(id))||
       used.length>=all.length||new Set(used).size!==used.length)
      throw Error('Diagnostics require disjoint registered fit, check, probe and target settings');
    const cost=id=>spec.observations.find(o=>o.id===id)?.cost??Infinity;
    const fixed=sum([...fitIds,...d.checks].map(cost));
    if(fixed+Math.min(...d.probes.map(cost))>spec.maximumCost||fitIds.length+3>spec.maximumAttempts)
      throw Error('Reserve a separate diagnostic measurement');
  }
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

function expressions(grid,knotGrid=grid){
  const atoms=[
    ['r-1',r=>r-1],['log(r)',Math.log],['1/r-1',r=>1/r-1],
    ['sqrt(r)-1',r=>Math.sqrt(r)-1],['(r-1)/(r+1)',r=>(r-1)/(r+1)]
  ];
  const terms=[...atoms];
  // Build products rather than specifying a list of generating laws.
  for(const [i,[left,f]] of atoms.entries())for(const [right,g] of atoms.slice(i))
    terms.push(['('+left+')*('+right+')',r=>f(r)*g(r)]);
  // Fixed knots use only the declared design, never the errors.
  for(const knot of [...knotGrid].sort((a,b)=>a-b).slice(1,-1)){
    const hinge=x=>Math.max(0,x-knot);
    terms.push(['max(0,r-'+knot+')-max(0,1-'+knot+')',r=>hinge(r)-hinge(1)]);
  }
  return terms.map(([term,f])=>({term,values:grid.map(f)}));
}

// Ratios and coordinates are dimensionless. The inverse is applied at each
// declared setting, never evaluated as source code. A fit in transformed
// space must still meet every tolerance in the original measurement units.
const transforms=[
  {name:'identity',encode:z=>z-1,decode:w=>1+w,show:w=>'1+('+w+')'},
  {name:'inverse',encode:z=>1/z-1,decode:w=>w>-1?1/(1+w):NaN,show:w=>'1/(1+'+w+')'},
  {name:'log',encode:Math.log,decode:Math.exp,show:w=>'exp('+w+')'},
  {name:'square',encode:z=>z*z-1,decode:w=>Math.sqrt(1+w),show:w=>'sqrt(1+'+w+')'},
  {name:'inverse-square',encode:z=>1/(z*z)-1,decode:w=>1/Math.sqrt(1+w),show:w=>'1/sqrt(1+'+w+')'}
];
const coordinates=[
  ['r-1',r=>r-1],['log(r)',Math.log],['1/r-1',r=>1/r-1],
  ['sqrt(r)-1',r=>Math.sqrt(r)-1],['r^2-1',r=>r*r-1]
];

// Variable projection. For each curvature or frequency b the amplitude
// is a linear least squares problem. Sample a bounded interval and refine
// each local minimum, retaining possible aliases rather than just the best.
// Work is bounded even for nearly flat data. Only fit responses enter loss.
function profileMinima(x,y,shape,lo,hi){
  function loss(b){
    let xy=0,xx=0;
    for(let i=0;i<x.length;i++){
      const f=shape(x[i],b);
      xy+=f*y[i];xx+=f*f;
    }
    if(!(xx>1e-18&&Number.isFinite(xx)))return Infinity;
    let error=0;
    for(let i=0;i<x.length;i++)error+=(xy/xx*shape(x[i],b)-y[i])**2;
    return Number.isFinite(error)?error:Infinity;
  }
  const steps=64,phi=(Math.sqrt(5)-1)/2;
  const knots=Array.from({length:steps+1},(_,i)=>lo+(hi-lo)*i/steps);
  const scores=knots.map(loss),out=[];
  for(let i=0;i<=steps;i++){
    const left=scores[i-1]??Infinity,right=scores[i+1]??Infinity;
    if(!Number.isFinite(scores[i])||scores[i]>left||scores[i]>right||
        (scores[i]===left&&scores[i]===right))continue;
    let a=knots[Math.max(0,i-1)],b=knots[Math.min(steps,i+1)];
    let l=b-phi*(b-a),r=a+phi*(b-a),fl=loss(l),fr=loss(r);
    for(let step=0;step<60;step++){
      if(fl<=fr){
        b=r;r=l;fr=fl;l=b-phi*(b-a);fl=loss(l);
      }else{
        a=l;l=r;fl=fr;r=a+phi*(b-a);fr=loss(r);
      }
    }
    const best=[knots[i],l,r].sort((u,v)=>loss(u)-loss(v))[0];
    if(!out.some(v=>Math.abs(v-best)<1e-10))out.push(best);
  }
  return out;
}

function compose(grid,indices,ratios,scale,consider,rejected,domain=grid,remaining=false){
  for(const {name,encode,decode,show} of transforms){
    const y=ratios.map(encode);
    if(!y.every(Number.isFinite)){rejected.domain++;continue;}
    if(y.every(v=>v===0))continue;
    for(const [term,f] of coordinates){
      const all=grid.map(f),x=indices.map(i=>all[i]);
      function emit(text,beta,calculate){
        if(!beta){rejected.singular++;return;}
        if(beta.some(v=>!Number.isFinite(v)||Math.abs(v)<1e-10)){rejected.degenerate++;return;}
        consider(show(text),all.map(u=>scale*decode(calculate(u,...beta))),beta,[name,term,text]);
      }
      const u='('+term+')';
      // V1 already contains the untransformed linear and quadratic terms.
      if(!remaining&&(name!=='identity'||term==='r^2-1')){
        emit('b0*'+u,fit([x],y),(v,a)=>a*v);
        emit('b0*'+u+'+b1*'+u+'^2',fit([x,x.map(v=>v*v)],y),(v,a,b)=>v*(a+b*v));
      }
      // Partition the same bounded shapes by their input and response transforms.
      const original=['identity','inverse'].includes(name)&&['r-1','log(r)'].includes(term);
      if(original===remaining)continue;
      function vary(text,shape,lo,hi){
        if(!(hi>lo))return;
        for(const b of profileMinima(x,y,shape,lo,hi)){
          const amplitude=fit([x.map(v=>shape(v,b))],y);
          emit(text,amplitude&&[...amplitude,b],(v,a,k)=>a*shape(v,k));
        }
      }
      vary('b0*expm1(b1*'+u+')/b1',(v,b)=>b===0?v:Math.expm1(b*v)/b,-5,5);
      vary('b0*sin(b1*'+u+')/b1',(v,b)=>Math.sin(b*v)/b,.05,6);
      // A positive denominator throughout the declared coordinate interval.
      const bounded=domain===grid?all:domain.map(f);
      const max=Math.max(0,...bounded),min=Math.min(0,...bounded);
      vary('b0*'+u+'/(1+b1*'+u+')',(v,b)=>v/(1+b*v),
        max?Math.max(-3,-.999999/max):-3,min?Math.min(3,-.999999/min):3);
    }
  }
}

// An anchored plateau and a single free change of slope. Split only on
// the fit coordinates. Two distinct active readings are necessary to
// estimate both slope and intercept. A lone spike cannot locate the knot.
function segmented(grid,indices,ratios,scale,consider,rejected){
  for(const direction of [1,-1]){
    const distance=r=>direction*(r-1);
    const rows=indices.map((idx,i)=>({x:distance(grid[idx]),y:ratios[i]-1})).sort((a,b)=>b.x-a.x);
    for(let count=2;count<=rows.length&&rows[count-1].x>0;count++){
      const active=rows.slice(0,count);
      const beta=fit([active.map(p=>p.x),active.map(()=>1)],active.map(p=>p.y));
      if(!beta){rejected.singular++;continue;}
      const [slope,offset]=beta,knot=-offset/slope;
      if(!Number.isFinite(knot)||!Number.isFinite(slope)||Math.abs(slope)<1e-10||
         knot<Math.max(0,rows[count]?.x??0)||knot>=rows[count-1].x){
        rejected.degenerate++;continue;
      }
      const term=direction===1?'r-1':'1-r';
      const values=grid.map(r=>scale*(1+slope*Math.max(0,distance(r)-knot)));
      consider('1+b0*max(0,('+term+')-b1)',values,[slope,knot],['free-knot',term]);
    }
  }
}

// D-optimal subset for a reference-anchored local quadratic. The determinant
// of the information matrix is the sum of squared two-row minors. Pick
// three fit inputs without inspecting any response, leaving two checks.
// The registered protocol contains exact IDs, never an unresolved policy.
export function selectFitTriple(levels,referenceX,affordable=()=>true){
  if(levels.length<5||levels.length>20||new Set(levels.map(l=>l.observationId)).size!==levels.length)
    throw Error('Expected a panel of 5 to 20 distinct settings');
  const data=levels.map(l=>({...l,u:l.x/referenceX-1})).sort((a,b)=>a.u-b.u);
  const minor=(a,b)=>(a.u*b.u*(b.u-a.u))**2;
  // Prefer a bracketed reference if the panel and the budget allow it.
  let best=null;
  for(const [i,a] of data.entries())for(let j=i+1;j<data.length;j++)for(let k=j+1;k<data.length;k++){
    const b=data[j],c=data[k],score=minor(a,b)+minor(a,c)+minor(b,c);
    const fitIds=[a,b,c].map(l=>l.observationId);
    const bracketed=a.u<0&&c.u>0;
    if(!Number.isFinite(score)||score<=0||!affordable(fitIds))continue;
    if(!best||bracketed&&!best.bracketed||bracketed===best.bracketed&&score>best.score)
      best={kind:'ANCHORED_QUADRATIC_DESIGN',bracketed,score,fitIds};
  }
  if(!best)throw Error('No feasible fit triple and two challenges');
  return best;
}

// Agreement is a conditional numerical summary of the surviving set.
// Even a single remaining family does not establish the true mechanism.
function summarizeRivals(live,targets,settings,measured,checks,transfer){
  const lo=Math.min(...measured),hi=Math.max(...measured);
  return targets.map(({id,tolerance})=>{
    const x=settings.get(id),values=live.map(h=>h.predictions[id]);
    const low=values.length?Math.min(...values):null,high=values.length?Math.max(...values):null;
    const reason=transfer?.status==='CONFLICT'?'TRANSFER_CONFLICT':
      !values.length?'NO_SURVIVORS':checks.length<2?'NEEDS_CHALLENGE':
      high-low>tolerance?'DISAGREEMENT':
      transfer&&transfer.targets.find(t=>t.observationId===id)?.rivalStatus!=='CONDITIONAL_BOUND'?
        'BOUND_INSUFFICIENT':'MODEL_AGREEMENT';
    return {observationId:id,position:x<lo||x>hi?'EXTRAPOLATION':'INTERPOLATION',
      reason,low,high,tolerance,value:reason==='MODEL_AGREEMENT'?low+(high-low)/2:null};
  });
}

// Validation may replay a completed profile many times. Memoize only
// the deterministic construction step. Checks, lessons and budgets are
// replayed from their own receipts, and callers never own the cached copy.
const fitCache=new Map();
export function freezeInduction(protocol,prefix){
  const config=protocol.spec.scaling.induction;
  if(!config.mechanism)return buildInduction(protocol,prefix);
  const key=sha([protocol.sha256,protocol.spec,protocol.lessons,prefix.slice(0,config.fitIds.length)]);
  if(!fitCache.has(key)){
    const fresh=buildInduction(protocol,prefix);
    if(fitCache.size>=32)fitCache.delete(fitCache.keys().next().value);
    fitCache.set(key,fresh);
  }
  return structuredClone(fitCache.get(key));
}

function buildInduction(protocol,prefix) {
  const {spec}=protocol,{reference,levels,induction}=spec.scaling;
  const n=induction.fitIds.length;
  if(prefix.length<n||prefix.slice(0,n).some((a,i)=>a.conformance!==ok||
    a.receipt.partition!=='development'||a.receipt.observationId!==induction.fitIds[i]))
    throw Error('Invalid induction prefix');
  const rows=prefix.slice(0,n),keys=levels.map(l=>l.observationId);
  const grid=levels.map(l=>l.x/reference.x),indices=induction.fitIds.map(id=>keys.indexOf(id));
  const ratios=rows.map(a=>a.receipt.result.value/reference.y);
  const tolerances=keys.map(k=>spec.observations.find(o=>o.id===k).tolerance);
  // Diagnostic probes challenge existing functions. Adding a diagnostic
  // location must not create another potential threshold at that location.
  const probes=induction.diagnostics?.probes??induction.discrimination?.probes??induction.mechanism?.probes;
  const knots=induction.knotSource==='FIT_ONLY'?indices.map(i=>grid[i]):
    grid.filter((_,i)=>!probes?.includes(keys[i]));
  // A proposed setting supplies no evidence. Its domain cannot change a
  // fit, rational parameter bounds, available knots or the control roster.
  const optional=new Set(induction.discrimination?.probes??induction.mechanism?.probes);
  const terms=expressions(grid,knots),families=[],rejected={singular:0,degenerate:0,domain:0,fit:0};
  function consider(expression,values,coefficients=[],basis=[],registeredId=null){
    if(!values.every((v,i)=>positive(v)||optional.has(keys[i]))){rejected.domain++;return;}
    if(indices.some((i,k)=>Math.abs(values[i]-rows[k].receipt.result.value)>tolerances[i])){
      rejected.fit++;return;
    }
    families.push({id:'law-'+families.length,expression,coefficients,basis,registeredId,
      predictions:Object.fromEntries(keys.map((k,i)=>[k,positive(values[i])?values[i]:null]))});
  }
  for(const h of spec.hypotheses)consider(h.statement,keys.map(k=>h.predictions[k]),[],[],h.id);
  function tryTerms(items,transform,y){
    const beta=fit(items.map(t=>indices.map(i=>t.values[i])),y);
    if(!beta){rejected.singular++;return;}
    if(beta.some(x=>!Number.isFinite(x)||Math.abs(x)<1e-10)){rejected.degenerate++;return;}
    const values=grid.map((_,i)=>reference.y*transform.decode(sum(items.map((t,j)=>beta[j]*t.values[i]))));
    const text=items.map((t,i)=>'b'+i+'*('+t.term+')').join('+');
    const basis=items.map(t=>t.term);
    const original=transform.name==='identity';
    consider(original?'1+'+text:transform.show(text),values,beta,original?basis:[transform.name,...basis]);
  }
  const y=ratios.map(v=>v-1);
  for(const t of terms)tryTerms([t],transforms[0],y);
  const power=fit([indices.map(i=>Math.log(grid[i]))],ratios.map(Math.log));
  if(power?.every(Number.isFinite))consider('r^b0',grid.map(r=>reference.y*r**power[0]),power,['power']);
  else rejected.domain++;
  for(const [i,left] of terms.entries())for(const right of terms.slice(i+1))tryTerms([left,right],transforms[0],y);
  if(induction.kind==='SEGMENTED_RESPONSE_V3')segmented(grid,indices,ratios,reference.y,consider,rejected);
  if(induction.kind!=='SPARSE_RESPONSE_V1')compose(grid,indices,ratios,reference.y,consider,rejected,
    induction.discrimination||induction.mechanism?knots:grid);
  // Only an empty prefix fit can trigger this branch. No check outcomes,
  // added measurements, family labels, or ranking enter either pass.
  if(induction.emptyFit&&!families.length){
    for(const transform of transforms.slice(1)){
      const encoded=ratios.map(transform.encode);
      if(!encoded.every(Number.isFinite)){rejected.domain++;continue;}
      for(const [i,left] of terms.entries()){
        tryTerms([left],transform,encoded);
        for(const right of terms.slice(i+1))tryTerms([left,right],transform,encoded);
      }
    }
    compose(grid,indices,ratios,reference.y,consider,rejected,grid,true);
  }
  const baseline={kind:induction.kind,protocolSHA256:protocol.sha256,fit:rows.map(a=>({id:a.id,sha256:a.sha256})),
    convention:'Generated expressions give y/y0 at r=x/x0. Fixed reference, no gain or correlated error inference.',
    rejected,families};
  return induction.mechanism?extendMechanisms(protocol,rows,baseline):baseline;
}

export function inductionIssues(protocol,r,history){
  const {fitIds}=protocol.spec.scaling.induction;
  const issues=[],index=history.length;
  const d=protocol.spec.scaling.induction.diagnostics;
  if(d&&index>=fitIds.length){
    const required=d.checks[index-fitIds.length];
    if(required?r.observationId!==required:!d.probes.includes(r.observationId))
      issues.push('INDUCTION_DIAGNOSTIC_ORDER');
  }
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
  if(post&&!issues.includes('INDUCTION_CLOSED')){
    if(protocol.spec.scaling.induction.discrimination||protocol.spec.scaling.induction.mechanism){
      // Replay only the earlier receipts, even when validating an entire
      // saved ledger. The current outcome must not influence its own design.
      const before=inductionPreview({...protocol,attempts:history,cost:sum(history.map(a=>a.receipt.cost))});
      if(r.forecastSHA256!==before.forecastSHA256)issues.push('FORECAST_MISSING_OR_CHANGED');
      const selection=before.rivalry??before;
      if(!selection.plan||before.observationId!==r.observationId)
        issues.push('UNPLANNED_PROBE');
      if(!r.experimentSHA256||r.experimentSHA256!==selection.experimentSHA256)
        issues.push('EXPERIMENT_MISSING_OR_CHANGED');
    }else if(r.forecastSHA256!==sha(freezeInduction(protocol,history)))issues.push('FORECAST_MISSING_OR_CHANGED');
  }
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
  if(spec.scaling.induction.mechanism)return mechanismPreview(protocol,frozen);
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
  const d=spec.scaling.induction.diagnostics;
  const targeted=spec.scaling.induction.discrimination;
  const targets=targeted?remaining.filter(o=>!targeted.probes.includes(o.id)):
    d?remaining.filter(o=>!d.probes.includes(o.id)&&!d.checks.includes(o.id)):remaining;
  const available=attempts.length<spec.maximumAttempts?remaining.filter(o=>{
    if(d&&(checks.length<2?o.id!==d.checks[checks.length]:!d.probes.includes(o.id)))return false;
    let cost=protocol.cost+o.cost;
    if(!checks.length)cost+=Math.min(...remaining.filter(b=>b!==o).map(b=>b.cost));
    return cost<=spec.maximumCost;
  }):[];
  const measured=[spec.scaling.reference.x,...used.map(id=>settings.get(id))];
  const composed=spec.scaling.induction.kind!=='SPARSE_RESPONSE_V1';
  const transfer=spec.scaling.induction.transfer?transferPreview(protocol,frozen):null;
  const conflict=composed&&transfer?.status==='CONFLICT';
  const consensus=composed?summarizeRivals(live,targets,settings,measured,checks,transfer):null;
  if(targeted){
    const forecastSHA256=sha(frozen);
    const rivalry=planRivals({protocol,forecastSHA256,live,targets,checks,settings});
    const questions={
      REVIEW_ASSUMPTIONS_AND_EXPAND:'Which assumption, unit or calibration failed, and which alternative needs a new protocol?',
      RETAIN_UNVERIFIED:'Which unmodelled response could agree here and diverge elsewhere?',
      MEASURE:'Which rival predictions are excluded by the planned independent setting?',
      NO_REMAINING_BUDGET_OR_SETTING:'What additional budget or unused setting would be needed?',
      SEEK_DIFFERENT_SETTING_OR_PRECISION:'What different setting or justified precision can distinguish these predictions?'
    };
    return {...base,status:rivalry.diagnosis,rivalry,consensus,frozen,forecastSHA256,checks,
      remaining:live.map(h=>h.id),fittedOnIds:[spec.scaling.reference.memberId,...fitIds],
      options:rivalry.options,observationId:rivalry.plan?.observationId??null,nextQuestion:questions[rivalry.action]};
  }
  let options=(composed&&!live.length)||conflict?[]:design(live,available,settings,measured);
  if(d&&checks.length>=2){
    // Agreement or overlapping error bars alone never justify extra work.
    options=consensus.some(t=>t.reason==='DISAGREEMENT')?options.filter(o=>o.separated>0):[];
  }
  const status=conflict?'TRANSFER_CONFLICT':!live.length?'CONFLICT':checks.length<2?'NEEDS_CHALLENGE':
    live.length===1?'SINGLE_UNVERIFIED':'AMBIGUOUS';
  const summary=composed?{consensus,
    scope:'Development only. Agreement among surviving expressions is neither an error bound nor mechanism identification.'}:{};
  return {...base,...summary,...(transfer?{transfer}:{}),status,frozen,forecastSHA256:sha(frozen),checks,remaining:live.map(h=>h.id),
    fittedOnIds:[spec.scaling.reference.memberId,...fitIds],options,observationId:options[0]?.observationId??null,
    nextQuestion:conflict?'Which registered transfer assumption conflicts with the measurements?':!live.length?'Which assumption, calibration or family failed?':
      live.length===1?'Does an omitted mechanism match these settings?':'Which new setting can separate the remaining laws?'};
}

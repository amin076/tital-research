// Rebuild after exhaustion in a separately registered, bounded development
// protocol. Inputs are prior measurements, never a held response or label.
import {createHash} from 'node:crypto';
import {planRivals} from './rivals.mjs';

const sha=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
const sum=a=>a.reduce((x,y)=>x+y,0);
const dot=(a,b)=>sum(a.map((x,i)=>x*b[i]));
const ok='MATCHES_REGISTERED_METADATA';
const rule='RESIDUAL_EXPANSION_V1';
const scope='Generated mechanisms are numerical conjectures. Review calibration and units before registration. No scientific approval.';
const cmp=(a,b)=>a<b?-1:a>b?1:0;

// Fit with reorthogonalized columns. The leverage-based deleted residual
// is computed on the construction rows alone. Reject effectively saturated
// fits for which a single reading determines an uncheckable coefficient.
function solve(columns,y){
  const Q=[],R=[];
  for(const [j,column] of columns.entries()){
    const v=column.slice();
    R[j]=Array(j+1).fill(0);
    for(let pass=0;pass<2;pass++)for(let k=0;k<j;k++){
      const a=dot(v,Q[k]);
      R[j][k]+=a;
      for(let i=0;i<v.length;i++)v[i]-=a*Q[k][i];
    }
    const length=Math.sqrt(dot(v,v));
    if(!(length>1e-7*Math.max(1,Math.sqrt(dot(column,column)))))return;
    R[j][j]=length;
    Q.push(v.map(q=>q/length));
  }
  const beta=Q.map(q=>dot(q,y));
  for(let j=beta.length-1;j>=0;j--){
    for(let k=j+1;k<beta.length;k++)beta[j]-=beta[k]*R[k][j];
    beta[j]/=R[j][j];
  }
  if(beta.some(x=>!Number.isFinite(x)||Math.abs(x)<1e-9||Math.abs(x)>1e5))return;
  const slack=y.map((_,i)=>1-sum(Q.map(q=>q[i]*q[i])));
  if(slack.some(v=>v<1e-8))return;
  return {beta,slack};
}

// Compose responses anchored at r=1. Frequencies and bend locations depend
// on measured settings only. Neither thresholds nor terms use target answers.
function vocabulary(r){
  const u=r.map(x=>x-1),sorted=[...u,0].sort((a,b)=>a-b);
  const width=sorted.at(-1)-sorted[0];
  const terms=[
    ['u',x=>x],['u^2',x=>x*x],['u^3',x=>x**3],
    ['log(r)',x=>Math.log1p(x)],['1/r-1',x=>-x/(1+x)],
    ['u/(1+u^2)',x=>x/(1+x*x)],['u*abs(u)',x=>x*Math.abs(x)]
  ];
  for(const k of [1,2,3]){
    const w=k*Math.PI/width;
    terms.push(['sin('+w+'*u)',x=>Math.sin(w*x)],['cos('+w+'*u)-1',x=>Math.cos(w*x)-1]);
  }
  for(let i=1;i<sorted.length;i++){
    const b=(sorted[i]+sorted[i-1])/2;
    const hinge=x=>Math.max(0,x-b)-Math.max(0,-b);
    terms.push(['hinge('+b+')',hinge]);
  }
  return terms;
}

function generate(parent){
  const {spec,attempts}=parent,{reference,levels}=spec.scaling;
  const ids=levels.map(l=>l.observationId),ratios=levels.map(l=>l.x/reference.x);
  const indices=attempts.map(a=>ids.indexOf(a.receipt.observationId));
  const actual=attempts.map(a=>a.receipt.result.value);
  const eps=indices.map(i=>spec.observations.find(o=>o.id===ids[i]).tolerance);
  const scale=reference.y;
  const terms=vocabulary(indices.map(i=>ratios[i])).map(([name,fn])=>{
    const values=ratios.map(r=>fn(r-1));
    return {name,values,column:indices.map(i=>values[i])};
  });
  const candidates=[],stats={tried:0,unstable:0,domain:0,misfit:0,compatible:0};
  for(const log of [false,true]){
    const y=actual.map(v=>log?Math.log(v/scale):v/scale-1);
    function propose(parts){
      stats.tried++;
      const solution=solve(parts.map(p=>p.column),y);
      if(!solution){stats.unstable++;return;}
      const {beta,slack}=solution;
      const decode=z=>scale*(log?Math.exp(z):1+z);
      const fitted=ratios.map((_,i)=>dot(beta,parts.map(t=>t.values[i])));
      const values=fitted.map(decode);
      if(!values.every(v=>Number.isFinite(v)&&v>0)){stats.domain++;return;}
      const residual=indices.map((i,j)=>Math.abs(values[i]-actual[j])/eps[j]);
      if(residual.some(e=>!(e<=1))){stats.misfit++;return;}
      const deleted=indices.map((i,j)=>Math.abs(decode(y[j]+(fitted[i]-y[j])/slack[j])-actual[j])/eps[j]);
      const score=Math.max(...deleted)+sum(residual)/residual.length+.1*parts.length;
      if(!Number.isFinite(score)){stats.unstable++;return;}
      const expression=parts.map((t,j)=>'('+beta[j]+')*'+t.name).join(' + ');
      const statement='y/y0 = '+(log?'exp('+expression+')':'1 + '+expression);
      candidates.push({score,statement,values});
      stats.compatible++;
    }
    for(let i=0;i<terms.length;i++)for(let j=i+1;j<terms.length;j++){
      propose([terms[i],terms[j]]);
      if(indices.length>=4)for(let k=j+1;k<terms.length;k++)
        propose([terms[i],terms[j],terms[k]]);
    }
  }
  // Never consult an unseen response to select a candidate. Preserve the
  // bounded eight-law protocol and do not count numerical aliases twice.
  candidates.sort((a,b)=>a.score-b.score||cmp(a.statement,b.statement));
  const chosen=[];
  for(const c of candidates){
    if(chosen.some(v=>v.values.every((x,i)=>Math.abs(x-c.values[i])<=1e-9*Math.max(x,c.values[i]))))continue;
    chosen.push(c);
    if(chosen.length===8)break;
  }
  const laws=chosen.map(({statement,values},i)=>({id:'alternative-'+i,statement,
    predictions:Object.fromEntries(ids.map((id,k)=>[id,values[k]]))}));
  return {stats,laws,scores:chosen.map(x=>x.score)};
}

export function expansionDraft(parent,preview){
  if(!parent.spec.scaling?.induction?.discrimination||!['NO_COMPATIBLE_FIT','ALL_REJECTED_BY_MEASUREMENT'].includes(preview.status))
    return null;
  const {spec,attempts}=parent;
  const fitIds=attempts.map(a=>a.receipt.observationId);
  const probes=spec.scaling.induction.discrimination.probes.filter(k=>!fitIds.includes(k));
  const cost=k=>spec.observations.find(o=>o.id===k).cost;
  const ordered=probes.map(cost).sort((a,b)=>a-b);
  const base={scientificStatus:'UNVERIFIED',scope,fitIds,priorCost:parent.cost,
    convention:'r=x/x0, u=r-1, hinge(b)=max(0,u-b)-max(0,-b). All responses are normalized by y0.'};
  if(probes.length<2||!Number.isFinite(ordered[0]+ordered[1]))return {...base,status:'NEED_FRESH_SETTINGS'};
  const {stats,laws,scores}=generate(parent);
  const review={...base,stats,scores};
  if(laws.length<2)return {...review,status:'INSUFFICIENT_ALTERNATIVES',candidates:laws};
  const expansion={kind:rule,parentId:parent.id,parentSHA256:parent.sha256,
    prefixSHA256:sha(attempts.map(a=>a.sha256)),fitIds,probes};
  const {induction,...scaling}=spec.scaling;
  const proposal={id:'expansion-'+sha(expansion).slice(0,32),
    question:spec.question,conditions:spec.conditions,asOf:spec.asOf,method:spec.method,
    partitions:spec.partitions,observations:spec.observations,maximumAttempts:2,
    maximumCost:ordered[0]+ordered[1],scaling,expansion,hypotheses:laws,
    ...(spec.memoryBasis?{memoryBasis:spec.memoryBasis}:{})};
  return {...review,status:'AWAITING_REGISTRATION',proposal:structuredClone(proposal)};
}

export function expansionPreview(protocol){
  const {attempts,spec,cost}=protocol,{fitIds,probes}=spec.expansion;
  const base={scientificStatus:'UNVERIFIED',scope,observationId:null};
  if(attempts.some(a=>a.conformance!==ok))
    return {...base,status:'REVIEW_EXECUTION',issues:attempts.flatMap(a=>a.issues)};
  const checks=attempts.map(a=>{
    const r=a.receipt,tolerance=spec.observations.find(o=>o.id===r.observationId).tolerance;
    const rejected=spec.hypotheses.filter(h=>Math.abs(h.predictions[r.observationId]-r.result.value)>tolerance).map(h=>h.id);
    return {id:a.id,observationId:r.observationId,rejected};
  });
  const dead=new Set(checks.flatMap(a=>a.rejected));
  const live=spec.hypotheses.filter(h=>!dead.has(h.id));
  const targets=spec.observations.filter(o=>!fitIds.includes(o.id)&&!probes.includes(o.id));
  const settings=new Map(spec.scaling.levels.map(l=>[l.observationId,l.x]));
  const forecastSHA256=sha([protocol.sha256,spec.hypotheses]);
  const eligible=probes.filter(k=>!checks.some(c=>c.observationId===k));
  const ready=checks.length<2&&live.length>0;
  // Prior fit settings never re-enter the probe pool. A surviving single
  // conjecture still needs a fresh falsification attempt.
  const shadow={...protocol,spec:{...spec,scaling:{...spec.scaling,induction:{
    discrimination:{kind:rule,probes:ready?eligible:[]}}}}};
  const rivalry=planRivals({protocol:shadow,forecastSHA256,live,targets,checks,settings});
  let plan=rivalry.plan;
  if(ready&&!plan){
    const measured=[spec.scaling.reference.x,...fitIds.map(id=>settings.get(id)),
      ...checks.map(c=>settings.get(c.observationId))];
    const options=spec.observations.filter(o=>eligible.includes(o.id));
    const choices=options.filter(o=>cost+o.cost+(checks.length?0:
      Math.min(...options.filter(p=>o!==p).map(p=>p.cost)))<=spec.maximumCost);
    const novelty=o=>Math.min(...measured.map(x=>Math.abs(Math.log(settings.get(o.id)/x))));
    choices.sort((a,b)=>novelty(b)-novelty(a)||cmp(a.id,b.id));
    const o=choices[0];
    if(o)plan={rule,forecastSHA256,protocolSHA256:protocol.sha256,prefix:attempts.map(a=>a.sha256),
      observationId:o.id,x:settings.get(o.id),cost:o.cost,tolerance:o.tolerance,
      inputMetric:spec.scaling.inputMetric,inputUnit:spec.scaling.inputUnit,
      metric:o.metric,unit:o.unit,conditions:spec.conditions,
      falsifier:'Challenge at a fresh setting. Reject each law outside the predeclared absolute tolerance.'};
  }
  const status=!live.length?'EXPANSION_REJECTED':ready?(plan?'NEEDS_CHALLENGE':'BUDGET_STOP'):
    rivalry.conflictingPairs?'COMPETING_PREDICTIONS':'CONDITIONAL_AGREEMENT';
  // Expose the frozen explanations and disagreement separately for each
  // target. These are model ranges, not confidence intervals or approvals.
  const ranges=targets.map(t=>{
    const ys=live.map(h=>h.predictions[t.id]);
    const low=ys.length?Math.min(...ys):null,high=ys.length?Math.max(...ys):null;
    const reason=!ys.length?'NO_SURVIVORS':checks.length<2?'NEEDS_CHALLENGE':
      high-low>t.tolerance?'DISAGREEMENT':'CONDITIONAL_AGREEMENT';
    return {targetId:t.id,x:settings.get(t.id),low,high,tolerance:t.tolerance,reason};
  });
  return {...base,status,checks,forecastSHA256,ranges,alternatives:structuredClone(spec.hypotheses),
    remaining:live.map(h=>h.id),
    fittedOnIds:[spec.scaling.reference.memberId,...fitIds],targets:targets.map(t=>t.id),
    spent:cost,conflictingPairs:rivalry.conflictingPairs,plan,
    experimentSHA256:plan?sha(plan):null,observationId:plan?.observationId??null};
}

export function expansionIssues(protocol,r,history){
  const old=expansionPreview({...protocol,attempts:history,cost:sum(history.map(a=>a.receipt.cost))});
  const issues=[];
  if(!old.plan||old.observationId!==r.observationId)issues.push('UNPLANNED_EXPANSION_CHECK');
  if(!old.experimentSHA256||old.experimentSHA256!==r.experimentSHA256||old.forecastSHA256!==r.forecastSHA256)
    issues.push('EXPANSION_PLAN_CHANGED');
  if(r.partition!=='development'||r.inputData.length!==1||r.inputData[0].id!==r.observationId||
      !(r.result?.value>0)||sha(r.fittedOnIds)!==sha(old.fittedOnIds))
    issues.push('EXPANSION_LINEAGE');
  if(!old.plan||r.cost!==old.plan.cost)issues.push('EXPANSION_COST');
  return issues;
}

// Pre-outcome design for the immutable development forecast. No target values,
// simulator or outcome weights are available here.
import {createHash} from 'node:crypto';

const digest=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const byId=(a,b)=>a.observationId<b.observationId?-1:a.observationId>b.observationId?1:0;
const split=(a,b,tolerance)=>Math.abs(a-b)>2*tolerance+
  8*Number.EPSILON*Math.max(Math.abs(a),Math.abs(b),tolerance);

// Identical predictions on every remaining decision coordinate are one
// pattern. Keep the mechanism IDs even when they cannot be distinguished.
function patterns(live,coordinates){
  const groups=new Map();
  for(const h of live){
    const k=JSON.stringify(coordinates.map(o=>h.predictions[o.id]));
    if(!groups.has(k))groups.set(k,{representative:h,members:[]});
    groups.get(k).members.push(h.id);
  }
  return [...groups.values()];
}

function conflicts(groups,targets){
  const n=groups.length,edges=new Uint8Array(n*n);
  let pairs=0;
  for(let i=0;i<n;i++)for(let j=0;j<i;j++){
    const a=groups[i].representative.predictions,b=groups[j].representative.predictions;
    if(!targets.some(t=>Math.abs(a[t.id]-b[t.id])>t.tolerance))continue;
    edges[i*n+j]=edges[j*n+i]=1;
    pairs++;
  }
  return {pairs,edges};
}

// Equal-radius closed intervals. As a result increases, the largest possible
// number of surviving conflict edges occurs at some lower endpoint. At that
// endpoint the active set is a sliding window in sorted prediction order.
// Each pair enters and leaves at most once. Touching intervals can coexist.
function evaluate(groups,{pairs,edges},targets,o,x){
  const n=groups.length;
  const order=groups.map(({representative:h},i)=>({i,h,y:h.predictions[o.id]}))
    .sort((a,b)=>a.y-b.y||a.i-b.i);
  let left=0,active=0,worst=0,overlaps=0,witness=null;
  for(let r=0;r<n;r++){
    const b=order[r];
    while(left<r&&split(b.y,order[left].y,o.tolerance)){
      const a=order[left++];
      for(let k=left;k<r;k++)active-=edges[a.i*n+order[k].i];
    }
    for(let k=left;k<r;k++){
      const edge=edges[b.i*n+order[k].i];
      active+=edge;
      overlaps+=edge;
    }
    worst=Math.max(worst,active);
    if(!witness)for(let k=0;k<left;k++){
      const a=order[k];
      if(!edges[a.i*n+b.i])continue;
      const t=targets.find(t=>Math.abs(a.h.predictions[t.id]-b.h.predictions[t.id])>t.tolerance);
      const prediction=row=>({law:row.h.id,atTarget:row.h.predictions[t.id],atProbe:row.y});
      witness={targetId:t.id,targetTolerance:t.tolerance,predictions:[prediction(a),prediction(b)]};
      break;
    }
  }
  const guaranteed=pairs-worst;
  return {observationId:o.id,x,cost:o.cost,tolerance:o.tolerance,separated:pairs-overlaps,
    worstRemainingPairs:worst,guaranteedEliminations:guaranteed,score:guaranteed/o.cost,witness};
}

export function planRivals({protocol,forecastSHA256,live,targets,checks,settings}){
  const {spec,attempts,cost}=protocol;
  const used=new Set(attempts.map(a=>a.receipt.observationId));
  const probes=spec.scaling.induction.discrimination.probes;
  const pending=spec.observations.filter(o=>probes.includes(o.id)&&!used.has(o.id));
  const usable=pending.filter(o=>live.every(h=>Number.isFinite(h.predictions[o.id])));
  const groups=patterns(live,[...targets,...usable]);
  const graph=conflicts(groups,targets);
  const candidates=[],omitted=[];
  if(graph.pairs)for(const o of pending){
    if(!usable.includes(o)){
      omitted.push({observationId:o.id,reason:'OUTSIDE_RIVAL_DOMAIN'});
      continue;
    }
    // Keep the original reserve for a second post-fit check. A reserve
    // is neither a measurement nor a debit.
    const reserve=checks.length?0:Math.min(...pending.filter(p=>p!==o).map(p=>p.cost));
    const allowed=attempts.length+1+Number(!checks.length)<=spec.maximumAttempts&&
      cost+o.cost+reserve<=spec.maximumCost;
    if(!allowed){
      omitted.push({observationId:o.id,reason:'BUDGET'});
      continue;
    }
    const row=evaluate(groups,graph,targets,o,settings.get(o.id));
    if(row.separated)candidates.push(row);
    else omitted.push({observationId:o.id,reason:'NO_DISJOINT_TARGET_PAIR'});
  }
  candidates.sort((a,b)=>b.score-a.score||b.separated/b.cost-a.separated/a.cost||
    a.cost-b.cost||byId(a,b));
  const choice=candidates[0]??null;
  const diagnosis=!live.length?(checks.length?'ALL_REJECTED_BY_MEASUREMENT':'NO_COMPATIBLE_FIT'):
    graph.pairs?'COMPETING_PREDICTIONS':'NO_TARGET_DISAGREEMENT';
  const action=!live.length?'REVIEW_ASSUMPTIONS_AND_EXPAND':
    !graph.pairs?'RETAIN_UNVERIFIED':choice?'MEASURE':
    !pending.length||omitted.every(o=>o.reason==='BUDGET')?'NO_REMAINING_BUDGET_OR_SETTING':
      'SEEK_DIFFERENT_SETTING_OR_PRECISION';
  const plan=choice?{
    rule:spec.scaling.induction.discrimination.kind,protocolSHA256:protocol.sha256,forecastSHA256,
    prefix:attempts.map(a=>a.sha256),spent:cost,...choice,
    inputMetric:spec.scaling.inputMetric,inputUnit:spec.scaling.inputUnit,
    metric:spec.observations[0].metric,unit:spec.observations[0].unit,conditions:spec.conditions,
    falsifier:'Reject each law whose absolute probe residual exceeds its registered tolerance. Never refit.'
  }:null;
  return {diagnosis,action,conflictingPairs:graph.pairs,patterns:groups.map(g=>g.members),
    spent:cost,remainingBudget:spec.maximumCost-cost,options:candidates,omitted,plan,
    experimentSHA256:plan?digest(plan):null,
    scope:'Conditional on a finite frozen family. Agreement cannot exclude an omitted law. Empty support also warrants checking units, calibration and error assumptions.'};
}

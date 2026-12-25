// A read-only synthesis from verified receipts. A proposal cannot reserve
// a setting, spend budget, clear a hold, or approve a scientific claim.
import {createHash} from 'node:crypto';
import {inspectStudy} from './study.mjs';
import {inductionPreview} from './induction.mjs';

const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const priority=['CHECK_CALIBRATION','EXPAND_MODEL_CLASS','DISCRIMINATE','EXPAND_DESIGN','TEST_NEW_SETTING'];

function panel(p){
  // Identity covers the observed panel, not the specimen ID or reading
  // order. Even different panels can share an acquisition or a generator.
  const rows=p.attempts.map(({receipt:r})=>[r.runtimeSetting.metric,r.runtimeSetting.unit,
    r.runtimeSetting.value,r.result.metric,r.result.unit,r.result.value]).sort((a,b)=>a[2]-b[2]);
  const {method,conditions,scaling:{reference}}=p.spec;
  return hash([method.id,method.implementationSHA256,conditions,reference.x,reference.y,rows]);
}

export function separatingSetting(candidates){
  let best=null;
  for(const row of candidates){
    const {low,high,tolerance}=row;
    if(![low.value,high.value,tolerance].every(Number.isFinite)||tolerance<0||high.value<low.value)
      throw Error('Invalid prediction interval');
    const gap=high.value-low.value-2*tolerance;
    // A difference below rounding resolution cannot provide a witness.
    const guard=8*Number.EPSILON*Math.max(Math.abs(high.value),Math.abs(low.value),tolerance);
    if(Number.isFinite(gap)&&gap>guard&&(!best||gap>best.gap))best={...row,gap};
  }
  return best;
}

function followUp(p,v){
  const {spec}=p;
  const live=v.frozen.families.filter(m=>v.remaining.includes(m.id));
  const used=new Set(p.attempts.map(a=>a.receipt.observationId));
  const remaining=spec.scaling.levels.filter(x=>!used.has(x.observationId));
  const valueAt=id=>spec.observations.find(o=>o.id===id);
  if(!live.length){
    const failed=v.checks.filter(a=>a.rejected.length===v.frozen.families.length&&a.rejected.length>0);
    if(!failed.length)return {kind:'EXPAND_MODEL_CLASS',question:'Which alternate response family can fit the joint constraints without reusing challenge results for evaluation?'};
    const settings=failed.map(x=>{
      const a=p.attempts.find(a=>a.id===x.id);
      return {runtimeSetting:a.receipt.runtimeSetting,result:a.receipt.result,
        receiptSHA256:a.sha256,tolerance:valueAt(x.observationId).tolerance};
    });
    return {kind:'CHECK_CALIBRATION',settings,question:'Does a separately calibrated instrument reproduce the disputed readings under the same conditions?'};
  }
  // Offer a separating witness only for two non-overlapping tolerance
  // intervals. Their endpoints touching is insufficient.
  const candidates=remaining.map(({observationId:id,x})=>{
    const obs=valueAt(id),values=live.map(m=>({id:m.id,value:m.predictions[id]})).sort((a,b)=>a.value-b.value);
    const low=values[0],high=values.at(-1);
    return {setting:{metric:spec.scaling.inputMetric,unit:spec.scaling.inputUnit,value:x},
      metric:obs.metric,unit:obs.unit,tolerance:obs.tolerance,low,high};
  });
  if(live.length>1){
    const witness=separatingSetting(candidates);
    if(witness?.gap>0)return {kind:'DISCRIMINATE',witness,
      question:'Which of the separated predictions survives a fresh measurement at this setting?'};
    return {kind:'EXPAND_DESIGN',question:'Can a new input range, observable or tighter calibration separate the surviving expressions?'};
  }
  // Most distant unmeasured point in log distance from the fit and checks.
  const inputs=[spec.scaling.reference.x,...p.attempts.map(a=>a.receipt.runtimeSetting.value)];
  const nearest=row=>Math.min(...inputs.map(x=>Math.abs(Math.log(row.setting.value/x))));
  const best=candidates.sort((a,b)=>nearest(b)-nearest(a))[0];
  if(!best)return {kind:'EXPAND_DESIGN',question:'Which additional input can test an omitted mechanism?'};
  return {kind:'TEST_NEW_SETTING',setting:best.setting,prediction:best.low,metric:best.metric,unit:best.unit,
    tolerance:best.tolerance,question:'Does the remaining expression predict a new reading away from the measured settings?'};
}

export function studyReport(state){
  const {phase,settings,history,blocked,cost,attempts}=inspectStudy(state);
  const report={phase,scientificStatus:'UNVERIFIED',settings,attempts,cost,finished:history.length,
    distinctMeasuredPanels:0,panels:[],followUps:[],withheld:[],
    scope:'Synthetic development. Equal measurements are grouped. Distinct panels do not establish independent evidence.',
    execution:'New registration and separate budget required. No automatic action.'};
  if(blocked.length){
    // Even later measurements can depend on a withdrawn priority. Retain
    // the audit history but withhold all derived conclusions until review.
    report.blocked=blocked;
    report.withheld=state.companies.filter(c=>c.study.outcome).map(c=>c.id);
    return report;
  }
  if(settings.sequence){
    report.learning=history.map(({lesson},i)=>({
      specimen:i,method:lesson.context.method,epoch:lesson.context.epoch,
      cutoff:lesson.start,origin:lesson.origin,alerts:lesson.alerts,
      test:lesson.test,scientificStatus:'UNVERIFIED'}));
  }
  const panels=new Map();
  for(const c of state.companies){
    if(!c.study.outcome)continue;
    const p=c.protocols.records[0],v=inductionPreview(p),key=panel(p);
    const {nodeId,version,ref}=c.study.outcome;
    const citation={topicId:c.id,protocolSHA256:p.sha256,forecastSHA256:v.forecastSHA256,
      source:ref,nodeId,version,receipts:p.attempts.map(a=>a.sha256)};
    if(panels.has(key)){
      const existing=panels.get(key);
      if(existing.status!==v.status)throw Error('Inconsistent duplicate outcome');
      existing.citations.push(citation);
      continue;
    }
    const proposal=followUp(p,v);
    const models=v.frozen.families.filter(m=>v.remaining.includes(m.id));
    const group={panelSHA256:key,status:v.status,conditions:p.spec.conditions,citations:[citation],
      ...(v.consensus?{consensus:v.consensus}:{}),
      initial:v.frozen.families.length,remaining:models.map(({id,expression,coefficients})=>({id,expression,coefficients})),
      exactPredictionVectors:new Set(models.map(m=>JSON.stringify(m.predictions))).size,
      checks:v.checks.map(x=>({observationId:x.observationId,rejected:x.rejected.length}))};
    panels.set(key,group);
    report.followUps.push({panelSHA256:key,...proposal});
  }
  report.panels=[...panels.values()];
  report.distinctMeasuredPanels=panels.size;
  report.followUps.sort((a,b)=>priority.indexOf(a.kind)-priority.indexOf(b.kind));
  return structuredClone(report);
}

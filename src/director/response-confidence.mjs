// A synthetic reporting diagnostic, separate from search, acceptance and claim review.
import {createHash} from 'node:crypto';

const digest=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const meterSHA='9ad6c0abdf9cd6904d5f1b6235aaffa434de029517290cd516483483b914f3fc';
const layout=[.50,.79,1.19,1.49,1.83,2.16,2.49,2.94,.65,.906,1.31,1.63,1.985,2.295,2.655,3.22,1.091,1.728,2.399,3.412];
const keys=layout.map((_,i)=>i<8?'f'+i:i<16?'p'+(i-8):'t'+(i-16));
const tolerance=.01;
const threshold=.95;
const fit={"id":"R09-v1-db29c48651eb72b8","weights":[3.5896443981,0.3315234871,0.5168754377,-0.9720690116,-0.2811164403,0.0154866946,-1.2219958584,-0.5772089456,-1.1054736577,-0.0867971443,0.1680784993,-0.1804669831,-2.1474042905],"agreements":569,"correct":499};
const cap=x=>Math.min(1,Math.max(0,x));

const grouped={"link":[-0.6101213732,1.2102670898],"counts":[55,19,54,48,44],"success":194};

// Only the two probe residuals decide which models survive. A near miss can
// warn about instability but can never vote, enter memory or change a range.
export function diagnostics({grid,meter,families,ranges,advice,revision,change}){
  const position=Object.fromEntries(keys.map((id,i)=>[id,grid[i]]));
  const withinLayout=grid.length===layout.length&&new Set([...grid,1]).size===21&&
    layout.every((v,i)=>Math.abs(v-grid[i])<=.036000000001);
  if(!withinLayout||!revision.closed||meter.length!==10||!revision.supported)return null;
  const points=[{x:1,y:1},...meter.map(m=>({x:position[m.id],y:m.value}))].sort((a,b)=>a.x-b.x);
  const actual=meter.slice(8);
  const residual=(h,obs)=>Math.max(...obs.map(m=>Math.abs(h.predictions[m.id]-m.value)))/tolerance;
  const live=families.filter(h=>residual(h,actual)<=1);
  if(!live.length)return null;
  const rivals=families.filter(h=>residual(h,actual)>1&&residual(h,actual)<=1.5);
  const error=Math.min(...live.map(h=>residual(h,meter)));
  return ranges.map((r,i)=>{
    const id=r.observationId,x=position[id];
    if(r.reason!=='CONDITIONAL_AGREEMENT')return null;
    const a=advice[i];
    const ys=live.map(h=>h.predictions[id]);
    if(a.observationId!==id||r.tolerance!==tolerance||r.low!==Math.min(...ys)||r.high!==Math.max(...ys))
      throw Error('Inconsistent response range');
    const nearest=Math.min(...points.map(p=>Math.abs(p.x-x)));
    const probe=Math.min(...actual.map(m=>Math.abs(position[m.id]-x)));
    const outside=x<points[0].x||x>points.at(-1).x;
    const k=outside?points.length-1:points.findIndex(p=>p.x>x);
    const l=points[k-1],u=points[k];
    const linear=l.y+(u.y-l.y)*(x-l.x)/(u.x-l.x);
    const center=(r.high+r.low)/2;
    const deviation=cap(Math.abs(linear-center)/(.05));
    const rivalGap=Math.max(0,...rivals.map(h=>Math.abs(h.predictions[id]-center)/tolerance));
    const features=[1,+outside,a.worst,a.spread,cap(nearest/.22),cap(probe/.65),
      cap(rivalGap/2),deviation,cap(error),cap(Math.log2(live.length)/4),
      +revision.reviewRequired,+(change.strength<2),cap(Math.abs(center-1)/.15)];
    if(features.some(f=>!Number.isFinite(f)||f<0||f>1))throw Error('Invalid confidence diagnostic');
    return {features,rivals:rivals.length,rivalGap};
  });
}

export function assessResponse(input){
  const {method,forecast,receipts,advice,ranges}=input;
  const match=method.id==='synthetic-peak-meter'&&method.implementationSHA256===meterSHA;
  const signals=match?diagnostics(input):null;
  const targets=ranges.map((r,i)=>{
    const a=advice[i],d=signals?.[i];
    let probability=null;
    if(d){
      const logit=fit.weights.reduce((s,w,k)=>s+w*d.features[k],0);
      probability=1/(1+Math.exp(-logit));
    }
    const reason=r.reason!=='CONDITIONAL_AGREEMENT'?r.reason:
      probability===null?'OUTSIDE_CALIBRATION':a.decision!=='PROVISIONAL'?a.decision:
      probability<threshold?'ERROR_RISK':'PROVISIONAL';
    return {observationId:r.observationId,low:r.low,high:r.high,tolerance:r.tolerance,
      probability,reason,prior:a.decision,nearRivals:d?.rivals??null,rivalGap:d?.rivalGap??null};
  });
  const body={model:fit.id,threshold,forecast,receipts,targets,
    scientificStatus:'UNVERIFIED',scope:'Estimated chance all survivors meet tolerance on this synthetic layout. No claim approval.'};
  return {...body,lock:digest(body)};
}

// The linked estimate is kept separate so the original screen and lock can
// always be audited. Neither can remove the earlier scientific cautions.
export function provisionalCheck(report){
  const {lock,...original}=report;
  if(lock!==digest(original)||report.model!==fit.id)throw Error('Invalid first-stage diagnostic');
  const [a,b]=grouped.link;
  const targets=report.targets.map(t=>{
    if(t.prior!=='PROVISIONAL'||t.probability===null)return t;
    const logit=Math.log(t.probability/(1-t.probability));
    const probability=1/(1+Math.exp(-a-b*logit));
    return {...t,probability,reason:probability<threshold?'ERROR_RISK':'PROVISIONAL'};
  });
  const next={...original,model:fit.id+'-grouped',parent:lock,targets};
  return {...next,lock:digest(next)};
}

// Only use after a separately obtained reference becomes available. A
// matching digest checks binding, not the authority of a reference source.
export function checkResponseOutcome(report,receipt){
  const {lock,...body}=report;
  const {observationId,value}=receipt;
  const t=body.targets.find(x=>x.observationId===observationId);
  if(digest(body)!==lock||receipt.lock!==lock||!t||!Number.isFinite(value)||
      typeof receipt.source!=='string'||!receipt.source.trim())throw Error('Invalid response audit receipt');
  const maxError=t.low===null?null:Math.max(Math.abs(t.low-value),Math.abs(t.high-value));
  const failed=maxError!==null&&maxError>t.tolerance;
  return {lock,source:receipt.source,observationId,maxError,
    result:maxError===null?'EMPTY':failed?'MISSED_TOLERANCE':'WITHIN_TOLERANCE',
    incorrectReport:failed&&t.reason==='PROVISIONAL',
    errorFlagged:failed&&t.reason==='ERROR_RISK',scientificStatus:'UNVERIFIED'};
}

export function responseConfidence(protocol,frozen,forecast,ranges,decision){
  if(!decision.advice)return {};
  const s=protocol.spec;
  const compact=s.observations.length===20&&s.observations.every(o=>o.cost===1&&o.tolerance===tolerance)&&
    s.scaling.reference.x===1&&s.scaling.reference.y===1&&s.maximumCost===10&&
    s.scaling.induction.fitIds.every((k,i)=>k===keys[i])&&
    s.scaling.induction.mechanism.probes.length===8&&
    s.scaling.induction.mechanism.probes.every((k,i)=>k===keys[8+i])&&
    ranges.length===4&&ranges.every((r,i)=>r.observationId===keys[16+i]);
  const grid=compact?keys.map(id=>s.scaling.levels.find(v=>v.observationId===id).x):[];
  const meter=protocol.attempts.map(a=>({id:a.receipt.observationId,value:a.receipt.result.value}));
  const selfCheck=assessResponse({grid,meter,families:frozen.families,forecast,method:s.method,
    receipts:protocol.attempts.map(a=>a.sha256),ranges,advice:decision.advice,revision:decision.revision,
    change:frozen.search.peak.change});
  return {selfCheck,groupedCheck:provisionalCheck(selfCheck)};
}

// Development-only change handling. A regime is a scope of validity for
// response parameters. It never approves, deletes or supersedes a claim.
import {z} from 'zod';

const id=z.string().min(1).max(100);
const state=z.strictObject({
  version:z.int().min(0).max(6),anchor:id.nullable(),candidate:id.nullable(),
  bank:z.array(id).max(6)
});
export const changeLesson=z.strictObject({
  residual:z.array(z.number()).length(8),state,action:id
});
export const changePolicy=z.enum(['LATE','TIMING','ADAPTIVE','TREND']);
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const empty=()=>({version:0,anchor:null,candidate:null,bank:[]});

// Remove the linear trend through the known reference. Express deviations
// in units of registered tolerance. Reproject after leaving a point out.
function detrend(values,axis,skip=-1){
  const x=axis.map((v,i)=>i===skip?0:v);
  const slope=dot(x,values)/dot(x,x);
  return values.map((v,i)=>i===skip?0:v-slope*x[i]);
}
function difference(a,b){
  const m=Math.hypot(...a),n=Math.hypot(...b);
  const cosine=m&&n?Math.max(0,Math.min(1,dot(a,b)/m/n)):0;
  const angle=Math.sqrt(1-cosine**2);
  return {angle,rms:angle*Math.min(m,n)/Math.sqrt(8)};
}
function compare(previous,current,axis){
  const {angle,rms}=difference(previous,current);
  const robust=Math.min(...axis.map((_,i)=>difference(
    detrend(previous,axis,i),detrend(current,axis,i)).rms));
  const conflict=angle>=.32&&rms>=1.9&&robust>=1.2;
  const close=angle<=.22||rms<=1.25;
  return {angle,rms,robust,conflict,close};
}
export function detectChange(xs,y,eps,lessons){
  const axis=xs.map((x,i)=>x/eps[i]);
  const residual=detrend(y.map((v,i)=>v/eps[i]),axis);
  if([...residual,...axis].some(v=>!Number.isFinite(v)||Math.abs(v)>1e12)||
     axis.some(x=>Math.abs(x)<1e-12))throw Error('Change detector outside numeric range');
  const previous=lessons.at(-1)?.peak.revision.state??empty();
  const prior=source=>lessons.find(l=>l.source===source).peak.revision.residual;
  const against=source=>source?compare(prior(source),residual,axis):null;
  const anchor=against(previous.anchor),candidate=against(previous.candidate);
  const strength=Math.hypot(...residual)/Math.sqrt(8);
  let event;
  if(strength<2)event='WEAK_SIGNAL';
  else if(!anchor)event='INITIAL';
  else if(anchor.conflict)event=candidate?.close?'REPEATED_CHANGE':'POSSIBLE_CHANGE';
  else if(anchor.close)event=candidate?'RETURN':'COMPATIBLE';
  else event='UNCERTAIN';
  return {previous,residual,event,strength,anchor,candidate};
}

// A missed challenge can leave the reference several specimens behind.
// Compare recent neighbours as well. Gradual accumulation requires two
// compatible local steps and movement away from the version's origin.
function trajectory(change,xs,eps,lessons){
  const {previous,residual,event}=change;
  if(lessons.length<2||previous.candidate||!previous.anchor||event==='WEAK_SIGNAL')return;
  const start=lessons.findIndex(l=>l.peak.revision.state.version===previous.version);
  if(start<0||lessons.length-start<2)return;
  const axis=xs.map((v,i)=>v/eps[i]);
  const prior=i=>lessons.at(i).peak.revision.residual;
  const recent=compare(prior(-1),residual,axis);
  const earlier=compare(prior(-2),prior(-1),axis);
  const total=compare(prior(start),residual,axis);
  const largest=Math.max(recent.rms,earlier.rms);
  const moving=total.rms>=1.85&&total.angle>=.22&&largest<.8*total.rms&&
    !recent.conflict&&!earlier.conflict&&total.robust>=.85&&
    [prior(-2),prior(-1)].every(v=>Math.hypot(...v)>=2*Math.sqrt(8));
  change.trajectory={recent,earlier,total,moving,origin:lessons[start].source};
  if(moving)change.event='GRADUAL';
}

// Reuse is permitted only inside the current scope. A pending replacement
// may be challenged on a second specimen. All historical receipts survive.
export function scheduleChange(policy,allocation,xs,y,eps,lessons){
  const change=detectChange(xs,y,eps,lessons);
  if(policy==='TREND')trajectory(change,xs,eps,lessons);
  const {previous,event}=change;
  const sources=lessons.filter(l=>l.peak.templates.length).map(l=>l.source);
  const repeat=event==='REPEATED_CHANGE';
  const alert=repeat||event==='POSSIBLE_CHANGE';
  const allowed=event==='COMPATIBLE'||event==='RETURN'?previous.bank:
    repeat?[previous.candidate]:[];
  const permitted=['ADAPTIVE','TREND'].includes(policy)?allowed:sources;
  const eligible=sources.filter(id=>permitted.includes(id));
  const withheld=sources.filter(id=>!permitted.includes(id));
  const {index,left,remaining}=allocation;
  // Fixed comparison is first, fourth, last. Both responsive policies
  // reserve the last slot for a switch or the final specimen.
  let reason;
  if(!left)reason='EXHAUSTED';
  else if(policy==='LATE')reason=[0,3,5].includes(index)?'FIXED_SLOT':'WAIT';
  else if(left>=remaining)reason='REMAINING_SLOTS';
  else if(alert)reason='INVESTIGATE';
  else if(left===1)reason='RESERVE';
  else if(event==='GRADUAL')reason='REFRESH';
  else if(!index||event==='INITIAL')reason='ESTABLISH';
  else if(!previous.bank.length&&event!=='WEAK_SIGNAL')reason='NO_VALIDATED_TEMPLATE';
  else reason='WAIT';
  allocation.used=!['WAIT','RESERVE','EXHAUSTED'].includes(reason);
  return {...change,policy,reason,eligible,withheld};
}

// Derive the next immutable state after the experiment closes. Two
// specimens must independently disagree with the anchor. A compatible
// survivor on both challenges of the later specimen is also mandatory.
export function reviseResponse(protocol,frozen,checks,live,status){
  const plan=frozen.search.peak?.change;
  if(!plan)return {};
  const {previous,event,policy}=plan;
  const id=protocol.id;
  const closed=!['NEEDS_CHALLENGE','BUDGET_OR_DOMAIN_STOP'].includes(status);
  const supported=checks.length===2&&live.length>0;
  const allocation=frozen.search.peak.allocation;
  const survivors=new Set(live.map(h=>h.id));
  const learned=supported&&allocation.used&&frozen.families.slice(allocation.baseCount)
    .some(h=>survivors.has(h.id));
  const state=structuredClone(previous);
  const sources=protocol.lessons.filter(l=>l.peak.templates.length).map(l=>l.source);
  let action='PENDING_CHECKS';
  if(closed){
    if(event==='INITIAL'){
      state.anchor=id;
      state.version=1;
      action='OBSERVE_BASELINE';
    }else if(event==='POSSIBLE_CHANGE'||event==='REPEATED_CHANGE'){
      if(event==='REPEATED_CHANGE'&&supported){
        state.version++;
        state.anchor=id;
        state.bank=sources.includes(previous.candidate)?[previous.candidate]:[];
        state.candidate=null;
        action='REVISE_SCOPE';
      }else{
        state.candidate=id;
        action='QUARANTINE';
      }
    }else if(event==='GRADUAL'){
      state.candidate=null;
      if(supported){
        state.version++;
        state.anchor=id;
        state.bank=[];
        action='REFRESH_DRIFT';
      }else action='TRACK_DRIFT';
    }else if(event==='RETURN'&&policy==='TREND'&&!supported){
      state.candidate=null;
      action='WITHHOLD';
    }else if(event==='COMPATIBLE'||event==='RETURN'){
      if(supported)state.anchor=id;
      state.candidate=null;
      action=event==='RETURN'?'RESTORE_SCOPE':'KEEP_SCOPE';
    }else{
      // An ambiguous specimen is neither independent confirmation nor
      // evidence for restoring stale parameters.
      action='WITHHOLD';
      state.candidate=null;
    }
    if(learned&&!['QUARANTINE','WITHHOLD'].includes(action))state.bank.push(id);
  }
  const reviewRequired=['QUARANTINE','REVISE_SCOPE','WITHHOLD','TRACK_DRIFT','REFRESH_DRIFT'].includes(action);
  return {revision:{action,state,closed,supported,learned,reviewRequired,
    withheldByPolicy:['ADAPTIVE','TREND'].includes(policy),instrument:protocol.spec.method.id,
    reviewPins:reviewRequired?(protocol.spec.memoryBasis??[]).map(p=>({nodeId:p.nodeId,version:p.version})):[],
    scope:'Provisional response geometry only. A change can reflect noise or calibration. Reviewed knowledge remains unchanged.'}};
}

// An additional advisory layer, reported alongside the unchanged scores.
// Neither a probability nor a certified uncertainty interval. Poor probe
// fit and surviving spread both consume the available tolerance margin.
export function responseAdvice(protocol,live,ranges,revision){
  const s=protocol.spec;
  if(s.scaling.induction.mechanism.peaks?.revision!=='TREND'||!revision.closed)return {};
  const n=s.scaling.induction.fitIds.length;
  const readings=protocol.attempts.slice(n).map(a=>a.receipt);
  const level=id=>s.scaling.levels.find(l=>l.observationId===id).x;
  const measured=[s.scaling.reference.x,...protocol.attempts.map(a=>level(a.receipt.observationId))];
  const worst=live.length&&readings.length===2?Math.max(...live.flatMap(h=>readings.map(r=>
    Math.abs(h.predictions[r.observationId]-r.result.value)/s.observations.find(o=>o.id===r.observationId).tolerance))):null;
  const advice=ranges.map(r=>{
    const x=level(r.observationId);
    const spread=r.high===null?null:(r.high-r.low)/r.tolerance;
    const decision=r.reason!=='CONDITIONAL_AGREEMENT'?'NO_AGREEMENT':
      !revision.supported||['WITHHOLD','QUARANTINE','TRACK_DRIFT'].includes(revision.action)?'SCOPE_REVIEW':
      x<Math.min(...measured)||x>Math.max(...measured)?'OUTSIDE_READINGS':
      worst+spread>1?'LOW_MARGIN':'PROVISIONAL';
    return {observationId:r.observationId,decision,spread,worst};
  });
  return {advice};
}

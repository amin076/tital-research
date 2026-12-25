// Derive procedural priorities from replayed, earlier receipts only.
// A bridge transfers a falsifiable prediction over a dimensionless grid.
// It never changes the target's registered hypotheses or admission rules.
import {createHash} from 'node:crypto';
const digest=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');

export function experience(history,context){
  const stats=new Map(),alerts=[],rejected=new Set();
  let start=0;
  for(let i=0;i<history.length;i++){
    const lesson=history[i].lesson;
    if(!lesson)throw Error('Missing replayable lesson');
    if(lesson.context.epoch!==context.epoch||lesson.context.bridge!==context.bridge){
      start=i+1;stats.clear();alerts.length=0;
      alerts.push({at:i,reason:'CONTEXT_BOUNDARY'});continue;
    }
    if(lesson.test?.status==='REFUTED')rejected.add(lesson.test.origin);
    if(lesson.context.method!==context.method&&lesson.alerts.some(a=>a.at===i-1&&a.reason==='CONFLICTING_REPEATS')){
      stats.clear();start=i;
    }
    if(lesson.context.method!==context.method)continue;
    const rows=lesson.probes;
    const changed=rows.filter(p=>{
      const old=stats.get(p.ratio);
      return old&&old.n>=2&&((old.misses===old.n&&!p.miss)||(old.misses===0&&p.miss));
    });
    if(changed.length){
      alerts.push({at:i,ratios:changed.map(p=>p.ratio),reason:'CONFLICTING_REPEATS'});
      stats.clear();start=i+1;
    }
    for(const p of rows){
      const r=stats.get(p.ratio)??{n:0,misses:0};
      r.n++;r.misses+=Number(p.miss);stats.set(p.ratio,r);
    }
  }
  // A declared change of epoch is an immediate cutoff, including A-B-A.
  let donor=null;
  for(let j=history.length-1;j>=start;j--){
    const l=history[j].lesson;
    if(l.context.method===context.method||!context.bridge||l.context.bridge!==context.bridge)continue;
    if(l.response.length&&!rejected.has(l.origin))donor={index:j,origin:l.origin,response:l.response};
    break; // do not resurrect an older donor after failure
  }
  return {stats,alerts,donor,start};
}

export function learningChoice(p,plan,context,history){
  const {stats,donor,alerts,start}=experience(history,context);
  const {reference,levels}=p.spec.scaling;
  const live=plan.frozen.families.filter(h=>plan.remaining.includes(h.id));
  const options=plan.options.map(o=>{
    const id=o.observationId,ratio=levels.find(l=>l.observationId===id).x/reference.x;
    const t=p.spec.observations.find(x=>x.id===id).tolerance;
    const previous=donor?.response.find(x=>x.ratio===ratio);
    const expected=previous?previous.value*reference.y:null;
    const discriminates=expected!==null&&live.length>0&&live.every(m=>Math.abs(m.predictions[id]-expected)>2*t);
    const {n,misses}=stats.get(ratio)??{n:0,misses:0};
    return {id,n,misses,expected,discriminates,priority:(misses+1)/(n+2)/o.cost};
  });
  // Keep a deterministic exploration slot even after repeated successes.
  const explore=history.length%3===2&&!plan.checks.length;
  options.sort((a,b)=>explore?a.n-b.n:Number(b.discriminates)-Number(a.discriminates)||b.priority-a.priority);
  if(!options.length)throw Error('No eligible experience probe');
  return {observationId:options[0].id,rule:explore?'EXPLORE':'EXPERIENCE',
    options,donor:donor?.origin??null,alerts,start,historySHA256:digest(history.map(h=>h.receipts))};
}

export function lessonFor(p,v,context,history){
  const {reference,levels}=p.spec.scaling;
  const {donor,alerts,start}=experience(history,context);
  const remaining=new Set(v.remaining),live=v.frozen.families.filter(h=>remaining.has(h.id));
  const response=[],probes=[],tests=[];
  for(const {observationId:id,x} of levels){
    const ratio=x/reference.x,t=p.spec.observations.find(o=>o.id===id).tolerance;
    const ys=live.map(h=>h.predictions[id]);
    const a=Math.min(...ys),b=Math.max(...ys);
    if(v.checks.length>=2&&ys.length&&b-a<=t)response.push({ratio,value:(a+(b-a)/2)/reference.y});
    const check=v.checks.find(c=>c.observationId===id);
    if(!check||!v.frozen.families.length)continue;
    probes.push({ratio,miss:check.rejected.length===v.frozen.families.length});
    const point=donor?.response.find(q=>q.ratio===ratio);
    if(point){
      const predicted=reference.y*point.value;
      const receipt=p.attempts.find(r=>r.id===check.id);
      tests.push({id,predicted,receipt:receipt.sha256,within:Math.abs(receipt.receipt.result.value-predicted)<=t});
    }
  }
  const test=donor?{origin:donor.origin,donorIndex:donor.index,tests,
    status:tests.some(t=>!t.within)?'REFUTED':tests.length<2?'INSUFFICIENT':'CONSISTENT_ON_CHECKS'}:null;
  return {context,origin:digest([p.sha256,p.attempts.map(a=>a.sha256)]),response,probes,test,
    alerts,start,scientificStatus:'UNVERIFIED'};
}

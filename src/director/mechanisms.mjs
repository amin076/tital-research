// Positive responses, fixed reference. All non-linear search is confined
// to the observed prefix. No family labels, callbacks supplied by a user,
// neural calls or withheld target outcomes enter the solver.
import {createHash} from 'node:crypto';
import {z} from 'zod';
import {responseConfidence} from './response-confidence.mjs';
import {scheduleChange,reviseResponse,responseAdvice} from './response-change.mjs';
import {revisit,component,kernels,profiles,peakBudget,peakLesson,fitPeaks,planPeaks,balanceOptions} from './peak-search.mjs';

const id=z.string().trim().min(1).max(100);
export const mechanismInput=z.strictObject({
  kind:z.literal('SHAPE_SEARCH_V1'),series:id,epoch:id,
  peaks:peakBudget.optional(),
  probes:z.array(id).min(2).max(12),
  policy:z.enum(['FIXED','DESIGN','LEARNED','RECOVERY','BROAD','REVISE','PAIR'])
});
export const lessonsInput=z.array(z.strictObject({
  source:id,exhausted:z.boolean(),origin:z.string().regex(/^[a-f0-9]{64}$/),
  peak:peakLesson.optional(),
  checks:z.array(z.strictObject({probe:id,miss:z.boolean(),refuted:z.array(id),tested:z.array(id)})).max(2)
})).max(6);
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const total=a=>a.reduce((t,v)=>t+v,0);
const dot=(x,y)=>total(x.map((v,i)=>v*y[i]));
const order=(a,b)=>a<b?-1:a>b?1:0;
const canonical=h=>h.mechanism??'registered-and-symbolic';
const unique=values=>[...new Set(values)].sort();
const ok='MATCHES_REGISTERED_METADATA';

export function validateMechanism(spec,all){
  const {kind,fitIds,mechanism,diagnostics,discrimination,transfer}=spec.scaling.induction;
  const cfg=mechanism.peaks;
  if(cfg?.revision&&(cfg.reuse!=='SURVIVORS'||cfg.profiles!==6||cfg.slots!==3||cfg.design!=='BALANCED'))
    throw Error('Response revision requires six specimens, three slots and balanced survivor reuse');
  if(cfg?.reuse&&(cfg.kernels!=='MIXED'||cfg.mode!=='SIGNAL'))
    throw Error('Template reuse requires mixed signal allocation');
  if(cfg&&(mechanism.policy!=='PAIR'||cfg.slots>cfg.profiles||
    cfg.mode==='ALWAYS'&&cfg.slots!==cfg.profiles))
    throw Error('Peak extensions require a bounded PAIR series');
  const used=[...fitIds,...mechanism.probes];
  if(kind!=='SEGMENTED_RESPONSE_V3'||diagnostics||discrimination||transfer||
     fitIds.length<6||(['REVISE','PAIR'].includes(mechanism.policy)&&fitIds.length!==8)||
     used.length>=all.length||new Set(used).size!==used.length||
     used.some(k=>!all.includes(k))||spec.maximumAttempts!==fitIds.length+2)
    throw Error('Shape search needs 6 to 8 fixed readings, two reserved checks and disjoint targets');
  const price=k=>spec.observations.find(o=>o.id===k)?.cost??Infinity;
  const costs=mechanism.probes.map(price).sort((a,b)=>a-b);
  if(total(fitIds.map(price))+costs[0]+costs[1]>spec.maximumCost||
    costs.some(c=>!Number.isFinite(1e7/c)))
    throw Error('Insufficient or invalid shape-search budget');
}

// A small variable-projection solver. Orthogonalize the linear terms,
// rejecting singular columns and unstable coefficients. Search parameters
// are profiled in response units normalized by the measurement tolerances.
function project(columns,y){
  const q=[],r=[];
  for(const c of columns){
    const v=[...c],row=[];
    for(const b of q){
      const a=dot(v,b);
      row.push(a);
      for(let i=0;i<v.length;i++)v[i]-=a*b[i];
    }
    const norm=Math.sqrt(dot(v,v));
    if(!(norm>1e-7*Math.max(1,Math.sqrt(dot(c,c)))))return null;
    q.push(v.map(x=>x/norm));
    r.push([...row,norm]);
  }
  const beta=q.map(c=>dot(c,y));
  for(let j=beta.length-1;j>=0;j--){
    for(let k=j+1;k<beta.length;k++)beta[j]-=r[k][j]*beta[k];
    beta[j]/=r[j][j];
  }
  return beta.every(x=>Number.isFinite(x)&&Math.abs(x)<1e4)?beta:null;
}

const gaussian=t=>Math.exp(-.5*t*t);
const lorentz=t=>1/(1+t*t);
const forms={
  swept:([w,k],x)=>[x,Math.sin(w*x+k*x*x),Math.cos(w*x+k*x*x)-1],
  blend:([w,k],x)=>[x,Math.atan(k*x),Math.sin(w*x)],
  periodic:([w],x)=>[x,Math.sin(w*x),Math.cos(w*x)-1],
  damped:([w,d],x)=>[x,Math.exp(-d*x)*Math.sin(w*x),Math.exp(-d*x)*Math.cos(w*x)-1],
  pulse:([c,s],x)=>[x,gaussian((x-c)/s)-gaussian(-c/s)],
  resonance:([c,s],x)=>[x,lorentz((x-c)/s)-lorentz(-c/s)],
  transition:([c,s],x)=>[x,Math.tanh((x-c)/s)-Math.tanh(-c/s)],
  discontinuity:([c],x)=>[x,Number(x>c)-Number(0>c)],
  slopeChange:([c],x)=>[x,Math.max(0,x-c)-Math.max(0,-c)],
  saturation:([k],x)=>[x/(1+k*x*x),x*x/(1+k*x*x)],
  cubic:(_,x)=>[x,x*x,x*x*x]
};
const formula={
  swept:'a*u + b*sin(w*u+k*u^2) + c*(cos(w*u+k*u^2)-1)',
  blend:'a*u + b*atan(k*u) + c*sin(w*u)',
  periodic:'a*u + b*sin(w*u) + c*(cos(w*u)-1)',
  damped:'a*u + b*exp(-d*u)*sin(w*u) + c*(exp(-d*u)*cos(w*u)-1)',
  pulse:'a*u + b*(G((u-c)/s)-G(-c/s)), G(t)=exp(-t^2/2)',
  resonance:'a*u + b*(L((u-c)/s)-L(-c/s)), L(t)=1/(1+t^2)',
  transition:'a*u + b*(tanh((u-c)/s)-tanh(-c/s))',
  discontinuity:'a*u + b*(I(u>c)-I(0>c))',
  slopeChange:'a*u + b*(max(0,u-c)-max(0,-c))',
  saturation:'(a*u+b*u^2)/(1+k*u^2)',
  cubic:'a*u + b*u^2 + c*u^3'
};
const parameters={swept:['w','k'],blend:['w','k'],periodic:['w'],damped:['w','d'],saturation:['k'],cubic:[],
  discontinuity:['c'],slopeChange:['c']};
// Generate additive rivals from a closed vocabulary. No string evaluation.
// Each ordered parameter multiplies a separate component. A repeated
// primitive with exchanged parameters is the same model.
const atoms={
  sine:{expr:'sin(P*u)',term:(v,x)=>Math.sin(v*x)},
  cosine:{expr:'(cos(P*u)-1)',term:(v,x)=>Math.cos(v*x)-1},
  clip:{expr:'tanh(P*u)',term:(v,x)=>Math.tanh(v*x)},
  hinge:{expr:'(max(0,u-P)-max(0,-P))',term:(v,x)=>Math.max(0,x-v)-Math.max(0,-v)}
};
const pairs=[];
for(const [i,left] of Object.keys(atoms).entries())for(const right of Object.keys(atoms).slice(i)){
  const name=left+'-'+right,a=atoms[left],b=atoms[right];
  forms[name]=([p,q],x)=>[x,a.term(p,x),b.term(q,x)];
  formula[name]='a*u + b*'+a.expr.replaceAll('P','p')+' + c*'+b.expr.replaceAll('P','q');
  parameters[name]=['p','q'];
  pairs.push({name,left,right});
}
forms.edges=([p,q],x)=>[x,Number(x>p)-Number(0>p),Number(x>q)-Number(0>q)];
formula.edges='a*u + b*(I(u>p)-I(0>p)) + c*(I(u>q)-I(0>q))';
parameters.edges=['p','q'];
forms.modulated=([w,k],x)=>[...forms.swept([w,k],x),x*Math.sin(w*x+k*x*x)];
formula.modulated='a*u + b*sin(w*u+k*u^2) + c*(cos(w*u+k*u^2)-1) + d*u*sin(w*u+k*u^2)';
parameters.modulated=['w','k'];
for(const [name,[first,second]] of Object.entries(kernels)){
  forms[name]=([c,w,d,s],x)=>[x,component(first,c,w,x),component(second,d,s,x)];
  formula[name]='a*u + b*(K((u-c1)/w1)-K(-c1/w1)) + c*(K((u-c2)/w2)-K(-c2/w2)), K(t)='+
    (name==='doubleGaussian'?'exp(-t^2/2)':'1/(1+t^2)');
  if(first!==second){
    const eq=f=>f===profiles.doubleGaussian?'exp(-t^2/2)':'1/(1+t^2)';
    formula[name]='a*u + b*(K((u-c1)/w1)-K(-c1/w1)) + c*(J((u-c2)/w2)-J(-c2/w2)), K(t)='+
      eq(first)+', J(t)='+eq(second);
  }
  parameters[name]=['c1','w1','c2','w2'];
}
const cache=new Map();

function fitShapes(xs,y,eps,recovery=false){
  const key=hash([xs,y,eps,recovery]);
  if(cache.has(key))return cache.get(key);
  const best=[],stats={attempts:0,singular:0,domains:0,unresolved:0};
  // A shape that is numerically indistinguishable from a straight line
  // on the construction data cannot establish a frequency or a jump.
  const linear=project([xs.map((x,i)=>x/eps[i])],y.map((v,i)=>v/eps[i]));
  if(linear&&xs.every((x,i)=>Math.abs(y[i]-x*linear[0])<=eps[i])){
    const result={stats:{...stats,unresolved:1},candidates:[]};
    if(cache.size>=64)cache.delete(cache.keys().next().value);
    cache.set(key,result);
    return result;
  }
  const sorted=[...xs,0].sort((a,b)=>a-b),lo=sorted[0],hi=sorted.at(-1),span=hi-lo;
  function trial(name,p){
    stats.attempts++;
    const rows=xs.map(x=>forms[name](p,x));
    const col=rows[0].map((_,j)=>rows.map((r,i)=>r[j]/eps[i]));
    const beta=project(col,y.map((v,i)=>v/eps[i]));
    if(!beta){stats.singular++;return null;}
    const errors=rows.map((r,i)=>Math.abs(dot(r,beta)-y[i])/eps[i]);
    const loss=dot(errors,errors);
    if(!Number.isFinite(loss)){stats.domains++;return null;}
    return {name,p,beta,loss,peak:Math.max(...errors)};
  }
  // Retain distinct local minima instead of declaring that a sampled
  // oscillation has a unique frequency. Use linear scales for centres
  // and log scales for widths.
  function search(name,limits,decode=t=>t){
    const points=[];
    function step(prefix){
      if(prefix.length===limits.length){
        const v=trial(name,decode(prefix));
        if(v)points.push({v,point:prefix});
        return;
      }
      const [a,b,n]=limits[prefix.length];
      for(let i=0;i<=n;i++)step([...prefix,a+(b-a)*i/n]);
    }
    step([]);
    // A narrow event can be centred directly on a measurement. Uniform
    // knots alone tend to miss its basin. Explore each observed location
    // over the full width range before retaining local minima.
    const localized=['pulse','resonance','transition'].includes(name);
    if(localized)for(const x of xs)step([x]);
    points.sort((a,b)=>a.v.loss-b.v.loss);
    const spacing=limits.map(([a,b,n])=>(b-a)/n),seeds=[];
    for(const p of points){
      if(seeds.some(s=>p.point.every((x,i)=>Math.abs(x-s.point[i])<1.9*spacing[i])))continue;
      seeds.push(p);
      if(seeds.length===(localized?10:4))break;
    }
    for(const seed of seeds){
      let {point,v}=seed;
      const delta=[...spacing];
      for(let n=0;n<32;n++){
        const prior=v;
        const offsets=limits.length===1?[[-1],[1]]:[[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[1,1],[-1,1],[1,-1]];
        const origin=point;
        for(const offsetsAt of offsets){
          const next=origin.map((x,i)=>x+offsetsAt[i]*delta[i]);
          if(next.some((x,i)=>x<limits[i][0]||x>limits[i][1]))continue;
          const fitted=trial(name,decode(next));
          if(fitted&&fitted.loss<v.loss){point=next;v=fitted;}
        }
        if(v===prior)for(let i=0;i<delta.length;i++)delta[i]/=2;
      }
      best.push(v);
    }
  }
  const freq=[.6*Math.PI/span,8*Math.PI/span,48];
  if(recovery==='pairs'){
    const axes={sine:[...freq.slice(0,2),24],cosine:[...freq.slice(0,2),24],
      clip:[.1/span,24/span,14],hinge:[lo,hi,16]};
    for(const {name,left,right} of pairs)
      search(name,[axes[left],axes[right]],v=>left===right&&v[0]>v[1]?[v[1],v[0]]:v);
    // A rectangular pulse has two different gaps. Preserve both ends
    // of each interval instead of reporting an exact change point.
    const gaps=sorted.slice(1).map((b,i)=>[.001,.999].map(t=>sorted[i]+t*(b-sorted[i])));
    for(let i=0;i<gaps.length;i++)for(let j=i+1;j<gaps.length;j++)
      for(const a of gaps[i])for(const b of gaps[j])best.push(trial('edges',[a,b]));
    search('modulated',[freq,[-12/span**2,12/span**2,18]],([f,k])=>[f-k*(hi+lo),k]);
  }else if(recovery){
    // Scan frequency at the midpoint of the observed window. Convert
    // back to the phase convention at the reference before projection.
    search('swept',[freq,[-12/span**2,12/span**2,18]],([f,k])=>[f-k*(hi+lo),k]);
    search('blend',[freq,[.1/span,24/span,20]]);
  }else{
    search('periodic',[freq]);
    search('damped',[freq,[0,2/span,5]]);
    for(const shape of ['pulse','resonance','transition'])
      search(shape,[[lo,hi,24],[Math.log(.025*span),Math.log(.65*span),8]],([c,s])=>[c,Math.exp(s)]);
    search('slopeChange',[[lo,hi,22]]);
    search('saturation',[[0,24/(span*span),20]]);
    best.push(trial('cubic',[]));
    // Locations inside a gap can be indistinguishable. Keep both edges
    // for prediction and never invent an exactly located transition.
    for(let j=1;j<sorted.length;j++){
      const a=sorted[j-1],b=sorted[j];
      for(const t of [.001,.999])best.push(trial('discontinuity',[a+t*(b-a)]));
    }
  }
  const result={stats,candidates:best.filter(v=>{
    if(!v||v.peak>1)return false;
    if(recovery==='pairs'){
      const components=v.name==='modulated'?[3]:[1,2];
      if(components.some(j=>!xs.some((x,i)=>Math.abs(forms[v.name](v.p,x)[j]*v.beta[j])>eps[i]))){
        stats.unresolved++;
        return false;
      }
    }
    const resolved=xs.some((x,i)=>{
      const u=forms[v.name](v.p,x);
      let change=dot(u,v.beta)-x*v.beta[0];
      if(v.name==='cubic')change=v.beta[2]*x**3;
      if(v.name==='swept')change=dot(u,v.beta)-dot(forms.periodic(v.p,x),v.beta);
      if(v.name==='blend')change=Math.min(Math.abs(u[1]*v.beta[1]),Math.abs(u[2]*v.beta[2]));
      if(v.name==='damped')change=dot(u,v.beta)-dot(forms.periodic(v.p,x),v.beta);
      if(v.name==='saturation')change=dot(u,v.beta)-dot(forms.saturation([0],x),v.beta);
      return Math.abs(change)>eps[i];
    });
    if(!resolved)stats.unresolved++;
    return resolved;
  }).sort((a,b)=>a.loss-b.loss)};
  if(cache.size>=64)cache.delete(cache.keys().next().value);
  cache.set(key,result);
  return result;
}

export function extendMechanisms(protocol,prefix,baseline){
  const {observations,scaling:s}=protocol.spec;
  const {fitIds,mechanism}=s.induction;
  const levels=s.levels,scale=s.reference.y;
  const x=k=>levels.find(l=>l.observationId===k).x/s.reference.x-1;
  const y=prefix.slice(0,fitIds.length).map(a=>a.receipt.result.value/scale-1);
  const eps=fitIds.map(k=>observations.find(o=>o.id===k).tolerance/scale);
  const {stats,candidates}=fitShapes(fitIds.map(x),y,eps);
  const families=baseline.families.slice();
  const byName=new Map();
  function retain(group){
    for(const {name,p,beta,loss} of group){
      const predictions=Object.fromEntries(levels.map(({observationId:id})=>{
        const value=scale*(1+dot(forms[name](p,x(id)),beta));
        return [id,Number.isFinite(value)&&value>0?value:null];
      }));
      if(observations.some(o=>!mechanism.probes.includes(o.id)&&
        (predictions[o.id]===null||fitIds.includes(o.id)&&
         Math.abs(predictions[o.id]-prefix[fitIds.indexOf(o.id)].receipt.result.value)>o.tolerance)))continue;
      const list=byName.get(name)??[];
      if(list.some(h=>observations.every(o=>{
        const a=predictions[o.id],b=h.predictions[o.id];
        return a===null||b===null?a===b:Math.abs(a-b)<=1e-5*o.tolerance;
      })))continue;
      const coords=parameters[name]??['c','s'];
      const h={id:'shape-'+name+'-'+list.length,mechanism:name,expression:formula[name],
        nonlinear:Object.fromEntries(coords.map((v,i)=>[v,p[i]])),coefficients:beta,loss,predictions};
      list.push(h);byName.set(name,list);families.push(h);
    }
  }
  retain(candidates);
  // A failed prior specimen can justify trying a wider grammar, but
  // only before the first challenge and only if no current law survives.
  const source=mechanism.policy==='RECOVERY'&&!families.length?
    protocol.lessons?.findLast(l=>l.exhausted)?.source:null;
  let recovery=null;
  // BROAD is a memory-free comparator with the same search bounds.
  if(source||(!families.length&&['BROAD','REVISE','PAIR'].includes(mechanism.policy))){
    const extra=fitShapes(fitIds.map(x),y,eps,true);
    recovery={source,...extra.stats};
    retain(extra.candidates);
  }
  // Compare unrestricted pairing to pairing prompted by an earlier
  // exhaustion. Include the entire broad roster, even the refuted kinds.
  // Neither path uses history to change which challenge wins a tie.
  const composition={};
  if(['REVISE','PAIR'].includes(mechanism.policy)){
    const kinds=new Set(families.map(canonical));
    const reason=protocol.lessons?.findLast(l=>l.exhausted&&(!families.length||
      l.checks.some(c=>c.refuted.some(t=>kinds.has(t)))));
    if(fitIds.length===8&&(reason||mechanism.policy==='PAIR')){
      const extra=fitShapes(fitIds.map(x),y,eps,'pairs');
      composition.pairing={source:reason?.source??null,before:families.length,...extra.stats};
      retain(extra.candidates);
    }
  }
  if(mechanism.peaks){
    const allocation=planPeaks(mechanism.peaks,fitIds.map(x),y,eps,families,protocol.lessons);
    composition.peak={allocation,stats:null};
    let reusable=protocol.lessons;
    if(mechanism.peaks.revision){
      const change=scheduleChange(mechanism.peaks.revision,allocation,fitIds.map(x),y,eps,protocol.lessons);
      composition.peak.change=change;
      reusable=protocol.lessons.filter(l=>change.eligible.includes(l.source));
    }
    if(allocation.used){
      const extra=fitPeaks(fitIds.map(x),y,eps,project,mechanism.peaks.kernels==='MIXED');
      composition.peak.stats=extra.stats;
      retain(extra.candidates);
    }else if(mechanism.peaks.reuse){
      const replay=revisit(mechanism.peaks,reusable,fitIds.map(x),y,eps,project);
      composition.peak.replay=replay.stats;
      retain(replay.candidates);
    }
  }
  return {...baseline,kind:mechanism.kind,controlCount:baseline.families.length,
    search:{...stats,recovery,...composition,retained:Object.fromEntries([...byName].map(([k,v])=>[k,v.length]))},
    ...(composition.pairing?{fourthCoefficient:'d is the fourth linear coefficient for modulated responses'}:{}),
    shapeConvention:'New expressions predict y/y0-1 using u=x/x0-1. Linear coefficients follow a,b,c. A compatible response shape is not causal identification.',
    families};
}

// Lessons are procedural evidence. Restrict transfer to the same registered
// instrument, epoch and coordinate grid. Stop at a context boundary (A-B-A).
const context=spec=>hash([spec.method,spec.conditions,spec.memoryBasis??[],spec.observations,
  spec.scaling.reference,spec.scaling.levels,spec.scaling.inputUnit,spec.scaling.inputMetric,
  spec.scaling.induction]);
export function mechanismLessons(spec,prior,events,at,preview){
  const config=spec.scaling?.induction?.mechanism;
  const budget=config?.peaks;
  if(!budget&&!['LEARNED','RECOVERY','REVISE'].includes(config?.policy))return undefined;
  // A peak budget cannot be renewed by changing configuration, opening a
  // concurrent registration, interleaving an epoch or reusing a specimen.
  const sameSeries=budget?prior.filter(p=>{
    const m=p.spec.scaling?.induction?.mechanism;
    return m?.series===config.series&&m.epoch===config.epoch;
  }):[];
  if(budget&&sameSeries.length>=budget.profiles)throw Error('Peak series profile limit');
  const cutoff=Math.min(Date.parse(at),Date.parse(spec.asOf));
  const seen=new Set();
  function overlap(row){
    const keys=row.partitions.development.flatMap(m=>['cluster:'+m.clusterId,m.sha256,...(m.ancestorSHA256s??[])]);
    const reused=keys.some(k=>seen.has(k));
    for(const k of keys)seen.add(k);
    return reused;
  }
  overlap(spec);
  const lessons=[];
  for(let i=prior.length-1;i>=0&&lessons.length<6;i--){
    const p=prior[i],s=p.spec;
    if(s.scaling?.induction?.mechanism?.series!==config.series)continue;
    if(context(s)!==context(spec)||overlap(s))break;
    const done=events.filter(e=>e.type==='EXECUTION_RECORDED'&&e.protocolId===p.id);
    const past=p.attempts.slice(0,done.length);
    if(Date.parse(p.registeredAt)>cutoff||past.some((a,j)=>a.conformance!==ok||
       Date.parse(a.at)>cutoff||a.id!==done[j].executionId))break;
    const n=s.scaling.induction.fitIds.length;
    if(past.length<n)break;
    const v=preview({...p,attempts:past,cost:total(past.map(a=>a.receipt.cost))});
    if(!v.frozen||v.observationId!==null||v.status==='BUDGET_OR_DOMAIN_STOP')break;
    const tests=past.slice(n).map((a,j)=>{
      const probe=a.receipt.observationId;
      const tol=s.observations.find(o=>o.id===probe).tolerance;
      const active=v.frozen.families.filter(h=>v.checks.slice(0,j).every(c=>!c.rejected.includes(h.id)));
      const tested=unique(active.map(canonical));
      const surviving=new Set(active.filter(h=>
        Math.abs(h.predictions[probe]-a.receipt.result.value)<=tol).map(canonical));
      return {probe,tested,refuted:tested.filter(t=>!surviving.has(t)),miss:!surviving.size};
    });
    const peak=v.frozen.search.peak;
    const detail={};
    if(budget){
      const {used,turns,empty,baseCount}=peak.allocation;
      const survivors=new Set(v.remaining);
      const any=rows=>rows.some(h=>survivors.has(h.id));
      const {shape}=peak.allocation;
      detail.peak={used,empty,turns,...(shape?{shape}:{}),baseSurvived:any(v.frozen.families.slice(0,baseCount)),
        peakSurvived:any(v.frozen.families.slice(baseCount))};
      if(budget.revision){
        if(!v.revision?.closed)throw Error('Unresolved revision history');
        detail.peak.revision={residual:peak.change.residual,state:v.revision.state,action:v.revision.action};
      }
      if(budget.reuse==='SURVIVORS'){
        const eligible=used&&tests.length===2?v.frozen.families.slice(baseCount)
          .filter(h=>survivors.has(h.id)).slice(0,6):[];
        detail.peak.templates=eligible.map(h=>{
          const {c1,w1,c2,w2}=h.nonlinear;
          return {name:h.mechanism,p:[c1,w1,c2,w2]};
        });
      }
    }
    lessons.unshift({source:p.id,...detail,exhausted:!v.remaining.length,origin:hash([p.sha256,past.map(a=>a.sha256)]),checks:tests});
  }
  if(budget&&lessons.length!==sameSeries.length)
    throw Error('Peak series requires complete compatible chronological history');
  return lessons;
}

function priorities(rows,live,targets,settings,used,lessons){
  const kinds=new Set(live.map(canonical));
  const patterns=[...new Map(live.map(h=>[JSON.stringify([...rows,...targets].map(o=>h.predictions[o.id])),h])).values()];
  const distance=(a,b)=>Math.abs(Math.log(a/b));
  const probes=rows.map(o=>({...o,x:settings.get(o.id),separated:0}));
  let conflicts=0;
  for(let j=0;j<patterns.length;j++)for(let k=0;k<j;k++){
    const a=patterns[j].predictions,b=patterns[k].predictions;
    if(!targets.some(t=>Math.abs(a[t.id]-b[t.id])>t.tolerance))continue;
    conflicts++;
    for(const o of probes){
      const delta=Math.abs(a[o.id]-b[o.id]);
      if(delta>2*o.tolerance+8*Number.EPSILON*Math.max(a[o.id],b[o.id]))o.separated++;
    }
  }
  return probes.map(o=>{
    const local=lessons.flatMap(l=>l.checks).filter(c=>c.probe===o.id);
    const relevant=local.filter(c=>c.tested.some(t=>kinds.has(t)));
    const missed=relevant.filter(c=>c.miss).length;
    const refuted=relevant.filter(c=>c.refuted.some(t=>kinds.has(t))).length;
    // A repeatedly refuted family is a reason to challenge it, never to
    // suppress its forecast. Keep bounded influence and shrink sparse counts.
    const risk=(missed+.5*refuted)/(relevant.length+2);
    const relevance=total(targets.map(t=>{
      const x=settings.get(t.id),nearest=Math.min(...used.map(u=>distance(x,u)));
      return Math.max(0,1-distance(x,o.x)/Math.max(1e-12,nearest));
    }))/targets.length;
    const novelty=Math.min(1,...used.map(u=>distance(u,o.x)));
    const score=((conflicts?o.separated/conflicts:0)+relevance+.25*novelty+risk)/o.cost;
    return {observationId:o.id,x:o.x,cost:o.cost,tolerance:o.tolerance,conflicts,separated:o.separated,
      relevance,novelty,historyCount:relevant.length,missed,refuted,risk,score};
  });
}

export function mechanismPreview(protocol,frozen){
  const {spec,attempts,cost,lessons=[]}=protocol;
  const {levels,reference,induction:{fitIds,mechanism}}=spec.scaling;
  const settings=new Map(levels.map(l=>[l.observationId,l.x]));
  const actual=attempts.slice(fitIds.length);
  const used=new Set(attempts.map(a=>a.receipt.observationId));
  const targets=spec.observations.filter(o=>!fitIds.includes(o.id)&&!mechanism.probes.includes(o.id));
  const checks=actual.map(a=>{
    const r=a.receipt,k=r.observationId,tol=spec.observations.find(o=>o.id===k).tolerance;
    const rejected=frozen.families.filter(h=>Math.abs(h.predictions[k]-r.result.value)>tol).map(h=>h.id);
    return {id:a.id,observationId:k,rejected};
  });
  const dead=new Set(checks.flatMap(c=>c.rejected));
  const live=frozen.families.filter(h=>!dead.has(h.id));
  const remaining=spec.observations.filter(o=>!used.has(o.id)&&mechanism.probes.includes(o.id)&&
    live.every(h=>Number.isFinite(h.predictions[o.id])));
  const eligible=!live.length||actual.length>=2?[]:remaining.filter(o=>
    cost+o.cost+(actual.length?0:Math.min(...remaining.filter(v=>v!==o).map(v=>v.cost)))<=spec.maximumCost);
  const points=[reference.x,...[...used].map(id=>settings.get(id))];
  const options=priorities(eligible,live,targets,settings,points,mechanism.policy==='REVISE'||mechanism.peaks?[]:lessons);
  if(mechanism.peaks?.design==='BALANCED')balanceOptions(options,live,targets);
  options.sort((a,b)=>mechanism.policy==='FIXED'?
    (actual.length?b.x-a.x:a.x-b.x):b.score-a.score||a.cost-b.cost||order(a.observationId,b.observationId));
  const forecastSHA256=hash(frozen),lessonSHA256=hash(lessons);
  const plan=options.length?{...options[0],policy:mechanism.policy,lessonSHA256,forecastSHA256,
    protocolSHA256:protocol.sha256,prefix:attempts.map(a=>a.sha256),spent:cost,
    falsifier:'Reject laws outside the registered tolerance. Do not refit.'}:null;
  const ranges=targets.map(t=>{
    const ys=live.map(h=>h.predictions[t.id]);
    const low=ys.length?Math.min(...ys):null,high=ys.length?Math.max(...ys):null;
    const reason=!ys.length?'NO_SURVIVORS':actual.length<2?'NEEDS_CHALLENGE':
      high-low>t.tolerance?'DISAGREEMENT':'CONDITIONAL_AGREEMENT';
    return {observationId:t.id,low,high,reason,tolerance:t.tolerance};
  });
  const status=!live.length?(checks.length?'ALL_REJECTED_BY_MEASUREMENT':'NO_COMPATIBLE_FIT'):
    actual.length<2?(plan?'NEEDS_CHALLENGE':'BUDGET_OR_DOMAIN_STOP'):
    ranges.some(r=>r.reason==='DISAGREEMENT')?'COMPETING_PREDICTIONS':'CONDITIONAL_AGREEMENT';
  const decision=reviseResponse(protocol,frozen,checks,live,status);
  const report={...decision,...responseAdvice(protocol,live,ranges,decision.revision)};
  return {...report,...responseConfidence(protocol,frozen,forecastSHA256,ranges,report),
    status,frozen,forecastSHA256,checks,remaining:live.map(h=>h.id),mechanisms:unique(live.map(canonical)),
    fittedOnIds:[reference.memberId,...fitIds],observationId:plan?.observationId??null,options,
    plan,experimentSHA256:plan?hash(plan):null,lessonSHA256,lessons:structuredClone(lessons),
    ranges,spent:cost,scientificStatus:'UNVERIFIED',
    scope:'Mechanism classes describe compatible shapes, not identified causes. Two new checks do not exclude omitted laws.'};
}

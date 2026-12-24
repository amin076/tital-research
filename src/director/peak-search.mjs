// Joint search for two localized components on an irregular positive-ratio
// curve. Only construction inputs are accepted. No probe or target values.
import {z} from 'zod';
import {changeLesson,changePolicy} from './response-change.mjs';

export const peakBudget=z.strictObject({
  revision:changePolicy.optional(),
  mode:z.enum(['ALWAYS','EMPTY','SIGNAL','HISTORY','MATCHED']),
  kernels:z.literal('MIXED').optional(),
  reuse:z.enum(['GRID','SURVIVORS']).optional(),
  profiles:z.int().min(1).max(6),slots:z.int().min(1).max(6),
  design:z.enum(['STANDARD','BALANCED'])
});
export const peakLesson=z.strictObject({
  revision:changeLesson.optional(),
  used:z.boolean(),empty:z.boolean(),turns:z.int().min(0).max(7),
  templates:z.array(z.strictObject({
    name:z.enum(['doubleGaussian','doubleLorentz','gaussianLorentz','lorentzGaussian']),
    p:z.tuple([z.number(),z.number().positive(),z.number(),z.number().positive()])
  })).max(6).optional(),
  shape:z.array(z.number().min(-1).max(1)).length(9).optional(),
  baseSurvived:z.boolean(),peakSurvived:z.boolean()
});
export const profiles={
  doubleGaussian:t=>Math.exp(-.5*t*t),
  doubleLorentz:t=>1/(1+t*t)
};
const {doubleGaussian:g,doubleLorentz:l}=profiles;
export const kernels={doubleGaussian:[g,g],doubleLorentz:[l,l],gaussianLorentz:[g,l],lorentzGaussian:[l,g]};

export function component(kernel,c,w,x){
  return kernel((x-c)/w)-kernel(-c/w);
}
const sum=a=>a.reduce((v,x)=>v+x,0);
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
const order=(a,b)=>a.loss-b.loss;
const distance=(a,b)=>Math.max(...a.map((x,i)=>Math.abs(x-b[i])));
const memo=new Map();
const LIMIT=32000;

// Project out the slope and two amplitudes at each nonlinear setting.
// Refine centres and log widths with a bounded Nelder-Mead simplex.
export function fitPeaks(xs,y,eps,project,mixed=false){
  const key=JSON.stringify([xs,y,eps,mixed]);
  if(memo.has(key))return structuredClone(memo.get(key));
  const lo=Math.min(0,...xs),span=Math.max(0,...xs)-lo;
  const norm=xs.map(x=>(x-lo)/span);
  const stats={attempts:0,limit:LIMIT,singular:0,unstable:0,unresolved:0};
  const col=xs.map((x,i)=>x/eps[i]),rhs=y.map((v,i)=>v/eps[i]);
  const amplitude=Math.max(...y.map(Math.abs),...eps);
  const candidates=[];
  for(const [name,[first,second]] of Object.entries(kernels)){
    if(!mixed&&first!==second)continue;
    const width=z=>span*.042*Math.exp(z*Math.log(8));
    const bad={loss:Infinity};
    function trial(u){
      if(stats.attempts>=LIMIT||u[1]-u[0]<.046)return bad;
      stats.attempts++;
      const p=[lo+u[0]*span,width(u[2]),lo+u[1]*span,width(u[3]??u[2])];
      const [c,w,d,s]=p;
      const a=xs.map((x,i)=>component(first,c,w,x)/eps[i]);
      const b=xs.map((x,i)=>component(second,d,s,x)/eps[i]);
      const beta=project([col,a,b],rhs);
      if(!beta){stats.singular++;return bad;}
      if(Math.max(Math.abs(beta[1]),Math.abs(beta[2]))>4*amplitude){
        stats.unstable++;return bad;
      }
      const errors=rhs.map((v,i)=>Math.abs(col[i]*beta[0]+a[i]*beta[1]+b[i]*beta[2]-v));
      const loss=sum(errors.map(x=>x*x));
      if(!Number.isFinite(loss))return bad;
      return {u,name,p,beta,loss,peak:Math.max(...errors)};
    }
    function refine(seed){
      const n=seed.u.length;
      const simplex=[seed,...seed.u.map((v,i)=>{
        const u=[...seed.u];
        const step=i<2 ? .028 : .068;
        u[i]+=v+step>1?-step:step;
        const r=trial(u);
        return {...r,u};
      })];
      for(let iter=0;iter<100&&stats.attempts<LIMIT;iter++){
        simplex.sort(order);
        const best=simplex[0],worst=simplex[n];
        if(best.loss<1e-12||simplex.every(v=>distance(best.u,v.u)<1e-6))break;
        const centre=best.u.map((_,i)=>sum(simplex.slice(0,n).map(v=>v.u[i]))/n);
        const move=t=>trial(centre.map((x,i)=>clamp(x+t*(x-worst.u[i]),0,1)));
        const reflected=move(1);
        if(reflected.loss<best.loss){
          const expanded=move(2);
          simplex[n]=expanded.loss<reflected.loss?expanded:reflected;
        }else if(reflected.loss<simplex[n-1].loss)simplex[n]=reflected;
        else{
          const contracted=move(reflected.loss<worst.loss ? .5 : -.5);
          if(contracted.loss<Math.min(worst.loss,reflected.loss))simplex[n]=contracted;
          else for(let k=1;k<=n;k++){
            const u=best.u.map((x,i)=>(x+simplex[k].u[i])/2);
            simplex[k]={...trial(u),u};
          }
        }
      }
      return simplex.sort(order)[0];
    }
    const centres=[...new Set([...norm,...Array.from({length:15},(_,i)=>i/14)])].sort((a,b)=>a-b);
    const coarse=[];
    for(const c of centres)for(const d of centres)if(d-c>=.046){
      for(const w of [.12,.35,.58,.81])for(const s of [.12,.35,.58,.81]){
        const row=trial([c,d,w,s]);
        if(row!==bad)coarse.push(row);
      }
    }
    coarse.sort(order);
    // Fit parsimonious shared widths as well as unequal widths. Keep
    // alternative basins, including opposite signs and asymmetric peaks.
    const accepted=[];
    for(const shared of [true,false]){
      const seeds=[];
      for(const item of coarse){
        if(shared&&item.u[2]!==item.u[3])continue;
        const seed=shared?{...item,u:item.u.slice(0,3)}:item;
        if(seeds.some(v=>distance(v.u,seed.u)<.105))continue;
        seeds.push(seed);
        if(seeds.length===(shared?6:14))break;
      }
      for(const seed of seeds){
        const v=refine(seed);
        if(!(v.peak<=1))continue;
        const [c,w,d,s]=v.p;
        if([[c,w,v.beta[1],first],[d,s,v.beta[2],second]].some(([m,t,h,kernel])=>
          !xs.some((x,i)=>Math.abs(h*component(kernel,m,t,x))>eps[i]))){
          stats.unresolved++;continue;
        }
        const u=[v.u[0],v.u[1],v.u[2],v.u[3]??v.u[2]];
        if(accepted.some(j=>distance(j,u)<.006))continue;
        accepted.push(u);
        candidates.push({name,p:v.p,beta:v.beta,loss:v.loss});
      }
    }
  }
  const result={stats,candidates:candidates.sort(order)};
  if(memo.size>=32)memo.delete(memo.keys().next().value);
  memo.set(key,structuredClone(result));
  return result;
}

// All budgets are precommitted per topic, series and epoch. Do not use
// outcome labels. Every attempted search costs one slot, even if empty.
export function planPeaks(config,xs,y,eps,base,lessons){
  const past=lessons.map(l=>l.peak);
  const spent=past.filter(v=>v.used).length;
  const left=config.slots-spent;
  const remaining=config.profiles-past.length;
  if(!past.every(Boolean)||left<0||remaining<1)throw Error('Invalid peak search ledger');
  const data=xs.map((x,i)=>({x,y:y[i],e:eps[i]}));
  data.push({x:0,y:0,e:0});
  data.sort((a,b)=>a.x-b.x);
  const slope=(data.at(-1).y-data[0].y)/(data.at(-1).x-data[0].x);
  const signs=[];
  for(let j=1;j<data.length;j++){
    const a=data[j-1],b=data[j],delta=b.y-a.y-slope*(b.x-a.x);
    if(Math.abs(delta)>a.e+b.e)signs.push(Math.sign(delta));
  }
  const turns=signs.slice(1).filter((v,j)=>v!==signs[j]).length;
  const empty=base.length===0;
  const localized=base.some(v=>['pulse','resonance'].includes(v.mechanism));
  const signal=(empty ? .52 : localized ? .31 : .06)+.105*Math.min(3,turns);
  const relevant=past.filter(v=>v.empty===empty&&Math.abs(v.turns-turns)<=1);
  const rescues=relevant.filter(v=>v.peakSurvived&&!v.baseSurvived).length;
  const wasted=relevant.filter(v=>v.used&&!v.peakSurvived).length;
  const surprises=relevant.filter(v=>!v.used&&!v.empty&&!v.baseSurvived).length;
  let update=config.mode==='HISTORY'?
    (.55*rescues-.43*wasted+.65*surprises)/(2+relevant.length):0;
  const matched={};
  if(config.mode==='MATCHED'){
    // Compare the direction of departures from the endpoint chord.
    // Reflection changes the signs of both amplitudes, not the search.
    const residual=data.map(v=>v.y-data[0].y-(v.x-data[0].x)*slope);
    const length=Math.hypot(...residual);
    matched.shape=residual.map(v=>length>Math.max(...eps)?clamp(v/length,-1,1):0);
    let weight=0,utility=0;
    matched.matches=[];
    for(const [j,h] of past.entries()){
      const similarity=Math.abs(sum(h.shape.map((x,k)=>x*matched.shape[k])));
      const w=clamp((similarity-.68)/.32,0,1)**2;
      if(!w||h.empty!==empty)continue;
      // No observation of success or failure was possible after
      // skipping a search with an empty initial roster.
      if(!h.used&&(h.empty||h.baseSurvived))continue;
      weight+=w;
      const reward=!h.used ? .65 : !h.peakSurvived ? -.43 : h.baseSurvived ? 0 : .55;
      utility+=w*reward;
      matched.matches.push({source:lessons[j].source,weight:w,reward});
    }
    update=utility/(2+weight);
  }
  const threshold=.82-.52*left/remaining;
  const selected=config.mode==='ALWAYS'||(config.mode==='EMPTY'?empty:
    signal+update>=threshold||left>=remaining);
  const used=left>0&&selected;
  return {...matched,index:past.length,spent,left,remaining,signal,update,threshold,turns,
    relevant:relevant.length,rescues,wasted,surprises,empty,used,baseCount:base.length};
}

// A measurement is useful when even its least favourable consistent
// outcome can remove alternatives. Endpoints are closed under tolerance.
export function balanceOptions(options,live,targets){
  const ids=[...options.map(o=>o.observationId),...targets.map(t=>t.id)];
  const distinct=[...new Map(live.map(h=>[JSON.stringify(ids.map(id=>h.predictions[id])),h])).values()];
  for(const o of options){
    const sorted=distinct.map(h=>h.predictions[o.observationId]).sort((a,b)=>a-b);
    let max=0,start=0;
    for(let i=0;i<sorted.length;i++){
      while(sorted[i]-sorted[start]>2*o.tolerance+8*Number.EPSILON*Math.max(sorted[i],sorted[start]))start++;
      max=Math.max(max,i-start+1);
    }
    o.worstSurvivors=max;
    o.patterns=sorted.length;
    o.guaranteedFraction=1-max/sorted.length;
    if(o.conflicts)o.score+=o.guaranteedFraction/o.cost;
  }
}

// When a full search is skipped, spend exactly twelve cheap projections.
// Only geometry from a full search that survived both checks transfers.
// Never copy amplitudes, raw observations, target values or a prior verdict.
export function revisit(config,lessons,xs,y,eps,project){
  const templates=[];
  if(config.reuse==='SURVIVORS'){
    for(const {source,peak} of [...lessons].reverse()){
      if(!peak.used)continue;
      for(const {name,p} of peak.templates){
        if(templates.some(t=>t.name===name&&distance(t.p,p)<1e-5))continue;
        templates.push({source,name,p});
        if(templates.length===12)break;
      }
      if(templates.length===12)break;
    }
  }
  const lo=Math.min(0,...xs),span=Math.max(0,...xs)-lo;
  const [left,right]=[.35,.65].map(t=>lo+t*span);
  for(const width of [.1,.19,.06])for(const name of Object.keys(kernels)){
    if(templates.length<12)templates.push({source:null,name,p:[left,width*span,right,width*span]});
  }
  const candidates=[];
  const stats={attempts:12,borrowed:templates.filter(t=>t.source).length,accepted:0,templates};
  const col=xs.map((x,i)=>x/eps[i]),rhs=y.map((v,i)=>v/eps[i]);
  const limit=4*Math.max(...y.map(Math.abs),...eps);
  for(const {name,p} of templates){
    const [a,b]=kernels[name],[c,w,d,s]=p;
    const q=xs.map((x,i)=>component(a,c,w,x)/eps[i]);
    const r=xs.map((x,i)=>component(b,d,s,x)/eps[i]);
    const beta=project([col,q,r],rhs);
    if(!beta||Math.abs(beta[1])>limit||Math.abs(beta[2])>limit||
       !q.some(x=>Math.abs(beta[1]*x)>1)||!r.some(x=>Math.abs(beta[2]*x)>1))continue;
    const errors=rhs.map((v,i)=>col[i]*beta[0]+q[i]*beta[1]+r[i]*beta[2]-v);
    if(errors.every(v=>Math.abs(v)<=1))candidates.push({name,p,beta,loss:sum(errors.map(v=>v*v))});
  }
  stats.accepted=candidates.length;
  return {stats,candidates};
}

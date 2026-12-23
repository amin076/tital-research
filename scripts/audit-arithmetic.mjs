// Development audit for reported quantities. Supply the displayed decimals
// as strings: 7.0 and 7.00 imply different rounding intervals.
// Unknown weights constrain a mean to the hull, never to the midpoint.
const identity=x=>typeof x==='string'&&x.trim()===x&&x.length>0&&x.length<=256;
function interval(s) {
  if(typeof s!=='string'||!/^[-+]?\d{1,10}(?:\.\d{1,9})?$/.test(s))throw Error('invalid decimal');
  const x=Number(s), radius=.5*10**-(s.split('.')[1]?.length??0);
  if(x-radius===x||x+radius===x)throw Error('display precision exceeds numeric range');
  return [x-radius,x+radius];
}
export function auditArithmetic({source,location,kind,reported,inputs,weights,complete}) {
  if(!identity(source)||!identity(location)||!['weightedMean','meanBounds','difference','relativePercent'].includes(kind))
    throw Error('invalid source, location or quantity');
  const result={source,location,kind,reported,scientificStatus:'UNVERIFIED'};
  const [lower,upper]=interval(reported);
  if(!Array.isArray(inputs)||inputs.length>10000)throw Error('invalid inputs');
  if(complete!==true||!inputs.length||inputs.includes(null))return {...result,status:'MISSING_COMPONENTS'};
  const ranges=inputs.map(interval);
  let low,high;
  if(kind!=='weightedMean'&&weights!==undefined)throw Error('unexpected weights');
  if(kind==='weightedMean'){
    if(!Array.isArray(weights)||weights.length!==inputs.length||
      !weights.every(w=>Number.isSafeInteger(w)&&w>=0))throw Error('invalid weights');
    const total=weights.reduce((a,b)=>a+b,0);
    if(!Number.isSafeInteger(total)||!total)throw Error('invalid total');
    [low,high]=[0,1].map(k=>ranges.reduce((s,r,i)=>s+r[k]*(weights[i]/total),0));
  } else if(kind==='meanBounds'){
    low=Math.min(...ranges.map(r=>r[0]));high=Math.max(...ranges.map(r=>r[1]));
  } else {
    if(inputs.length!==2)throw Error('expected baseline and result');
    const [[a,b],[c,d]]=ranges;
    if(kind==='difference'){low=c-b;high=d-a;}
    else {
      if(a<=0)return {...result,status:'UNSTABLE_BASELINE'};
      const corners=[c/a,c/b,d/a,d/b];
      low=100*(Math.min(...corners)-1);high=100*(Math.max(...corners)-1);
    }
  }
  // Numerical guard for floating-point summation and cancellation at the
  // endpoints. Touching rounding intervals are never marked inconsistent.
  const scale=Math.max(100,...inputs.map(x=>Math.abs(Number(x))),Math.abs(low),Math.abs(high));
  const slack=Number.EPSILON*scale*(8+inputs.length);
  return {...result,possible:[low,high],status:upper<low-slack||lower>high+slack?
    'RECONCILE':'NOT_RULED_OUT'};
}

function countRange(total,s){
  if(typeof s!=='string'||!/^\d{1,3}(?:\.\d{1,9})?$/.test(s))throw Error('invalid percent');
  const scale=10n**BigInt(s.split('.')[1]?.length??0),v=BigInt(s.replace('.',''));
  if(v>100n*scale)throw Error('invalid percent');
  const n=BigInt(total),d=200n*scale;
  const low=v===0n?0n:((2n*v-1n)*n+d-1n)/d;
  const high=v===100n*scale?n:((2n*v+1n)*n)/d;
  return [Number(low),Number(high)];
}

// Conditional on a single unweighted binary rate. Never apply the
// integrality constraint to a mean of rates with different denominators.
export function auditRate({source,location,total,percent,aggregation}){
  if(!identity(source)||!identity(location)||!Number.isSafeInteger(total)||total<1||
     !['binary','unspecified','average'].includes(aggregation))throw Error('invalid rate provenance');
  const [low,high]=countRange(total,percent);
  const conditionalCounts=low>high?null:[low,high];
  const status=aggregation==='average'?'NOT_APPLICABLE':aggregation==='unspecified'?
    'NEED_AGGREGATION':conditionalCounts?'NOT_RULED_OUT':'RECONCILE';
  return {source,location,total,percent,aggregation,conditionalCounts,status,scientificStatus:'UNVERIFIED'};
}

// Are two rounded accuracies and the directional disagreement counts
// possible on the same binary decision set? Integer arithmetic includes
// exact half-way ties on either side of a printed percentage.
export function auditPairedCounts({source,location,total,baseline,candidate,gained,lost}){
  if(!identity(source)||!identity(location)||![total,gained,lost].every(Number.isSafeInteger)||
     total<1||gained<0||lost<0||gained>total-lost)throw Error('invalid paired counts');
  const before=countRange(total,baseline),after=countRange(total,candidate);
  // Common successes plus losses recover the baseline. Add gains instead
  // to obtain candidate successes. The remaining rows must be failures.
  const lo=Math.max(0,before[0]-lost,after[0]-gained);
  const hi=Math.min(total-gained-lost,before[1]-lost,after[1]-gained);
  return {source,location,total,baseline,candidate,gained,lost,before,after,net:gained-lost,
    commonSuccesses:lo>hi?null:[lo,hi],status:lo>hi?'RECONCILE':'NOT_RULED_OUT',
    scientificStatus:'UNVERIFIED'};
}

// Conditional exact sign test for binary paired outcomes, ties removed.
// Given positive net d, discordance can be d, d+2, ... . The binomial
// tail cannot shrink on adding one gain and one loss at fixed d. Its
// change is (P(X=k-1) - P(X=k))/4, where k is the previous win count.
// Evaluate only both feasible endpoints unless actual wins are supplied.
// Compare the fractions as integers. Never infer independence or approval.
export function auditPairedSign({source,location,total,baseline,candidate,gained,lost,
                                sides,lessThan}){
  if(!identity(source)||!identity(location)||![total,baseline,candidate].every(Number.isSafeInteger)||
     total<1||total>10000||Math.min(baseline,candidate)<0||Math.max(baseline,candidate)>total||
     ![1,2].includes(sides)||typeof lessThan!=='string'||!/^0\.\d{1,12}$/.test(lessThan)||
     !Number(lessThan))throw Error('invalid paired sign inputs');
  const delta=candidate-baseline, paired=gained!==undefined||lost!==undefined;
  if(paired&&(![gained,lost].every(Number.isSafeInteger)||gained<0||lost<0||
    lost>baseline||gained>total-baseline||gained-lost!==delta))throw Error('inconsistent paired outcomes');
  const direction=sides===1?'candidate higher':'different', net=Math.abs(delta);
  const result={source,location,total,baseline,candidate,sides,direction,lessThan,
    scientificStatus:'UNVERIFIED',pairing:paired?'observed':'bounded'};
  const denominator=10n**BigInt(lessThan.length-2),numerator=BigInt(lessThan.slice(2));
  function point(n){
    const m=(n-net)/2,den=1n<<BigInt(n);
    let mass=1n,tail=1n;
    for(let i=1;i<=m;i++){
      mass=(mass*BigInt(n+1-i))/BigInt(i);
      tail+=mass;
    }
    // If the candidate lost, include the observed value in the upper tail.
    const doubled=2n*tail;
    const num=sides===2?(doubled>den?den:doubled):delta<0?den-tail+mass:tail;
    return {discordant:n,fraction:num+'/'+den,below:num*denominator<numerator*den};
  }
  const min=paired?gained+lost:net,max=paired?min:Math.min(baseline+candidate,2*total-baseline-candidate);
  // A tie in the margins can mean zero to many balanced discordances.
  const a=point(min),b=point(max);
  const [lower,upper]=sides===1&&delta<=0?[b,a]:[a,b];
  return {...result,lower,upper,status:!lower.below?'RECONCILE':!upper.below?'NEED_PAIRS':'NOT_RULED_OUT'};
}

// Displayed percentages, nearest rounding. Pooled counts imply H(P,R).
// For identical class/fold weights but separate averaging, concavity
// gives mean(H) <= H(mean P, mean R). H >= P+R-100 pointwise.
// These necessary bounds cannot reconstruct a confusion matrix.
export function auditF1({source,location,precision,recall,f1,aggregation}){
  if(!identity(source)||!identity(location)||
    !['pooled','sameWeights','unspecified'].includes(aggregation))
    throw Error('invalid metric provenance');
  const result={source,location,precision,recall,f1,aggregation,scientificStatus:'UNVERIFIED'};
  function percent(s){
    const [a,b]=interval(s);
    if(Number(s)<0||Number(s)>100)throw Error('invalid percent');
    return [Math.max(0,a),Math.min(100,b)];
  }
  const ranges=[precision,recall,f1].map(x=>x===null?null:percent(x));
  if(ranges.includes(null))return {...result,status:'MISSING_COMPONENTS'};
  const [[p,P],[r,R],[a,b]]=ranges;
  function h(x,y){return x+y===0?0:2*x*y/(x+y)}
  const top=h(P,R);
  function check(low){
    const slack=Number.EPSILON*100*16;
    return {possible:[low,top],status:b<low-slack||a>top+slack?'RECONCILE':'NOT_RULED_OUT'};
  }
  const pooled=check(h(p,r)),sameWeights=check(Math.max(0,p+r-100));
  const status=aggregation==='unspecified'?'NEED_AGGREGATION':
    aggregation==='pooled'?pooled.status:sameWeights.status;
  return {...result,pooled,sameWeights,status};
}

// Sharp bounds for an intersection of binary outcomes. For nested filters
// where each denominator is already conditional these constraints do not apply.
export function jointBounds({source,location,total,stages,reported=null}){
  if(!identity(source)||!identity(location)||!Number.isSafeInteger(total)||total<1||
     !Array.isArray(stages)||!stages.length||stages.length>10000||
     (reported!==null&&(!Number.isSafeInteger(reported)||reported<0||reported>total)))
    throw Error('invalid joint audit');
  const ids=new Set(),cohorts=new Set();
  let low=total,high=total;
  for(const {name,cohort,passed,assessed} of stages){
    if(!identity(name)||ids.has(name)||!(cohort===null||identity(cohort))||
       ![passed,assessed].every(Number.isSafeInteger)||passed<0||passed>assessed||assessed>total)
      throw Error('invalid stage counts');
    ids.add(name);cohorts.add(cohort);
    // Worst case all failures (including missing) cover different subjects.
    // Best case all known failure sets nest and every missing value passes.
    low=Math.max(0,low-(total-passed));
    high=Math.min(high,total-(assessed-passed));
  }
  const matched=cohorts.size===1&&!cohorts.has(null);
  return {source,location,total,stages,reported,possible:matched?[low,high]:null,
    status:!matched?'NEED_COMMON_COHORT':reported===null?'BOUNDED':
      reported<low||reported>high?'RECONCILE':'NOT_RULED_OUT',scientificStatus:'UNVERIFIED'};
}

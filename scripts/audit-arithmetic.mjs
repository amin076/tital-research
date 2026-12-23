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

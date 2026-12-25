// Development diagnostic conditional on a separately supplied absolute
// noise bound. Fixed positive reference. The declared comparison tolerance
// is not an instrument error bound. No fitting or forecast updates.
const transforms=[
  ['linear-response',r=>r-1,v=>v-1],
  ['log-response',Math.log,v=>v-1],
  ['reciprocal-response',r=>1/r-1,v=>v-1],
  ['power-response',Math.log,Math.log]
];

export function checkShapes({reference,measurements,bound,registered}){
  const result={scientificStatus:'UNVERIFIED',bound,
    scope:'Conditional on the fixed reference and absolute error bound. One coefficient must satisfy every measured point. A survivor is not evidence of uniqueness outside these families.'};
  const positive=x=>Number.isFinite(x)&&x>0;
  if(!positive(reference?.x)||!positive(reference.y)||!Array.isArray(measurements)||
    !measurements.length||measurements.length>20||!Array.isArray(registered)||registered.length>20||
    !measurements.every(m=>positive(m?.x)&&positive(m.value)))throw Error('invalid measured series');
  if(bound===undefined)return {...result,status:'NO_ERROR_BOUND'};
  if(!Number.isFinite(bound)||bound<0)throw Error('invalid absolute bound');
  if(measurements.some(({x,value})=>value<=bound||Math.abs(x/reference.x-1)<1e-6))
    return {...result,status:'OUTSIDE_DOMAIN'};
  const possible=[],rejected=[],windows=[];
  const ids=new Set(transforms.map(([id])=>id));
  const margin=(a,b)=>64*Number.EPSILON*Math.max(1,Math.abs(a),Math.abs(b));
  for(const {id,predictions} of registered){
    if(typeof id!=='string'||!id.trim()||ids.has(id)||!Array.isArray(predictions)||
       predictions.length!==measurements.length||!Array.from(predictions).every(positive))throw Error('invalid prediction');
    ids.add(id);
    const failed=measurements.findIndex(({value},i)=>Math.abs(value-predictions[i])>bound+margin(value,predictions[i]));
    if(failed<0)possible.push(id);
    else rejected.push({id,failed});
  }
  for(const [id,axis,response] of transforms){
    let lower=-Infinity,upper=Infinity,lowerFrom,upperFrom;
    for(const [i,{x,value}] of measurements.entries()){
      const r=x/reference.x,k=axis(r);
      const a=response((value-bound)/reference.y)/k,b=response((value+bound)/reference.y)/k;
      if(!positive(r)||!k||![a,b,k].every(Number.isFinite))return {...result,status:'NUMERIC_LIMIT'};
      const slack=margin(a,b)+64*Number.EPSILON/Math.abs(k);
      const lo=Math.min(a,b)-slack,hi=Math.max(a,b)+slack;
      if(!Number.isFinite(lo)||!Number.isFinite(hi))return {...result,status:'NUMERIC_LIMIT'};
      if(lo>lower){lower=lo;lowerFrom=i}
      if(hi<upper){upper=hi;upperFrom=i}
    }
    if(lower>upper)rejected.push({id,lower,upper,lowerFrom,upperFrom});
    else {possible.push(id);windows.push({id,lower,upper,lowerFrom,upperFrom})}
  }
  // A registered curve can be nested within a broader shape.
  // Count overlapping descriptions conservatively, never as votes.
  const status=!possible.length?'NO_COMPATIBLE_SHAPE':possible.length===1?'ONE_DESCRIPTION':'UNRESOLVED';
  return {...result,status,possible,rejected,windows};
}

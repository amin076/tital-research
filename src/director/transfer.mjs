// Conditional pointwise error bounds for the fixed prefix in induction.mjs.
// Numeric inputs mean their JSON decimal values, including model predictions.
// All decisions and serialized bounds use rational arithmetic. No float rounding
// can turn an error just outside tolerance into a successful certificate.
import {z} from 'zod';

export const transferInput=z.strictObject({
  kind:z.literal('BOUNDED_CURVATURE_V1'),
  domain:z.tuple([z.number().positive(),z.number().positive()]),
  maximumAbsoluteSecondDerivative:z.number().nonnegative(),
  measurementError:z.number().nonnegative(),
  justification:z.string().trim().min(1).max(2000),
  assumptionSHA256:z.string().regex(/^[a-f0-9]{64}$/)
});

export function validateTransfer(spec) {
  const {reference,levels,induction:{transfer}}=spec.scaling;
  const [a,b]=transfer.domain;
  if(!(a<b)||[reference,...levels].some(p=>p.x<a||p.x>b))
    throw Error('Transfer assumptions must cover the full input domain');
  for(const list of Object.values(spec.partitions))
    if(list.some(m=>m.sha256===transfer.assumptionSHA256))
      throw Error('A measurement cannot serve as its own transfer justification');
}

// BigInt pairs [numerator, positive denominator]. Only small finite designs
// enter here (at most eight fit receipts, one reference and 20 observations).
function fraction(n,d=1n){
  if(!d)throw Error('Singular input pair');
  if(d<0n){n=-n;d=-d;}
  let a=n<0n?-n:n,b=d;
  while(b)[a,b]=[b,a%b];
  return [n/a,d/a];
}
function decimal(x){
  if(!Number.isFinite(x))throw Error('Nonfinite transfer input');
  const [digits,exp='0']=String(x).split('e');
  const [integer,part='']=digits.split('.');
  const scale=Number(exp)-part.length;
  return fraction(BigInt(integer+part)*10n**BigInt(Math.max(scale,0)),10n**BigInt(Math.max(-scale,0)));
}
const plus=([a,b],[c,d])=>fraction(a*d+b*c,b*d);
const minus=([a,b],[c,d])=>fraction(a*d-b*c,b*d);
const times=([a,b],[c,d])=>fraction(a*c,b*d);
const divide=([a,b],[c,d])=>fraction(a*d,b*c);
const abs=([n,d])=>[n<0n?-n:n,d];
const le=([a,b],[c,d])=>a*d<=c*b;
const show=([a,b])=>b===1n?String(a):String(a)+'/'+String(b);
const half=[1n,2n];

function envelope(points,t,noise,curvature){
  let lower,upper,lowerFrom,upperFrom;
  for(let i=0;i<points.length;i++)for(let j=0;j<i;j++){
    const a=points[j],b=points[i];
    const da=minus(t,a.x),db=minus(t,b.x);
    const w=divide(da,minus(b.x,a.x)),v=minus([1n,1n],w);
    const line=plus(times(v,a.y),times(w,b.y));
    const radius=plus(times(plus(abs(v),abs(w)),noise),times(times(half,curvature),abs(times(da,db))));
    const lo=minus(line,radius),hi=plus(line,radius);
    if(!lower||!le(lo,lower)){lower=lo;lowerFrom=[a.id,b.id];}
    if(!upper||!le(upper,hi)){upper=hi;upperFrom=[a.id,b.id];}
  }
  return {lower,upper,lowerFrom,upperFrom};
}

// The reference and fit prefix alone determine every interval. New receipts
// can expose a contradiction. They may never narrow, re-fit or replace it.
export function transferPreview(protocol,frozen){
  const {spec,attempts}=protocol;
  const {reference,levels,induction:{fitIds,transfer}}=spec.scaling;
  const xs=new Map(levels.map(l=>[l.observationId,decimal(l.x)]));
  const noise=decimal(transfer.measurementError);
  const curvature=decimal(transfer.maximumAbsoluteSecondDerivative);
  const points=[{id:reference.memberId,x:decimal(reference.x),y:decimal(reference.y)}];
  const readings=new Map();
  for(const {receipt:r} of attempts){
    const p={id:r.observationId,x:xs.get(r.observationId),y:decimal(r.result.value)};
    if(fitIds.includes(p.id))points.push(p);
    else readings.set(p.id,p);
  }
  if(points.length!==fitIds.length+1)throw Error('Missing fit receipts for transfer');
  const conflicts=[],targets=[];
  function contradicts(range,y){
    return !le(range.lower,range.upper)||!le(range.lower,plus(y,noise))||!le(minus(y,noise),range.upper);
  }
  for(const p of points){
    const range=envelope(points.filter(q=>q!==p),p.x,noise,curvature);
    if(contradicts(range,p.y))conflicts.push({id:p.id,reason:'FIT_OR_REFERENCE_INCONSISTENT'});
  }
  for(const {id,tolerance} of spec.observations){
    if(fitIds.includes(id))continue;
    const {lower,upper,lowerFrom,upperFrom}=envelope(points,xs.get(id),noise,curvature);
    if(!le(lower,upper)){
      conflicts.push({id,reason:'EMPTY_INTERVAL'});
      continue;
    }
    if(readings.has(id)&&contradicts({lower,upper},readings.get(id).y))
      conflicts.push({id,reason:'CHALLENGE_INCONSISTENT'});
    const midpoint=times(half,plus(lower,upper));
    const radius=times(half,minus(upper,lower));
    const values=frozen.families.map(model=>decimal(model.predictions[id]));
    let worst=null;
    for(const v of values){
      const error=plus(abs(minus(v,midpoint)),radius);
      if(!worst||!le(error,worst))worst=error;
    }
    const tol=decimal(tolerance);
    targets.push({observationId:id,measured:readings.has(id),
      lower:show(lower),upper:show(upper),lowerFrom,upperFrom,
      midpoint:show(midpoint),midpointError:show(radius),midpointWithinTolerance:le(radius,tol),
      frozenRivals:values.length,allRivalsError:worst?show(worst):null,
      rivalStatus:!worst?'ABSTAIN':le(worst,tol)?'CONDITIONAL_BOUND':'NOT_CERTIFIED'});
  }
  // Individually plausible readings may be mutually incompatible. This
  // additional necessary check cannot prove joint feasibility and never
  // changes the original interval when it passes.
  if(readings.size>1&&!conflicts.length){
    const measured=[...points,...readings.values()];
    for(const p of measured){
      const range=envelope(measured.filter(q=>q!==p),p.x,noise,curvature);
      if(contradicts(range,p.y)){
        conflicts.push({id:p.id,reason:'MEASUREMENTS_MUTUALLY_INCONSISTENT'});
        break;
      }
    }
  }
  return {status:conflicts.length?'CONFLICT':'CONDITIONAL_ONLY',
    scientificStatus:'UNVERIFIED',assumptionSHA256:transfer.assumptionSHA256,
    protocolSHA256:protocol.sha256,fit:frozen.fit,conflicts,targets:conflicts.length?[]:targets,
    scope:'Exact JSON decimals. Assumptions supplied, not verified. True point response only. Midpoint is a separate comparator. No model selection, causal inference or automatic approval.'};
}

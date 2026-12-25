// Synthetic development only. The simulator gives the planner a calibration
// point, two possible settings and costs. Target values stay outside the design.
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {proposeScaling,registerProtocol,recordExecution,validateProtocols,nextObservation} from '../src/director/protocol.mjs';

const stamp='2026-01-01T00:00:00Z', now=Date.parse(stamp);
const digest=value=>createHash('sha256').update(value).digest('hex');
const method={id:'synthetic-response',implementationSHA256:digest(readFileSync(new URL(import.meta.url)))};
const laws={
  constant:(x,a,b)=>b,
  proportional:(x,a,b)=>x*b/a,
  inverse:(x,a,b)=>a*b/x,
  quadratic:(x,a,b)=>x*x*b/(a*a),
  // Not representable by any of the four generated laws.
  offset:(x,a,b)=>b*(1+(x-a)/(3*a)),
  // Outside the family, yet identical to proportional at x=a and x=2a.
  // Retain these false unique matches as a model-misspecification diagnostic.
  curved:(x,a,b)=>b*(x/a+(x/a-1)*(x/a-2))
};
const score=()=>({attempts:0,cost:0,correctUnique:0,wrongUnique:0,ambiguous:0,conflict:0});
const stress=process.argv.includes('--stress');
const third=stress||process.argv.includes('--third');
const interior=third||process.argv.includes('--interior');
const extended=interior||process.argv.includes('--extended');
const challenge=extended||process.argv.includes('--challenge');
const outside=new Set(['offset','curved']);
if(extended){
  Object.assign(laws,{
    'power-0.5':(x,a,b)=>b*Math.sqrt(x/a),
    'power--2':(x,a,b)=>b*a*a/(x*x),
    affine:(x,a,b)=>b/2+x*b/(2*a),
    saturating:(x,a,b)=>2*b*x/(a+x),
    logarithmic:(x,a,b)=>b*(1+Math.log(x/a)),
    // Agrees at three settings, diverges elsewhere. A finite test cannot
    // identify the underlying mechanism, even after a successful challenge.
    alias:(x,a,b)=>b*(x/a+(x/a-1)*(x/a-2)*(x/a-3)/4)
  });
  outside.add('logarithmic');
  outside.add('alias');
}
// Development sensitivity sweep. Hold all settings and tolerances fixed.
if(stress)for(const strength of [0.01,0.05,0.1,0.15,0.2,0.3]){
  const name='perturbed-'+strength;
  laws[name]=(x,a,b)=>b*(x/a+strength*(x/a-1)*(x/a-2)*(x/a-3));
  outside.add(name);
}
const report={scope:'Synthetic development, not blind or independent. No causal or scientific verification.',
  method,parameters:{calibrations:12,levels:[1.01,2],relativeTolerance:.04,relativeNoise:[-.02,0,.02],
    baseline:'first listed setting, order reversed for even calibration indices',policy:'maximum separated pairs per cost',attemptsPerArm:1,costPerMeasurement:1},
  byLaw:{},failures:[]};
if(challenge)Object.assign(report.parameters,{levels:[1.01,2,3],attemptsPerArm:2,
  baseline:'first two listed settings, near and far counterbalanced',
  policy:'maximum separated pairs per cost, then reviewed challenge. Stop on conflict. Equal budget caps, report actual costs.'});
if(interior)report.parameters.levels.push(1.5);
if(third){
  report.parameters.attemptsPerArm=3;
  report.parameters.baseline='First three listed settings, near and far counterbalanced';
}
if(extended)report.parameters.family='RATIO_SCALE_V3';
for(const [name,response] of Object.entries(laws)){
  const arms=report.byLaw[name]={first:score(),planner:score()};
  for(let i=1;i<=12;i++)for(const noise of report.parameters.relativeNoise){
    const a=i+1,b=5*i+2, tolerance=.04*b;
    const levels=[{observationId:'near',x:a*1.01},{observationId:'far',x:2*a}];
    if(i%2===0)levels.reverse();
    if(challenge)levels.push({observationId:'probe',x:3*a});
    if(interior)levels.push({observationId:'mid',x:1.5*a});
    const member=(id,content)=>({id,clusterId:id,sha256:digest(JSON.stringify(content)),availableAt:stamp});
    const design={id:'development',question:'Which response agrees with the specified tolerance?',conditions:'Fixed calibration and known absolute tolerance',
      asOf:stamp,method,maximumAttempts:report.parameters.attemptsPerArm,maximumCost:report.parameters.attemptsPerArm,
      observations:levels.map(({observationId:id})=>({id,metric:'response',unit:'V',cost:1,tolerance})),
      scaling:{kind:extended?'RATIO_SCALE_V3':challenge?'RATIO_SCALE_V2':'RATIO_SCALE_V1',inputMetric:'input',inputUnit:'m',reference:{memberId:'reference',x:a,y:b},levels},
      partitions:{development:[member('reference',[a,b]),...levels.map(l=>member(l.observationId,l))],evaluation:[]}};
    const draft=proposeScaling(design);
    assert.equal(draft.next.status,'PROPOSED');
    for(const [arm,counts] of Object.entries(arms)){
      const c={},p=registerProtocol(c,draft.protocol,'operator',now);
      const chosen=arm==='first'?levels[0]:levels.find(l=>l.observationId===draft.next.observationId);
      const value=response(chosen.x,a,b)+b*noise;
      const receipt={id:'one',protocolId:p.id,protocolSHA256:p.sha256,methodId:method.id,implementationSHA256:method.implementationSHA256,
        conditions:p.spec.conditions,observationId:chosen.observationId,partition:'development',exitCode:0,cost:1,
        inputData:[p.spec.partitions.development.find(m=>m.id===chosen.observationId)],fittedOnIds:['reference'],
        setting:{metric:'input',unit:'m',value:chosen.x},result:{metric:'response',unit:'V',value}};
      const recorded=recordExecution(c,receipt,'operator',now+1);
      assert.equal(recorded.conformance,'MATCHES_REGISTERED_METADATA');
      assert.equal(recorded.scientificStatus,'UNVERIFIED');
      const restored=JSON.parse(JSON.stringify(c));
      recordExecution(restored,receipt,'operator',now+2);
      assert.equal(validateProtocols(restored).attempts,1);
      let compatible=recorded.consistency.filter(h=>h.result==='CONSISTENT').map(h=>h.hypothesisId);
      for(let step=1;step<design.maximumAttempts&&compatible.length;step++){
        const plan=nextObservation(restored,p.id);
        const second=arm==='first'?levels[step]:levels.find(l=>l.observationId===plan.challenge?.observationId);
        if(arm==='planner')assert.ok(plan.challenge?.requiresReview);
        const followup=recordExecution(restored,{...receipt,id:step===1?'two':'three',observationId:second.observationId,
          inputData:[p.spec.partitions.development.find(m=>m.id===second.observationId)],
          setting:{...receipt.setting,value:second.x},
          result:{...receipt.result,value:response(second.x,a,b)+b*noise*(step===1?-1:1)}},'operator',now+2+step);
        assert.equal(followup.conformance,'MATCHES_REGISTERED_METADATA');
        compatible=followup.consistency.filter(h=>h.result==='CONSISTENT'&&compatible.includes(h.hypothesisId)).map(h=>h.hypothesisId);
      }
      const size=validateProtocols(restored).attempts;
      const expected=size===design.maximumAttempts?'BUDGET_EXHAUSTED':'REVIEW_CONFLICTING_PREDICTIONS';
      assert.equal(nextObservation(restored,p.id).status,expected);
      counts.attempts+=size;
      counts.cost+=restored.protocols.records[0].cost;
      if(!compatible.length)counts.conflict++;
      else if(compatible.length>1)counts.ambiguous++;
      else if(compatible[0]===name)counts.correctUnique++;
      else counts.wrongUnique++;
      if(arm==='planner'&&(outside.has(name)?compatible.length:compatible.length!==1||compatible[0]!==name))
        report.failures.push({name,i,noise,compatible});
    }
  }
  if(!challenge)assert.equal(arms.first.cost,arms.planner.cost);
}
console.log(JSON.stringify(report,null,2));

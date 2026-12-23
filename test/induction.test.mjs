import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {nextObservation,proposeScaling,registerProtocol,recordExecution,validateProtocols} from '../src/director/protocol.mjs';

const date='2026-01-01T00:00:00Z',now=Date.parse(date);
const digest=s=>createHash('sha256').update(s).digest('hex');
const fitIds=['x0','x1','x2'];
function spec(){
  const levels=[.5,1.5,2.5,.8,1.8,3.5,4].map((x,i)=>({x,observationId:'x'+i}));
  const members=['ref',...levels.map(l=>l.observationId)].map(id=>({id,clusterId:id,availableAt:date,sha256:digest(id)}));
  return {id:'law',question:'What explains the ratio?',conditions:'Synthetic unit gain',asOf:date,
   method:{id:'test',implementationSHA256:digest('test')},maximumCost:5,maximumAttempts:5,
   observations:levels.map(({observationId:id})=>({id,unit:'V',metric:'signal',cost:1,tolerance:1e-7})),
   partitions:{development:members,evaluation:[]},scaling:{kind:'RATIO_SCALE_V3',requireRuntimeSetting:true,inputMetric:'input',
     inputUnit:'A',reference:{memberId:'ref',x:1,y:1},levels,induction:{kind:'SPARSE_RESPONSE_V1',fitIds:[...fitIds]}}};
}
function start(input=spec()){
  const topic={};
  registerProtocol(topic,proposeScaling(input).protocol,'test',now);
  return topic;
}
const view=c=>nextObservation(c,'law',{comparePortfolio:true}).induction;
const law=r=>1+.4*(r-1)+.12*(r-1)*Math.log(r);
function measure(c,fn=law,patch={}){
  const p=c.protocols.records[0],{spec:s}=p;
  const {observationId,forecastSHA256,fittedOnIds}=view(c);
  const x=s.scaling.levels.find(l=>l.observationId===observationId).x;
  const setting={metric:'input',unit:'A',value:x};
  return recordExecution(c,{id:'reading-'+observationId,protocolId:'law',protocolSHA256:p.sha256,
    methodId:'test',implementationSHA256:s.method.implementationSHA256,observationId,conditions:s.conditions,
    setting,runtimeSetting:setting,cost:1,exitCode:0,partition:'development',fittedOnIds,
    ...(forecastSHA256?{forecastSHA256}:{}),inputData:[s.partitions.development.find(m=>m.id===observationId)],
    result:{metric:'signal',unit:'V',value:fn(x)},...patch},'test',now+p.attempts.length+1);
}
function trained(fn=law,s=spec()){
  const c=start(s);
  for(let i=0;i<3;i++)assert.equal(measure(c,fn).conformance,'MATCHES_REGISTERED_METADATA');
  return c;
}

test('generate and challenge a compound law without knowing its coefficients',()=>{
  let c=trained(),plan=view(c);
  const matching=plan.frozen.families.find(h=>h.basis.join('|')==='r-1|(r-1)*(log(r))');
  assert.ok(matching);
  assert.ok(Math.abs(matching.coefficients[1]-.12)<1e-12);
  assert.equal(plan.status,'NEEDS_CHALLENGE');
  for(let i=0;i<2;i++){
    measure(c);
    c=JSON.parse(JSON.stringify(c));
    assert.equal(view(c).forecastSHA256,plan.forecastSHA256);
    assert.deepEqual(view(c).frozen,plan.frozen);
  }
  plan=view(c);
  assert.equal(plan.observationId,null);
  assert.equal(plan.checks.length,2);
  assert.deepEqual(plan.remaining,[matching.id]);
  assert.equal(plan.status,'SINGLE_UNVERIFIED');
  assert.equal(plan.scientificStatus,'UNVERIFIED');
});

test('a conflicting future reading cannot repair the fit by hindsight',()=>{
  const c=trained(),before=view(c);
  const row=measure(c,()=>1000);
  assert.equal(view(c).status,'CONFLICT');
  assert.equal(view(c).remaining.length,0);
  assert.deepEqual(view(c).frozen,before.frozen);
  assert.deepEqual(recordExecution(c,row.receipt,'test',now+100),row);
  assert.equal(c.protocols.records[0].cost,4);
  assert.equal(validateProtocols(c).attempts,4);
});

test('incorrect lineage, input, method, cost, forecast, evaluation or failed sample stops learning',()=>{
  const base=trained();
  for(const patch of [{fittedOnIds:['ref']},{inputData:[]},{forecastSHA256:digest('stale')},{cost:0},
    {methodId:'wrong'},{partition:'evaluation'},{exitCode:1,result:null},{runtimeSetting:undefined},
    {result:{metric:'signal',unit:'V',value:0}}]){
    const c=structuredClone(base);
    assert.equal(measure(c,law,patch).conformance,'NEEDS_REVIEW');
    assert.equal(view(c).status,'REVIEW_EXECUTION');
    assert.equal(view(c).frozen,undefined);
    assert.equal(c.protocols.records[0].attempts.length,4);
  }
  const c=start();
  assert.ok(measure(c,law,{observationId:'x2'}).issues.includes('INDUCTION_PREFIX_ORDER'));
  assert.equal(view(c).status,'REVIEW_EXECUTION');
});

test('identical numerical forecasts retain their alternative explanations',()=>{
  const c=trained(x=>x);
  measure(c,x=>x);measure(c,x=>x);
  const plan=view(c);
  assert.ok(plan.remaining.length>1);
  assert.equal(plan.status,'AMBIGUOUS');
});

test('budget reserves the second challenge and rejects unsupported gain combinations',()=>{
  const s=spec();s.observations[6].cost=2;
  const c=trained(law,s);
  assert.ok(!view(c).options.some(x=>x.observationId==='x6'));
  for(const edit of [d=>d.maximumCost=4,d=>d.maximumAttempts=4,d=>d.scaling.sharedGainError=.01,
    d=>d.scaling.discovery='FROZEN_SHAPES_V1',d=>d.scaling.induction.fitIds[0]='unknown',
    d=>d.scaling.levels[1].x=.5,d=>d.partitions.development.pop(),d=>d.scaling.requireRuntimeSetting=undefined])
    assert.throws(()=>{const d=spec();edit(d);start(d)});
});

function bounded(curvature=0,measurementError=0){
  const s=spec();
  s.scaling.induction.transfer={kind:'BOUNDED_CURVATURE_V1',domain:[.5,4],
    maximumAbsoluteSecondDerivative:curvature,measurementError,
    justification:'Synthetic calibration and analytic bound on the complete domain',
    assumptionSHA256:digest('fixed synthetic calibration and design')};
  return s;
}

test('only a registered transfer design adds bounds, without altering the rival set or cost',()=>{
  const f=x=>1+(x-1)/4;
  const reference=view(trained(f)),c=trained(f,bounded()),p=view(c);
  assert.equal(reference.transfer,undefined);
  assert.deepEqual(reference.frozen.families,p.frozen.families);
  assert.deepEqual(p.options,reference.options);
  assert.equal(p.transfer.scientificStatus,'UNVERIFIED');
  assert.equal(p.transfer.status,'CONDITIONAL_ONLY');
  assert.equal(p.transfer.targets.length,4);
  const t=p.transfer.targets.find(t=>t.observationId==='x6');
  assert.deepEqual([t.lower,t.upper,t.midpoint,t.midpointError],['7/4','7/4','7/4','0']);
  assert.ok(t.frozenRivals>0);
  assert.equal(t.rivalStatus,'CONDITIONAL_BOUND');
  const saved=JSON.parse(JSON.stringify(c));
  assert.deepEqual(view(saved).transfer,p.transfer);
  measure(saved,f);
  const after=view(saved);
  assert.equal(after.forecastSHA256,p.forecastSHA256);
  assert.equal(after.transfer.targets.filter(t=>t.measured).length,1);
  const strip=rows=>rows.map(({measured,...rest})=>rest);
  assert.deepEqual(strip(after.transfer.targets),strip(p.transfer.targets));
  assert.equal(saved.protocols.records[0].cost,4);
});

test('two-sided curvature bound covers a quadratic even without a selectable law',()=>{
  const s=bounded(2);
  const c=trained(x=>1+(x-1)**2,s);
  const p=view(c);
  assert.equal(p.transfer.status,'CONDITIONAL_ONLY');
  const target=p.transfer.targets.find(t=>t.observationId==='x6');
  assert.equal(target.upper,'10');
  assert.equal(target.midpointWithinTolerance,false);
  assert.notEqual(target.rivalStatus,'CONDITIONAL_BOUND');
  // A symmetric quartic unexpectedly admitted two rival fits on the
  // symmetric prefix. Preserve it as a separate ambiguity regression.
  const quartic=view(trained(x=>1+((x-1)**4)/32,bounded(4)));
  assert.equal(quartic.frozen.families.length,2);
  assert.ok(quartic.transfer.targets.every(t=>t.rivalStatus==='NOT_CERTIFIED'));
  const absent=view(trained(x=>1+(x-1)/8+((x-1)**4)/32,bounded(4)));
  assert.equal(absent.frozen.families.length,0);
  assert.equal(absent.transfer.targets.length,4);
  assert.ok(absent.transfer.targets.every(t=>t.rivalStatus==='ABSTAIN'&&t.allRivalsError===null));
});

test('measurement error, extrapolation and exact decimal threshold edges are conservative',()=>{
  const s=bounded(0,.01);
  for(const o of s.observations)o.tolerance=.01;
  const p=view(trained(x=>x,s));
  const inside=p.transfer.targets.find(t=>t.observationId==='x4');
  const outside=p.transfer.targets.find(t=>t.observationId==='x6');
  assert.equal(inside.midpointError,'1/100');
  assert.equal(inside.midpointWithinTolerance,true);
  assert.equal(outside.midpointError,'1/40');
  assert.equal(outside.midpointWithinTolerance,false);
  assert.equal(outside.rivalStatus,'NOT_CERTIFIED');
  s.observations[4].tolerance=.009999999999999998;
  assert.equal(view(trained(x=>x,s)).transfer.targets.find(t=>t.observationId==='x4').midpointWithinTolerance,false);
});

test('inconsistent assumptions suppress every certificate, including after restart',()=>{
  const impossible=view(trained(x=>x*x,bounded(0)));
  assert.equal(impossible.transfer.status,'CONFLICT');
  assert.deepEqual(impossible.transfer.targets,[]);
  const c=trained(x=>x,bounded(0)),original=view(c);
  measure(c,()=>123);
  const v=view(JSON.parse(JSON.stringify(c)));
  assert.equal(v.transfer.status,'CONFLICT');
  assert.equal(v.transfer.conflicts[0].reason,'CHALLENGE_INCONSISTENT');
  assert.equal(v.forecastSHA256,original.forecastSHA256);
  assert.deepEqual(v.transfer.targets,[]);
  assert.equal(v.scientificStatus,'UNVERIFIED');
});

test('transfer assumptions are scoped, distinct from readings and bound to protocol identity',()=>{
  for(const invalid of [{domain:[.5,3.99]},{measurementError:-1},{maximumAbsoluteSecondDerivative:-1},
    {justification:' '},{assumptionSHA256:digest('x2')},{assumptionSHA256:'unversioned'},{curvatureFromAnswers:true}]){
    const s=bounded();
    Object.assign(s.scaling.induction.transfer,invalid);
    assert.throws(()=>start(s));
  }
  const c=trained(x=>x,bounded());
  c.protocols.records[0].spec.scaling.induction.transfer.measurementError=.1;
  assert.throws(()=>validateProtocols(c));
  const failed=trained(x=>x,bounded());
  measure(failed,x=>x,{exitCode:1});
  assert.equal(view(failed).transfer,undefined);
});

test('two noisy checks can contradict one another while each agrees with the fixed prefix',()=>{
  const c=trained(()=>1,bounded(0,.01)),p=view(c);
  for(const [id,y] of [['x3',.98],['x4',1.02]]){
    const {spec}=c.protocols.records[0];
    const setting={metric:'input',unit:'A',value:spec.scaling.levels.find(l=>l.observationId===id).x};
    const receipt=measure(c,()=>y,{id:'requested-'+id,observationId:id,setting,runtimeSetting:setting,
      inputData:[spec.partitions.development.find(m=>m.id===id)]});
    assert.equal(receipt.conformance,'MATCHES_REGISTERED_METADATA');
    if(id==='x3')assert.equal(view(c).transfer.status,'CONDITIONAL_ONLY');
  }
  const q=view(c);
  assert.equal(p.forecastSHA256,q.forecastSHA256);
  assert.equal(q.transfer.conflicts[0].reason,'MEASUREMENTS_MUTUALLY_INCONSISTENT');
  assert.deepEqual(q.transfer.targets,[]);
});

function nonlinear(base=spec()){
  base.scaling.induction.kind='SEGMENTED_RESPONSE_V3';
  return base;
}
const bend=x=>Math.exp(.31*(x-1)-.04*(x-1)**2);
test('historical registered arithmetic replays exactly and basic powers pin a single new identity',()=>{
  // Both baselines were reproduced on 9be1bec with the two V8 pow modes.
  // Each arithmetic mode must match its own exact pre-change forecast.
  const legacy=new Map([
    [0.08163265306122448,'c47a5af70585ace395582f4c303df26479b46b1629cd4bd42109d249b60b4f7a'],
    [0.0816326530612245,'4ae37fbeec94a4b30d7fec77c81092f6f4a558c8ec583af085847027262a2304']
  ]);
  const c=trained();
  assert.equal(view(c).forecastSHA256,legacy.get(Math.pow(3.5,-2)));
  const s=nonlinear();
  s.scaling.powerArithmetic='BASIC_POWERS_V1';
  const fixed=trained(law,s);
  assert.equal(view(fixed).forecastSHA256,'7d2392a1cb53ab9bec5c849ab0a375e3308876dff93d24c7e40f82b2c8f358b7');
  const inverse=fixed.protocols.records[0].spec.hypotheses.find(h=>h.id==='power--2');
  assert.equal(inverse.predictions.x5,1/(3.5*3.5));
  inverse.predictions.x5=0.0816326530612245;
  assert.throws(()=>validateProtocols(fixed),/Predictions differ/);
  s.scaling.powers=[.37];
  assert.throws(()=>proposeScaling(s),/default V3 power set/);
});

test('a new nonlinear protocol freezes before both challenges',()=>{
  for(const fn of [bend,x=>1+.27*Math.sin(1.41*(x-1)),x=>1+.4*Math.max(0,x-1.2)]){
    let c=trained(fn,nonlinear()),v=view(c);
    assert.ok(v.consensus.every(t=>t.value===null&&t.reason==='NEEDS_CHALLENGE'));
    const bad=structuredClone(c);
    assert.ok(measure(bad,fn,{forecastSHA256:digest('old')}).issues.includes('FORECAST_MISSING_OR_CHANGED'));
    assert.equal(view(bad).status,'REVIEW_EXECUTION');
    for(let i=0;i<2;i++){
      assert.ok(view(c).consensus.every(t=>t.value===null));
      assert.equal(measure(c,fn).conformance,'MATCHES_REGISTERED_METADATA');
      c=JSON.parse(JSON.stringify(c));
      assert.deepEqual(view(c).frozen,v.frozen);
    }
    const final=view(c);
    assert.equal(final.scientificStatus,'UNVERIFIED');
    assert.equal(final.consensus.length,2);
    for(const t of final.consensus){
      const x=c.protocols.records[0].spec.scaling.levels.find(l=>l.observationId===t.observationId).x;
      assert.equal(t.reason,'MODEL_AGREEMENT');
      assert.ok(Math.abs(t.value-fn(x))<=t.tolerance);
    }
  }
});

test('a smooth alternative can agree at all observed settings and defeat a surviving forecast',()=>{
  const c=trained(bend,nonlinear());
  measure(c,bend);measure(c,bend);
  const plan=view(c),t=plan.consensus[0];
  const points=[1,...c.protocols.records[0].attempts.map(a=>a.receipt.runtimeSetting.value)];
  const target=spec().scaling.levels.find(l=>l.observationId===t.observationId).x;
  const alternative=x=>bend(x)+.05*points.reduce((v,u)=>v*((x-u)/(target-u))**2,1);
  for(const x of points)assert.equal(alternative(x),bend(x));
  assert.ok(Math.abs(t.value-alternative(target))>t.tolerance);
  assert.equal(plan.scientificStatus,'UNVERIFIED');
});

test('transfer conflicts veto the new summary and a failed probe never refits coefficients',()=>{
  const bad=trained(bend,nonlinear(bounded(0))),plan=view(bad);
  assert.equal(plan.status,'TRANSFER_CONFLICT');
  assert.ok(plan.consensus.every(t=>t.reason==='TRANSFER_CONFLICT'&&t.value===null));
  assert.equal(plan.observationId,null);
  const c=trained(bend,nonlinear()),before=view(c);
  measure(c,()=>5000);
  const after=view(c);
  assert.deepEqual(after.frozen,before.frozen);
  assert.equal(after.status,'CONFLICT');
  assert.equal(after.observationId,null);
  assert.ok(after.consensus.every(t=>t.value===null&&t.reason==='NO_SURVIVORS'));
});

test('choose affordable inputs before registration and reject ambiguous design requests',()=>{
  const s=nonlinear(),panelIds=s.observations.map(o=>o.id);
  s.scaling.induction={kind:'SEGMENTED_RESPONSE_V3',panelIds};
  s.observations.at(-1).cost=3;
  const a=proposeScaling(s);
  assert.ok(a.fitDesign.bracketed);
  assert.equal(a.fitDesign.fitIds.length,3);
  assert.ok(!a.fitDesign.fitIds.includes('x6'));
  assert.deepEqual(a.protocol.scaling.induction.fitIds,a.fitDesign.fitIds);
  assert.equal(a.protocol.scaling.induction.panelIds,undefined);
  panelIds.reverse();
  assert.deepEqual(proposeScaling(s).fitDesign,a.fitDesign);
  assert.throws(()=>proposeScaling({...s,maximumCost:4}));
  assert.throws(()=>proposeScaling(nonlinWithBoth()));
  function nonlinWithBoth(){
    const q=nonlinear();
    q.scaling.induction.panelIds=panelIds;
    return q;
  }
  panelIds[0]=panelIds[1];
  assert.throws(()=>proposeScaling(s));
});

function diagnostic(){
  const s=nonlinear();
  s.maximumAttempts=6;s.maximumCost=6;
  s.scaling.induction.diagnostics={checks:['x3','x4'],probes:['x5']};
  s.scaling.levels[5].x=.4;
  s.scaling.levels[6].x=.25;
  return s;
}
test('a registered diagnostic distinguishes rivals without consuming a target or refitting after restart',()=>{
  let c=trained(law,diagnostic());
  const initial=view(c);
  for(let i=3;i<=4;i++){
    assert.equal(view(c).observationId,'x'+i);
    measure(c,law);
  }
  c=JSON.parse(JSON.stringify(c));
  const plan=view(c);
  assert.equal(plan.consensus.length,1);
  assert.equal(plan.consensus[0].observationId,'x6');
  assert.equal(plan.consensus[0].reason,'DISAGREEMENT');
  assert.equal(plan.consensus[0].value,null);
  assert.equal(plan.observationId,'x5');
  assert.ok(plan.options[0].separated>0);
  const paid=measure(c,law),after=view(c);
  assert.deepEqual(after.frozen,initial.frozen);
  assert.equal(after.consensus[0].position,'EXTRAPOLATION');
  assert.ok(Math.abs(after.consensus[0].value-law(.25))<1e-7);
  assert.equal(after.observationId,null);
  assert.equal(c.protocols.records[0].cost,6);
  assert.deepEqual(recordExecution(c,paid.receipt,'test',now+100),paid);
  assert.equal(validateProtocols(c).attempts,6);
});

test('probe order, disjointness, separate cost and holdout remain mandatory',()=>{
  const c=trained(law,diagnostic());
  const patch={observationId:'x6'};
  assert.ok(measure(c,law,patch).issues.includes('INDUCTION_DIAGNOSTIC_ORDER'));
  for(const edit of [s=>s.maximumAttempts=5,s=>s.maximumCost=5,
    s=>s.scaling.induction.diagnostics.checks=['x0','x4'],
    s=>s.scaling.induction.diagnostics.probes=['x4'],
    s=>s.scaling.induction.diagnostics.probes=['x5','x6'],
    s=>s.scaling.induction.kind='SPARSE_RESPONSE_V1']){
    const s=diagnostic();edit(s);
    assert.throws(()=>start(s));
  }
  const solved=trained(bend,diagnostic());
  measure(solved,bend);measure(solved,bend);
  assert.equal(view(solved).observationId,null);
  assert.equal(solved.protocols.records[0].cost,5);
});

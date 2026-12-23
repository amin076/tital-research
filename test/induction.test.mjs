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

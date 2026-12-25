// Two offline processes. The first sees only triples. The second gets the
// checkpoint and one requested response at most. No labels or target answers.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {proposeScaling,registerProtocol,recordExecution,nextObservation,validateProtocols} from '../src/director/protocol.mjs';

const stamp='2026-01-01T00:00:00Z',now=Date.parse(stamp);
const sha=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const method={id:'synthetic-meter',implementationSHA256:sha(readFileSync(new URL(import.meta.url),'utf8'))};
const fitIds=['f0','f1','f2'],targets=['t0','t1','t2'];
export const grid={f0:.62,f1:1.38,f2:2.26,t0:.83,t1:1.87,t2:3.14,
  p0:.69,p1:.94,p2:1.18,p3:1.61,p4:2.04,p5:2.49,p6:2.84,p7:3.06};
export const costs={p0:1,p1:2,p2:1,p3:2,p4:1,p5:2,p6:2,p7:3};
const probes=Object.keys(costs);

export function design(targeted=true){
  const ids=[...fitIds,...targets,...(targeted?probes:[])];
  const development=['ref',...ids].map(id=>({id,clusterId:id,sha256:sha([id,grid[id]??1]),availableAt:stamp}));
  return {id:'comparison',question:'How does the normalized response change with input?',
    conditions:'Synthetic positive response, fixed reference and scale',method:{...method},asOf:stamp,
    maximumCost:7,maximumAttempts:5,partitions:{development,evaluation:[]},
    observations:ids.map(id=>({id,metric:'response',unit:'ratio',cost:costs[id]??1,tolerance:.01})),
    scaling:{kind:'RATIO_SCALE_V3',requireRuntimeSetting:true,inputMetric:'setting',inputUnit:'ratio',
      levels:ids.map(observationId=>({observationId,x:grid[observationId]})),
      reference:{memberId:'ref',x:1,y:1},powerArithmetic:'BASIC_POWERS_V1',
      induction:{kind:'SEGMENTED_RESPONSE_V3',fitIds:[...fitIds],...(targeted?{discrimination:{kind:'TARGETED_RIVALS_V1',probes:[...probes]}}:{})}}};
}

export const view=topic=>nextObservation(topic,'comparison').induction;
export function measurement(topic,v,value,id=v.observationId){
  const p=topic.protocols.records[0],s=p.spec;
  const setting={metric:s.scaling.inputMetric,unit:s.scaling.inputUnit,value:grid[id]};
  return {id:'m'+p.attempts.length,protocolId:s.id,protocolSHA256:p.sha256,
    observationId:id,methodId:s.method.id,implementationSHA256:s.method.implementationSHA256,
    conditions:s.conditions,setting,runtimeSetting:setting,partition:'development',
    cost:s.observations.find(o=>o.id===id).cost,exitCode:0,fittedOnIds:v.fittedOnIds,
    ...(v.forecastSHA256?{forecastSHA256:v.forecastSHA256}:{}),
    ...(v.rivalry?.experimentSHA256?{experimentSHA256:v.rivalry.experimentSHA256}:{}),
    inputData:[s.partitions.development.find(m=>m.id===id)],result:{metric:'response',unit:'ratio',value}};
}

export function measure(topic,v,value){
  const row=recordExecution(topic,measurement(topic,v,value),'synthetic',now+topic.protocols.events.length);
  assert.equal(row.conformance,'MATCHES_REGISTERED_METADATA');
  return row;
}

export function start(values,input=design()){
  assert.ok(Array.isArray(values)&&values.length===3&&values.every(x=>Number.isFinite(x)&&x>0));
  const topic={};
  registerProtocol(topic,proposeScaling(input).protocol,'synthetic',now);
  for(const [i,y] of values.entries()){
    const v=view(topic);
    assert.equal(v.observationId,fitIds[i]);
    measure(topic,v,y);
  }
  return topic;
}

function compact(v){
  const {diagnosis,action,conflictingPairs,spent,plan,experimentSHA256,patterns}=v.rivalry;
  assert.deepEqual(v.consensus.map(t=>t.observationId),targets);
  return {forecastSHA256:v.forecastSHA256,diagnosis,action,conflictingPairs,spent,plan,experimentSHA256,
    patterns:patterns.length,remaining:v.remaining,scientificStatus:v.scientificStatus};
}

export function freeze(values){
  const topic=start(values),v=view(topic);
  // The unmodified V3 control sees no extra locations. Check every frozen
  // hypothesis on the targets before requesting any additional measurement.
  const baseline=view(start(values,design(false)));
  const project=plan=>plan.frozen.families.map(h=>[h.id,h.expression,h.coefficients,...targets.map(k=>h.predictions[k])]);
  assert.deepEqual(project(v),project(baseline));
  assert.equal(v.checks.length,0);
  const forecasts=v.frozen.families.map(h=>({id:h.id,values:h.predictions}));
  return {topic,forecasts,controlSHA256:baseline.forecastSHA256,before:compact(v)};
}

export function resume(checkpoint,reply){
  const {topic,forecasts,before}=checkpoint;
  validateProtocols(topic);
  const v=view(topic);
  assert.deepEqual(compact(v),before);
  assert.deepEqual(forecasts,v.frozen.families.map(h=>({id:h.id,values:h.predictions})));
  let receipt=null;
  if(v.observationId){
    assert.deepEqual(Object.keys(reply).sort(),['experimentSHA256','observationId','value']);
    assert.equal(reply.observationId,v.observationId);
    assert.equal(reply.experimentSHA256,v.rivalry.experimentSHA256);
    receipt=measure(topic,v,reply.value);
  }else assert.equal(reply,null);
  const after=compact(view(topic));
  assert.equal(before.forecastSHA256,after.forecastSHA256);
  assert.equal(after.spent,3+(before.plan?.cost??0));
  return {receipt,after};
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const [mode,input,out,extra]=process.argv.slice(2);
  const data=JSON.parse(readFileSync(input));
  let result;
  if(mode==='fit')result=data.map(values=>freeze(values));
  else{
    assert.equal(mode,'resume');
    const replies=JSON.parse(readFileSync(extra));
    assert.equal(replies.length,data.length);
    result=data.map((checkpoint,i)=>resume(checkpoint,replies[i]));
  }
  writeFileSync(out,JSON.stringify(result)+'\n',{flag:'wx'});
}

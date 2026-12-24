// Sequential local meter interface. A plan is emitted before its measurement
// enters the worker. Only fit inputs and requested development values arrive.
import {createHash} from 'node:crypto';
import {createInterface} from 'node:readline';
import {pathToFileURL} from 'node:url';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {proposeScaling,registerProtocol,recordExecution,validateProtocols,nextObservation} from '../src/director/protocol.mjs';

export const fit=[.42,.72,1.17,1.55,1.91,2.36,2.83,3.23];
export const probes=[.53,.82,1.32,1.76,2.12,2.6,3.01,3.53];
export const targets=[.87,1.68,2.48,3.95];
const stamp=Date.parse('2026-01-01T00:00:00Z');
const hash=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
const method={id:'synthetic-shape-meter',implementationSHA256:hash(readFileSync(new URL(import.meta.url),'utf8'))};
const indices=(prefix,xs)=>xs.map((_,i)=>prefix+i);
const fits=indices('f',fit),pool=indices('p',probes),held=indices('t',targets);
const ids=[...fits,...pool,...held];
const grid=new Map(ids.map((id,i)=>[id,[...fit,...probes,...targets][i]]));
const clock=i=>stamp+10000*i;
export function design(i,policy='LEARNED'){
  const date=new Date(clock(i)).toISOString();
  const development=['ref',...ids].map(id=>({id,clusterId:'batch-'+i+'-'+id,
    sha256:hash(['new-specimen',i,id,grid.get(id)??1]),availableAt:date}));
  return {id:'run-'+i,question:'Which response mechanisms remain consistent with this specimen?',
    conditions:'Synthetic ratio measurement at a fixed reference',method:{...method},asOf:date,
    maximumAttempts:10,maximumCost:10,partitions:{development,evaluation:[]},
    observations:ids.map(id=>({id,metric:'response',unit:'ratio',cost:1,tolerance:.01})),
    scaling:{kind:'RATIO_SCALE_V3',requireRuntimeSetting:true,inputMetric:'drive',inputUnit:'ratio',
      levels:ids.map(observationId=>({observationId,x:grid.get(observationId)})),
      reference:{memberId:'ref',x:1,y:1},powerArithmetic:'BASIC_POWERS_V1',
      induction:{kind:'SEGMENTED_RESPONSE_V3',fitIds:[...fits],mechanism:{
        kind:'SHAPE_SEARCH_V1',probes:[...pool],series:'meter',epoch:'one',policy}}}};
}
const latest=topic=>topic.protocols.records.at(-1);
export const view=topic=>nextObservation(topic,latest(topic).id).induction;
export function receipt(topic,v,y){
  const p=latest(topic),s=p.spec,k=v.observationId;
  const setting={metric:s.scaling.inputMetric,unit:s.scaling.inputUnit,value:grid.get(k)};
  return {id:'read-'+p.attempts.length,protocolId:p.id,protocolSHA256:p.sha256,observationId:k,
    methodId:s.method.id,implementationSHA256:s.method.implementationSHA256,conditions:s.conditions,
    partition:'development',cost:s.observations.find(o=>o.id===k).cost,exitCode:0,
    fittedOnIds:v.fittedOnIds,inputData:[s.partitions.development.find(m=>m.id===k)],
    setting,runtimeSetting:{...setting},result:{metric:'response',unit:'ratio',value:y},
    ...(v.forecastSHA256?{forecastSHA256:v.forecastSHA256,experimentSHA256:v.experimentSHA256}:{})};
}
export function measure(topic,v,y){
  const p=latest(topic);
  const result=recordExecution(topic,receipt(topic,v,y),'synthetic',Date.parse(p.registeredAt)+p.attempts.length+1);
  assert.equal(result.conformance,'MATCHES_REGISTERED_METADATA');
  return result;
}
export function begin(topic,i,values,s=design(i)){
  assert.ok(values.length===fit.length&&values.every(v=>Number.isFinite(v)&&v>0));
  const {protocol}=proposeScaling(s);
  registerProtocol(topic,protocol,'synthetic',clock(i));
  for(const [j,y] of values.entries()){
    const v=view(topic);
    assert.equal(v.observationId,fits[j]);
    measure(topic,v,y);
  }
  return view(topic);
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const topics=new Map();
  let stage,arm,index,topic,v;
  for await(const line of createInterface({input:process.stdin})){
    const msg=JSON.parse(line);
    if(msg.fit){
      assert.ok(!stage);
      assert.deepEqual(Object.keys(msg).sort(),['arm','fit','index']);
      arm=msg.arm;index=msg.index;
      if(index%6===0)topics.set(arm,{});
      topic=topics.get(arm);
      v=begin(topic,index,msg.fit,design(index,arm));
      stage=0;
    }else{
      assert.deepEqual(Object.keys(msg).sort(),['id','lock','value']);
      assert.ok(v.plan&&v.experimentSHA256===msg.lock&&msg.id===v.observationId);
      const prior=v.forecastSHA256;
      measure(topic,v,msg.value);
      v=view(topic);stage++;
      assert.equal(v.forecastSHA256,prior);
    }
    const out={index,arm,stage,status:v.status,plan:v.plan,lock:v.experimentSHA256,
      forecast:v.forecastSHA256,remaining:v.remaining};
    if(!stage){
      out.lessonSHA256=v.lessonSHA256;
      out.lessons=v.lessons;
      out.freeze=hash(v.frozen.families);
      out.search=v.frozen.search;
      if(arm==='FIXED'||out.search.recovery||out.search.pairing)out.families=v.frozen.families;
      out.baseline=v.frozen.controlCount;
    }
    if(!v.plan){
      validateProtocols(topic);
      out.meter=latest(topic).attempts.map(a=>({sha:a.sha256,id:a.receipt.observationId,
        value:a.receipt.result.value,cost:a.receipt.cost}));
      out.spent=v.spent;
      out.ranges=v.ranges;
      topics.set(arm,JSON.parse(JSON.stringify(topic)));
      stage=null;
    }
    process.stdout.write(JSON.stringify(out)+'\n');
  }
}

// Local development driver. Receives only authorized measurements, never
// target responses, generating functions, family keys or scored outcomes.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {registerProtocol,recordExecution,nextObservation,validateProtocols} from '../src/director/protocol.mjs';
import {design,start,view,measure} from './rival-study.mjs';

const actor='development-meter';
const get=(topic,id)=>topic.protocols.records.find(p=>p.id===id);
const day=Date.parse('2026-02-01T00:00:00Z');

export function prepare(topic){
  const v=view(topic),e=v.expansion;
  const row={topic,parentStatus:v.status,trigger:e?.status??'NOT_EXHAUSTED',
    original:v.remaining?.map(id=>v.frozen.families.find(h=>h.id===id).predictions)??[],
    stats:e?.stats,scores:e?.scores};
  if(!e?.proposal)return {...row,request:null};
  // Registration is confined to the synthetic harness. In the application
  // an operator must register the returned proposal before collecting data.
  const child=registerProtocol(topic,e.proposal,actor,day);
  return {...row,childId:child.id,request:nextObservation(topic,child.id)};
}

export function challenge(row,response){
  const {topic,childId}=row;
  if(!row.request?.plan){
    assert.equal(response,null);
    return row;
  }
  const v=nextObservation(topic,childId);
  assert.deepEqual(row.request,v);
  assert.equal(v.observationId,response.id);
  assert.equal(v.experimentSHA256,response.lock);
  const p=get(topic,childId),s=p.spec,k=v.observationId;
  const setting={metric:s.scaling.inputMetric,unit:s.scaling.inputUnit,value:v.plan.x};
  const r=recordExecution(topic,{
    id:'check-'+p.attempts.length,protocolId:p.id,protocolSHA256:p.sha256,
    observationId:k,methodId:s.method.id,implementationSHA256:s.method.implementationSHA256,
    conditions:s.conditions,setting,runtimeSetting:setting,partition:'development',
    cost:v.plan.cost,exitCode:0,fittedOnIds:v.fittedOnIds,
    forecastSHA256:v.forecastSHA256,experimentSHA256:v.experimentSHA256,
    inputData:[s.partitions.development.find(m=>m.id===k)],
    result:{metric:v.plan.metric,unit:v.plan.unit,value:response.value}
  },actor,day+1+p.attempts.length);
  assert.equal(r.conformance,'MATCHES_REGISTERED_METADATA');
  const request=nextObservation(topic,childId);
  assert.equal(request.forecastSHA256,v.forecastSHA256);
  return {...row,request};
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const [phase,input,output,extra]=process.argv.slice(2);
  const rows=JSON.parse(readFileSync(input));
  const replies=extra?JSON.parse(readFileSync(extra)):null;
  if(replies)assert.equal(replies.length,rows.length);
  const result=rows.map((row,i)=>{
    if(phase==='fit'){
      const d=design();
      for(const o of d.observations)o.cost=1;
      const topic=start(row,d),v=view(topic);
      return {topic,request:v.rivalry.plan?{id:v.observationId,lock:v.rivalry.experimentSHA256}:null};
    }
    if(phase==='archived'){
      const {topic,attempt}=row;
      validateProtocols(topic);
      assert.deepEqual(recordExecution(topic,attempt.receipt,attempt.actor,Date.parse(attempt.at)),attempt);
      assert.equal(view(topic).status,'ALL_REJECTED_BY_MEASUREMENT');
      return prepare(topic);
    }
    if(phase==='parent'){
      const {topic}=row,v=view(topic),answer=replies[i];
      if(v.observationId){
        assert.equal(answer.id,v.observationId);
        assert.equal(answer.lock,v.rivalry.experimentSHA256);
        measure(topic,v,answer.value);
      }else assert.equal(answer,null);
      return prepare(topic);
    }
    assert.equal(phase,'challenge');
    return challenge(row,replies[i]);
  });
  writeFileSync(output,JSON.stringify(result)+'\n',{flag:'wx'});
}

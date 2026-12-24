// Standalone prediction process. It receives only fit values in fixed order.
// The withheld answers, case names, mechanisms and family keys stay outside.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {proposeScaling,registerProtocol,recordExecution,nextObservation,validateProtocols} from '../src/director/protocol.mjs';

const digest=obj=>createHash('sha256').update(JSON.stringify(obj)).digest('hex');
const date='2026-12-01T00:00:00Z',now=Date.parse(date);
const fit=[0.5,1.5,2.5],challenge=[0.75,2,3.25];
const levels=[...fit,...challenge].map((x,k)=>({x,observationId:'x'+k}));
const fitIds=levels.slice(0,fit.length).map(l=>l.observationId);
const method={id:'positive-response',implementationSHA256:createHash('sha256').update(readFileSync(new URL(import.meta.url))).digest('hex')};
const members=['anchor',...levels.map(l=>l.observationId)].map(id=>({
  id,clusterId:id,sha256:digest(['fixed-input',id]),availableAt:date
}));

export function forecast(values){
  assert.ok(Array.isArray(values)&&values.length===3&&values.every(x=>Number.isFinite(x)&&x>0));
  const topic={};
  const {protocol}=proposeScaling({
    id:'transfer',question:'How does a positive response vary with normalized input?',
    conditions:'Synthetic, normalized, positive response with a fixed reference',method,asOf:date,
    maximumCost:6,maximumAttempts:6,partitions:{development:members,evaluation:[]},
    observations:levels.map(l=>({id:l.observationId,metric:'response',unit:'ratio',cost:1,tolerance:fitIds.includes(l.observationId)?1e-8:.01})),
    scaling:{kind:'RATIO_SCALE_V3',requireRuntimeSetting:true,inputMetric:'input',inputUnit:'ratio',
      reference:{memberId:'anchor',x:1,y:1},levels,powerArithmetic:'BASIC_POWERS_V1',induction:{kind:'SEGMENTED_RESPONSE_V3',fitIds,knotSource:'FIT_ONLY'}}
  });
  registerProtocol(topic,protocol,'offline',now);
  const view=()=>nextObservation(topic,protocol.id,{comparePortfolio:true}).induction;
  for(let k=0;k<fit.length;k++){
    const step=view(),id=fitIds[k],setting={metric:'input',unit:'ratio',value:fit[k]};
    assert.equal(step.observationId,id);
    const receipt=recordExecution(topic,{id:'fit-'+k,protocolId:protocol.id,
      protocolSHA256:topic.protocols.records[0].sha256,observationId:id,methodId:method.id,
      implementationSHA256:method.implementationSHA256,conditions:protocol.conditions,setting,runtimeSetting:setting,
      partition:'development',cost:1,exitCode:0,fittedOnIds:step.fittedOnIds,inputData:[members[k+1]],
      result:{metric:'response',unit:'ratio',value:values[k]}},'offline',now+k+1);
    assert.equal(receipt.conformance,'MATCHES_REGISTERED_METADATA');
  }
  validateProtocols(topic);
  const v=view();
  assert.equal(v.checks.length,0);
  assert.equal(topic.protocols.records[0].cost,3);
  // No forecast rejection or selection after freezing. Tighter construction
  // precision applies only to these three deterministic synthetic readings.
  for(const h of v.frozen.families)for(const [i,id] of fitIds.entries())
    assert.ok(Math.abs(h.predictions[id]-values[i])<=1e-8);
  const predictions=v.frozen.families.map(m=>({id:m.id,expression:m.expression,coefficients:m.coefficients,
    forecast:challenge.map((_,k)=>m.predictions[levels[k+fit.length].observationId])}));
  assert.ok(predictions.every(m=>m.forecast.every(Number.isFinite)));
  return {fitSHA256:digest(values),forecastSHA256:v.forecastSHA256,
    fitReceiptSHA256s:v.frozen.fit.map(r=>r.sha256),predictions};
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const inputs=JSON.parse(readFileSync(process.argv[2]));
  const predictions=inputs.map(values=>{
    try{return forecast(values);}
    catch(e){return {error:e.message,predictions:[]};}
  });
  writeFileSync(process.argv[3],JSON.stringify(predictions)+'\n',{flag:'wx',mode:0o600});
}

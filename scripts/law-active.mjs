// No generator, family labels, held responses or remote providers in this worker.
import assert from 'node:assert/strict';
import {createInterface} from 'node:readline';
import {sha256} from '../evaluation/identity.mjs';
import {nextObservation,registerProtocol,proposeScaling,recordExecution,validateProtocols} from '../src/director/protocol.mjs';

const date='2026-01-01T00:00:00Z',time=Date.parse(date);
const hash=x=>sha256(JSON.stringify(x));
const member=id=>({id,clusterId:id,availableAt:date,sha256:hash(['setting',id])});
const lines=createInterface({input:process.stdin})[Symbol.asyncIterator]();
const read=async()=>JSON.parse((await lines.next()).value);
const send=data=>process.stdout.write(JSON.stringify(data)+'\n');
const kind='SEGMENTED_RESPONSE_V3';
const n=await read();
for(let index=0;index<n;index++){
  const {levels,prefix,reference,tolerance,probes}=await read();
  assert.equal(prefix.length,5);
  assert.equal(levels.length,9);
  const grid=levels.concat(probes),ids=grid.map((_,i)=>'s'+i);
  const diagnostics={checks:ids.slice(3,5),probes:ids.slice(9)};
  const input={id:'response',asOf:date,question:'Which response laws remain compatible?',conditions:'Fixed synthetic reference',
    method:{id:'offline',implementationSHA256:hash('synthetic instrument')},maximumCost:6,maximumAttempts:6,
    observations:ids.map(id=>({id,unit:'V',metric:'reading',cost:1,tolerance})),
    partitions:{development:['reference',...ids].map(member),evaluation:[]},
    scaling:{kind:'RATIO_SCALE_V3',inputMetric:'setting',inputUnit:'A',requireRuntimeSetting:true,
      reference:{memberId:'reference',...reference},levels:grid.map((x,i)=>({observationId:ids[i],x})),
      induction:{kind,fitIds:ids.slice(0,3),diagnostics}}};
  let state={};
  registerProtocol(state,proposeScaling(input).protocol,'synthetic registrar',time);
  const preview=()=>nextObservation(state,'response').induction;
  let frozen=null;
  function step(i,value){
    const next=preview(),p=state.protocols.records[0];
    assert.equal(next.observationId,ids[i]);
    const setting={metric:'setting',unit:'A',value:grid[i]};
    if(i>=3){
      frozen??=next.forecastSHA256;
      assert.equal(frozen,next.forecastSHA256);
    }
    const row=recordExecution(state,{id:'reading-'+i,observationId:ids[i],protocolId:p.id,protocolSHA256:p.sha256,
      methodId:input.method.id,implementationSHA256:input.method.implementationSHA256,conditions:input.conditions,
      partition:'development',cost:1,inputData:[member(ids[i])],exitCode:0,setting,runtimeSetting:setting,
      fittedOnIds:next.fittedOnIds,...(i>=3?{forecastSHA256:frozen}:{}),result:{metric:'reading',unit:'V',value}},
      'synthetic operator',time+p.attempts.length+1);
    assert.equal(row.conformance,'MATCHES_REGISTERED_METADATA');
    state=JSON.parse(JSON.stringify(state));
  }
  function forecast(plan){
    assert.equal(plan.scientificStatus,'UNVERIFIED');
    assert.equal(plan.forecastSHA256,frozen);
    assert.deepEqual(plan.consensus.map(t=>t.position),['INTERPOLATION','INTERPOLATION','EXTRAPOLATION','EXTRAPOLATION']);
    const live=plan.frozen.families.filter(h=>plan.remaining.includes(h.id));
    const forecasts=plan.consensus.map(t=>{
      const a=live.map(h=>h.predictions[t.observationId]);
      const lo=Math.min(...a),hi=Math.max(...a);
      assert.equal(t.value,a.length&&hi-lo<=tolerance?lo+(hi-lo)/2:null);
      return t.value;
    });
    return {forecasts,initial:plan.frozen.families.length,surviving:live.length,status:plan.status};
  }
  prefix.forEach((value,i)=>step(i,value));
  const before=preview(),probe=diagnostics.probes.indexOf(before.observationId);
  if(probe===-1)assert.equal(before.observationId,null);
  send({index,probe,before:forecast(before),frozen});
  const response=await read();
  if(probe>=0)step(9+probe,response);
  else assert.equal(response,null);
  const after=preview();
  assert.equal(validateProtocols(state).attempts,probe>=0?6:5);
  assert.equal(after.checks.length,probe>=0?3:2);
  assert.equal(after.observationId,null);
  assert.deepEqual(after.frozen,before.frozen);
  send({cost:state.protocols.records[0].cost,...forecast(after)});
}

// No generator, family labels, held responses or remote providers in this worker.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {sha256} from '../evaluation/identity.mjs';
import {nextObservation,registerProtocol,proposeScaling,recordExecution,validateProtocols} from '../src/director/protocol.mjs';

const date='2026-01-01T00:00:00Z',time=Date.parse(date);
const hash=x=>sha256(JSON.stringify(x));
const member=id=>({id,clusterId:id,availableAt:date,sha256:hash(['setting',id])});
const kind=process.argv[2];
const dataset=JSON.parse(readFileSync(0,'utf8'));
const results=[];
for(const item of dataset){
  assert.deepEqual(Object.keys(item).sort(),['levels','prefix','reference','tolerance']);
  const {levels,prefix,reference,tolerance}=item;
  assert.equal(prefix.length,5);
  const ids=levels.map((_,i)=>'s'+i);
  const input={id:'response',asOf:date,question:'Which response laws remain compatible?',conditions:'Fixed synthetic reference',
    method:{id:'offline',implementationSHA256:hash('synthetic instrument')},maximumCost:5,maximumAttempts:5,
    observations:ids.map(id=>({id,unit:'V',metric:'reading',cost:1,tolerance})),
    partitions:{development:['reference',...ids].map(member),evaluation:[]},
    scaling:{kind:'RATIO_SCALE_V3',inputMetric:'setting',inputUnit:'A',requireRuntimeSetting:true,
      reference:{memberId:'reference',...reference},levels:levels.map((x,i)=>({observationId:ids[i],x})),
      induction:{kind,fitIds:ids.slice(0,3)}}};
  let state={};
  registerProtocol(state,proposeScaling(input).protocol,'synthetic registrar',time);
  const preview=()=>nextObservation(state,'response').induction;
  let frozen=null;
  for(const [i,value] of prefix.entries()){
    const next=preview(),p=state.protocols.records[0],setting={metric:'setting',unit:'A',value:levels[i]};
    if(i<3)assert.equal(next.observationId,ids[i]);
    else{
      frozen??=next.forecastSHA256;
      assert.equal(frozen,next.forecastSHA256);
    }
    const row=recordExecution(state,{id:'reading-'+i,observationId:ids[i],protocolId:p.id,protocolSHA256:p.sha256,
      methodId:input.method.id,implementationSHA256:input.method.implementationSHA256,conditions:input.conditions,
      partition:'development',cost:1,inputData:[member(ids[i])],exitCode:0,setting,runtimeSetting:setting,
      fittedOnIds:next.fittedOnIds,...(i>=3?{forecastSHA256:frozen}:{}),result:{metric:'reading',unit:'V',value}},
      'synthetic operator',time+i+1);
    assert.equal(row.conformance,'MATCHES_REGISTERED_METADATA');
    if(i===2||i===4)state=JSON.parse(JSON.stringify(state));
  }
  assert.equal(validateProtocols(state).attempts,5);
  const plan=preview();
  assert.equal(plan.forecastSHA256,frozen);
  assert.equal(plan.checks.length,2);
  assert.equal(state.protocols.records[0].cost,5);
  assert.equal(plan.scientificStatus,'UNVERIFIED');
  const live=plan.frozen.families.filter(h=>plan.remaining.includes(h.id));
  // The same external decision rule for both policies. Count any abstention
  // in the denominator. Never choose one favorable expression after scoring.
  const forecasts=ids.slice(5).map(id=>{
    const values=live.map(h=>h.predictions[id]);
    const low=Math.min(...values),high=Math.max(...values);
    const value=values.length&&high-low<=tolerance?low+(high-low)/2:null;
    if(plan.consensus){
      const p=plan.consensus.find(t=>t.observationId===id);
      assert.equal(p.value,value);
    }
    return value;
  });
  results.push({forecasts,frozen,initial:plan.frozen.families.length,surviving:live.length,status:plan.status});
}
process.stdout.write(JSON.stringify(results));

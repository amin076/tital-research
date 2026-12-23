// These families and all test settings are visible development examples.
// Do not use the resulting measurements for approval or holdout claims.
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {proposeScaling,registerProtocol,nextObservation,recordExecution} from '../src/director/protocol.mjs';

const hash=x=>createHash('sha256').update(x).digest('hex');
const implementationSHA256=hash(readFileSync(new URL(import.meta.url)));
const asOf='2026-01-01T00:00:00Z',now=Date.parse(asOf);
const member=id=>({id,clusterId:id,sha256:hash(id),availableAt:asOf});
export function setup(levels=[1.5,2,3,4],cost=3){
 const list=levels.map((x,i)=>({observationId:'probe'+i,x}));
 const spec=proposeScaling({id:'shapes',conditions:'Synthetic positive response, fixed reference',
   question:'Which forms predict a later reading?',asOf,maximumAttempts:cost,maximumCost:cost,
   observations:list.map(({observationId:id})=>({id,metric:'output',unit:'V',cost:1,tolerance:.01})),
   partitions:{development:[member('ref'),...list.map(l=>member(l.observationId))],evaluation:[member('evaluation')]},
   scaling:{kind:'RATIO_SCALE_V3',requireRuntimeSetting:true,discovery:'FROZEN_SHAPES_V1',
     reference:{memberId:'ref',x:1,y:1},levels:list,inputMetric:'input',inputUnit:'V'},
   method:{id:'simulation',implementationSHA256}}).protocol;
 const state={};registerProtocol(state,spec,'fixture',now);return state;
}
export const preview=state=>nextObservation(state,'shapes').discovery;
export function read(state,observationId,value,patch={}){
 const p=state.protocols.records[0],{spec}=p;
 const setting={metric:'input',unit:'V',value:spec.scaling.levels.find(l=>l.observationId===observationId).x};
 const {forecastSHA256}=preview(state);
 return recordExecution(state,{id:'m'+p.attempts.length,protocolId:p.id,protocolSHA256:p.sha256,
   observationId,methodId:spec.method.id,implementationSHA256:spec.method.implementationSHA256,
   partition:'development',conditions:spec.conditions,inputData:[member(observationId)],
   fittedOnIds:['ref'],setting,runtimeSetting:setting,...(forecastSHA256?{forecastSHA256}:{}),
   result:{metric:'output',unit:'V',value},cost:1,exitCode:0,...patch},'fixture',now+p.attempts.length+1);
}

export function run(){
 const designs=[['strong',.7],['weak',.12],['reverse',-.15]];
 const families=[['in-set','proportional',r=>r],['in-set','quadratic',r=>r*r],
   ...designs.flatMap(([tag,b])=>[
    ['generated','linear-response',r=>1+b*(r-1),tag],
    ['generated','log-response',r=>1+b*Math.log(r),tag],
    ['generated','reciprocal-response',r=>1+b*(1/r-1),tag],
    ['generated','power-response',r=>r**b,tag],
    ['outside','bounded',r=>1+b*Math.tanh(r-1),tag],
    ['outside','curved',r=>1+b*(r-1)+.025*(r-1)**2,tag],
    ['outside','kink',r=>1+b*(r-1)+.25*Math.max(0,r-3),tag]])];
 const output={scope:'Exposed synthetic development. Same first reading and three measurements. Two later checks per proposal. Winner means sole compatible name, not scientific acceptance.',implementationSHA256,totals:{},cases:[]};
 for(const [group,name,f,tag] of families)for(const noise of [0,.003,-.003])for(const first of [0,1])
 for(const policy of ['widest','ordered','reverse',...Array.from({length:6},(_,i)=>'uniform-'+i)]){
   // Integrate over all draws without replacement instead of relying on
   // one random seed. There are six ordered pairs after the first point.
   const state=setup(),p=state.protocols.records[0],measurements=[],seen=new Set();
   const totals=(output.totals[policy.startsWith('uniform-')?'uniform':policy]??={})[group]??={count:0,cost:0,staticUniqueWrong:0,correctUnique:0,wrongUnique:0,ambiguous:0,none:0};
   let frozen=null;
   for(let step=0;step<3;step++){
     const prior=preview(state);
     const levels=p.spec.scaling.levels;
     let order=policy==='reverse'?[...levels].reverse():levels;
     if(policy.startsWith('uniform-')){
       const available=levels.filter((_,i)=>i!==first);
       const pick=Number(policy.at(-1));
       const [a]=available.splice(Math.floor(pick/2),1);
       order=[a,available[pick%2]];
     }
     const k=step===0?levels[first].observationId:
       (policy==='widest'?prior.challenge?.observationId:null)??order.find(l=>!seen.has(l.observationId)).observationId;
     assert.ok(!seen.has(k));seen.add(k);
     if(step===1)frozen=prior.forecastSHA256;
     if(step!==0)assert.equal(prior.forecastSHA256,frozen);
     const i=levels.findIndex(l=>l.observationId===k),x=levels[i].x;
     const value=f(x)+noise*(i%2?-1:1);
     const a=read(state,k,value);
     assert.equal(a.conformance,'MATCHES_REGISTERED_METADATA');
     measurements.push({x,value});
   }
   const post=preview(JSON.parse(JSON.stringify(state)));
   assert.equal(post.forecastSHA256,frozen);assert.equal(post.scored.length,2);
   const ids=[...post.registered,...post.remaining];
   const status=!ids.length?'none':ids.length>1?'ambiguous':ids[0]===name?'correctUnique':'wrongUnique';
   totals.count++;totals.cost+=state.protocols.records[0].cost;totals[status]++;
   if(post.registered.length===1&&post.registered[0]!==name)totals.staticUniqueWrong++;
   output.cases.push({group,name,tag,noise,first,policy,measurements,ids,status});
 }
 return output;
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)console.log(JSON.stringify(run()));

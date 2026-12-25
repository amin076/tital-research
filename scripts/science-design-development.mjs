// Exposed deterministic synthetic comparison. Both arms receive the same
// measurements at any given setting and the same final gain-aware assessment.
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {proposeScaling,registerProtocol,nextObservation,recordExecution} from '../src/director/protocol.mjs';
const hash=x=>createHash('sha256').update(x).digest('hex');
const method={id:'simulation',implementationSHA256:hash(readFileSync(new URL(import.meta.url)))};
const laws={
  constant:x=>1,proportional:x=>x,quadratic:x=>x*x,inverse:x=>1/x,
  'power-0.5':Math.sqrt,'power--2':x=>1/(x*x),saturating:x=>2*x/(1+x),affine:x=>.5+.5*x,
  log:x=>1+Math.log(x),curved:x=>x+.08*(x-1)*(x-2),alias:x=>x+.1*(x-1)*(x-2)*(x-3),
  shifted:x=>1+.35*(x-1)
};
const levels=[1.08,1.5,2,3].map((x,i)=>({observationId:'level'+i,x}));
const asOf='2025-01-01T00:00:00Z',now=Date.parse(asOf);
const member=id=>({id,clusterId:id,sha256:hash(id),availableAt:asOf});
const results={method,scope:'Development only. Shared final scoring, two measurements maximum per arm.',arms:{},failures:[]};
for(const bound of [.01,.03,.05]){
  const draft=proposeScaling({id:'comparison',question:'Which law describes the response?',conditions:'Common gain and fixed reference',
    method,asOf,maximumAttempts:2,maximumCost:2,
    observations:levels.map(({observationId:id})=>({id,metric:'response',unit:'V',cost:1,tolerance:.01})),
    scaling:{kind:'RATIO_SCALE_V3',sharedGainError:bound,inputMetric:'length',inputUnit:'m',reference:{memberId:'anchor',x:1,y:1},levels},
    partitions:{development:[member('anchor'),...levels.map(l=>member(l.observationId))],evaluation:[]}});
  for(const [law,f] of Object.entries(laws))for(const shift of [-.04,-.02,0,.02,.04])for(const noise of [-.005,0,.005]){
    for(const arm of ['nominal','robust','nominalFixedCost','robustFixedCost']){
      const stats=results.arms[arm]??={cases:0,cost:0,correctUnique:0,wrongUnique:0,ambiguous:0,conflict:0,outsideWrongUnique:0};
      stats.cases++;
      let c={};
      const p=registerProtocol(c,draft.protocol,'operator',now);
      const settings=[];
      for(let i=0;i<2;i++){
        const next=nextObservation(c,p.id);
        const design=arm.startsWith('nominal')?next:next.robustDesign;
        let id=design.status==='PROPOSED'?design.observationId:design.challenge?.observationId;
        // Equal actual cost control. Fill early stops with the largest unused
        // setting, identically in both arms. Only the simulator does this.
        if(!id&&arm.endsWith('FixedCost'))id=levels.findLast(l=>!settings.includes(l.x)).observationId;
        if(!id)break;
        const index=levels.findIndex(l=>l.observationId===id),x=levels[index].x;
        const value=f(x)*(1+shift)+noise*(index%2?-1:1);
        const attempt=recordExecution(c,{id:'reading'+i,protocolId:p.id,protocolSHA256:p.sha256,observationId:id,
          methodId:method.id,implementationSHA256:method.implementationSHA256,partition:'development',conditions:p.spec.conditions,
          inputData:[member(id)],fittedOnIds:['anchor'],setting:{metric:'length',unit:'m',value:x},
          result:{metric:'response',unit:'V',value},cost:1,exitCode:0},'operator',now+i+1);
        assert.equal(attempt.conformance,'MATCHES_REGISTERED_METADATA');
        settings.push(x);
        c=JSON.parse(JSON.stringify(c));
      }
      const ids=nextObservation(c,p.id).robustDesign.possibleIds;
      const outside=!p.spec.hypotheses.some(h=>h.id===law);
      const outcome=ids.length===0?'conflict':ids.length>1?'ambiguous':ids[0]===law?'correctUnique':'wrongUnique';
      stats[outcome]++;
      stats.cost+=c.protocols.records[0].cost;
      if(outside&&outcome==='wrongUnique')stats.outsideWrongUnique++;
      if(outside?ids.length>0:outcome!=='correctUnique')
        results.failures.push({arm,bound,law,shift,noise,settings,ids,outcome});
    }
  }
}
console.log(JSON.stringify(results));

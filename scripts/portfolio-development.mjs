// Development diagnostic only. All six two-setting coincidences are swept.
// No selection method can see which generating curve was chosen.
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {proposeScaling,registerProtocol,recordExecution,nextObservation} from '../src/director/protocol.mjs';
const hash=v=>createHash('sha256').update(v).digest('hex');
const implementationSHA256=hash(readFileSync(new URL(import.meta.url)));
const asOf='2025-01-01T00:00:00Z',now=Date.parse(asOf);
const member=id=>({id,clusterId:id,sha256:hash(id),availableAt:asOf});
const levels=[1.08,1.5,2,3].map((x,i)=>({observationId:'setting'+i,x}));
const pairs=levels.flatMap((a,i)=>levels.slice(i+1).map(b=>[a.x,b.x]));
const families=[
  {name:'proportional',f:x=>x},
  {name:'affine',f:x=>(1+x)/2},
  ...pairs.flatMap(([a,b])=>[-1,1].map(sign=>({
    name:'outside-'+a+'-'+b+'-'+sign, f:x=>x+sign*.1*(x-1)*(x-a)*(x-b)
  })))
];
const report={implementationSHA256,scope:'Exposed development, shared final gain-aware assessment. No approval. Static and adaptive designs differ.',
  levels,arms:{},outsideSurvivors:[],insideErrors:[]};
for(const bound of [.01,.03,.05]){
  const spec=proposeScaling({id:'registered',conditions:'Fixed reference, common response gain',
    question:'Which registered response model survives?',method:{id:'synthetic',implementationSHA256},
    maximumAttempts:2,maximumCost:2,asOf,
    observations:levels.map(({observationId:id})=>({id,metric:'response',unit:'V',cost:1,tolerance:.01})),
    scaling:{kind:'RATIO_SCALE_V3',inputMetric:'distance',inputUnit:'m',reference:{memberId:'ref',x:1,y:1},levels,sharedGainError:bound},
    partitions:{development:[member('ref'),...levels.map(x=>member(x.observationId))],evaluation:[]}}).protocol;
  spec.questionDesign={mechanism:'Competing calibrated response curves',assumption:'One registered family is sufficient',
    falsifier:'No candidate fits both observations',failureUpdate:'Check family coverage and gain assumptions before proposing a new protocol',
    targets:spec.hypotheses.map(h=>({hypothesisId:h.id,group:h.id}))};
  const registered={},p=registerProtocol(registered,spec,'operator',now);
  const initial=nextObservation(registered,p.id,{comparePortfolio:true});
  const portfolio=initial.portfolio.steps.map(s=>s.observationId);
  assert.equal(initial.portfolio.status,'PROPOSED');
  for(const {name,f} of families)for(const shift of [-.02,0,.02])for(const noise of [-.005,0,.005]){
    const outside=name.startsWith('outside');
    for(const arm of ['nominal','interval','portfolio','endpoints']){
      const c=structuredClone(registered),used=[];
      const stats=report.arms[arm]??={cases:0,cost:0,fillers:0,inside:{},outside:{}};
      const counts=outside?stats.outside:stats.inside;
      for(let i=0;i<2;i++){
        const plan=nextObservation(c,p.id);
        const single=arm==='nominal'?plan:plan.robustDesign;
        let id=arm==='portfolio'?portfolio[i]:arm==='endpoints'?levels[i?3:0].observationId:
          single.status==='PROPOSED'?single.observationId:single.challenge?.observationId;
        // Same fixed-cost fill rule as science-design-development.mjs.
        if(!id){stats.fillers++;id=levels.findLast(l=>!used.includes(l.x)).observationId;}
        const index=levels.findIndex(l=>l.observationId===id),x=levels[index].x;
        assert.ok(!used.includes(x));used.push(x);
        const value=f(x)*(1+shift)+noise*(index%2?-1:1);
        const attempt=recordExecution(c,{id:'measurement'+i,protocolId:p.id,protocolSHA256:p.sha256,observationId:id,
          methodId:p.spec.method.id,implementationSHA256,partition:'development',conditions:spec.conditions,
          inputData:[member(id)],fittedOnIds:['ref'],setting:{metric:'distance',unit:'m',value:x},
          result:{metric:'response',unit:'V',value},cost:1,exitCode:0},'operator',now+1+i);
        assert.equal(attempt.conformance,'MATCHES_REGISTERED_METADATA');
      }
      const ids=nextObservation(c,p.id).robustDesign.possibleIds;
      const outcome=!ids.length?'conflict':ids.length>1?'ambiguous':ids[0]===name?'correctUnique':'wrongUnique';
      counts[outcome]=(counts[outcome]??0)+1;
      stats.cases++;stats.cost+=c.protocols.records[0].cost;
      if(outside?ids.length>0:outcome!=='correctUnique')
        report[outside?'outsideSurvivors':'insideErrors'].push({arm,bound,name,shift,noise,used,ids,outcome});
    }
  }
}
for(const row of Object.values(report.arms))assert.equal(row.cost,2*row.cases);
console.log(JSON.stringify(report));

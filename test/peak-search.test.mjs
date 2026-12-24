import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {balanceOptions,planPeaks,profiles,component} from '../src/director/peak-search.mjs';
import {fit,probes,targets,view,receipt} from '../scripts/shape-worker.mjs';
import {construct,setup,read,start} from '../scripts/peak-worker.mjs';
import {validateProtocols,recordExecution} from '../src/director/protocol.mjs';
import {withStore} from '../src/director/store.mjs';

const grid=[...fit,...probes,...targets];
const build=(i,arm='HISTORY')=>setup(i,arm,grid);
const cfg=s=>s.scaling.induction.mechanism.peaks;
const last=t=>t.protocols.records.at(-1);
const curve=x=>1+.16*component(profiles.doubleGaussian,.58,.28,x-1)
                 -.14*component(profiles.doubleGaussian,1.15,.35,x-1);
function finish(t,v,f=curve){
  const lock=v.forecastSHA256;
  while(v.plan){
    read(t,v,f(v.plan.x));
    v=view(t);
    assert.equal(v.forecastSHA256,lock);
  }
  return v;
}

test('two components are fitted jointly before the challenges and retain the previous roster',()=>{
  const t={},base=construct({},build(0,'PAIR'),fit.map(curve));
  const v=construct(t,build(0,'ALWAYS'),fit.map(curve));
  const {allocation:a,stats}=v.frozen.search.peak;
  assert.equal(a.baseCount,base.remaining.length);
  assert.deepEqual(v.frozen.families.slice(0,a.baseCount),base.frozen.families);
  assert.ok(stats.attempts>0&&stats.attempts<=stats.limit);
  assert.ok(v.mechanisms.includes('doubleGaussian'));
  for(const h of v.frozen.families.slice(a.baseCount)){
    const {c1,w1,c2,w2}=h.nonlinear;
    const [s,b,c]=h.coefficients,fn=profiles[h.mechanism];
    assert.ok(c1<c2&&w1>0&&w2>0);
    for(const [i,x] of fit.entries()){
      const y=1+s*(x-1)+b*component(fn,c1,w1,x-1)+c*component(fn,c2,w2,x-1);
      assert.ok(Math.abs(y-curve(x))<=.01);
      assert.ok(Math.abs(y-h.predictions['f'+i])<1e-13);
    }
  }
  v.frozen.families.at(-1).coefficients[0]=999;
  const result=finish(t,view(t));
  assert.equal(result.spent,10);
  assert.equal(result.scientificStatus,'UNVERIFIED');
  assert.ok(result.mechanisms.includes('doubleGaussian'));
});

test('registered search cap survives a complete miss and cannot be refreshed by changing slots',()=>{
  const t={},s=build(0);
  cfg(s).slots=1;
  // One slot across six reserves it for later on this boundary case.
  const conservative=construct({},structuredClone(s),fit.map(curve)).frozen.search.peak.allocation;
  assert.ok(!conservative.used&&conservative.signal<conservative.threshold);
  cfg(s).profiles=5;
  const v=construct(t,s,fit.map(curve));
  assert.ok(v.frozen.search.peak.allocation.used);
  finish(t,v,()=>100);
  assert.equal(view(t).status,'ALL_REJECTED_BY_MEASUREMENT');
  assert.throws(()=>start(t,build(1)),/history/);
  const next=build(1);cfg(next).slots=1;cfg(next).profiles=5;
  const again=construct(t,next,fit.map(curve));
  assert.equal(again.frozen.search.peak.allocation.left,0);
  assert.equal(again.frozen.search.peak.stats,null);
  assert.equal(again.lessons[0].peak.peakSurvived,false);
  assert.equal(again.frozen.search.peak.allocation.wasted,1);
  last(t).lessons[0].peak.used=false;
  assert.throws(()=>validateProtocols(t),/lessons/);
});

test('empty-fit policy only spends on empty construction, lessons never replace receipts',()=>{
  const t={},v=construct(t,build(0,'EMPTY'),fit.map(x=>1+.05*(x-1)));
  assert.ok(v.remaining.length);
  assert.equal(v.frozen.search.peak.allocation.used,false);
  assert.equal(v.frozen.search.peak.stats,null);
  assert.throws(()=>start(t,build(1,'EMPTY')),/history/);
  const a=receipt(t,v,1);
  a.experimentSHA256='f'.repeat(64);
  assert.equal(recordExecution(t,a,'test',Date.parse(last(t).registeredAt)+99).conformance,'NEEDS_REVIEW');
  assert.throws(()=>start(t,build(1,'EMPTY')),/history/);
});

test('closed series, reused input, grid drift and a changed policy cannot reopen an allocation',()=>{
  const t={};
  const v=construct(t,build(0),fit.map(curve));
  finish(t,v);
  for(const mutate of [
    s=>{s.scaling.levels[0].x=.38;},
    s=>{cfg(s).design='BALANCED';},
    s=>{s.partitions.development[0].clusterId=last(t).spec.partitions.development[0].clusterId;},
    s=>{s.method.id='changed';}
  ]){
    const s=build(1);mutate(s);
    assert.throws(()=>start(t,s),/history/);
  }
  const small={},a=build(0);
  cfg(a).profiles=cfg(a).slots=1;
  finish(small,construct(small,a,fit.map(curve)));
  assert.throws(()=>start(small,build(1)),/limit|history/);
  assert.equal(start(small,a).id,'run-0');
  for(const bad of [{profiles:7},{slots:0},{profiles:1},{mode:'ALWAYS'},{probes:[]}]){
    const s=build(0);Object.assign(cfg(s),bad);
    assert.throws(()=>start({},s));
  }
});

test('only a comparable historical outcome changes the signal threshold decision',()=>{
  const x=[1,2,3,4,5,6,7,8],y=x.map(u=>u*.06),eps=x.map(()=>.01);
  const a={profiles:6,slots:4,mode:'HISTORY'};
  const lesson={used:true,empty:true,turns:0,baseSurvived:false,peakSurvived:false};
  const plan=(mode,peak)=>planPeaks({...a,mode},x,y,eps,[],[{peak}]);
  assert.equal(plan('SIGNAL',lesson).used,true);
  assert.equal(plan('HISTORY',lesson).used,false);
  assert.equal(plan('HISTORY',{...lesson,peakSurvived:true}).used,true);
  assert.equal(plan('HISTORY',{...lesson,turns:5}).update,0);
});

test('worst-case count uses closed intervals and deduplicates tied predictions',()=>{
  const options=[{observationId:'p',cost:1,tolerance:.01,score:0,conflicts:2}];
  const rows=[1,1,1.02,1.06].map(x=>({predictions:{p:x,t:x}}));
  balanceOptions(options,rows,[{id:'t'}]);
  assert.equal(options[0].patterns,3);
  assert.equal(options[0].worstSurvivors,2);
  assert.ok(Math.abs(options[0].score-1/3)<1e-12);
});

for(const ext of ['json','sqlite'])test('replay peak lessons and resume with identical allocated plan in '+ext,async ctx=>{
  const dir=await mkdtemp(join(tmpdir(),'tital-peaks-'));
  ctx.after(()=>rm(dir,{recursive:true,force:true}));
  const path=join(dir,'study.'+ext);
  const t={};
  finish(t,construct(t,build(0,'BALANCED'),fit.map(curve)));
  const v=construct(t,build(1,'BALANCED'),fit.map(curve));
  assert.ok(v.frozen.search.peak.allocation.rescues===1);
  const a=read(t,v,curve(v.plan.x)),before=view(t);
  assert.ok(before.plan);
  await withStore(path,(_,save)=>save({companies:[t],runs:[],policy:{maxRuns:5,tasksPerTick:1}}));
  await withStore(path,async state=>{
    const topic=state.companies[0];
    assert.deepEqual(view(topic),before);
    assert.deepEqual(recordExecution(topic,a.receipt,'synthetic'),a);
    finish(topic,view(topic));
    assert.equal(validateProtocols(topic).attempts,20);
  });
});

test('mixed search keeps both kernel orders, with the same bound and frozen targets',()=>{
  const t={},s=build(0,'MIX_FULL');
  const f=x=>1+.18*component(profiles.doubleGaussian,.6,.24,x-1)
                  -.145*component(profiles.doubleLorentz,1.1,.26,x-1);
  const v=construct(t,s,fit.map(f));
  assert.ok(v.frozen.search.peak.stats.attempts<=32000);
  assert.ok(v.mechanisms.includes('gaussianLorentz'));
  assert.ok(v.frozen.families.filter(h=>h.mechanism==='gaussianLorentz')
    .every(h=>h.expression.includes('J(t)=1/(1+t^2)')));
  const end=finish(t,v,f);
  assert.equal(end.forecastSHA256,v.forecastSHA256);
  assert.equal(end.spent,10);
});

test('matched transfer uses earlier shape and verified checks, replay rejects forged history',()=>{
  const t={};
  finish(t,construct(t,build(0,'MIX_MATCHED'),fit.map(curve)));
  const v=construct(t,build(1,'MIX_MATCHED'),fit.map(curve));
  const a=v.frozen.search.peak.allocation;
  assert.equal(a.matches.length,1);
  assert.ok(a.matches[0].weight>.999&&a.update>0);
  assert.equal(a.matches[0].source,'run-0');
  assert.deepEqual(view(JSON.parse(JSON.stringify(t))),v);
  last(t).lessons[0].peak.shape.fill(0);
  assert.throws(()=>validateProtocols(t),/lessons/);
});

test('only earlier fully challenged geometry transfers, amplitudes are fitted again',()=>{
  const t={};
  function spec(i){
    const s=build(i,'SURVIVORS');
    cfg(s).profiles=2;cfg(s).slots=1;
    return s;
  }
  const first=finish(t,construct(t,spec(0),fit.map(curve)));
  assert.ok(first.remaining.length>0);
  const changed=x=>1+.82*(curve(x)-1)+.017*(x-1);
  const next=construct(t,spec(1),fit.map(changed));
  const {allocation,stats,replay}=next.frozen.search.peak;
  assert.equal(allocation.left,0);
  assert.equal(stats,null);
  assert.ok(replay.borrowed>0&&replay.borrowed<=6);
  assert.equal(replay.attempts,12);
  const prior=first.frozen.families.filter(h=>first.remaining.includes(h.id));
  for(const {source,name,p} of replay.templates.filter(h=>h.source)){
    assert.equal(source,'run-0');
    assert.ok(prior.some(h=>h.mechanism===name&&p.every((v,k)=>v===Object.values(h.nonlinear)[k])));
  }
  const newLaws=next.frozen.families.slice(allocation.baseCount);
  assert.ok(newLaws.length>0);
  for(const h of newLaws){
    assert.ok(fit.every((x,j)=>Math.abs(changed(x)-h.predictions['f'+j])<=.01));
    assert.ok(!prior.some(a=>JSON.stringify(a.coefficients)===JSON.stringify(h.coefficients)));
  }
  assert.deepEqual(view(JSON.parse(JSON.stringify(t))),next);
  last(t).lessons[0].peak.templates[0].p[0]+=.05;
  assert.throws(()=>validateProtocols(t),/lessons/);
});

test('no inheritance after rejection and no hidden reallocation of a failed search',()=>{
  const t={};
  function spec(i){
    const s=build(i,'SURVIVORS');cfg(s).profiles=2;cfg(s).slots=1;return s;
  }
  finish(t,construct(t,spec(0),fit.map(curve)),()=>100);
  const v=construct(t,spec(1),fit.map(curve));
  assert.equal(v.frozen.search.peak.replay.borrowed,0);
  assert.equal(v.frozen.search.peak.replay.templates.length,12);
  assert.equal(v.frozen.search.peak.allocation.used,false);
  assert.deepEqual(v.lessons[0].peak.templates,[]);
  const s=build(0,'SURVIVORS');
  cfg(s).mode='MATCHED';
  assert.throws(()=>start({},s),/Template reuse/);
});

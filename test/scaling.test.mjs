import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {proposeScaling,registerProtocol,nextObservation,recordExecution,validateProtocols} from '../src/director/protocol.mjs';
const digest=s=>createHash('sha256').update(s).digest('hex');
const member=id=>({id,clusterId:id,sha256:digest(id),availableAt:'2025-01-01T00:00:00Z'});
function input(){
  return {id:'scale-1',question:'How does time vary with distance?',conditions:'Fixed speed, common clock',
    asOf:'2025-02-01T00:00:00Z',method:{id:'timer',implementationSHA256:digest('timer')},
    observations:['near','far'].map((id,i)=>({id,unit:'s',metric:'time',cost:i+1,tolerance:.01})),
    partitions:{development:[member('anchor'),member('trial')],evaluation:[member('reserve')]},
    maximumAttempts:2,maximumCost:4,scaling:{kind:'RATIO_SCALE_V1',inputMetric:'distance',inputUnit:'m',
      reference:{memberId:'anchor',x:5,y:12},levels:[{observationId:'near',x:5},{observationId:'far',x:10}]}};
}
function receipt(p,value){
  return {id:'measurement',protocolId:p.id,protocolSHA256:p.sha256,observationId:'far',methodId:'timer',
    implementationSHA256:digest('timer'),conditions:p.spec.conditions,partition:'development',exitCode:0,cost:2,
    setting:{metric:'distance',unit:'m',value:10},inputData:[member('trial')],result:{metric:'time',unit:'s',value},fittedOnIds:['anchor']};
}
test('generated contrasts discriminate at equal cost and remain unverified after restoration',()=>{
  const draft=proposeScaling(input());
  assert.equal(draft.next.observationId,'far');
  assert.equal(draft.next.separatedPairs,6);
  assert.deepEqual(draft.protocol.hypotheses.map(h=>h.predictions.far),[12,24,6,48]);
  for(const [value,expected] of [[12,'constant'],[24,'proportional'],[6,'inverse'],[48,'quadratic'],[19,null]]){
    const c={},p=registerProtocol(c,draft.protocol,'operator');
    assert.equal(p.sha256,draft.next.protocolSHA256);
    const result=recordExecution(c,receipt(p,value),'operator');
    assert.equal(result.scientificStatus,'UNVERIFIED');
    const restored=JSON.parse(JSON.stringify(c));
    assert.equal(validateProtocols(restored).attempts,1);
    const plan=nextObservation(restored,p.id);
    assert.deepEqual(plan.compatibleHypothesisIds,expected?[expected]:[]);
    assert.equal(plan.status,expected?'REVIEW_SINGLE_REMAINING_HYPOTHESIS':'REVIEW_CONFLICTING_PREDICTIONS');
    assert.equal(restored.protocols.records[0].cost,2);
  }
});
test('inadmissible references, units and levels fail before registration',()=>{
  for(const change of [
    d=>d.scaling.reference.memberId='reserve',
    d=>d.partitions.development[0].availableAt='2026-01-01T00:00:00Z',
    d=>d.scaling.reference.x=0,d=>d.observations[0].unit='ms',
    d=>d.scaling.levels[1].observationId='near',d=>d.scaling.levels[0].x=Number.MAX_VALUE
  ]){const d=input();change(d);assert.throws(()=>proposeScaling(d));}
  const {protocol}=proposeScaling(input());
  protocol.hypotheses[0].predictions.far=42;
  assert.throws(()=>registerProtocol({},protocol,'operator'),/Predictions differ/);
});
test('reusing a calibration or omitting its identity never eliminates rivals',()=>{
  for(const patch of [{setting:{metric:'distance',unit:'cm',value:10}},{setting:{metric:'distance',unit:'m',value:8}},{inputData:[member('anchor')]},{inputData:[]},{fittedOnIds:[]}]){
    const c={},p=registerProtocol(c,proposeScaling(input()).protocol,'operator');
    const r=recordExecution(c,{...receipt(p,24),...patch},'operator');
    assert.equal(r.conformance,'NEEDS_REVIEW');
    assert.equal(nextObservation(c,p.id).compatibleHypothesisIds.length,4);
  }
});
test('wide tolerances cause abstention without spending a measurement',()=>{
  const d=input();d.observations.forEach(o=>o.tolerance=100);
  assert.equal(proposeScaling(d).next.status,'NEEDS_DISCRIMINATING_OBSERVATION');
});

test('proposal action respects topic conditions and never mutates the store',async t=>{
  const {mkdtemp,rm,readFile}=await import('node:fs/promises');
  const {join}=await import('node:path');
  const {tmpdir}=await import('node:os');
  const {createDirector}=await import('../src/director/model.mjs');
  const {addTopic}=await import('../src/director/topics.mjs');
  const {withStore}=await import('../src/director/store.mjs');
  const {scientificActions}=await import('../src/director/research-controls.mjs');
  const dir=await mkdtemp(join(tmpdir(),'tital-scaling-'));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  const path=join(dir,'state.json'),design=input();
  const state={...createDirector(),domain:'GENERAL'};
  const topic=addTopic(state,{name:'Synthetic timing',question:design.question,conditions:design.conditions});
  await withStore(path,(_,save)=>save(state));
  const [schema,run]=scientificActions(path).research_propose_scaling;
  const before=await readFile(path,'utf8');
  const request=schema.parse({topicId:topic.id,design});
  assert.equal((await run(request)).next.observationId,'far');
  request.design.conditions='Variable speed';
  await assert.rejects(run(request),/fixed topic conditions/);
  assert.equal(await readFile(path,'utf8'),before);
});

test('a single survivor gets a prospective challenge only at an affordable novel setting',()=>{
  const d=input();
  d.scaling.kind='RATIO_SCALE_V2';
  d.partitions.development.push(member('fresh'));
  d.maximumAttempts=3;
  d.observations.push({...d.observations[0],id:'beyond'}, {...d.observations[0],id:'out-of-budget',cost:3});
  d.scaling.levels.push({observationId:'beyond',x:15},{observationId:'out-of-budget',x:100});
  const c={},p=registerProtocol(c,proposeScaling(d).protocol,'operator');
  recordExecution(c,receipt(p,24),'operator');
  const saved=JSON.parse(JSON.stringify(c));
  const next=nextObservation(saved,p.id);
  assert.equal(next.status,'REVIEW_SINGLE_REMAINING_HYPOTHESIS');
  assert.equal(next.challenge.observationId,'beyond');
  assert.equal(next.challenge.expected,36);
  assert.equal(next.challenge.requiresReview,true);
  assert.deepEqual(saved,c);
  const nextReceipt={...receipt(p,60),id:'challenge',observationId:'beyond',cost:1,
    setting:{metric:'distance',unit:'m',value:15}};
  // The instrument data at a second setting must not be the original data again.
  const reused=recordExecution(saved,nextReceipt,'operator');
  assert.equal(reused.conformance,'NEEDS_REVIEW');
  assert.ok(reused.issues.includes('SCALING_REUSED_INPUT'));
  assert.equal(validateProtocols(saved).attempts,2);
  const fresh=recordExecution(c,{...nextReceipt,inputData:[member('fresh')]},'operator');
  assert.equal(fresh.conformance,'MATCHES_REGISTERED_METADATA');
  assert.equal(nextObservation(c,p.id).status,'REVIEW_CONFLICTING_PREDICTIONS');
});

test('V3 discriminates preregistered shapes and rejects an unmodelled response',()=>{
  for(const [powers,value,id] of [[undefined,12*Math.sqrt(2),'power-0.5'],[undefined,3,'power--2'],
    [undefined,16,'saturating'],[undefined,18,'affine'],[[3,-0.75],96,'power-3'],
    [[3,-0.75],12/2**0.75,'power--0.75'],[undefined,96,null]]){
    const d=input();
    d.scaling.kind='RATIO_SCALE_V3';
    if(powers)d.scaling.powers=powers;
    const c={},draft=proposeScaling(d),p=registerProtocol(c,draft.protocol,'operator');
    assert.equal(draft.next.separatedPairs,28);
    assert.equal(recordExecution(c,receipt(p,value),'operator').scientificStatus,'UNVERIFIED');
    const saved=JSON.parse(JSON.stringify(c));
    assert.equal(validateProtocols(saved).attempts,1);
    assert.deepEqual(nextObservation(saved,p.id).compatibleHypothesisIds,id?[id]:[]);
  }
});
test('V3 refuses duplicate, nonfinite, excessive or retroactively changed powers',()=>{
  const d=input();
  d.scaling.powers=[3];
  assert.throws(()=>proposeScaling(d));
  d.scaling.kind='RATIO_SCALE_V3';
  for(const powers of [[1],[3,3],[Infinity],[13],[3,4,5]]){
    d.scaling.powers=powers;
    assert.throws(()=>proposeScaling(d));
  }
  d.scaling.powers=[3];
  const {protocol}=proposeScaling(d);
  protocol.scaling.powers=[4];
  assert.throws(()=>registerProtocol({},protocol,'operator'),/Predictions differ/);
});

test('V3 bounds an unregistered exponent without fitting it into the registered predictions',()=>{
  const d=input();
  d.scaling.kind='RATIO_SCALE_V3';
  d.scaling.levels[0].x=2.5;
  d.partitions.development.push(member('fresh'));
  const c={},p=registerProtocol(c,proposeScaling(d).protocol,'operator');
  assert.equal(nextObservation(c,p.id).powerSensitivity.status,'UNCONSTRAINED');
  recordExecution(c,receipt(p,96),'operator');
  const first=nextObservation(c,p.id);
  assert.deepEqual(first.compatibleHypothesisIds,[]);
  assert.equal(first.powerSensitivity.status,'BOUNDED');
  assert.ok(first.powerSensitivity.lower<3&&first.powerSensitivity.upper>3);
  assert.ok(first.powerSensitivity.lower>2.99&&first.powerSensitivity.upper<3.01);
  for(const [value,status] of [[1.5,'BOUNDED'],[6,'CONFLICT'],[-1,'CONFLICT']]){
    const saved=structuredClone(c);
    recordExecution(saved,{...receipt(p,value),id:'other',observationId:'near',cost:1,
      setting:{metric:'distance',unit:'m',value:2.5},inputData:[member('fresh')]},'operator');
    const plan=nextObservation(JSON.parse(JSON.stringify(saved)),p.id);
    assert.equal(plan.status,'BUDGET_EXHAUSTED');
    assert.equal(plan.powerSensitivity.status,status);
    assert.equal(plan.powerSensitivity.scientificStatus,'UNVERIFIED');
  }
});
test('V3 sensitivity excludes evaluation outcomes and invalid receipts',()=>{
  const d=input();
  d.scaling.kind='RATIO_SCALE_V3';
  const c={},p=registerProtocol(c,proposeScaling(d).protocol,'operator');
  recordExecution(c,{...receipt(p,96),partition:'evaluation',inputData:[member('reserve')]},'operator');
  recordExecution(c,{...receipt(p,6),id:'bad',inputData:[member('anchor')]},'operator');
  assert.deepEqual(nextObservation(c,p.id).powerSensitivity.developmentAttemptIds,[]);
});

test('V3 sensitivity agrees with forward scoring at tolerance boundaries',()=>{
  for(const ratio of [.15,.4,.9,1.01,1.5,2.7,5])for(const power of [-7.25,-3,-.75,.1,1.37,3,6.8]){
    const d=input(),x=5*ratio,y=12*ratio**power;
    d.scaling.kind='RATIO_SCALE_V3';
    d.scaling.levels[1].x=x;
    d.observations[1].tolerance=.01*y;
    const c={},p=registerProtocol(c,proposeScaling(d).protocol,'operator');
    const measurement=receipt(p,y);
    measurement.setting.value=x;
    recordExecution(c,measurement,'operator');
    const {lower,upper}=nextObservation(c,p.id).powerSensitivity;
    assert.ok(lower<=power&&upper>=power);
    for(let i=-120;i<=120;i++){
      const q=i/10;
      assert.equal(lower<=q&&q<=upper,Math.abs(12*(x/5)**q-y)<=.01*y);
    }
  }
});

test('shared calibration diagnostic preserves nominal failures across shifted power responses',()=>{
  let cases=0;
  for(const ratio of [.15,.4,.9,1.01,1.5,2.7,5])for(const power of [-7.25,-3,-.75,.1,1.37,3,6.8])for(const bias of [-.03,.03]){
    const d=input(),x=5*ratio,y=12*ratio**power;
    Object.assign(d.scaling,{kind:'RATIO_SCALE_V3',powers:[power],sharedGainError:.03});
    d.scaling.levels[1].x=x;
    d.observations[1].tolerance=.01*y;
    const c={},p=registerProtocol(c,proposeScaling(d).protocol,'operator');
    const r=receipt(p,y*(1+bias));
    r.setting.value=x;
    recordExecution(c,r,'operator');
    const plan=nextObservation(c,p.id),id='power-'+power;
    assert.ok(!plan.compatibleHypothesisIds.includes(id));
    const row=plan.gainSensitivity.hypotheses.find(h=>h.id===id);
    assert.ok(row.lower<=1+bias&&row.upper>=1+bias);
    assert.equal(plan.gainSensitivity.scientificStatus,'UNVERIFIED');
    cases++;
  }
  assert.equal(cases,98);
});

test('gain cannot be refitted per observation or learned from evaluation data',()=>{
  const d=input();
  d.scaling.sharedGainError=.04;
  assert.throws(()=>proposeScaling(d));
  d.scaling.kind='RATIO_SCALE_V3';
  d.partitions.development.push(member('fresh'));
  const c={},p=registerProtocol(c,proposeScaling(d).protocol,'operator');
  const gain=s=>nextObservation(s,p.id).gainSensitivity;
  const held=structuredClone(c);
  recordExecution(held,{...receipt(p,100),partition:'evaluation',inputData:[member('reserve')]},'operator');
  assert.deepEqual(gain(held),gain(c));
  recordExecution(c,receipt(p,24*1.03),'operator');
  for(const factor of [1.03,.97,1.07]){
    const saved=JSON.parse(JSON.stringify(c));
    recordExecution(saved,{...receipt(p,12*factor),id:'other',observationId:'near',cost:1,
      setting:{metric:'distance',unit:'m',value:5},inputData:[member('fresh')]},'operator');
    const hypothesis=gain(saved).hypotheses.find(h=>h.id==='proportional');
    assert.equal(hypothesis.status,factor===1.03?'BOUNDED':'CONFLICT');
  }
});

test('shared gain changes the discriminating setting and can require abstention',()=>{
  const d=input();
  Object.assign(d.scaling,{kind:'RATIO_SCALE_V3',sharedGainError:.12});
  d.scaling.levels[0].x=5.4;
  const draft=proposeScaling(d);
  assert.equal(draft.next.observationId,'near');
  assert.equal(draft.next.robustDesign.observationId,'far');
  const c={},p=registerProtocol(c,draft.protocol,'operator');
  recordExecution(c,receipt(p,24),'operator');
  assert.equal(nextObservation(c,p.id).robustDesign.status,'NEEDS_FRESH_INPUT');
  d.scaling.levels[1].x=5.3;
  d.scaling.sharedGainError=.4;
  assert.equal(proposeScaling(d).next.robustDesign.status,'NEEDS_DISCRIMINATING_OBSERVATION');
});

test('registered group contrast respects shared calibration and excludes the reference from the plan',()=>{
  const d=input();
  Object.assign(d.scaling,{kind:'RATIO_SCALE_V3',sharedGainError:.12});
  d.scaling.levels[0].x=5.4;
  const targets=proposeScaling(d).protocol.hypotheses.map(h=>({hypothesisId:h.id,group:h.id}));
  d.questionDesign={mechanism:'Power response',assumption:'Fixed reference',falsifier:'No change',
    failureUpdate:'Review sensor and candidate family',targets};
  const c={},p=registerProtocol(c,proposeScaling(d).protocol,'operator');
  const get=()=>nextObservation(c,p.id,{comparePortfolio:true}).portfolio;
  assert.equal(get().basis,'SHARED_GAIN_INTERVALS');
  assert.deepEqual(get().steps,[{observationId:'far',inputId:'trial'}]);
  recordExecution(c,receipt(p,24),'operator');
  assert.equal(get().status,'NEEDS_FRESH_INPUT');
});

test('witness outside the family survives restart, skips held-out outcomes and cannot consume budget',()=>{
  const d=input();d.scaling.kind='RATIO_SCALE_V3';d.scaling.levels[0].x=6;d.maximumAttempts=1;
  const c={},p=registerProtocol(c,proposeScaling(d).protocol,'operator');
  const preview=state=>nextObservation(state,p.id,{comparePortfolio:true});
  assert.equal(preview(c).familyWitness,undefined);
  const hold=structuredClone(c);
  recordExecution(hold,{...receipt(p,24),partition:'evaluation',inputData:[member('reserve')]},'operator');
  assert.equal(preview(hold).familyWitness,undefined);
  recordExecution(c,receipt(p,24),'operator');
  const before=JSON.stringify(c),result=preview(JSON.parse(before));
  assert.equal(result.status,'BUDGET_EXHAUSTED');
  assert.equal(result.portfolio.status,'NO_REGISTERED_QUESTION_DESIGN');
  const w=result.familyWitness;
  assert.equal(w.hypothesisId,'proportional');
  assert.deepEqual(w.anchors,[5,10]);
  assert.deepEqual(w.developmentAttemptIds,['measurement']);
  assert.equal(w.example.x,6);
  const alternative=x=>{
    const gap=Math.min(...w.anchors.map(a=>Math.abs(Math.log(x/a))));
    return (12*(x/5))*(1+.1*gap/(1+gap));
  };
  for(const a of w.anchors)assert.equal(alternative(a),12*(a/5));
  assert.ok(Math.abs(w.example.alternative-alternative(6))<1e-10);
  assert.equal(w.example.separatedAtNominalTolerance,true);
  assert.equal(nextObservation(c,p.id).familyWitness,undefined);
  assert.equal(before,JSON.stringify(c));
});

test('four requested settings held at one value keep three failures and only one usable observation',()=>{
  const d=input(),values=[2,3,4,5];
  d.scaling.kind='RATIO_SCALE_V3';d.scaling.requireRuntimeSetting=true;
  d.scaling.levels=values.map(x=>({observationId:'x'+x,x}));
  d.observations=values.map(x=>({id:'x'+x,unit:'s',metric:'time',cost:1,tolerance:.01}));
  d.partitions.development=[member('anchor'),...values.map(x=>member('trial'+x))];
  d.maximumAttempts=4;
  const c={},p=registerProtocol(c,proposeScaling(d).protocol,'operator');
  for(const x of values){
    const a=recordExecution(c,{...receipt(p,12),cost:1,id:'trial'+x,inputData:[member('trial'+x)],
      observationId:'x'+x,setting:{metric:'distance',unit:'m',value:x},
      runtimeSetting:{metric:'distance',unit:'m',value:2}},'operator');
    if(x===2)assert.equal(a.conformance,'MATCHES_REGISTERED_METADATA');
    else {assert.deepEqual(a.issues,['RUNTIME_SETTING_MISMATCH']);assert.deepEqual(a.consistency,[]);}
  }
  const state=JSON.parse(JSON.stringify(c));
  const out=nextObservation(state,p.id,{comparePortfolio:true});
  assert.equal(out.status,'BUDGET_EXHAUSTED');
  assert.equal(state.protocols.records[0].cost,4);
  assert.deepEqual(out.settingCoverage.covered,['x2']);
  assert.equal(out.settingCoverage.distinctValues,1);
  assert.deepEqual(out.settingCoverage.remaining,['x3','x4','x5']);
  assert.deepEqual(out.settingCoverage.mismatches,['trial3','trial4','trial5']);
  assert.deepEqual(out.feedback.development.map(r=>r.attemptId),['trial2']);
  assert.equal(out.scientificStatus??out.settingCoverage.scientificStatus,'UNVERIFIED');
});
test('declared runtime capture requires a reading, excludes held-out input and retains bad units',()=>{
  for(const runtimeSetting of [undefined,{metric:'distance',unit:'mm',value:10},{metric:'length',unit:'m',value:10}]){
    const d=input();d.scaling.requireRuntimeSetting=true;
    const c={},p=registerProtocol(c,proposeScaling(d).protocol,'operator');
    const r=recordExecution(c,{...receipt(p,24),...(runtimeSetting?{runtimeSetting}:{})},'operator');
    assert.deepEqual(r.issues,[runtimeSetting?'RUNTIME_SETTING_MISMATCH':'NO_RUNTIME_SETTING']);
    assert.equal(nextObservation(c,p.id).compatibleHypothesisIds.length,4);
    recordExecution(c,{...receipt(p,15),id:'held',partition:'evaluation',inputData:[member('reserve')],
      runtimeSetting:{metric:'distance',unit:'m',value:10}},'operator');
    const out=nextObservation(c,p.id,{comparePortfolio:true});
    assert.deepEqual(out.settingCoverage.covered,[]);
    assert.equal(out.feedback.excludedEvaluation,1);
  }
});

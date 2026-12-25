import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {registerProtocol,recordExecution,nextObservation,protocolStatus,validateProtocols} from '../src/director/protocol.mjs';
const SHA='a'.repeat(64), DATA='b'.repeat(64), EVALUATION_DATA='d'.repeat(64), T=Date.parse('2026-01-01T00:00:00Z');
const spec=()=>({id:'flow-study-v1',question:'Which registered flow response differs?',conditions:'Fixed pressure, same fluid and temperature',asOf:'2026-01-01T00:00:00Z',method:{id:'measured-flow',implementationSHA256:SHA},
 observations:[{id:'low',metric:'flow',unit:'L/s',cost:1,tolerance:.05},{id:'high',metric:'flow',unit:'L/s',cost:2,tolerance:.05}],
 hypotheses:[{id:'linear',statement:'Proportional flow',predictions:{low:1,high:4}},{id:'saturating',statement:'Flow saturation',predictions:{low:1,high:2}}],
 partitions:{development:[{id:'d1',clusterId:'development-installation',sha256:DATA,availableAt:'2025-12-01T00:00:00Z'}],evaluation:[{id:'e1',clusterId:'heldout-installation',sha256:EVALUATION_DATA,availableAt:'2025-12-15T00:00:00Z'}]},maximumAttempts:4,maximumCost:8});
function setup(){const c={};return {c,p:registerProtocol(c,spec(),'operator',T)};}
function execution(p,patch={}){return {id:'attempt1',protocolId:p.id,protocolSHA256:p.sha256,observationId:'high',methodId:'measured-flow',implementationSHA256:SHA,conditions:p.spec.conditions,partition:'evaluation',exitCode:0,cost:2,inputData:p.spec.partitions.evaluation,result:{metric:'flow',unit:'L/s',value:4},fittedOnIds:['d1'],...patch};}
test('protocol registration rejects dependent train/test clusters before mutation',()=>{
 const c={},p=spec();p.partitions.evaluation[0].clusterId=p.partitions.development[0].clusterId;
 assert.throws(()=>registerProtocol(c,p,'operator',T),/clusters/);assert.deepEqual(c,{});
});
test('renaming an identical development artifact cannot make it held-out evaluation data',()=>{
 const c={},p=spec();p.partitions.evaluation[0].sha256=p.partitions.development[0].sha256;
 assert.notEqual(p.partitions.evaluation[0].id,p.partitions.development[0].id);assert.notEqual(p.partitions.evaluation[0].clusterId,p.partitions.development[0].clusterId);
 assert.throws(()=>registerProtocol(c,p,'operator',T),/Identical artifact content/);assert.deepEqual(c,{});
});
test('protocol registration preserves frozen bytes and rejects silent changes',()=>{
 const c={},input=spec(),p=registerProtocol(c,input,'operator',T);input.conditions='Changed';
 assert.equal(c.protocols.records[0].spec.conditions,p.spec.conditions);
 assert.throws(()=>registerProtocol(c,input,'operator',T),/immutable/);
 assert.equal(registerProtocol(c,spec(),'operator',T).sha256,p.sha256);assert.equal(c.protocols.records.length,1);
});
test('successful process with another method is not accepted as registered execution',()=>{
 const {c,p}=setup();const r=recordExecution(c,execution(p,{methodId:'simpler-substitute'}),'operator',T);
 assert.equal(r.receipt.exitCode,0);assert.equal(r.conformance,'NEEDS_REVIEW');assert.ok(r.issues.includes('METHOD_MISMATCH'));assert.equal(r.scientificStatus,'UNVERIFIED');assert.deepEqual(r.consistency,[]);
});
test('wrong units, changed conditions and a modified data version are separate failures',()=>{
 const {c,p}=setup();const r=recordExecution(c,execution(p,{conditions:'Changed pressure',inputData:[{...p.spec.partitions.evaluation[0],sha256:'c'.repeat(64)}],result:{metric:'flow',unit:'mL/s',value:4}}),'operator',T);
 assert.deepEqual(r.issues.sort(),['CONDITIONS_CHANGED','INPUT_VERSION_OR_AVAILABILITY_CHANGED','METRIC_OR_UNIT_MISMATCH'].sort());
});
test('future information and fitting on heldout examples are not permitted',()=>{
 const {c,p}=setup();const r=recordExecution(c,execution(p,{inputData:[{...p.spec.partitions.evaluation[0],availableAt:'2026-02-01T00:00:00Z'}],fittedOnIds:['e1']}),'operator',T);
 assert.ok(r.issues.includes('FUTURE_INFORMATION'));assert.ok(r.issues.includes('FIT_OUTSIDE_DEVELOPMENT'));
});
test('training on future development data is detected even when evaluation inputs are available',()=>{
 const c={},input=spec();input.partitions.development[0].availableAt='2026-02-01T00:00:00Z';
 const p=registerProtocol(c,input,'operator',T),r=recordExecution(c,execution(p),'operator',T);
 assert.ok(r.issues.includes('FUTURE_FIT_INFORMATION'));assert.equal(r.conformance,'NEEDS_REVIEW');assert.deepEqual(r.consistency,[]);
});
test('numerical agreement remains distinct from scientific verification',()=>{
 const {c,p}=setup();const r=recordExecution(c,execution(p),'operator',T);
 assert.equal(r.conformance,'MATCHES_REGISTERED_METADATA');assert.equal(r.scientificStatus,'UNVERIFIED');
 assert.deepEqual(r.consistency,[{hypothesisId:'linear',result:'CONSISTENT'},{hypothesisId:'saturating',result:'INCONSISTENT'}]);
});
test('failed attempts consume budget, survive restart and cannot be silently replayed with new content',()=>{
 let {c,p}=setup();const receipt=execution(p,{exitCode:1,result:null});recordExecution(c,receipt,'operator',T);
 c=JSON.parse(JSON.stringify(c));recordExecution(c,receipt,'operator',T+1000);
 assert.equal(c.protocols.records[0].cost,2);assert.equal(c.protocols.records[0].attempts.length,1);
 assert.equal(protocolStatus(c)[0].failures,1);assert.throws(()=>recordExecution(c,{...receipt,cost:1},'operator',T),/Conflicting/);
});
test('next observation chooses a registered discriminating contrast and admits uncertainty',()=>{
 const {c}=setup();assert.equal(nextObservation(c,'flow-study-v1').observationId,'high');
 const other={},p=spec();p.hypotheses[1].predictions={low:1,high:4};registerProtocol(other,p,'operator',T);
 assert.equal(nextObservation(other,p.id).status,'NEEDS_DISCRIMINATING_OBSERVATION');
});
test('tampering and exhausted experiment budget cannot start another registered experiment',()=>{
 const {c,p}=setup();for(let i=0;i<4;i++)recordExecution(c,execution(p,{id:'attempt'+i}),'operator',T+i);
 assert.equal(nextObservation(c,p.id).status,'BUDGET_EXHAUSTED');assert.throws(()=>recordExecution(c,execution(p,{id:'extra'}),'operator',T),/budget/);
 c.protocols.records[0].spec.conditions='post-hoc edit';assert.throws(()=>nextObservation(c,p.id),/identity changed/);
});

test('restored execution receipt and all derived assessments are revalidated before every read or write',()=>{
 const {c,p}=setup();recordExecution(c,execution(p),'operator',T);
 const cases=[
  ['changed result',state=>state.protocols.records[0].attempts[0].receipt.result.value=2],
  ['changed conformance',state=>state.protocols.records[0].attempts[0].conformance='NEEDS_REVIEW'],
  ['changed numerical agreement',state=>state.protocols.records[0].attempts[0].consistency[0].result='INCONSISTENT'],
  ['changed issues',state=>state.protocols.records[0].attempts[0].issues.push('METHOD_MISMATCH')],
  ['lost recorded cost',state=>state.protocols.records[0].cost=0],
  ['repeated attempt',state=>state.protocols.records[0].attempts.push(structuredClone(state.protocols.records[0].attempts[0]))],
  ['changed attempt ID',state=>state.protocols.records[0].attempts[0].id='different-attempt'],
  ['repeated protocol',state=>state.protocols.records.push(structuredClone(state.protocols.records[0]))],
  ['lost event',state=>state.protocols.events.pop()],
  ['repeated event',state=>state.protocols.events.push(structuredClone(state.protocols.events[1]))],
  ['changed event assessment',state=>state.protocols.events[1].conformance='NEEDS_REVIEW'],
  ['malformed receipt metadata',state=>delete state.protocols.records[0].attempts[0].receipt.fittedOnIds],
  ['noncanonical hypothesis identity',state=>state.protocols.records[0].spec.hypotheses[0].id=' linear ']
 ];
 for(const [label,alter] of cases){
  const restored=JSON.parse(JSON.stringify(c));alter(restored);const before=JSON.stringify(restored);
  for(const operation of [()=>validateProtocols(restored),()=>nextObservation(restored,p.id),()=>protocolStatus(restored),
   ()=>registerProtocol(restored,{...spec(),id:'another-study'},'operator',T+1),()=>recordExecution(restored,execution(p,{id:'new-attempt'}),'operator',T+1)]){
   assert.throws(operation,undefined,label);assert.equal(JSON.stringify(restored),before,label+' must not be silently repaired');
  }
 }
});

test('a changed receipt with a matching content digest still cannot retain stale scientific consistency',()=>{
 const {c,p}=setup();recordExecution(c,execution(p),'operator',T);
 const restored=JSON.parse(JSON.stringify(c)),attempt=restored.protocols.records[0].attempts[0];
 attempt.receipt.result.value=2;attempt.sha256=createHash('sha256').update(JSON.stringify(attempt.receipt)).digest('hex');
 assert.throws(()=>validateProtocols(restored),/assessment changed: consistency/);
});

test('valid restored protocol histories retain failed attempts, exact costs and idempotent replay',()=>{
 const {c,p}=setup();const failed=execution(p,{id:'failed',exitCode:1,result:null,cost:1.25});
 recordExecution(c,failed,'operator',T);recordExecution(c,execution(p,{id:'success',cost:2.5}),'operator',T+1);
 const restored=JSON.parse(JSON.stringify(c)),before=JSON.stringify(restored);
 assert.deepEqual(validateProtocols(restored),{valid:true,protocols:1,attempts:2});
 assert.deepEqual(protocolStatus(restored),protocolStatus(c));assert.equal(protocolStatus(restored)[0].cost,3.75);
 registerProtocol(restored,spec(),'operator',T+2);recordExecution(restored,failed,'operator',T+3);
 assert.equal(JSON.stringify(restored),before);
});

test('empty reads and rejected registration do not create or alter protocol state',()=>{
 const c={};assert.deepEqual(protocolStatus(c),[]);assert.deepEqual(c,{});
 assert.throws(()=>nextObservation(c,'missing'),/Unknown protocol/);assert.deepEqual(c,{});
 const {c:populated,p}=setup(),before=JSON.stringify(populated);
 assert.throws(()=>recordExecution(populated,execution(p,{cost:-1}),'operator',T));assert.equal(JSON.stringify(populated),before);
 const malformed={protocols:{schemaVersion:2,records:[],events:[]}};
 assert.throws(()=>protocolStatus(malformed));assert.equal(malformed.protocols.schemaVersion,2);
});

function rivalStudy(){
  const c={},input=spec();
  input.observations.push({id:'repeat',metric:'flow',unit:'L/s',cost:1,tolerance:.05});
  input.hypotheses=[
    {id:'a',statement:'Delayed saturation',predictions:{high:4,repeat:4,low:1}},
    {id:'b',statement:'Offset response',predictions:{high:4,repeat:4,low:2}},
    {id:'c',statement:'Early saturation',predictions:{high:2,repeat:2,low:1.5}}
  ];
  input.observations.find(x=>x.id==='low').cost=3;
  const p=registerProtocol(c,input,'operator',T);
  const dev=patch=>execution(p,{partition:'development',inputData:p.spec.partitions.development,...patch});
  return {c,p,dev};
}

test('development observations redirect a fixed budget to the remaining contrast after restart',()=>{
  const {c,p,dev}=rivalStudy();
  assert.equal(nextObservation(c,p.id).observationId,'repeat');
  recordExecution(c,dev({}),'operator',T);
  const restored=JSON.parse(JSON.stringify(c));
  const plan=nextObservation(restored,p.id);
  assert.deepEqual(plan.compatibleHypothesisIds,['a','b']);
  assert.equal(plan.observationId,'low');
  assert.equal(plan.separatedPairs,1);
  assert.equal(plan.score,1/3);
  assert.deepEqual(protocolStatus(restored)[0].next,plan);
  recordExecution(restored,dev({id:'second',observationId:'low',cost:3,result:{metric:'flow',unit:'L/s',value:2}}),'operator',T+1);
  const stop=nextObservation(restored,p.id);
  assert.equal(stop.status,'REVIEW_SINGLE_REMAINING_HYPOTHESIS');
  assert.deepEqual(stop.compatibleHypothesisIds,['b']);
  assert.equal(stop.scientificStatus,'UNVERIFIED');
  assert.equal(protocolStatus(restored)[0].cost,5);
});

test('incompatible observations request review without discarding either receipt',()=>{
  const {c,p,dev}=rivalStudy();
  recordExecution(c,dev({}),'operator',T);
  recordExecution(c,dev({id:'contrary',result:{metric:'flow',unit:'L/s',value:2}}),'operator',T+1);
  const plan=nextObservation(c,p.id);
  assert.equal(plan.status,'REVIEW_CONFLICTING_PREDICTIONS');
  assert.deepEqual(plan.developmentAttemptIds,['attempt1','contrary']);
  assert.equal(plan.scientificStatus,'UNVERIFIED');
  assert.equal(validateProtocols(c).attempts,2);
});

test('held-out values, nonconforming and input-free attempts cannot prune hypotheses',()=>{
  const plans=[];
  for(const value of [2,4,99]){
    const {c,p,dev}=rivalStudy();
    recordExecution(c,execution(p,{result:{metric:'flow',unit:'L/s',value}}),'operator',T);
    recordExecution(c,dev({id:'bad',methodId:'substitute'}),'operator',T+1);
    recordExecution(c,dev({id:'empty',inputData:[]}),'operator',T+2);
    plans.push(nextObservation(c,p.id));
  }
  assert.deepEqual(plans[0],plans[1]);
  assert.deepEqual(plans[1],plans[2]);
  assert.deepEqual(plans[0].compatibleHypothesisIds,['a','b','c']);
  assert.deepEqual(plans[0].developmentAttemptIds,[]);
});

test('reviewed premises connect the manager to experimental holds without rewriting prior receipts',async t=>{
 const {mkdtemp,rm,readFile}=await import('node:fs/promises');
 const {withStore}=await import('../src/director/store.mjs');
 const {createDirector}=await import('../src/director/model.mjs');
 const {addTopic}=await import('../src/director/topics.mjs');
 const {scientificActions}=await import('../src/director/research-controls.mjs');
 const {configureAutonomy}=await import('../src/director/supervisor.mjs');
 const {observeRunSources,recordMemory,reviewMemory,applySourceNotice}=await import('../src/director/memory.mjs');
 const {protocolMemoryBasis}=await import('../src/director/protocol.mjs');
 const dir=await mkdtemp('/tmp/tital-basis-');t.after(()=>rm(dir,{recursive:true,force:true}));
 const path=dir+'/lab.json',state={...createDirector(),domain:'GENERAL'};
 const c=addTopic(state,{name:'Flow',question:spec().question,conditions:spec().conditions},T);
 configureAutonomy(state,c,{enabled:true},'operator',T);
 const [ref]=observeRunSources(c,{id:'run',research:{snapshots:[{id:'sensor',url:'https://example.org/sensor',
   content:'Synthetic flow reading.',publishDate:'2025-11-01'}]}},T).sources;
 const premise=recordMemory(c,{kind:'claim',text:'Pressure fixed.',sourceRefs:[ref],verdict:'SUPPORTED'},T);
 const review={nodeId:premise.nodeId,expectedVersion:1,decision:'APPROVE',actor:'operator',reason:'Checked conditions'};
 assert.throws(()=>protocolMemoryBasis(c,premise.nodeId),/scientific review/);
 reviewMemory(c,{...review,reviewScope:'SOURCE_PROVENANCE'},T);
 assert.throws(()=>protocolMemoryBasis(c,premise.nodeId),/scientific review/);
 const other=recordMemory(c,{kind:'claim',text:'Fluid unchanged.',sourceRefs:[ref],verdict:'SUPPORTED'},T);
 reviewMemory(c,{...review,nodeId:other.nodeId},T);
 const agenda=scientificActions(path).research_agenda[1];
 const preview=async()=>{
   await withStore(path,(_,save)=>save(state));
   const before=await readFile(path,'utf8');
   const data=await agenda({topicId:c.id});
   assert.equal(await readFile(path,'utf8'),before);
   return data;
 };
 const {pins}=await preview();
 const actions=scientificActions(path);
 const read=async(name,params)=>{
   const [schema,handler]=actions[name],before=await readFile(path,'utf8');
   const result=await handler(schema.parse({topicId:c.id,...params}));
   assert.equal(await readFile(path,'utf8'),before);
   return result;
 };
 const facets=[{id:'pressure',phrases:['Pressure']},{id:'fluid',phrases:['Fluid']}];
 assert.equal('coverage' in await read('research_memory',{}),false);
 const coverage=(await read('research_memory',{facets})).coverage;
 assert.deepEqual(coverage.facets.map(x=>x.action),['SEEK_EVIDENCE','INSPECT_MATCHES']);
 assert.equal(coverage.facets[0].groups.attribution.total,1);
 assert.equal(coverage.facets[0].groups.reviewed.total,0);
 await assert.rejects(read('research_memory',{facets:[facets[0],facets[0]]}),/facet/);
 assert.equal(pins.length,1);
 const pointer={sourceId:ref.sourceId,version:ref.version};
 const clause={id:'fluid',text:pins[0].text,pin:pins[0].pin,sourceRefs:[pointer]};
 const audit=async(...clauses)=>(await read('research_memory',{clauses})).citationAudit;
 assert.equal((await audit(clause)).status,'BINDINGS_INTACT');
 const partial=await audit(clause,{id:'pressure',text:'Pressure fixed.',sourceRefs:[pointer]});
 assert.equal(partial.status,'REVIEW_REQUIRED');
 assert.equal(partial.withCitations,2);
 assert.equal(partial.intact,1);
 assert.equal(partial.withCurrentReview,1);
 assert.equal(partial.scientificStatus,'UNVERIFIED');
 const changed=await audit({...clause,text:'Fluid always unchanged.'});
 assert.ok(changed.rows[0].issues.includes('STATEMENT_CHANGED'));
 assert.equal(changed.withCurrentReview,0);
 const wrong=await audit({...clause,sourceRefs:[{...pointer,version:2}]});
 assert.equal(wrong.withCurrentReview,1);
 assert.deepEqual(wrong.rows[0].missing,[pointer]);
 assert.equal(wrong.intact,0);
 assert.equal((await audit({...clause,pin:{...clause.pin,approvalEventId:'fake'}})).intact,0);
 await assert.rejects(audit(clause,{...clause,id:'again'}),/Duplicate/);
 const input={...spec(),memoryBasis:[pins[0].pin]};
 assert.throws(()=>registerProtocol(c,{...input,asOf:'2025-12-30T00:00:00Z'},'operator',T),/after protocol cutoff/);
 assert.throws(()=>registerProtocol(c,{...input,conditions:'Different'},'operator',T),/basis/);
 assert.throws(()=>registerProtocol(c,{...input,memoryBasis:[{...pins[0].pin,approvalEventId:'forged'}]},'operator',T),/basis/);
 const p=registerProtocol(c,input,'operator',T);
 const first=recordExecution(c,execution(p),'operator',T);
 const original=structuredClone(c.protocols);
 applySourceNotice(c,{sourceId:ref.sourceId,version:ref.version,kind:'CORRECTION',actor:'operator',reason:'Instrument corrected'},T+1);
 const after=await preview();
 const stale=await audit(clause);
 assert.equal(stale.intact,0);
 assert.ok(stale.rows[0].issues.includes('STALE_VERSION'));
 const blocked=(await read('research_memory',{facets})).coverage;
 assert.deepEqual(blocked.facets.map(x=>x.action),['CHECK_BLOCKED','CHECK_BLOCKED']);
 const decision=await read('research_next_observation',{protocolId:p.id,comparePortfolio:true});
 assert.equal(decision.portfolio.status,'REVIEW_PROTOCOL_BASIS');
 assert.deepEqual(after.blockedProtocols,[p.id]);
 assert.equal(after.pins.length,0);
 assert.equal(nextObservation(c,p.id).status,'REVIEW_PROTOCOL_BASIS');
 assert.equal(comparePlan(c,p).status,'REVIEW_PROTOCOL_BASIS');
 assert.deepEqual(recordExecution(c,execution(p),'operator',T+2),first);
 assert.throws(()=>recordExecution(c,execution(p,{id:'second'}),'operator',T+2),/basis/);
 assert.deepEqual(c.protocols,original);
 assert.equal(validateProtocols(c).attempts,1);
});

function designSpec() {
 const p=spec();
 p.hypotheses=[[0,0],[1,0],[2,0],[3,0],[0,1]].map(([low,high],i)=>({
   id:'h'+i,statement:'Synthetic alternative '+i,predictions:{low,high}}));
 p.questionDesign={mechanism:'Response begins above a threshold',assumption:'Same calibration',
   falsifier:'Response unchanged above threshold',failureUpdate:'Check threshold and instrument drift',
   targets:p.hypotheses.map(h=>({hypothesisId:h.id,group:h.id==='h4'?'response':'flat'}))};
 p.maximumCost=2;return p;
}
const comparePlan=(c,p)=>nextObservation(c,p.id,{comparePortfolio:true}).portfolio;
test('registered scientific contrast takes precedence over nuisance variation only on explicit preview',()=>{
 const c={},p=registerProtocol(c,designSpec(),'operator',T);
 const before=structuredClone(c);
 const baseline=nextObservation(c,p.id);
 assert.equal(baseline.observationId,'low');
 assert.equal('portfolio' in baseline,false);
 const preview=comparePlan(c,p);
 assert.equal(preview.targetPairs,4);
 assert.equal(preview.separatedPairs,4);
 assert.deepEqual(preview.steps,[{observationId:'high',inputId:'d1'}]);
 assert.equal(preview.scientificStatus,'UNVERIFIED');
 assert.deepEqual(c,before);
 preview.targets[0].group='tampered';
 assert.deepEqual(c,before);
 assert.equal(comparePlan(JSON.parse(JSON.stringify(c)),p).targets[0].group,'flat');
 assert.equal(comparePlan(setup().c,p).status,'NO_REGISTERED_QUESTION_DESIGN');
});
test('question design is immutable and must be an exhaustive nontrivial partition',()=>{
 for(const mutation of [x=>x.pop(),x=>x[0].hypothesisId='missing',x=>x[0].hypothesisId='h1',x=>x[4].group='flat']){
   const d=designSpec();mutation(d.questionDesign.targets);
   assert.throws(()=>registerProtocol({},d,'operator',T),/partition/);
 }
 const c={},d=designSpec();registerProtocol(c,d,'operator',T);
 d.questionDesign.failureUpdate='Changed after measurement';
 assert.throws(()=>registerProtocol(c,d,'operator',T),/immutable/);
});
test('pair coverage accounts for redundant experiments, attempts and matching of aliased inputs',()=>{
 const d=designSpec();d.maximumCost=5;
 d.questionDesign.targets.forEach(x=>x.group=x.hypothesisId);
 const member=d.partitions.development[0];
 d.partitions.development.push({...member,id:'d2',sha256:'e'.repeat(64)},
   {...member,id:'d3',clusterId:'other'});
 const solve=()=>{
  const c={},p=registerProtocol(c,d,'operator',T);
  return comparePlan(c,p);
 };
 const plan=solve();
 assert.equal(plan.separatedPairs,10);
 assert.deepEqual(plan.steps.map(s=>s.inputId).sort(),['d2','d3']);
 d.maximumAttempts=1;
 assert.equal(solve().separatedPairs,9);
 d.maximumAttempts=4;
 d.partitions.development.pop();
 assert.equal(solve().steps.length,1);
 d.partitions.development.forEach(x=>x.availableAt='2026-02-01T00:00:00Z');
 assert.equal(solve().status,'NEEDS_FRESH_INPUT');
});
test('holds, touching boundaries, failed costs and evaluation blindness survive portfolio comparison',()=>{
 const d=designSpec();d.maximumCost=3;
 const c={},p=registerProtocol(c,d,'operator',T);
 function withValue(value){
  const state=structuredClone(c);
  recordExecution(state,execution(p,{result:{metric:'flow',unit:'L/s',value}}),'operator',T);
  return comparePlan(state,p);
 }
 assert.deepEqual(withValue(0),withValue(1));
 assert.deepEqual(withValue(1).developmentAttemptIds,[]);
 recordExecution(c,execution(p,{result:null,exitCode:1,cost:3}),'operator',T);
 assert.equal(comparePlan(c,p).status,'BUDGET_EXHAUSTED');
 d.observations[1].tolerance=.5;
 const fresh={},reg=registerProtocol(fresh,d,'operator',T);
 const result=comparePlan(fresh,reg);
 assert.equal(result.separatedPairs,3);
 assert.deepEqual(result.unresolved,[['h0','h4']]);
});

test('execution failure cannot falsify a mechanism, and held-out values cannot drive feedback',()=>{
 const d=designSpec();d.maximumCost=12;d.maximumAttempts=5;
 const c={},p=registerProtocol(c,d,'operator',T);
 function submit(id,other){
   recordExecution(c,execution(p,{id,partition:'development',inputData:d.partitions.development,...other}),'operator',T);
 }
 const read=()=>nextObservation(c,p.id,{comparePortfolio:true}).feedback;
 submit('failed',{exitCode:1,result:null});
 submit('wrong',{methodId:'unknown'});
 submit('empty',{inputData:[]});
 submit('held',{partition:'evaluation',inputData:d.partitions.evaluation});
 const result=read();
 assert.equal(result.status,'NO_USABLE_DEVELOPMENT_RESULT');
 assert.equal(result.excludedEvaluation,1);
 assert.deepEqual(result.executionFailures,['failed']);
 assert.deepEqual(result.protocolMismatches,['wrong']);
 assert.deepEqual(result.missingInputs,['empty']);
 assert.equal(result.nominalCandidates.length,5);
 assert.equal(result.proposedUpdate,undefined);
 submit('mismatch',{result:{metric:'flow',unit:'L/s',value:18}});
 const conflict=read();
 assert.equal(conflict.status,'REVIEW_NOMINAL_CONFLICT');
 assert.equal(conflict.proposedUpdate,d.questionDesign.failureUpdate);
 assert.equal(conflict.development[0].nominallyExcluded.length,5);
 assert.equal(conflict.scientificStatus,'UNVERIFIED');
 assert.deepEqual(conflict,nextObservation(JSON.parse(JSON.stringify(c)),p.id,{comparePortfolio:true}).feedback);
});

function pairedSpec(){
  const d=designSpec();d.maximumCost=10;
  d.partitions.development.push({...d.partitions.development[0],id:'d2',clusterId:'run2',sha256:'e'.repeat(64)});
  d.questionDesign.comparisons=[{id:'difference',baselineId:'low',treatmentId:'high'}];
  return d;
}
test('a signed comparison needs both fresh arms and never completes on held-out or failed controls',()=>{
  const d=pairedSpec(),c={},p=registerProtocol(c,d,'operator',T);
  const read=()=>nextObservation(JSON.parse(JSON.stringify(c)),p.id,{comparePortfolio:true}).contrastAudit;
  const submit=(id,observationId,index,value,extra={})=>recordExecution(c,execution(p,{
    id,observationId,partition:'development',inputData:[d.partitions.development[index]],
    result:{metric:'flow',unit:'L/s',value},...extra}),'operator',T);
  submit('treat','high',1,1);
  submit('held','low',0,10,{partition:'evaluation',inputData:d.partitions.evaluation});
  submit('failed','low',0,3,{exitCode:1,result:null});
  assert.equal(read().rows[0].status,'MISSING_ARM');
  assert.deepEqual(read().rows[0].arms[0].attemptIds,[]);
  submit('fresh','low',0,4);
  const result=read();
  assert.equal(result.status,'ALL_CONTRASTS_RECORDED');
  assert.equal(result.rows[0].delta,-3);
  assert.equal(result.rows[0].anyNominalSeparation,true);
  assert.equal(result.scientificStatus,'UNVERIFIED');
  assert.equal(nextObservation(c,p.id).status,'BUDGET_EXHAUSTED');
});
test('reused inputs, unplanned repeats and uninformative nulls remain visible',()=>{
 for(const mode of ['shared','repeat','flat']){
   const d=pairedSpec();
   if(mode==='flat')for(const h of d.hypotheses)h.predictions.high=h.predictions.low;
   const c={},p=registerProtocol(c,d,'operator',T);
   for(const [i,id] of (mode==='repeat'?['low','high','low']:['low','high']).entries()){
     recordExecution(c,execution(p,{id:'r'+i,observationId:id,partition:'development',
       inputData:[d.partitions.development[mode==='shared'?0:i%2]]}),'operator',T);
   }
   const [row]=nextObservation(c,p.id,{comparePortfolio:true}).contrastAudit.rows;
   if(mode==='shared')assert.equal(row.status,'SHARED_INPUT_REQUIRES_PAIRED_DESIGN');
   if(mode==='repeat')assert.equal(row.status,'UNPLANNED_REPLICATION');
   if(mode==='flat'){
     assert.equal(row.status,'OBSERVED');
     assert.equal(row.delta,0);
     assert.equal(row.anyNominalSeparation,false);
   }
 }
});
test('comparison registration rejects unit drift, missing controls and reversed duplicate rows',()=>{
 for(const edit of [d=>d.observations[0].unit='mL/s',d=>d.questionDesign.comparisons[0].baselineId='absent',
    d=>d.questionDesign.comparisons.push({id:'reverse',baselineId:'high',treatmentId:'low'})]){
   const d=pairedSpec();edit(d);
   assert.throws(()=>registerProtocol({},d,'operator',T),/comparison/);
 }
});

test('preregistered adjustment remains conditional across competing graphs, independent of readings',()=>{
  const d=pairedSpec(),c={};
  const common={observed:['pressure','flow','valve'],latent:['drift'],adjust:['valve'],
    exposure:'pressure',outcome:'flow',graphs:[
      {id:'common',basis:'Valve drives both variables',edges:[['valve','pressure'],['valve','flow']]},
      {id:'downstream',basis:'Valve responds to pressure',edges:[['pressure','valve'],['valve','flow']]},
      {id:'hidden',basis:'Separate unmeasured drift',edges:[['drift','pressure'],['drift','flow']]}]};
  d.questionDesign.comparisons[0].adjustment=common;
  const broken=structuredClone(d);broken.questionDesign.comparisons[0].adjustment.adjust=['drift'];
  assert.throws(()=>registerProtocol(c,broken,'operator',T));assert.deepEqual(c,{});
  const p=registerProtocol(c,d,'operator',T);
  const preview=state=>nextObservation(state,p.id,{comparePortfolio:true}).contrastAudit.rows[0];
  const before=preview(c);
  assert.equal(before.status,'MISSING_ARM');
  const audit=before.adjustmentAudit;
  assert.equal(audit.status,'DEPENDS_ON_GRAPH');
  assert.deepEqual(audit.results.map(x=>x.meetsCriterion),[true,false,false]);
  assert.equal(audit.scientificStatus,'UNVERIFIED');
  for(const [i,observationId] of ['low','high'].entries())recordExecution(c,execution(p,{
    id:'reading'+i,observationId,partition:'development',inputData:[d.partitions.development[i]],
    result:{metric:'flow',unit:'L/s',value:i+1}}),'operator',T);
  const state=JSON.parse(JSON.stringify(c));
  const after=preview(state);
  assert.equal(after.delta,1);assert.deepEqual(after.adjustmentAudit,audit);
  const corrupt=state.protocols.records[0].spec.questionDesign.comparisons[0].adjustment;
  corrupt.graphs.pop();assert.throws(()=>preview(state),/identity changed/);
});

test('a duplicate explanation changes the raw vote but not the distinct-pattern comparison',()=>{
  const simulate=n=>{
    const d=designSpec(),c={};
    const predictions=[[0,0],[1,0],...Array.from({length:n},()=>[0,1])];
    d.hypotheses=predictions.map(([low,high],i)=>({id:'p'+i,statement:'Mechanism '+i,
      predictions:i%2?{low,high}:{high,low}}));
    d.questionDesign.targets=d.hypotheses.map((h,i)=>({hypothesisId:h.id,group:i?'effect':'null'}));
    const p=registerProtocol(c,d,'reviewer',T),snapshot=structuredClone(c);
    const out=comparePlan(c,p);
    assert.deepEqual(c,snapshot);
    return out;
  };
  const once=simulate(1);
  assert.equal(once.patternAudit.planChanged,false);
  assert.equal(once.steps[0].observationId,'low');
  for(let n=2;n<=6;n++){
    const raw=simulate(n),r=raw.patternAudit;
    assert.equal(raw.steps[0].observationId,'high');
    assert.equal(raw.separatedPairs,n);
    assert.equal(r.planChanged,true);
    assert.equal(r.patterns[2].length,n);
    assert.equal(r.targetPairs,2);
    assert.equal(r.projectedTotalCost,1);
    assert.equal(r.separatedPairs,1);
    assert.deepEqual(r.observationIds,['low']);
  }
});

test('identical predictions in opposing groups retain an unresolved scientific question',()=>{
  const d=designSpec(),c={};
  d.hypotheses[4].predictions={...d.hypotheses[0].predictions};
  const p=registerProtocol(c,d,'reviewer',T),plan=comparePlan(c,p);
  assert.equal(plan.patternAudit.patterns.length,5);
  assert.equal(plan.patternAudit.targetPairs,4);
  assert.equal(plan.patternAudit.separatedPairs,3);
  assert.deepEqual(plan.unresolved,[['h0','h4']]);
});
function lineageSpec(){
  const input=spec();
  input.partitions.development[0].ancestorSHA256s=['1'.repeat(64)];
  input.partitions.evaluation[0].ancestorSHA256s=['2'.repeat(64)];
  return input;
}
test('shared observation cannot be held out by renaming, rehashing and relabelling its derivative',()=>{
  for(const ancestor of [DATA,'1'.repeat(64)]){
    const c={},input=lineageSpec();
    input.partitions.evaluation[0].ancestorSHA256s=[ancestor];
    assert.throws(()=>registerProtocol(c,input,'operator',T),/Shared evidence ancestry/);
    assert.deepEqual(c,{});
  }
});
test('ancestry is all or none, canonical, closed over known data and acyclic',()=>{
  const a='1'.repeat(64),b='2'.repeat(64);
  for(const list of [undefined,[EVALUATION_DATA],[b,b],[b,a],['broken']]){
    const input=lineageSpec();
    input.partitions.evaluation[0].ancestorSHA256s=list;
    assert.throws(()=>registerProtocol({},input,'operator',T));
  }
  const input=lineageSpec(),rows=input.partitions.development;
  rows.push({...rows[0],id:'derivative',sha256:SHA,ancestorSHA256s:[DATA]});
  assert.throws(()=>registerProtocol({},input,'operator',T),/upstream/);
  rows[1].ancestorSHA256s=[a,DATA];
  assert.doesNotThrow(()=>registerProtocol({},input,'operator',T));
  rows[0].ancestorSHA256s=[SHA];
  assert.throws(()=>registerProtocol({},input,'operator',T),/upstream/);
});
test('ancestry pins apply at execution and survive revalidation of changed receipts',()=>{
  for(const list of [undefined,[],['1'.repeat(64)],['2'.repeat(64)]]){
    const c={},p=registerProtocol(c,lineageSpec(),'operator',T);
    const row={...p.spec.partitions.evaluation[0],ancestorSHA256s:list};
    const r=recordExecution(c,execution(p,{inputData:[row]}),'operator',T);
    const changed=list?.[0]!=='2'.repeat(64);
    assert.deepEqual(r.issues,changed?['INPUT_ANCESTRY_CHANGED']:[]);
    assert.equal(r.scientificStatus,'UNVERIFIED');
    if(changed)assert.deepEqual(r.consistency,[]);
    validateProtocols(c);
  }
});

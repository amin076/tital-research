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

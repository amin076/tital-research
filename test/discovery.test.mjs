import test from 'node:test';
import assert from 'node:assert/strict';
import {setup,read,preview} from '../scripts/discovery-development.mjs';
import {validateProtocols,registerProtocol} from '../src/director/protocol.mjs';
const restore=s=>JSON.parse(JSON.stringify(s));

test('a conflict spawns a new quantitative proposal without revising the original registry',()=>{
 const s=setup(),before=restore(s.protocols.records[0].spec);
 assert.equal(preview(s).status,'NEEDS_FIRST_READING');
 const first=read(s,'probe0',1.35);
 assert.ok(first.consistency.every(h=>h.result==='INCONSISTENT'));
 const prior=preview(restore(s));
 assert.equal(prior.status,'FROZEN');assert.equal(prior.candidates.length,4);
 assert.deepEqual(prior.scored,[]);
 assert.equal(prior.challenge.observationId,'probe3');
 const control=restore(s);
 read(s,'probe3',3.1);read(control,'probe3',4.6);
 assert.deepEqual(preview(control).candidates,prior.candidates);
 assert.deepEqual(preview(s).candidates,prior.candidates);
 assert.equal(preview(s).forecastSHA256,prior.forecastSHA256);
 assert.deepEqual(preview(s).remaining,['linear-response']);
 assert.deepEqual(preview(control).remaining,[]);
 // A reading of 1.7 at input 3 contradicts the fitted slope. It would
 // match input 2 instead. Preserve that failed fixture as a negative test.
 const mismatch=restore(s);read(mismatch,'probe2',1.7);
 assert.deepEqual(preview(mismatch).remaining,[]);
 read(s,'probe2',2.4);
 const after=preview(restore(s));
 assert.equal(after.scored.length,2);assert.equal(after.challenge,null);
 assert.deepEqual(after.remaining,['linear-response']);
 assert.equal(after.scientificStatus,'UNVERIFIED');
 assert.deepEqual(s.protocols.records[0].spec,before);
 assert.equal(validateProtocols(s).attempts,3);
});
test('stale forecast, changed setting and failure retain cost but never count as predictive tests',()=>{
 for(const patch of [{forecastSHA256:undefined},{forecastSHA256:'a'.repeat(64)},
   {runtimeSetting:{metric:'input',unit:'V',value:3}},{result:null,exitCode:1}]){
   const s=setup();read(s,'probe0',1.35);
   assert.equal(read(s,'probe1',1.7,patch).conformance,'NEEDS_REVIEW');
   const before=preview(s);
   assert.deepEqual(before.scored,[]);
   assert.equal(s.protocols.records[0].cost,2);
   read(s,'probe2',2.4);assert.equal(preview(s).scored.length,1);
   assert.deepEqual(preview(s),preview(restore(s)));
 }
});
test('evaluation visibility closes development, with no refit or exposure of evaluation outcomes',()=>{
 const s=setup();read(s,'probe0',1.35);
 const digest=preview(s).forecastSHA256;
 const a=restore(s),b=restore(s);
 for(const state of [a,b]){
   const spec=state.protocols.records[0].spec;
   const r=read(state,'probe2',state===a?1:12,{partition:'evaluation',inputData:spec.partitions.evaluation,forecastSHA256:undefined});
   assert.equal(r.conformance,'MATCHES_REGISTERED_METADATA');
   assert.equal(preview(state).status,'DEVELOPMENT_CLOSED');
   assert.ok(read(state,'probe3',3.1,{forecastSHA256:digest}).issues.includes('DEVELOPMENT_AFTER_EVALUATION'));
 }
 assert.deepEqual(preview(a),preview(b));
});
test('degenerate anchors, duplications and invalid measurement declarations do not create novel laws',()=>{
 const s=setup();read(s,'probe0',1);
 assert.equal(preview(s).status,'NO_DISTINCT_PREDICTION');
 assert.ok(preview(s).excluded.every(h=>h.aliases.includes('constant')));
 assert.throws(()=>setup([1,1.5]));assert.throws(()=>setup([2,2]));
 for(const edit of [d=>delete d.scaling.requireRuntimeSetting,d=>d.scaling.discovery='unknown']){
   const d=restore(s.protocols.records[0].spec);edit(d);assert.throws(()=>registerProtocol({},d,'operator'));
 }
 const other=setup();read(other,'probe0',-1);
 assert.equal(preview(other).status,'UNUSABLE_ANCHOR');assert.equal(preview(other).challenge,null);
 const repeated=read(other,'probe0',1.4,{inputData:[other.protocols.records[0].spec.partitions.development[2]]});
 assert.ok(repeated.issues.includes('DEVELOPMENT_SETTING_ALREADY_SEEN'));
});

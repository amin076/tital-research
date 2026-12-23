import test from 'node:test';
import assert from 'node:assert/strict';
import {compare} from '../scripts/evidence-replay.mjs';
const sample={channels:[['a','b','c'],['c','a']],roots:{a:'one',b:'one',c:'two'},relevant:['a','c'],opposing:['c'],limit:2};
test('additional channel surfaces opposition within two slots',()=>{
  const r=compare(sample);
  assert.equal(r.baseline.opposingRecall,0);
  assert.equal(r.fusion.opposingRecall,1);
  assert.equal(r.diverse.relevantRoots,2);
});
test('root diversity can discard a distinct finding from the same study',()=>{
  const r=compare({...sample,channels:[['a','b','c']],relevant:['a','b'],opposing:['b']});
  assert.equal(r.baseline.recall,1);
  assert.equal(r.diverse.recall,0.5);
  assert.deepEqual(r.diverse.missed,['b']);
});
test('irrelevant second channel can hurt ranking',()=>{
  const r=compare({...sample,channels:[['a','c','b'],['b']],limit:1});
  assert.equal(r.baseline.precision,1);
  assert.equal(r.fusion.precision,0);
});
test('no opposition is unscored and absent evidence stays in denominator',()=>{
  const r=compare({...sample,channels:[[]],opposing:[]});
  assert.equal(r.fusion.opposingRecall,null);
  assert.equal(r.fusion.recall,0);
  assert.equal(r.fusion.precision,null);
});
test('reject duplicate IDs and unknown provenance',()=>{
  for(const channels of [[['a','a']],[['unknown']]])assert.throws(()=>compare({...sample,channels}));
});

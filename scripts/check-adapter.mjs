import assert from 'node:assert/strict';
import {adapter} from '../src/live.ts';
import {generateClaims} from '../vendor/tital/src/services/generateClaims.ts';
import {directorFixture} from '../src/director/fixture.mjs';
import {tick} from '../src/director/engine.mjs';
import {createDirector,addCompany} from '../src/director/model.mjs';
assert.equal(adapter.mode,'LIVE');
const s=createDirector({limits:{tasksPerTick:1}});
addCompany(s,{name:'Demo',market:'TEST',ticker:'T'});
await tick(s,directorFixture,async()=>{});
const {questions,evidence}=s.runs[0].research;
const claims=await generateClaims(evidence,questions[0],async()=>({claims:[
  {text:'Synthetic claim',confidence:'LOW',uncertainty:null,evidenceNumbers:[1]}
]}));
assert.deepEqual(claims[0].evidenceIds,[evidence[0].id]);
console.log('Live imports and upstream claim mapping OK. No provider requests.');

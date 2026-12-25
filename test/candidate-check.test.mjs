import test from 'node:test';
import assert from 'node:assert/strict';
import {check} from '../scripts/candidate-check.mjs';
import {webAdapter} from '../src/director/modes.mjs';
import {forecast} from '../scripts/round7-forecast.mjs';
import {forecast as knots} from '../scripts/candidate-knot-control.mjs';
import {forecast as earlier} from '../scripts/round6-forecast.mjs';

for(const backend of ['json','sqlite'])test('pilot evidence through restart and queued retraction on '+backend,async()=>{
  const result=await check(backend);
  assert.equal(result.modelCalls,0);
  assert.equal(result.fitReceipts,3);
  assert.equal(result.scientificStatus,'UNVERIFIED');
});

test('no implicit switch of the default or silent pilot fallback',()=>{
  assert.equal(webAdapter('free',{TITAL_LOCAL_GENERATOR:'flan-t5-small'}).neural,true);
  assert.equal(webAdapter('free',{}).evidencePolicy,undefined);
  assert.throws(()=>webAdapter('free',{TITAL_PILOT_PROFILE:'typo'}),/Pilot requires/);
});

test('fitting never generates a hinge at a held forecast coordinate in the pilot',()=>{
  const y=[.9,1.1,1.3], before=earlier(y),now=knots(y);
  const held=m=>/max\(0,r-(0\.75|2|3\.25)\)/u.test(m.expression);
  assert.ok(before.predictions.some(held));
  assert.ok(!now.predictions.some(held));
  assert.deepEqual(before.predictions.filter(m=>!held(m)).map(({id,...m})=>m),
    now.predictions.map(({id,...m})=>m));
  assert.deepEqual(knots(y),now);
  assert.throws(()=>forecast([...y,1]));
  assert.equal(new Set(now.fitReceiptSHA256s).size,3);
  assert.ok(now.predictions.some(a=>now.predictions.some(b=>Math.abs(a.forecast[2]-b.forecast[2])>.02)));
});

test('exact synthetic construction remains separate from target tolerance and preserves abstentions',()=>{
  const a=forecast([.9,1.1,1.3]);
  assert.equal(a.fitReceiptSHA256s.length,3);
  assert.ok(a.predictions.length>1);
  assert.ok(a.predictions.every(m=>m.forecast.every((v,i)=>Math.abs(v-[.95,1.2,1.45][i])<=.01)));
  assert.deepEqual(forecast([.6,1.5,2.2]).predictions,[]);
});

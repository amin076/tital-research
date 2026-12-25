import test from 'node:test';
import assert from 'node:assert/strict';
import {forecast} from '../scripts/composition-control.mjs';
import {forecast as original} from '../scripts/round7-forecast.mjs';
import {validateInduction,inductionInput} from '../src/director/induction.mjs';

const fit=[.5,1.5,2.5], held=[.75,2,3.25];
const curves=[
  x=>Math.exp(.115*(Math.log(x)+.8*(Math.sqrt(x)-1)*(x-1))),
  x=>1/Math.sqrt(1+.17*Math.sin(1.2*Math.log(x))),
  x=>Math.sqrt(1+.19*Math.expm1(.66*(Math.sqrt(x)-1)))
];
for(const [i,f] of curves.entries())test('recombine only an empty fit with unchanged prefix and target tolerances '+i,()=>{
  const y=fit.map(f);
  assert.deepEqual(original(y).predictions,[]);
  const result=forecast(y);
  assert.equal(new Set(result.fitReceiptSHA256s).size,3);
  assert.ok(result.predictions.length>0);
  for(const m of result.predictions){
    assert.ok(m.coefficients.length<=2);
    assert.ok(m.forecast.every((v,j)=>Math.abs(v-f(held[j]))<=.01));
  }
  assert.deepEqual(forecast(y),result);
});

test('no pruning, rounding or extra models when earlier rivals survived',()=>{
  for(const y of [fit.map(x=>1+.175*(x-1)),fit.map(x=>1+.23*Math.sin(1.9*(x-1)))]){
    const before=original(y),after=forecast(y);
    assert.ok(before.predictions.length>1);
    assert.deepEqual(after.predictions,before.predictions);
    assert.notEqual(after.forecastSHA256,before.forecastSHA256);
  }
});

test('a residual mismatch can still leave the forecast empty',()=>{
  assert.deepEqual(forecast([.872,1.348,1.732]).predictions,[]);
  for(const y of [[1,1],[1,1,1,1],[1,NaN,1],[Infinity,1,1],[1,-2,1]])assert.throws(()=>forecast(y));
});

test('the registered option cannot expand other designs or choose knots at targets',()=>{
  const induction={kind:'SEGMENTED_RESPONSE_V3',fitIds:['a','b','c'],emptyFit:'RECOMPOSE_V1'};
  const check=patch=>validateInduction({scaling:{kind:'RATIO_SCALE_V3',requireRuntimeSetting:true,
    reference:{x:1},levels:['a','b','c','d','e','f'].map((observationId,i)=>({observationId,x:i+2})),
    induction:{...induction,...patch}}});
  assert.throws(()=>check({}),/fit-only/);
  assert.throws(()=>check({knotSource:'FIT_ONLY',fitIds:['a','b','c','d']}),/three readings/);
  assert.throws(()=>check({knotSource:'FIT_ONLY',mechanism:{}}),/standalone/);
  assert.throws(()=>check({knotSource:'FIT_ONLY',kind:'COMPOSED_RESPONSE_V2'}),/standalone/);
  assert.throws(()=>inductionInput.parse({...induction,emptyFit:'other'}));
});

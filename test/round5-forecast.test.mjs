import test from 'node:test';
import assert from 'node:assert/strict';
import {forecast} from '../scripts/round5-forecast.mjs';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

test('prediction uses only three measured inputs and preserves every matching explanation',()=>{
  const f=forecast([.5,1.5,2.5]);
  assert.equal(f.fitReceiptSHA256s.length,3);
  assert.ok(f.predictions.some(m=>m.forecast.every((v,i)=>v===[.75,2,3.25][i])));
  assert.ok(f.predictions.length>1);
  assert.deepEqual(f,forecast([.5,1.5,2.5]));
  assert.notEqual(f.forecastSHA256,forecast([.5,1.55,2.5]).forecastSHA256);
  for(const bad of [[.5,1.5,2.5,2],[1,2],[-1,1,3],[1,NaN,2],{answer:3}])
    assert.throws(()=>forecast(bad));
});

test('supplementary scorer counts every missing and divided forecast. Answers cannot select a convenient rival',t=>{
  const dir=mkdtempSync(join(tmpdir(),'prediction-contract-'));
  t.after(()=>rmSync(dir,{force:true,recursive:true}));
  const names=['actual','seen','predictions','result'].map(s=>join(dir,s+'.json'));
  const data=Array.from({length:48},(_,i)=>({id:String(i),family:'f'+Math.floor(i/4),
    inputs:[.5,1,1.5,2.5,.75,2,3.25],values:[.5,1,1.5,2.5,.75,2,3.25]}));
  const good={forecast:[.75,2,3.25]};
  const preds=data.map(()=>({predictions:[good]}));
  preds[0].predictions.push({forecast:[.5,2,4]});
  preds[1].predictions=[];
  preds[2]={error:'simulation',predictions:[]};
  preds[3].predictions=[{forecast:[.76,1.99,3.26]}];
  for(const [i,d] of [{cases:data},data.map(()=>[.5,1.5,2.5]),preds].entries())
    writeFileSync(names[i],JSON.stringify(d));
  execFileSync('python3',['scripts/round5-score.py',...names]);
  const result=JSON.parse(readFileSync(names[3]));
  assert.equal(result.totals.allAgree,136);
  assert.equal(result.totals.noForecast,6);
  assert.equal(result.totals.mixed,2);
  assert.equal(result.totals.executionError,3);
  assert.equal(result.totals.linear,144);
  assert.equal(result.passed,false);
  assert.equal(result.gates.atLeastLinear,false);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {checkGuidance} from '../src/guidance.mjs';

// Manually transcribed issuer disclosures. No automated PDF extraction.
const base={issuer:'BHP',origin:'BHP',scope:'Group',metric:'Copper production',period:'FY25',unit:'kt'};
const root='https://www.bhp.com/-/media/documents/media/reports-and-presentations/';
const range={...base,low:1845,high:2045,date:'2024-10-17',
  source:root+'2024/241017_bhpoperationalreviewforthequarterended30september2024.pdf#page=2'};
const actual={...base,value:2017,date:'2025-08-19',
  source:root+'2025/250819_bhpresultsfortheyearended30june2025.pdf#page=7'};
test('BHP copper guidance and reported production share one origin',()=>{
  const result=checkGuidance(range,actual,'2025-08-20');
  assert.equal(result.status,'WITHIN');
  assert.equal(result.belowHigh,28);
  assert.equal(result.aboveLow,172);
  assert.equal(result.origins,1);
});
test('no future disclosure in earlier output',()=>{
  const result=checkGuidance(range,actual,'2024-12-01');
  assert.equal(result.status,'UNKNOWN');
  assert.ok(!JSON.stringify(result).includes('2017'));
});
test('reject incompatible periods, scopes and units, flag missed ranges',()=>{
  for(const key of ['scope','period','unit'])assert.throws(()=>checkGuidance(range,{...actual,[key]:'other'},actual.date));
  for(const [value,status] of [[1844,'BELOW'],[1845,'WITHIN'],[2045,'WITHIN'],[2046,'ABOVE']])
    assert.equal(checkGuidance(range,{...actual,value},actual.date).status,status);
});

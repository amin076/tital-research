import test from 'node:test';
import assert from 'node:assert/strict';
import {coverage} from '../src/director/coverage.mjs';
const a={url:'https://example.org/a',role:'SUPPORT',sha256:'abc',excerpt:'Original annual disclosure'};
const b={url:'https://example.com/b',role:'SUPPORT',sha256:'def',excerpt:'A separate observation'};
const claim=(...citations)=>({claimId:'c',verdict:'SUPPORTED',citations});
test('one supporting document per unrelated claim does not corroborate either',()=>{
  assert.equal(coverage([claim(a),{...claim(b),claimId:'d'}]).status,'PARTIAL');
  assert.equal(coverage([claim(a,b)]).status,'PROVISIONAL');
  assert.equal(coverage([claim(a,b),{...claim(a),claimId:'d'}]).status,'PARTIAL');
});
test('mirrors, nested domains and reused excerpts fail the diversity screen',()=>{
  for(const patch of [{sha256:a.sha256},{url:'https://news.example.org/a'},
    {excerpt:'New heading: ORIGINAL  annual disclosure'}]){
    const result=coverage([claim(a,{...b,...patch})]);
    assert.equal(result.claims[0].reason,'POSSIBLE_REPUBLICATION');
    assert.equal(result.status,'PARTIAL');
  }
});
test('opposition is never counted as support and mixed evidence takes priority',()=>{
  assert.equal(coverage([claim(a,{...b,role:'OPPOSITION'})]).status,'PARTIAL');
  assert.equal(coverage([{...claim(a,b),verdict:'MIXED'}]).status,'CONTESTED');
});

test('broken BHP evidence leaves a gap without blocking other claims or valid pairs',()=>{
  const issuer={...a,url:'https://www.bhp.com/report'};
  for(const patch of [{url:'broken'}, {url:'file:///report'}, {excerpt:null}, {excerpt:'  '}]){
    const bad={...b,...patch};
    const result=coverage([claim(issuer,bad),{...claim(issuer,bad,b),claimId:'d'}]);
    assert.deepEqual(result.claims.map(c=>c.reason),['MISSING_CORROBORATION','DIVERSE_UNVERIFIED']);
    assert.equal(result.status,'PARTIAL');
  }
});

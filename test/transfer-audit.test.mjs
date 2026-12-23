import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {report,transfer} from '../evaluation/transfer-audit.mjs';

test('identical squared rank displacement need not imply identical reversal counts',()=>{
  const keys=Array.from('ABCDE');
  const data=values=>Object.fromEntries(keys.map((k,i)=>[k,[values[i],5]]));
  for(const [v,n] of [[[0,3,1,4,2],3],[[1,0,4,3,2],4]]){
    assert.equal(v.reduce((s,x,i)=>s+(x-i)**2,0),10);
    const r=transfer(keys,data([0,1,2,3,4]),data(v));
    assert.equal(r.counts.reversed,n);assert.equal(r.strict,10);
  }
});
test('ties and absent results stay in the census and outside strict comparisons',()=>{
  const keys=Array.from('ABCDE');
  const a={A:[1,2],B:[2,4],C:[0,3],D:[0,0]};
  const b={A:[0,5],B:[1,8],C:[2,16],D:[1,2]};
  const r=transfer(keys,a,b);
  assert.deepEqual(r.counts,{same:0,reversed:1,tieSource:1,tieTarget:1,tieBoth:0,unavailable:7});
  assert.equal(r.strictReversalRate,1);
  assert.equal(transfer(keys,{},b).strictReversalRate,null);
  assert.equal(transfer(keys,b,b).counts.tieBoth,1);
  assert.equal(transfer(keys,b,a).counts.reversed,1);
  assert.throws(()=>transfer(['A','A'],{},{}));
  assert.throws(()=>transfer(keys,{X:[1,1]},{}));
  for(const row of [[1,0],[1,-2],[-1,2],[.8,1],['1',2],[1,Infinity],false])
    assert.throws(()=>transfer(keys,{A:row},{}));
});
test('cross products resolve near-equal fractions beyond floating point precision',()=>{
  const n=Number.MAX_SAFE_INTEGER;
  const a={A:[n-1,n],B:[n-2,n-1]};
  assert.equal((n-1)/n,(n-2)/(n-1));
  assert.equal(transfer(['A','B'],a,a).pairs[0].before,1);
});
test('pinned development tables reconcile exactly and budget mismatch fails closed',()=>{
  const read=name=>JSON.parse(readFileSync(new URL('../docs/'+name+'.json',import.meta.url),'utf8'));
  const t=read('discovery-development').totals,v=read('excerpt-roles').variants;
  assert.deepEqual(report(t,v),read('transfer-audit'));
  t.uniform.generated.cost--;
  assert.throws(()=>report(t,v),/budget/);
});

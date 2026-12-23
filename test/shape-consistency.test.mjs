import test from 'node:test';
import assert from 'node:assert/strict';
import {checkShapes} from '../evaluation/shape-consistency.mjs';

const series=(patch={})=>({reference:{x:1,y:1},measurements:[{x:2,value:1.2},{x:3,value:1.4}],
  bound:.003,registered:[],...patch});
test('one coefficient must explain the complete series, with location of incompatible extrema',()=>{
  const result=checkShapes(series());
  assert.deepEqual(result.possible,['linear-response']);
  assert.equal(result.scientificStatus,'UNVERIFIED');
  const v=checkShapes(series({measurements:[{x:2,value:1.2},{x:3,value:1.5}]}));
  const w=v.rejected.find(x=>x.id==='linear-response');
  assert.equal(w.upperFrom,0);assert.equal(w.lowerFrom,1);
  assert.equal(v.status,'NO_COMPATIBLE_SHAPE');
});
test('endpoints at the error bound stay feasible in both directions and arbitrary positive units',()=>{
  const list=[['linear-response',(x,b)=>1+b*(x-1)],['log-response',(x,b)=>1+b*Math.log(x)],
   ['reciprocal-response',(x,b)=>1+b*(1/x-1)],['power-response',(x,b)=>x**b]];
  for(const [id,f] of list)for(const b of [-.2,.1,.3])for(const unit of [.01,1,100]){
    const v=checkShapes(series({reference:{x:7,y:unit},measurements:[.5,1.5,2,3].map((r,i)=>
      ({x:7*r,value:unit*(f(r,b)+(i%2?-.003:.003))})),bound:unit*.003}));
    const w=v.windows.find(t=>t.id===id);
    assert.ok(w.lower<=b&&w.upper>=b);
  }
});
test('missing or inappropriate bounds do not imply rejection, nested names stay ambiguous',()=>{
  assert.equal(checkShapes(series({bound:undefined})).status,'NO_ERROR_BOUND');
  assert.equal(checkShapes(series({bound:1.2})).status,'OUTSIDE_DOMAIN');
  const v=checkShapes(series({registered:[{id:'same-line',predictions:[1.2,1.4]}]}));
  assert.equal(v.status,'UNRESOLVED');
  assert.deepEqual(v.possible,['same-line','linear-response']);
  for(const patch of [{bound:-1},{bound:NaN},{measurements:[]},{registered:[{id:'constant',predictions:[]}]}])
    assert.throws(()=>checkShapes(series(patch)));
});

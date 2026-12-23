import {test} from 'node:test';
import assert from 'node:assert/strict';
import {freezeProbe,scoreProbe} from '../evaluation/probe-transfer.mjs';

const design={referenceX:1,levels:[2,3,4],readings:[{x:2,value:2},{x:3,value:3}],
  survivors:['line'],predictions:new Map([['line',new Map([[3,3],[4,4]])]]),tolerance:.01};
const p=freezeProbe(design);
const target={x:4,value:4,truth:'kink'};

test('correct prediction can mask incorrect identification and vice versa',()=>{
  const a=scoreProbe(p,target);
  assert.equal(a.forecastWithinTolerance,true);
  assert.equal(a.identityCorrect,false);
  const b=scoreProbe(p,{...target,truth:'line',value:4.02});
  assert.equal(b.forecastWithinTolerance,false);
  assert.equal(b.identityCorrect,true);
  assert.equal(b.scientificStatus,'UNVERIFIED');
});

test('axis is fixed by reference and recorded inputs before revealing outcome',()=>{
  assert.equal(p.position,'beyond');
  assert.deepEqual(freezeProbe({...design,...target}),p);
  const q=freezeProbe({...design,readings:[{x:2,value:2},{x:4,value:4}]});
  assert.equal(q.position,'within');
  assert.equal(q.x,3);
  assert.equal(freezeProbe({...design,referenceX:5}).position,'within');
  assert.throws(()=>scoreProbe(q,target),/mismatch/);
  assert.throws(()=>scoreProbe({...p,prediction:5},target),/mismatch/);
  assert.throws(()=>scoreProbe({...p,tolerance:1},target),/mismatch/);
});

test('retain missing and ambiguous rows, never score them as failed hypotheses',()=>{
  assert.equal(scoreProbe(p,{...target,value:undefined}).status,'MISSING_READING');
  for(const survivors of [[],['line','other']]){
    const result=scoreProbe(freezeProbe({...design,survivors}),target);
    assert.equal(result.identityCorrect,null);
    assert.equal(result.forecastWithinTolerance,null);
    assert.equal(result.status,survivors.length?'MULTIPLE':'NONE');
  }
});

test('malformed design, duplicate readings and unknown singletons fail closed',()=>{
  for(const patch of [{referenceX:2},{tolerance:Infinity},{readings:[design.readings[1],design.readings[1]]},
    {readings:[]},{levels:[2,2,4]},{survivors:['line','line']},{survivors:['unknown']}])
    assert.throws(()=>freezeProbe({...design,...patch}));
  assert.throws(()=>scoreProbe(p,{...target,value:null}));
});

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {auditArithmetic} from '../scripts/audit-arithmetic.mjs';
const audit=(params={})=>auditArithmetic({source:'synthetic-v1',location:'table T',complete:true,
 kind:'meanBounds',reported:'80.0',inputs:['20.0','30.0','40.0'],...params});
test('unknown weights bound a mean but cannot verify any one estimate',()=>{
 assert.equal(audit().status,'RECONCILE');
 assert.equal(audit({reported:'32.3'}).status,'NOT_RULED_OUT');
 assert.equal(audit({reported:'40.1'}).status,'NOT_RULED_OUT');
 assert.equal(audit({reported:'40.2'}).status,'RECONCILE');
 assert.equal(audit({reported:'32.3'}).scientificStatus,'UNVERIFIED');
});
test('distinguish percentage points from relative improvement',()=>{
 const p={inputs:['25.00','30.00'],reported:'5.00'};
 assert.equal(audit({...p,kind:'difference'}).status,'NOT_RULED_OUT');
 assert.equal(audit({...p,kind:'relativePercent'}).status,'RECONCILE');
 assert.equal(audit({...p,kind:'relativePercent',reported:'20.0'}).status,'NOT_RULED_OUT');
 assert.equal(audit({...p,kind:'relativePercent',inputs:['0','1']}).status,'UNSTABLE_BASELINE');
});
test('weights must be exact counts, missing components never count as zero',()=>{
 const p={kind:'weightedMean',weights:[1,2,7]};
 assert.equal(audit({...p,reported:'36.0'}).status,'NOT_RULED_OUT');
 assert.equal(audit({...p,reported:'30.0'}).status,'RECONCILE');
 assert.equal(audit({...p,complete:false}).status,'MISSING_COMPONENTS');
 assert.equal(audit({...p,inputs:['20',null,'40']}).status,'MISSING_COMPONENTS');
 for(const weights of [[-1,3,8],[1,0,1.5],[0,0,0],[1,1]])assert.throws(()=>audit({...p,weights}));
 assert.throws(()=>audit({source:''}));
 assert.throws(()=>audit({reported:'NaN'}));
});

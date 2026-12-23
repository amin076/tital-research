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

import {auditPairedCounts} from '../scripts/audit-arithmetic.mjs';
test('paired success margins must agree with directional wins on the same cases',()=>{
 const check=patch=>auditPairedCounts({source:'fixture-v1',location:'paired',total:100,
   baseline:'75.0',candidate:'78.0',gained:5,lost:2,...patch});
 assert.deepEqual(check({}).commonSuccesses,[73,73]);
 assert.equal(check({gained:6}).status,'RECONCILE');
 assert.equal(check({baseline:'99',candidate:'99',gained:2}).status,'RECONCILE');
 assert.equal(check({baseline:'0',candidate:'100',gained:100,lost:0}).status,'NOT_RULED_OUT');
 assert.equal(check({total:8,baseline:'12',candidate:'13',gained:0,lost:0}).status,'NOT_RULED_OUT');
 assert.equal(check({baseline:'1.1'}).status,'RECONCILE');
 for(const patch of [{total:0},{lost:98},{gained:-1},{total:2.5},{baseline:'100.1'}])
   assert.throws(()=>check(patch));
});
test('paired count bounds agree with independent enumeration on small populations',()=>{
 for(let total=1;total<=11;total++)for(let gained=0;gained<=total;gained++)for(let lost=0;lost<=total-gained;lost++)
 for(const [p,q] of [[0,0],[12,25],[40,50],[75,25],[100,100],[0,100],[100,0]]){
   const rows=[];
   for(let same=0;same<=total-gained-lost;same++)
     if(Math.abs(200*(same+lost)-2*p*total)<=total&&Math.abs(200*(same+gained)-2*q*total)<=total)rows.push(same);
   const result=auditPairedCounts({source:'fixture',location:'table',total,gained,lost,baseline:String(p),candidate:String(q)});
   assert.deepEqual(result.commonSuccesses,rows.length?[rows[0],rows.at(-1)]:null);
 }
});

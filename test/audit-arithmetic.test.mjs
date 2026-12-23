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

import {auditPairedSign} from '../scripts/audit-arithmetic.mjs';
test('a strict tail claim is bounded even with missing per-case labels',()=>{
 const f=patch=>auditPairedSign({source:'synthetic',location:'transfer',total:50,
   baseline:39,candidate:47,sides:1,lessThan:'0.001',...patch});
 assert.equal(f({}).lower.fraction,'1/256');
 assert.equal(f({}).status,'RECONCILE');
 assert.equal(f({sides:2}).lower.fraction,'2/256');
 assert.equal(f({candidate:49}).status,'NEED_PAIRS');
 assert.equal(f({candidate:49,sides:2}).status,'RECONCILE');
 assert.equal(f({candidate:49,lost:0,gained:10}).status,'NOT_RULED_OUT');
 assert.equal(f({lessThan:'0.00390625'}).status,'RECONCILE');
 assert.equal(f({gained:9,lost:1}).lower.fraction,'11/1024');
 assert.equal(f({baseline:0,candidate:0}).lower.fraction,'1/1');
 assert.equal(f({}).scientificStatus,'UNVERIFIED');
 for(const patch of [{lost:0},{gained:12,lost:4},{sides:3},{total:10001},{lessThan:0.001},{lessThan:'0.0'}])
   assert.throws(()=>f(patch));
});
test('endpoint bounds include exactly the extrema from enumerating all pairings and sign flips',()=>{
 for(let total=1;total<=8;total++)for(let baseline=0;baseline<=total;baseline++)
 for(let candidate=0;candidate<=total;candidate++)for(let sides=1;sides<=2;sides++){
   const input={source:'synthetic',location:'table',total,baseline,candidate,sides,lessThan:'0.25'};
   const grid=[];
   for(let same=Math.max(0,candidate+baseline-total);same<=Math.min(candidate,baseline);same++){
     const gained=candidate-same,lost=baseline-same,n=gained+lost;
     let count=0;
     for(let mask=0;mask<2**n;mask++){
       const k=mask.toString(2).split('1').length-1;
       if(sides===1?k>=gained:Math.abs(2*k-n)>=Math.abs(gained-lost))count++;
     }
     const exact=auditPairedSign({...input,gained,lost});
     assert.equal(exact.lower.fraction,count+'/'+2**n);
     grid.push(count/2**n);
   }
   const get=p=>{const [a,b]=p.fraction.split('/');return a/b};
   const r=auditPairedSign(input);
   assert.equal(get(r.lower),Math.min(...grid));
   assert.equal(get(r.upper),Math.max(...grid));
 }
});

import {auditF1} from '../scripts/audit-arithmetic.mjs';
test('do not infer pooled F1 from averages or unknown aggregation',()=>{
  const check=patch=>auditF1({source:'synthetic',location:'row',precision:'50.0',recall:'50.0',
    f1:'20.0',aggregation:'unspecified',...patch});
  assert.equal(check({}).status,'NEED_AGGREGATION');
  assert.equal(check({}).scientificStatus,'UNVERIFIED');
  assert.equal(check({aggregation:'pooled'}).status,'RECONCILE');
  assert.equal(check({aggregation:'sameWeights'}).status,'NOT_RULED_OUT');
  assert.equal(check({precision:'80.00',recall:'80.00',f1:'55'}).sameWeights.status,'RECONCILE');
  assert.equal(check({f1:'50.1'}).pooled.status,'NOT_RULED_OUT');
  assert.equal(check({f1:'50.2'}).sameWeights.status,'RECONCILE');
  assert.equal(check({f1:null}).status,'MISSING_COMPONENTS');
  for(const patch of [{recall:'-0.1'},{precision:100},{f1:'101'},{aggregation:'macro'}])
    assert.throws(()=>check(patch));
});
test('rounded pooled and equally weighted class results are feasible across the percentage grid',()=>{
  const h=(p,r)=>p+r?2*p*r/(p+r):0;
  for(let p=0;p<=100;p+=5)for(let r=0;r<=100;r+=5){
    const metric={source:'synthetic',location:'grid',precision:p.toFixed(2),recall:r.toFixed(2)};
    assert.equal(auditF1({...metric,aggregation:'pooled',f1:h(p,r).toFixed(2)}).status,'NOT_RULED_OUT');
    for(let q=0;q<=100;q+=20){
      const v=auditF1({...metric,aggregation:'sameWeights',precision:((p+q)/2).toFixed(1),
        recall:((r+100-q)/2).toFixed(2),f1:((h(p,r)+h(q,100-q))/2).toFixed(2)});
      assert.equal(v.status,'NOT_RULED_OUT');
    }
  }
});

import {auditRate} from '../scripts/audit-arithmetic.mjs';
test('a proportion of twenty binary outcomes does not round to 26 percent',()=>{
  const entry={source:'496 v1',location:'Table 4',percent:'26',total:20};
  assert.equal(auditRate({...entry,aggregation:'binary'}).status,'RECONCILE');
  assert.equal(auditRate({...entry,aggregation:'unspecified'}).status,'NEED_AGGREGATION');
  assert.equal(auditRate({...entry,aggregation:'average'}).status,'NOT_APPLICABLE');
  assert.throws(()=>auditRate({...entry,aggregation:'binary',total:0}));
  assert.throws(()=>auditRate({...entry,aggregation:'binary',percent:'100.01'}));
});
test('rate granularity matches exhaustive small denominators including either tie convention',()=>{
  for(let total=1;total<=50;total++)for(let p=0;p<=100;p++){
    const feasible=[];
    for(let k=0;k<=total;k++)if(2*Math.abs(100*k-p*total)<=total)feasible.push(k);
    const row=auditRate({source:'synthetic',location:'test',percent:String(p),total,aggregation:'binary'});
    assert.deepEqual(row.conditionalCounts,feasible.length?[feasible[0],feasible.at(-1)]:null);
  }
});

import {jointBounds} from '../scripts/audit-arithmetic.mjs';
test('stage accuracy does not determine end-to-end success',()=>{
  const stage=(name,passed,cohort='a')=>({name,passed,assessed:100,cohort});
  const input={source:'synthetic',location:'stage',total:100,stages:[stage('plan',90),stage('method',78)]};
  assert.deepEqual(jointBounds(input).possible,[68,78]);
  assert.equal(jointBounds({...input,reported:79}).status,'RECONCILE');
  assert.equal(jointBounds({...input,reported:68}).status,'NOT_RULED_OUT');
  for(const c of ['b',null]){
    assert.equal(jointBounds({...input,stages:[...input.stages,stage('run',99,c)]}).possible,null);
  }
  assert.throws(()=>jointBounds({...input,stages:[stage('a',0),stage('a',1)]}));
  assert.throws(()=>jointBounds({...input,stages:[stage('a',101)]}));
  assert.deepEqual(jointBounds({...input,stages:[{...stage('replay',62),assessed:71}]}).possible,[62,91]);
});
test('all triples of three-subject stage masks agree with sharp intersection bounds',()=>{
  const count=x=>x.toString(2).split('1').length-1;
  const seen=new Map();
  for(let i=0;i<8;i++)for(let j=0;j<8;j++)for(let k=0;k<8;k++){
    const key=[i,j,k].map(count).join();
    if(!seen.has(key))seen.set(key,[]);
    seen.get(key).push(count(i&j&k));
  }
  for(const [key,values] of seen){
    const stages=key.split(',').map((n,i)=>({name:String(i),cohort:'fixed',assessed:3,passed:Number(n)}));
    assert.deepEqual(jointBounds({source:'synthetic',location:'grid',total:3,stages}).possible,
      [Math.min(...values),Math.max(...values)]);
  }
});

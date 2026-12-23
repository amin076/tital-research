import test from 'node:test';
import assert from 'node:assert/strict';
import {auditChanges} from '../evaluation/change-audit.mjs';
const row=(id,flags,extra={})=>({split:'test',clusterId:'c',family:'scope',id,baselineDifferences:0,
  hits:flags.map(([before,after])=>({kind:'scope',before,after})),
  before:flags.every(f=>f[0]),after:flags.every(f=>f[1]),...extra});
test('equal completion can hide an additional loss on an already broken case',()=>{
 const r=auditChanges([row('one',[[true,false],[false,false]]),row('two',[[false,true]])]);
 assert.equal(r.all.cases.gained,1);assert.equal(r.all.cases.lost,0);
 assert.equal(r.all.lostSpansInIncompletePairs,1);
 assert.equal(r.byKind.scope.lost,1);assert.equal(r.all.cases.retainedFraction,null);
 assert.equal(r.all.cases.recoveredFraction,0.5);
 assert.equal(r.byFamily.scope.clusters.missedBoth,1);
 assert.equal(r.all.clusters.count,1);
});
test('honor split boundaries and reject unpaired, duplicate or altered comparators',()=>{
 const a=row('a',[[true,true]]);
 const r=auditChanges([a,{...a,split:'other'}]);
 assert.equal(r.all.clusters.kept,2);assert.equal(r.all.cases.recoveredFraction,null);
 for(const change of [{id:'a'},{clusterId:''},{family:'other'},{before:false},{baselineDifferences:1},
    {hits:[]},{hits:[{before:1,after:true,kind:'x'}]}]){
   assert.throws(()=>auditChanges([a,{...a,id:'b',...change}]));
 }
});

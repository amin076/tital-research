import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {observeRunSources,recordMemory,reviewMemory,applySourceNotice,applyLineageReview,inspectMemoryFacets} from '../src/director/memory.mjs';

function fixture(labels) {
 const state={knowledge:[],hypotheses:[],lessons:[]};
 const snapshots=labels.map((content,i)=>({id:'snap'+i,content,url:'https://s'+i+'.example/data',
   publishDate:'2026-01-01',sha256:createHash('sha256').update(content).digest('hex')}));
 const refs=observeRunSources(state,{id:'run',research:{snapshots}},1000).sources;
 let n=0;
 function add(index,verdict='SUPPORTED',scope='SCIENTIFIC_CLAIM'){
   const item=recordMemory(state,{kind:'claim',text:'Trial '+(++n)+' recorded a pressure response.',
     verdict,sourceRefs:index===null?[]:[refs[index]]},1200);
   if(verdict==='SUPPORTED')reviewMemory(state,{nodeId:item.nodeId,expectedVersion:item.version,
     decision:'APPROVE',actor:'tester',reason:'Synthetic review',reviewScope:scope},1300);
   return item.nodeId;
 }
 return {state,refs,add};
}
const inspect=state=>inspectMemoryFacets(state,[{id:'a',phrases:['pressure response']}]).facets[0];
test('collapse copies before selecting representatives and counting conflicting origins',()=>{
 const {state,add,refs}=fixture(['same','same','other','rare']);
 for(let i=0;i<7;i++)add(i%2);
 const extra=add(2);
 add(1,'MIXED');add(1,'MIXED');add(3,'CONTRADICTED');
 const before=JSON.stringify(state),result=inspect(state);
 const {reviewed,conflict}=result.groups;
 assert.equal(reviewed.total,8);assert.equal(reviewed.activeSourceVersions,3);
 assert.equal(reviewed.dependencyGroups,2);assert.equal(reviewed.displayedGroups,2);
 assert.equal(reviewed.items[1].nodeId,extra);assert.equal(reviewed.omitted,3);
 assert.equal(conflict.total,3);assert.equal(conflict.dependencyGroups,2);
 assert.equal(result.sharedReviewedConflictGroups,1);
 assert.equal(result.action,'REVIEW_CONFLICT');
 assert.equal(JSON.stringify(state),before);
 assert.deepEqual(inspect(JSON.parse(before)),result);
 applySourceNotice(state,{...refs[1],kind:'RETRACTION',actor:'operator',reason:'Withdrawn copy'},1600);
 const after=inspect(state);
 assert.equal(after.groups.conflict.inactiveSourceVersions,1);
 assert.equal(after.groups.conflict.dependencyGroups,1);
 assert.equal(after.sharedReviewedConflictGroups,0);
 assert.equal(after.groups.blocked.inactiveSourceVersions,1);
});
test('two reviewed and three conflicting origins never become six votes on either side',()=>{
 const {state,add}=fixture(['a','b','c','d','e']);
 for(const i of [0,1])add(i);
 for(const i of [2,3,4])add(i,'CONTRADICTED');
 const x=inspect(state);
 assert.equal(x.groups.reviewed.dependencyGroups,2);assert.equal(x.groups.conflict.dependencyGroups,3);
 assert.equal(x.sharedReviewedConflictGroups,0);
});
test('hidden provenance bridge and attribution only items do not inflate reviewed groups',()=>{
 const {state,refs,add}=fixture(['a','b','bridge','d']);
 for(const i of [0,1]){
   const pair=[refs[i],refs[2]];
   applyLineageReview(state,{sourceIds:pair.map(r=>r.sourceId),expectedVersions:pair,
     relation:'SHARED_ORIGIN',originId:'lineage',actor:'tester',reason:'Synthetic common root'},1100);
 }
 add(0);add(1);add(3,'SUPPORTED','SOURCE_PROVENANCE');add(null,'INSUFFICIENT');
 const {groups}=inspect(state);
 assert.equal(groups.reviewed.dependencyGroups,1);
 assert.equal(groups.reviewed.activeSourceVersions,2);
 assert.equal(groups.attribution.dependencyGroups,1);
 assert.equal(groups.blocked.dependencyGroups,0);assert.equal(groups.blocked.items.length,1);
});
test('report groups outside the five-pointer budget explicitly',()=>{
 const {state,add}=fixture(Array.from('abcdefgh'));
 for(let i=0;i<8;i++)add(i);
 const {reviewed}=inspect(state).groups;
 assert.equal(reviewed.displayedGroups,5);assert.equal(reviewed.dependencyGroups,8);
 assert.equal(reviewed.omitted,3);
});

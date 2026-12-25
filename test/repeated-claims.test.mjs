import test from 'node:test';
import assert from 'node:assert/strict';
import {recordMemory,reviewMemory,observeRunSources,applySourceNotice,recallMemory,inspectRepeatedClaims} from '../src/director/memory.mjs';

function bench(){
 const c={knowledge:[],hypotheses:[],lessons:[]};
 let tick=1000;
 const observe=(site,content,publishDate='2026-01-02')=>{
   const id=String(++tick);
   return observeRunSources(c,{id,research:{snapshots:[{id,url:'https://'+site+'.example/result',content,publishDate}]}},tick).sources[0];
 };
 const put=(key,text,source)=>recordMemory(c,{kind:'claim',key,text,sourceRefs:[source],verdict:'SUPPORTED'},++tick);
 const approve=r=>reviewMemory(c,{nodeId:r.nodeId,expectedVersion:r.version,decision:'APPROVE',
   actor:'reviewer',reason:'Verified synthetic score and scope'},++tick);
 return {c,observe,put,approve};
}
const old='Pulse recovery in all circuits was 22/32.';
const corrected='Pulse recovery on bench A was 18/31.';
const study='Study ID: pulse-run-A\n';

test('a later summary can repeat the pre-correction denominator after the primary is revised',()=>{
 const {c,observe,put,approve}=bench();
 const x=put('report',old,observe('primary',study+old));
 approve(x);
 const lesson=recordMemory(c,{kind:'lesson',text:'Pulse recovery exceeded 60%.',dependsOn:[x.nodeId]},1003);
 approve(lesson);
 const fresh=put('report',corrected,observe('primary',study+corrected,'2026-02-01'));
 assert.equal(recallMemory(c,'Pulse').claims.length,0);
 approve(fresh);
 assert.equal(inspectRepeatedClaims(c).total,0);
 const other=put('review',old.replace('in all','in  all'),observe('survey',study+old,'2026-09-04'));
 const saved=JSON.parse(JSON.stringify(c)),result=inspectRepeatedClaims(saved);
 assert.deepEqual(saved,c);
 assert.equal(result.total,1);
 assert.equal(result.eligibleClaims,0);
 const [row]=result.matches;
 assert.equal(row.nodeId,other.nodeId);
 assert.equal(row.possibleSharedOrigin,true);
 assert.equal(row.previousCount,1);
 assert.equal(row.previous[0].version,x.version);
 assert.equal(row.previous[0].source.published,'2026-01-02');
 assert.deepEqual(row.previous[0].source.causes,['SOURCE_VERSION_SUPERSEDED']);
 assert.equal(row.active[0].published,'2026-09-04');
 assert.deepEqual(recallMemory(c,'Pulse').claims.map(r=>r.text),[corrected]);
 assert.equal(recallMemory(c,'Pulse').lessons.length,0);
 // Current review can make a restatement eligible. The signal must
 // remain visible even then. Attribution is a separate human decision.
 approve(other);
 assert.equal(inspectRepeatedClaims(c).eligibleClaims,1);
 assert.equal(recallMemory(c,'Pulse').claims.length,2);
});
test('a notice on a different URL is visible even without shared origin hints',()=>{
 const {c,observe,put}=bench();
 const later=observe('other',old,'2026-03-02');
 put('summary',old,later);
 const original=observe('lab',old+' End.');
 put('original',old,original);
 put('different',corrected,later);
 assert.equal(inspectRepeatedClaims(c).total,0);
 applySourceNotice(c,{...original,kind:'CORRECTION',actor:'curator',reason:'Revised count'},2000);
 const report=inspectRepeatedClaims(c);
 assert.equal(report.total,1);
 assert.equal(report.matches[0].possibleSharedOrigin,false);
 assert.deepEqual(report.matches[0].previous[0].source.causes,['SOURCE_CORRECTION_NOTICE']);
 applySourceNotice(c,{...later,kind:'RETRACTION',actor:'curator',reason:'Withdrawn'},3000);
 assert.equal(inspectRepeatedClaims(c).total,0);
});
test('missing publication alone is not a correction, repeated pointers are bounded',()=>{
 const {c,observe,put}=bench();
 put('missing',old,observe('unknown',old,null));
 const secondary=observe('secondary','Observed '+old);
 for(let i=0;i<36;i++)put('id'+i,old,secondary);
 assert.equal(inspectRepeatedClaims(c).total,0);
 const first=observe('report',old);
 put('primary',old,first);
 observe('report',corrected);
 const r=inspectRepeatedClaims(c);
 assert.equal(r.total,36);
 assert.equal(r.matches.length,32);
 assert.equal(r.omitted,4);
});

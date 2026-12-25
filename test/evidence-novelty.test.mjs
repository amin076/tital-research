import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {newEvidence,webAdapter} from '../src/director/modes.mjs';
import {cycle} from '../src/director/session.mjs';
import {withStore} from '../src/director/store.mjs';

const question='Which pressure values were measured by the chamber sensor?';
const company=(history=[])=>({gaps:[{question}],knowledge:[],observedExcerpts:history,observedExcerptVersion:2});
const run=(...quotes)=>({context:{question},findings:quotes.map(text=>({text,verdict:'INSUFFICIENT',citations:[{excerpt:text}]}))});

test('changed scientific units and identifiers remain new observations despite identical numbers',()=>{
 for(const [before,after] of [
  ['The pressure sensor recorded 5 mPa in the chamber.','The pressure sensor recorded 5 MPa in the chamber.'],
  ['The pressure sensor used N₂ at the chamber inlet.','The pressure sensor used N2 at the chamber inlet.'],
  ['The pressure sensor read x/y during the chamber trial.','The pressure sensor read x y during the chamber trial.'],
  ['The pressure sensor recorded +5 Pa in the chamber.','The pressure sensor recorded -5 Pa in the chamber.']
 ]){
  const result=newEvidence(company([before]),run(after));
  assert.deepEqual(result.accepted,[after]);assert.equal(result.historyVersion,2);
 }
});

test('negation and changed experimental conditions cannot be removed by lexical similarity',()=>{
 const before='The pressure sensor detected a chamber change during the dry trial.';
 for(const after of [
  'The pressure sensor did not detect a chamber change during the dry trial.',
  'The pressure sensor detected a chamber change during the wet trial.',
  'The pressure sensor detected a chamber change only during the dry trial.'
 ])assert.deepEqual(newEvidence(company([before]),run(after)).accepted,[after]);
});

test('within-run contrasts survive while exact NFC and whitespace duplicates remain bounded',()=>{
 const a='The café pressure sensor recorded 5 mPa in the chamber.';
 const b='The café pressure sensor recorded 5 MPa in the chamber.';
 const result=newEvidence(company(),run(a,b,a.replace('café','cafe\u0301').replace('sensor recorded','sensor\nrecorded')));
 assert.deepEqual(result.accepted,[a,b]);assert.deepEqual(result.history,[a,b]);
 assert.deepEqual(newEvidence(company(result.history),run(a,b)).accepted,[]);
});

test('lossy legacy history cannot suppress new evidence but full historical quotations still deduplicate',()=>{
 const text='The pressure sensor recorded 5 MPa in the chamber.';
 const legacy={...company([text]),observedExcerptVersion:undefined};
 assert.deepEqual(newEvidence(legacy,run(text)).accepted,[text]);
 legacy.knowledge=[{text}];
 assert.deepEqual(newEvidence(legacy,run(text)).accepted,[]);
 assert.deepEqual(newEvidence(legacy,run(text.replace('MPa','mPa'))).accepted,[text.replace('MPa','mPa')]);
});

test('unit changes remain productive across real free cycles and persisted state',async t=>{
 const directory=await mkdtemp('/tmp/tital-novelty-');t.after(()=>rm(directory,{recursive:true,force:true}));
 const path=directory+'/research.sqlite',adapter=webAdapter('free',{});
 let unit='mPa',modelCalls=0;
 adapter.invoke=async(role,args)=>{
  const source={url:'https://pressure.example.org/chamber',title:'Synthetic pressure chamber observation',publishDate:'2025-01-01'};
  if(role==='search')return {value:[source],tokens:0};
  if(role==='fetch')return {value:{...source,content:`The chamber pressure sensor recorded 5 ${unit} during the dry trial.`},tokens:0};
  modelCalls++;throw Error('Only synthetic source I/O is permitted');
 };
 const first=await cycle(path,{profile:'free',question,cycles:1},adapter);
 assert.equal(first.reports.length,1);assert.equal(first.reports[0].progress.freshEvidence,1);
 const next=first.reports[0].tree.find(task=>task.ready);assert.ok(next,'The initial observation should propose a bounded test');
 unit='MPa';
 const second=await cycle(path,{profile:'free',question:next.question,gapId:next.id,cycles:1},adapter);
 assert.equal(second.reports.length,1);assert.equal(second.reports[0].progress.freshEvidence,1);
 assert.ok(second.reports[0].findings.some(finding=>finding.text.includes('5 MPa')));
 await withStore(path,async state=>{
  const topic=state.companies.find(row=>row.id===first.reports[0].topicId);
  assert.equal(topic.observedExcerptVersion,2);
  assert.ok(topic.observedExcerpts.some(text=>text.includes('5 mPa')));
  assert.ok(topic.observedExcerpts.some(text=>text.includes('5 MPa')));
 });
 assert.equal(modelCalls,0);
});

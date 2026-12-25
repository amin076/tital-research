import test from 'node:test';
import assert from 'node:assert/strict';
import {receiptTrace,summarizeTrace,compareExcerpts} from '../evaluation/retention-trace.mjs';
import {localQuotes} from '../src/director/modes.mjs';
const condition='Chamber pressure was 12 MPa at noon.';
const observation='A torque sensor reported nine units before calibration.';
function sample(){
  const data={id:'trial',sources:[{id:'a',content:condition+' '+observation},{id:'b',content:condition}],
    gold:{requiredSpans:[{sourceId:'a',text:condition,kind:'scope'},{sourceId:'a',text:observation,kind:'support'}]}};
  const quotes=[condition,observation].map(excerpt=>({sourceId:'a',excerpt}));
  return [data,{id:data.id,status:'AWAITING_HUMAN_REVIEW',selections:[{sourceId:'a',
    selectedText:data.sources[0].content,excerpts:[observation]}],evidence:quotes,findings:[{citations:quotes}]}];
}
test('a later reappearance cannot conceal an earlier loss',()=>{
 const [c,raw]=sample(),row=receiptTrace(c,raw);
 assert.equal(row.spans[0].firstMissing,'excerpt');
 assert.equal(row.spans[0].laterPresent,true);
 assert.equal(row.retained,false);
 const summary=summarizeTrace([row]);
 assert.equal(summary.allPassagesButIncomplete,1);
 assert.equal(summary.laterPresent,1);
 assert.throws(()=>summarizeTrace([row,row]));
});
test('unsupported appendix, swapped source and altered unit all break exact span lineage',()=>{
 const [c,raw]=sample();
 raw.selections[0].excerpts.push(condition);
 assert.equal(receiptTrace(c,raw).retained,true);
 raw.failure='late error';
 assert.equal(receiptTrace(c,raw).retained,false);
 raw.failure=null;
 for(const edited of [{sourceId:'b',excerpt:condition},{sourceId:'a',excerpt:condition+' invented'},
     {sourceId:'a',excerpt:condition.replace('MPa','mPa')}]){
   raw.findings[0].citations=[edited,raw.evidence[1]];
   assert.equal(receiptTrace(c,raw).spans[0].firstMissing,'citation');
 }
 assert.throws(()=>receiptTrace({...c,id:'other'},raw));
});
test('replay enforces primary preservation, exact substrings and the two-slot budget',()=>{
 const [c,raw]=sample();
 const select=(_,__,{localRepetition:p})=>(p?[condition]:[observation]).map(excerpt=>({excerpt}));
 assert.throws(()=>compareExcerpts(c,raw,select,'secondary'));
 for(const texts of [[condition,condition,observation],['invented'],['a'.repeat(481)]]){
  assert.throws(()=>compareExcerpts(c,raw,()=>texts.map(excerpt=>({excerpt}))));
 }
});
test('repeated measurements can be genuine. The guarded preview leaves both readings intact',()=>{
 const q='What did the torque sensor report in the chamber before and after calibration?';
 const initial='The torque sensor in the chamber reported a mean of 12 newton metres before calibration.';
 const follow='After calibration the torque sensor in the chamber reported a mean of 9 newton metres.';
 const paragraphs=Array.from({length:24},(_,i)=>i<8?follow:'Catalogue '+i+' contains the index of written sheets delivered to the regional collection.');
 paragraphs.splice(8,0,initial,'The sensor in the chamber was sent to another building during the scheduled holiday.');
 const content=paragraphs.join('\n\n'),select=localRepetition=>localQuotes(q,content,{localRepetition}).map(r=>r.excerpt);
 assert.deepEqual(select(undefined),select(false));
 const second=select('secondary'),guarded=select('guarded');
 assert.equal(second.some(q=>q.includes(follow)),false);
 assert.equal(guarded.length,2);
 assert.ok(guarded.every(q=>content.includes(q)&&q.length<=480));
 assert.ok(guarded[0].startsWith(initial));
 assert.equal(guarded[1],follow);
 assert.throws(()=>select('other'));
});

import {exercise} from '../scripts/bridge-stress.mjs';
test('number matches can select a different population and erase the original method',()=>{
 const loose=exercise('bridge'),guard=exercise('bounded');
 assert.equal(loose.stats.preview.irrelevantCandidates,8);
 assert.deepEqual(guard.stats.preview,guard.stats.base);
 assert.equal(guard.stats.preview.method,24);
 assert.equal(guard.stats.preview.irrelevantCandidates,0);
});
test('assignment language is not proof of execution in a proposal or missing record',()=>{
 const query='Which comparison supports the claim that torque changed the measured delay?';
 const first='The torque comparison reported a delay of 18 seconds on the instrument.';
 const second='The delay comparison reflects the order of records on the timing sheet.';
 for(const prefix of ['There is no record of how the','The','The proposed study reported that the']){
   const method=prefix+' evaluators were randomly assigned to the instrument groups.';
   const source=[first,second,method].join('\n[passage boundary]\n');
   const select=localRepetition=>localQuotes(query,source,{localRepetition}).map(r=>r.excerpt);
   assert.deepEqual(select(false),[first,second]);
   assert.deepEqual(select('assignment'),[first,method]);
   assert.deepEqual(select('bounded'),[first,prefix==='The'?method:second]);
   assert.throws(()=>localQuotes(query,source,{localRepetition:'bounded',peerExcerpts:['x'.repeat(481)]}));
 }
});
test('only frozen primary quotes from different source IDs can enter a second pass',()=>{
 const [c,raw]=sample();
 const b={sourceId:'b',selectedText:condition,excerpts:[condition]};
 raw.selections.push(b,{...b});
 const peers=[];
 const select=(q,content,{localRepetition,peerExcerpts})=>{
   if(localRepetition)peers.push(peerExcerpts);
   return [{excerpt:content===condition?condition:observation}];
 };
 compareExcerpts(c,raw,select,'bounded');
 assert.deepEqual(peers,[[condition,condition],[observation],[observation]]);
});

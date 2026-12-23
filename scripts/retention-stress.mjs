import {localQuotes} from '../src/director/modes.mjs';
import assert from 'node:assert/strict';
const query='What did the torque sensor report in the chamber before and after calibration?';
const fixed='The torque sensor in the chamber reported a mean of 12 newton metres before calibration.';
const other='After calibration the torque sensor in the chamber reported a mean of 9 newton metres.';
const extra='The sensor in the chamber was sent to another building during the scheduled holiday.';
const generic=i=>'Catalogue '+i+' contains the index of written sheets delivered to the regional collection.';
// Repeating a true measurement may make it look like layout. Change one
// variable at a time, while preserving all words in the two required spans.
const policies=[false,true,'secondary','guarded','role','assignment','observed','bridge','bounded','specific','contextual'];
const out={scope:'Exposed synthetic development, exact sentence retention only',policies,cases:{}};
for(const repeated of ['measurement','background'])for(const count of [2,4,8,16])for(const order of [0,1,2]){
 const target=repeated==='measurement'?other:extra;
 const distractor=repeated==='measurement'?extra:other;
 const paras=Array.from({length:24},(_,i)=>i<count?target:generic(i));
 paras.splice(order*8,0,fixed,distractor);
 const content=paras.join('\n\n');
 const rows=policies.map(localRepetition=>localQuotes(query,content,{localRepetition}).map(x=>x.excerpt));
 assert.ok(rows[2].some(r=>r.includes(rows[0][0])));
 for(const q of rows)assert.ok(q.length<=2&&q.every(t=>content.includes(t)&&t.length<=480));
 const hits=rows.map(q=>[fixed,other].every(t=>q.some(x=>x.includes(t))));
 const key=repeated+'-'+count+'-'+order;
 out.cases[key]=hits;

}
out.complete=policies.map((_,i)=>Object.values(out.cases).filter(x=>x[i]).length);
console.log(JSON.stringify(out));

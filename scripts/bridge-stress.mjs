// Synthetic development counterexamples, not a blind evaluation.
// Change just the subject of a repeated quantity or the status of the
// assignment. Keep the passage and peer selection orders separate.
import {localQuotes} from '../src/director/modes.mjs';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';

const query='Which motor comparison supports the reported change in torque?';
const result='The motor comparison reported a torque change of 24 newton metres after inspection.';
const method='The motor comparison used the same shaft for every torque reading.';
const peer='On a flat base, 19 of 30 vibration readings passed the agreed threshold.';
const unrelated='The depot calibration was postponed until autumn.';
const options={
  assignment:['Units were assigned to different torque groups by drawing lots.',true],
  undocumented:['There is no record of how units were assigned to different torque groups.',false],
  hypothetical:['A planned follow-up would randomly assign units to separate torque groups.',false],
  matching:['The 24 samples were independent motor tests.',true],
  collision:['The 24 tickets were lunch vouchers for an unrelated event.',false],
  limitation:['Under torque the motor passed only 10 of 30 vibration checks at the same threshold.',true],
  distractor:['A different building passed only 10 of 30 vibration checks at the same threshold.',false],
};
export function exercise(policy='bounded'){
 const records=[];
 for(const [kind,[candidate,relevant]] of Object.entries(options))for(const position of [0,1,2,3]){
   const parts=[result,method,'Inventory pages describe the research calendar and regular maintenance.'];
   parts.splice(position,0,candidate);
   const content=parts.join('\n[passage boundary]\n');
   const choose=(localRepetition,peerExcerpts)=>localQuotes(query,content,{localRepetition,peerExcerpts}).map(r=>r.excerpt);
   const base=choose(false,[]),quotes=choose(policy,[peer,unrelated]);
   assert.deepEqual(quotes,choose(policy,[unrelated,peer]));
   assert.deepEqual(quotes,choose(policy,[peer,unrelated,peer]));
   assert.ok(!base.length||quotes.some(q=>q.includes(base[0])));
   assert.ok(quotes.length<=2&&quotes.every(t=>content.includes(t)&&t.length<=480));
   const assess=rows=>({result:rows.includes(result),method:rows.includes(method),candidate:rows.includes(candidate)});
   records.push({kind,position,relevant,base:assess(base),preview:assess(quotes)});
 }
 const stats={};
 for(const arm of ['base','preview']){
   const n=f=>records.filter(r=>f(r[arm],r.relevant)).length;
   stats[arm]={result:n(x=>x.result),method:n(x=>x.method),
    relevantCandidates:n((x,r)=>r&&x.candidate),irrelevantCandidates:n((x,r)=>!r&&x.candidate)};
 }
 return {scope:'Exposed synthetic sensitivity. Two slots cannot contain three separate facts. Orders share their source.',stats,records};
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)console.log(JSON.stringify({bridge:exercise('bridge'),bounded:exercise('bounded')}));

// Synthetic, exposed development. Same number of probes in each policy.
import {writeFileSync} from 'node:fs';
import {initStudy,advanceStudy,inspectStudy} from '../src/director/study.mjs';
import {studyReport} from '../src/director/study-report.mjs';
import assert from 'node:assert/strict';
const t=Date.parse('2026-01-01T00:00:00Z');
function run(methods,regime,seed,policy){
  const samples=methods.length,sequence=methods.map(method=>({method,epoch:'fixed',bridge:'ratio'}));
  const s=initStudy({method:methods[0],regime,seed,samples,policy,...(policy==='experience'?{sequence}:{})},t);
  for(let i=0;i<samples*10;i++)advanceStudy(s,inspectStudy(s),t+i+1);
  const {history,cost,phase}=inspectStudy(s);
  assert.equal(phase,'COMPLETE');assert.equal(cost,5*samples);
  return {cost,conflicts:history.flatMap((h,i)=>h.status==='CONFLICT'?[i]:[]),
    probes:history.map(h=>h.checks.map(c=>c.observationId)),
    ...(policy==='experience'?{learning:studyReport(s).learning.map(r=>({method:r.method,cutoff:r.cutoff,
      changes:r.alerts.filter(a=>a.at===r.specimen-1),transfer:r.test?.status??null}))}:{})};
}
const pairs=[];
for(const regime of ['nominal','stationary','drift'])for(const seed of [0,3,7]){
  const seq=Array(10).fill('oscillator');
  const control=run(seq,regime,seed,'spacing'),candidate=run(seq,regime,seed,'experience');
  const gained=candidate.conflicts.filter(i=>!control.conflicts.includes(i));
  const lost=control.conflicts.filter(i=>!candidate.conflicts.includes(i));
  pairs.push({regime,seed,control,candidate,gained,lost});
}
const transfer=run(['oscillator','wave','sensor','sensor'],'nominal',0,'experience');
const summary={};
for(const {regime,control,candidate,gained,lost} of pairs){
  const t=summary[regime]??={trials:0,control:0,candidate:0,gained:0,lost:0,resets:0};
  t.trials+=10;t.control+=control.conflicts.length;t.candidate+=candidate.conflicts.length;
  t.gained+=gained.length;t.lost+=lost.length;t.resets+=candidate.learning.filter(l=>l.changes.length).length;
}
const scope='Exposed synthetic series. Conflicts indicate detected deviations, not causal diagnosis. No scientific acceptance.';
writeFileSync(process.argv[2],JSON.stringify({scope,summary,transfer,pairs},null,2)+'\n',{flag:'wx'});
console.log(summary);

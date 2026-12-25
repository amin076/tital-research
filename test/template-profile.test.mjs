import test from 'node:test';
import assert from 'node:assert/strict';
import {fitTemplateProfile,selectExcerpts} from '../src/director/retrieval.mjs';

const repeated='The sensor response pressure calibration valve measurements are described in the contents.';
const fit=n=>fitTemplateProfile(Array.from({length:n},(_,i)=>({id:String(i),documents:[repeated,repeated]})));
test('mirrors cannot vote twice for a recurring phrase',()=>{
  assert.equal(fit(4).coverage(repeated),0);
  assert.equal(fit(5).coverage(repeated),1);
  assert.equal(fit(5).coverage('Pressure changed.'),0);
  assert.throws(()=>fitTemplateProfile([{id:'a',documents:[]},{id:'a',documents:[]}]),/distinct/);
});
test('reference profile reranks exact spans without overriding the acceptance filter',()=>{
  const observation='The sensor response fell by 23 percent.';
  const content=[repeated,observation,...Array.from({length:22},(_,i)=>'Ordinary office inventory for department '+i+'.')].join('\n[passage boundary]\n');
  const query='sensor response pressure calibration valve measurements';
  const templateProfile=fit(5);
  assert.equal(selectExcerpts(content,query)[0].text,repeated);
  const rows=selectExcerpts(content,query,{templateProfile});
  assert.equal(rows[0].text,observation);
  assert.ok(rows.every(r=>content.slice(r.start,r.end)===r.text));
  assert.equal(selectExcerpts(content,query,{templateProfile,accept:s=>!s.includes('23')})[0].text,repeated);
});

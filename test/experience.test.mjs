import test from 'node:test';
import assert from 'node:assert/strict';
import {initStudy,advanceStudy,inspectStudy} from '../src/director/study.mjs';
import {studyReport} from '../src/director/study-report.mjs';
import {experience} from '../src/director/experience.mjs';
import {applySourceNotice} from '../src/director/memory.mjs';

const time=Date.parse('2026-02-01T00:00:00Z');
const condition=(method,epoch='a',bridge='shape')=>({method,epoch,bridge});
const setup=sequence=>({policy:'experience',samples:sequence.length,sequence,
  method:sequence[0].method,seed:0,regime:'nominal'});
function run(sequence){
  let state=initStudy(setup(sequence),time);
  for(let i=0;i<10*sequence.length;i++){
    advanceStudy(state,inspectStudy(state),time+1+i);
    if(i%9===0)state=JSON.parse(JSON.stringify(state));
  }
  return state;
}

test('a two-point transfer is challenged, refuted and excluded without changing stored predictions',()=>{
  const seq=['oscillator','wave','sensor','sensor'].map(m=>condition(m));
  const state=run(seq),r=studyReport(state);
  assert.equal(r.phase,'COMPLETE');
  assert.equal(r.cost,20);
  assert.deepEqual(r.learning.map(l=>l.test?.status),[undefined,'CONSISTENT_ON_CHECKS','REFUTED',undefined]);
  for(const i of [1,2]){
    const result=r.learning[i].test;
    assert.equal(result.origin,r.learning[i-1].origin);
    const c=state.companies[i];
    assert.equal(result.tests.length,2);
    for(const test of result.tests){
      const reservation=c.study.choices.find(x=>x.observationId===test.id);
      assert.equal(reservation.donor,result.origin);
      assert.equal(reservation.options[0].expected,test.predicted);
    }
  }
  assert.ok(state.companies[3].study.choices[3].options.some(o=>o.n>0));
  assert.ok(state.companies.every(c=>c.scientificMemory.nodes.every(n=>n.reviews.length===0)));
  const fake=structuredClone(state);fake.companies[1].study.outcome.result.lesson.test.tests[0].within=false;
  assert.throws(()=>inspectStudy(fake),/outcome/);
  const c=state.companies[0];
  applySourceNotice(c,{...c.study.outcome.ref,kind:'RETRACTION',actor:'reviewer',reason:'Changed calibration'},time+100);
  assert.equal(studyReport(state).learning,undefined);
  assert.equal(inspectStudy(state).phase,'REVIEW_REQUIRED');
});

test('no import across a missing bridge or return to a retired calibration',()=>{
  const seq=[condition('oscillator'),condition('wave','b'),condition('wave'),condition('sensor','a',null)];
  const s=run(seq);
  assert.ok(studyReport(s).learning.every(l=>l.test===null));
  assert.equal(studyReport(s).learning[2].cutoff,2);
  assert.throws(()=>initStudy({...setup(seq),samples:5},time));
  assert.throws(()=>initStudy({...setup(seq),policy:'adaptive'},time));
  assert.throws(()=>initStudy({...setup(seq),method:'wave'},time));
});

test('changed repeated observations retire priorities in either direction without erasing misses',()=>{
  const context=condition('wave');
  for(const value of [true,false]){
    const history=[value,value,!value].map((miss,i)=>({lesson:{origin:String(i),context,alerts:[],
      probes:[{ratio:2,miss},{ratio:3,miss:false}]}}));
    const copy=JSON.stringify(history);
    const data=experience(history,context);
    assert.deepEqual(data.alerts,[{at:2,ratios:[2],reason:'CONFLICTING_REPEATS'}]);
    assert.deepEqual(data.stats.get(2),{n:1,misses:Number(!value)});
    assert.equal(data.stats.get(3).n,1);
    assert.equal(JSON.stringify(history),copy);
    assert.equal(experience(history.slice(0,2),context).alerts.length,0);
  }
});

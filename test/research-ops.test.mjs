import test from 'node:test';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {monitorDirector,monitorCampaign,scientificHolds} from '../scripts/research-ops.mjs';
import {createDirector} from '../src/director/model.mjs';
import {limits} from '../src/director/general.mjs';

test('daily spend and unconfirmed reservations are monitored without forwarding content',()=>{
  const day='2026-06-04',now=Date.parse(day);
  const s={...createDirector({mode:'LIVE',now}),domain:'GENERAL',limits:limits(),
    prices:{dailyMicros:1000},webModelBudget:{daily:3000}};
  s.usage[day]={calls:2,tokens:40,units:20,micros:800,webMicros:300};
  assert.equal(monitorDirector(s,now).signal,'WARNING');
  assert.equal(monitorDirector(s,now+86400000).signal,'OK');
  s.runs=[{status:'INTERRUPTED',query:'private sentinel',meter:[{actual:null}]}];
  const before=JSON.stringify(s);
  const r=monitorDirector(s,now);
  assert.equal(r.signal,'HOLD');assert.equal(r.unknown,1);assert.equal(r.failed,1);
  assert.ok(!JSON.stringify(r).includes('private sentinel'));
  assert.equal(JSON.stringify(s),before);
  s.runs=[];s.usage[day].webMicros=3000;
  assert.equal(monitorDirector(s,now).signal,'HOLD');
  s.usage[day].webMicros=-1;
  assert.ok(monitorDirector(s,now).alerts.some(a=>a.reason==='INVALID_ACCOUNTING'));
  delete s.prices;
  assert.equal(monitorDirector(s,now+86400000).signal,'HOLD');
});

test('active reservations count once and a normal exact finish does not trigger an overrun',()=>{
  const s={spent:4,remaining:1,reserved:1,maximumCost:5,goals:[{}],phase:'MEASURE',modelCalls:0};
  assert.equal(monitorCampaign(s).signal,'OK');
  assert.equal(monitorCampaign({...s,spent:5,reserved:0,remaining:0,phase:'COMPLETE'}).signal,'OK');
  for(const change of [{spent:6},{reserved:2},{modelCalls:1},{phase:'REVIEW_REQUIRED'},{phase:'PAUSED'}])
    assert.equal(monitorCampaign({...s,...change}).signal,'HOLD');
});
test('absent, mismatched, partially successful and borderline results cannot clear scientific holds',()=>{
  const p={candidate:'new',sourceSHA256:'src',attempted:true,committedAuthor:true,frozen:true};
  const freeze={round:6,candidateCommit:'new',candidateSourceSHA256:'src',protocolSHA256:'protocol',responseDatasetSHA256:'fresh'};
  const gates=JSON.parse(readFileSync(new URL('../evaluation/scientific-results/round5/decision-summary.json',import.meta.url))).gates.map(({name})=>({name,passed:true}));
  const data={freeze,decision:{passed:true,gates,identities:{freeze}},
    numeric:{evaluationInputSHA256:'fresh',passed:true,totals:{targets:144,allAgree:130,linear:130},
      byTarget:{'3.25':{targets:48,allAgree:44}}},audit:{decisionPassed:true,numericPassed:true}};
  assert.deepEqual(scientificHolds(p,data),[]);
  assert.ok(scientificHolds(p,null).length);
  for(const change of [r=>r.freeze.round=5,r=>r.numeric.totals.allAgree=129,r=>r.numeric.byTarget['3.25'].allAgree=43,
    r=>r.decision.gates[0].passed=false,r=>r.decision.gates.pop(),r=>r.decision.gates[0]=r.decision.gates[1],r=>r.audit.numericPassed=false,
    r=>r.numeric.totals.linear=131]){
    const copy=structuredClone(data);change(copy);
    assert.ok(scientificHolds(p,copy).length);
  }
});

test('later development cannot inherit the registered candidate identity',async()=>{
  const {readiness}=await import('../scripts/research-ops.mjs');
  const {candidateSourceSHA256}=JSON.parse(readFileSync(new URL('../evaluation/scientific-results/round6/round6-pre-registration.json',import.meta.url)));
  const status=await readiness();
  assert.equal(status.status,'HOLD');
  assert.equal(status.releaseAuthorized,false);
  assert.equal(status.blockers.includes('SOURCE_CHANGED_SINCE_ROUND_6'),status.sourceSHA256!==candidateSourceSHA256);
  if(status.sourceSHA256!==candidateSourceSHA256){
    assert.equal(status.candidate,null);
    assert.equal(status.registered,false);
  }
});

test('the candidate cannot claim an earlier result or release authority by default',async()=>{
  const {candidateReadiness}=await import('../scripts/research-ops.mjs');
  const r=await candidateReadiness();
  assert.equal(r.round,7);
  assert.equal(r.status,'HOLD');
  assert.equal(r.releaseAuthorized,false);
  assert.equal(r.scientificReviewReady,false);
  assert.ok(r.blockers.includes('LIVE_INTEGRATION_UNVERIFIED'));
  assert.ok(r.blockers.includes('OPERATOR_RELEASE_REQUIRED'));
  assert.ok(r.blockers.some(b=>['REGISTRATION_MISSING','REGISTRATION_OR_CANDIDATE_MISMATCH','BLIND_RESULT_MISSING'].includes(b)));
});

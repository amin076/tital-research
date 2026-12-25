import test from 'node:test';
import assert from 'node:assert/strict';
import {construct,read,setup} from '../scripts/peak-worker.mjs';
import {view} from '../scripts/shape-worker.mjs';
import {assessResponse,checkResponseOutcome} from '../src/director/response-confidence.mjs';

// Rounded development fixture. No held evaluation outcomes.
const grid=[.467115,.820075,1.190278,1.506308,1.834526,2.154247,2.461927,2.914877,
  .636197,.902445,1.304217,1.660612,2.004249,2.271876,2.683634,3.185508,
  1.123298,1.737471,2.397918,3.412168];
const t={};
const fit=[.999558,.986909,1.044171,1.078286,.913585,.872468,.929763,.946097];
const pending=construct(t,setup(0,'TREND',grid),fit);
const probes={p7:.939691,p2:1.066436};
let v=pending;
while(v.plan){
  read(t,v,probes[v.observationId]);
  v=view(t);
}
const report=v.selfCheck;
const receipt={lock:report.lock,observationId:'t0',source:'delayed-reference',value:1.024};
const input={grid,forecast:v.forecastSHA256,method:setup(0,'TREND',grid).method,
  families:v.frozen.families,receipts:report.receipts,meter:t.protocols.records[0].attempts.map(
    a=>({id:a.receipt.observationId,value:a.receipt.result.value})),
  ranges:v.ranges,advice:v.advice,revision:v.revision,change:v.frozen.search.peak.change};

test('only a closed TREND report receives probabilities, forecasts stay frozen across replay',()=>{
  assert.ok(!pending.selfCheck);
  assert.equal(report.scientificStatus,'UNVERIFIED');
  assert.equal(report.forecast,pending.forecastSHA256);
  assert.equal(report.receipts.length,10);
  assert.ok(report.targets.some(r=>r.probability>0&&r.probability<1));
  assert.ok(report.targets.every(r=>r.prior==='PROVISIONAL'||r.reason!=='PROVISIONAL'));
  assert.ok(report.targets.every(r=>r.prior!=='NO_AGREEMENT'||r.probability===null));
  assert.deepEqual(view(JSON.parse(JSON.stringify(t))).selfCheck,report);
  assert.deepEqual(assessResponse(input),report);
});

test('no probability transfer to a different instrument, grid or unsupported response',()=>{
  for(const edit of [{grid:[.29,...grid.slice(1)]},{method:{...input.method,id:'other'}},
    {method:{...input.method,implementationSHA256:'a'.repeat(64)}},{revision:{closed:true,supported:false}}]){
    const other=assessResponse({...input,...edit});
    assert.ok(other.targets.every(r=>r.probability===null&&r.reason!=='PROVISIONAL'));
  }
});

test('delayed references detect errors, including a single failing survivor, without changing the report',()=>{
  const a=report.targets[0];
  const before=structuredClone(report);
  assert.equal(checkResponseOutcome(report,receipt).result,'WITHIN_TOLERANCE');
  const value=(a.high+a.low)/2+.01;
  assert.ok(Math.abs(a.high-value)<.01);
  assert.equal(checkResponseOutcome(report,{...receipt,value}).result,'MISSED_TOLERANCE');
  assert.deepEqual(before,report);
});

test('do not score an unbound, non-finite or stale reference, or a modified report',()=>{
  for(const edit of [{observationId:'unknown'},{lock:pending.forecastSHA256},{source:''},{value:Infinity}]){
    assert.throws(()=>checkResponseOutcome(report,{...receipt,...edit}),/audit receipt/);
  }
  const altered=structuredClone(report);
  altered.targets[0].low=0;
  assert.throws(()=>checkResponseOutcome(altered,receipt),/audit receipt/);
});

test('empty predictions stay empty and never count as a successful answer',()=>{
  const empty=assessResponse({...input,revision:{closed:true,supported:false},families:[],
    ranges:v.ranges.map(r=>({...r,reason:'NO_SURVIVORS',low:null,high:null}))});
  assert.equal(checkResponseOutcome(empty,{...receipt,lock:empty.lock}).result,'EMPTY');
  assert.ok(empty.targets.every(r=>r.probability===null));
});

test('grouped reporting retains the original lock, never bypasses a caution or accepts a stale reference',()=>{
  const grouped=v.groupedCheck;
  assert.equal(grouped.parent,report.lock);
  assert.notEqual(grouped.lock,report.lock);
  assert.throws(()=>checkResponseOutcome(grouped,receipt),/audit receipt/);
  assert.equal(checkResponseOutcome(grouped,{...receipt,lock:grouped.lock}).result,'WITHIN_TOLERANCE');
  for(const [i,t] of grouped.targets.entries()){
    if(t.prior!=='PROVISIONAL')assert.deepEqual(t,report.targets[i]);
  }
});

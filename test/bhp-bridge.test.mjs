import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {advance} from '../src/priority.mjs';
import {refresh} from '../src/market.mjs';

const start=Date.parse('2026-12-19T01:10:00Z');
function fixture(){
 const s=JSON.parse(readFileSync('web/market.json'));
 s.reviews=s.reviews.filter(x=>x.ticker==='BHP');
 s.companies=s.companies.filter(x=>x.ticker==='BHP');
 return s;
}

test('BHP FY25: reconcile both periods, isolate the Samarco movement and keep the claim open',()=>{
 const s=fixture(),before=structuredClone(s);
 const p=advance(s,null,start);
 const [cost,finance]=p.runs;
 assert.equal(cost.bridge.status,'RECONCILED');
 assert.equal(cost.bridge.independent,false);
 assert.deepEqual(cost.bridge.residuals,[0,0]);
 assert.equal(cost.bridge.equityChange,2809);
 assert.equal(cost.bridge.samarcoChange,2787);
 assert.equal(cost.bridge.operatingChangeExSamarco,-860);
 assert.match(cost.finding,/2,809/);
 assert.match(cost.finding,/same issuer/i);
 assert.equal(finance.parent,cost.id);
 assert.match(finance.next,/Note 4/);
 assert.equal(finance.state,'OPEN_QUESTION');
 assert.deepEqual(s,before);
 assert.deepEqual(advance(s,JSON.parse(JSON.stringify(p)),start+300000),p);
});

test('equal offsets cancel in a delta but fail both level checks after restart',()=>{
 const s=fixture(),prior=advance(s,null,start);
 for(const i of [1,2])s.extra.BHP.series.other[i]+=10;
 const p=advance(s,JSON.parse(JSON.stringify(prior)),start+300000);
 assert.equal(p.runs.length,1);
 assert.deepEqual(p.runs[0].bridge.residuals,[-10,-10]);
 assert.equal(p.runs[0].bridge.status,'CONFLICT');
 assert.equal(p.runs[0].bridge.operatingChangeExSamarco,undefined);
 assert.equal(p.runs[0].state,'WAITING_FOR_EVIDENCE');
 assert.equal(p.queue.length,0);
 assert.equal(prior.runs[0].bridge.status,'RECONCILED');
});

test('reviewed note is unavailable before filing, on changed identity, amendment or fiscal period',()=>{
 for(const mutate of [
  s=>{s.companies[0].filed='2025-08-23'},
  s=>{s.companies[0].cik=s.extra.BHP.cik='0000000001'},
  s=>{s.companies[0].accn=s.reviews[0].accn=s.extra.BHP.accn='0001193125-25-111111'},
  s=>{s.companies[0].years[0].start=s.extra.BHP.years[1][0]='2023-07-02'}
 ]){
  const s=fixture();mutate(s);
  assert.equal(advance(s,null,start).runs[0].bridge,undefined);
 }
 const s=fixture(),old=advance(s,null,Date.parse('2025-08-21'));
 assert.equal(old.runs[0].bridge,undefined);
 assert.equal(advance(s,old,start).runs[0].bridge.status,'RECONCILED');
});

test('missing input is not zero and a conflicting revenue series blocks attribution',()=>{
 const s=fixture();
 s.extra.BHP.series.other[2]=null;
 const missing=advance(s,null,start).runs[0];
 assert.equal(missing.state,'WAITING_FOR_EVIDENCE');
 assert.equal(missing.bridge,undefined);
 const mismatch=fixture();
 mismatch.companies[0].years[0].values[0]++;
 const first=advance(mismatch,null,start).runs[0];
 assert.equal(first.bridge.status,'CONFLICT');
 assert.equal(first.state,'WAITING_FOR_EVIDENCE');
});

test('scheduled follow-up uses saved evidence without provider, reservation or repeated writes',async()=>{
 let s=JSON.parse(readFileSync('web/market.json'));
 s.attempted=new Date(start).toISOString();
 s.program=advance(s,null,start);
 const forbidden=()=>assert.fail('unexpected external work');
 let saves=0;
 const db={read:async()=>structuredClone(s),save:async x=>{s=x;saves++},reserve:forbidden};
 const run=()=>refresh(db,'',start+300000,forbidden,forbidden);
 assert.equal(await run(),'FOLLOW_UP');
 assert.equal(s.program.runs.find(x=>x.id==='BHP-1').bridge.status,'RECONCILED');
 assert.equal(await run(),'NOT_DUE');
 assert.equal(saves,1);
});

test('conflicting publication or inconsistent review prevents a reconciled finding',()=>{
 for(const modify of [
  r=>{r.external={reconciliation:'CONFLICT'}},
  r=>{r.evidence.push({tag:'OperatingExpense',values:[1,2]})},
  r=>{r.evidence.find(e=>e.tag==='OperatingExpense').values[1]++}
 ]){
  const s=fixture();
  modify(s.reviews[0]);
  const p=advance(s,null,start);
  assert.equal(p.runs[0].bridge.status,'CONFLICT');
  assert.equal(p.runs[0].bridge.samarcoChange,undefined);
 }
});

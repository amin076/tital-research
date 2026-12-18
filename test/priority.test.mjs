import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {advance,extraFacts} from '../src/priority.mjs';
import {refresh} from '../src/market.mjs';
const fixture=()=>JSON.parse(readFileSync('web/market.json'));
const start=Date.parse('2026-12-19T01:10:00Z');
test('cross-company selection, second generation, fairness, replay and stop',()=>{
 const s=fixture();
 let p=advance(s,null,start);
 assert.deepEqual(p.runs.map(x=>x.id),['WDS-1','WDS-2']);
 assert.equal(p.runs[1].parent,p.runs[0].id);
 assert.equal(p.runs[1].question,p.runs[0].next);
 assert.match(p.runs[1].finding,/350/);
 assert.deepEqual(advance(s,p,start+60000),p);
 p=advance(s,JSON.parse(JSON.stringify(p)),start+300000);
 assert.deepEqual(p.runs.slice(2).map(x=>x.ticker),['BHP','RIO']);
 p=advance(s,p,start+600000);
 assert.equal(new Set(p.runs.map(x=>x.id)).size,6);
 assert.deepEqual(advance(s,p,start+900000),p);
 assert.equal(p.queue.length,0);
});
test('priority follows inputs and is not fixed by ticker',()=>{
 const s=fixture();s.companies.find(c=>c.ticker==='RIO').years[1].values[1]=1;
 assert.equal(advance(s,null,start).runs[0].ticker,'RIO');
});
test('changed facts invalidate the chain; missing data must not invent a zero',()=>{
 const s=fixture(),p=advance(s,null,start);
 s.extra.WDS.series.taxBack[2]=null;
 const x=advance(s,p,start+300000);
 assert.equal(x.runs[0].state,'WAITING_FOR_EVIDENCE');
 assert.ok(!x.runs.some(r=>r.id==='WDS-2'));
 s.extra.WDS.accn='other';assert.equal(advance(s,x,start+600000).blocked[0].ticker,'WDS');
});
test('stop recursion if first reconciliation closes the gap',()=>{
 const s=fixture();s.extra.WDS.series.taxBack[2]+=1047;
 const p=advance(s,null,start);assert.equal(p.runs[0].state,'OPEN_QUESTION');
 assert.equal(p.runs[1].ticker,'BHP');
});
test('cash result is sensitive to direction of derivative movement',()=>{
 const s=fixture();s.extra.WDS.series.derivative[2]=-500;
 assert.match(advance(s,null,start).runs[1].finding,/did not narrow/);
});
test('no provider calls on an intermediate tick, no write after exhaustion',async()=>{
 let s=fixture();s.program=advance(s,null,start);s.attempted=new Date(start).toISOString();
 const fail=()=>{throw Error('unexpected provider call')};
 let saves=0;const db={read:async()=>s,save:async x=>{s=x;saves++},reserve:fail};
 for(const i of [1,2,3])assert.equal(await refresh(db,'',start+i*300000,fail,fail),i<3?'FOLLOW_UP':'NOT_DUE');
 assert.equal(saves,2);
});
test('unmatched facts and conflicting versions remain missing',()=>{
 const c=fixture().companies[0];const row={...c.years[0],form:'20-F',filed:c.filed,accn:c.accn,val:1e6};
 const p=extraFacts(c,{cik:c.cik,facts:{'ifrs-full':{OtherIncome:{units:{USD:[row,{...row,val:3e6}]}}}}});
 assert.deepEqual(p.series.other,[null,null,null]);
});

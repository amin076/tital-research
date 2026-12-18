import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {discover,evaluate} from '../src/evidence.mjs';
import {refresh} from '../src/market.mjs';
const snap=JSON.parse(readFileSync('test/fy25.json'));
const c=snap.companies[0], claim={hypothesis:'Costs fall',metric:'expenses',direction:'DOWN'};
const row=i=>({...c.years[i],val:(2-i)*1e6,form:'20-F',filed:c.filed,accn:c.accn});
function pack(rows){
 return discover(c,{cik:c.cik,facts:{'ifrs-full':{OperatingExpense:{units:{USD:rows}}}}});
}
test('missing, different period, amendment and conflicts never become zero',()=>{
 for(const list of [[row(0)],[row(0),{...row(1),end:'2024-03-31'}],[row(0),{...row(1),accn:'later'}],[row(0),row(1),{...row(1),val:0}]]){
  assert.equal(evaluate(c,claim,pack(list)).status,'INSUFFICIENT');
 }
});
test('opposite movements refute a prediction, duplicate identical facts are harmless',()=>{
 const p=pack([row(0),row(1),row(1)]);
 assert.equal(evaluate(c,claim,p).status,'SUPPORTED');
 assert.equal(evaluate(c,{...claim,direction:'UP'},p).status,'REJECTED');
 assert.equal(evaluate(c,{hypothesis:'unmapped'},p).status,'INSUFFICIENT');
 assert.equal(evaluate(c,claim,{...p,cik:'0'}).status,'INSUFFICIENT');
});
test('FY25 reproduces three mixed verdicts including cash bridge and disconfirming impairment',()=>{
 const reports=snap.companies.map(co=>evaluate(co,snap.analysis.find(x=>x.ticker===co.ticker),snap.observations[co.ticker]));
 assert.deepEqual(reports.map(r=>r.checks.map(x=>x.ok)),[[true,true,false],[false,true,true],[false,true,true,false]]);
 assert.ok(reports.every(r=>r.status==='MIXED'&&r.next.endsWith('?')));
 assert.match(reports[2].revision,/1,579/);
});
test('new facts retest an existing claim without another inference, keep distinct revisions',async()=>{
 let state;
 const db={read:async()=>state,save:async v=>state=v,reserve:async()=>true};
 const run=async(h,x)=>refresh(db,'mock',h*3600000,async()=>({companies:[c],checked:new Date(h*3600000).toISOString(),observations:{BHP:pack([row(0),{...row(1),val:x}])}}),async()=>[ {...claim,ticker:'BHP'} ]);
 await run(1,10);await run(8,10);await run(16,3e6);
 assert.deepEqual(state.history.map(v=>v.reports[0].status),['SUPPORTED','REJECTED']);
});

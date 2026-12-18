import test from 'node:test';
import assert from 'node:assert/strict';
import {audit} from '../src/evidence.mjs';
import {advance} from '../src/priority.mjs';
const c={ticker:'RIO',accn:'A',cik:'1',years:[2024,2025].map(y=>({start:y+'-01-01',end:y+'-12-31',values:[1,2]}))};
function fixture(){
 const annual={status:'OK',sha:'ef6f279dc6c3e7fc1c7c38a6759d48629a3a0d02b5a4b915c2c05ff186babcac',url:'issuer'};
 const months=c.years.flatMap((y,i)=>Array.from({length:12},(_,j)=>[y.start.slice(0,5)+String(j+1).padStart(2,'0'),10-i]));
 const s={origins:{RIO:{checked:'now',route:'SEC'}},attempted:'now',companies:[c],coverage:{RIO:{annual}},context:{copper:{months,status:'OK'}},benchmarks:{RIO:{key:'copper',change:-10}},extra:{RIO:{cik:'1',accn:'A',years:[[],...c.years.map(y=>[y.start,y.end])],series:{sales:[null,1,1]}}}};
 const r={id:'id',ticker:'RIO',accn:'A',checks:[{ok:true}],external:{reconciliation:'MATCH'}};
 s.reviews=[r];r.audit=audit(s,c,r);
 return {s,r};
}
test('shared origin does not inflate confidence and contrary context launches monthly recheck',()=>{
 const {s,r}=fixture();
 assert.equal(r.audit.sources.filter(x=>x.root==='issuer').length,4);
 assert.equal(r.audit.confidence,'MODERATE');
 const p=advance(s,null,1);
 assert.equal(p.runs[0].kind,'monthly');
 assert.match(p.runs[0].finding,/12 of 12/);
 assert.equal(advance(s,p,500000).runs.length,1);
});
test('same hypothesis revised and discrepancy retested even without a standard plan',()=>{
 const {s,r}=fixture();
 r.external={reconciliation:'CONFLICT',reported:3,filed:1};
 r.audit=audit(s,c,r,r);
 assert.equal(r.audit.confidence,'SUSPENDED');
 assert.equal(r.audit.past[0].confidence,'MODERATE');
 assert.equal(advance(s,null,1).runs.find(x=>x.kind==='reconcile').evidence[0].values[2],1);
 assert.deepEqual(audit(s,c,r,{...r,id:'other'}).past,[]);
});
test('stale benchmarks and changed PDFs cannot contradict management',()=>{
 const {s,r}=fixture();
 s.context.copper.status='STALE';
 assert.equal(audit(s,c,r).management.status,'UNRESOLVED');
 s.coverage.RIO.annual.sha='different';
 assert.equal(audit(s,c,r).management,undefined);
});

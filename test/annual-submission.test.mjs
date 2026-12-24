import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {submission} from '../src/sources.mjs';
import {bhpAnnualSubmission,combine,filings} from '../src/feeds.mjs';
import {filingWatch,latestBhpAnnual} from '../src/evidence.mjs';
import {refresh} from '../src/market.mjs';

const saved=JSON.parse(readFileSync('web/market.json'));
const cik='0000811809', observed='2026-12-24T12:00:00.000Z', now=Date.parse(observed);
// Public filing index plus three subsequent 6-K rows. Amendments and FY27 below are synthetic.
const original={cik,form:'20-F',accn:'0001193125-26-354647',date:'2026-08-18',end:'2026-06-30',observed};
const amendment={...original,form:'20-F/A',accn:'0001193125-26-999999',date:'2026-12-21'};
const recent=[
 {form:'6-K',accn:'0001193125-26-485855',date:'2026-12-03'},
 {form:'6-K',accn:'0001193125-26-470868',date:'2026-11-23'},
 {form:'6-K',accn:'0001193125-26-456631',date:'2026-11-12'}
];
function raw(rows){
 return {cik,filings:{recent:{form:rows.map(x=>x.form),accessionNumber:rows.map(x=>x.accn),
  filingDate:rows.map(x=>x.date),reportDate:rows.map(x=>x.end??'')}}};
}
const company={...saved.companies[0],accn:original.accn,filed:original.date,years:[
 {start:'2024-07-01',end:'2025-06-30',values:[51262,11143,18692]},
 {start:'2025-07-01',end:'2026-06-30',values:[58760,13026,21778]}
]};
test('latest annual filing survives the three-notice display limit',()=>{
 const input=raw([...recent,original]);
 assert.deepEqual(submission(input,cik),recent);
 assert.deepEqual(bhpAnnualSubmission(input,observed),original);
 const result=filingWatch(saved.companies[0],null,null,now,original);
 assert.equal(result.status,'NEWER_FILING');
 assert.equal(result.sec.accn,original.accn);
 assert.equal(result.independent,false);
});
test('ignore impossible, mismatched, future and misaligned metadata',()=>{
 const input=raw([original]);
 assert.equal(bhpAnnualSubmission({...input,cik:'0000863064'},observed),null);
 input.filings.recent.reportDate.unshift('2025-06-30');
 assert.equal(bhpAnnualSubmission(input,observed),null);
 for(const patch of [{end:'2026-12-31'},{date:'2026-06-29'},{date:'2026-11-31'},
  {form:'6-K/A'},{date:'2026-12-25'},{accn:'x'},{cik:'0000863064'},
  {observed:'2026-12-24T12:00:00.001Z'},{observed:'invalid'}]){
  assert.equal(latestBhpAnnual([{...original,...patch}],now),null);
 }
 assert.deepEqual(latestBhpAnnual([{...original,unrelated:'dropped'}],now),original);
});
test('one submission read preserves annual metadata even if company facts fail',async()=>{
 let count=0;
 const rows=await filings(async url=>{
  if(!url.endsWith(cik+'.json'))return new Response(null,{status:403});
  if(url.includes('companyfacts'))return new Response(null,{status:503});
  count++;
  // Use a past date so the transport check is independent of the runner clock.
  return Response.json(raw([{...original,date:'2020-08-18',end:'2020-06-30',accn:'0001193125-20-000001'}]));
 });
 assert.equal(count,1);
 assert.equal(rows.BHP.error,'HTTP 503');
 assert.equal(rows.BHP.annualNotice.end,'2020-06-30');
 assert.equal(rows.BHP.annualNotice.observed,rows.BHP.noticesChecked);
});
test('original and amendment stay distinct across restarts and older-period corrections',()=>{
 const previousYear={...amendment,end:'2025-06-30',date:'2026-12-22'};
 for(const list of [[original,amendment,previousYear],[previousYear,amendment,original]])
  assert.deepEqual(bhpAnnualSubmission(raw(list),observed),amendment);
 const first=filingWatch(company,null,null,now,original);
 assert.equal(first.status,'MATCH');
 const held=filingWatch(company,null,first,now,amendment);
 assert.equal(held.status,'AMENDMENT_REVIEW');
 assert.ok(held.hold);
 for(const signal of [null,original,previousYear])
  assert.deepEqual(filingWatch(company,null,JSON.parse(JSON.stringify(held)),now,signal),held);
});
test('later year works without ASX, wrong version remains held and correct facts only resolve the period',()=>{
 const signal={...original,end:'2027-06-30',date:'2027-08-19',observed:'2027-08-20T00:00:00.000Z',accn:'0001193125-27-000001'};
 const future=Date.parse(signal.observed);
 const hold=filingWatch(company,null,null,future,signal);
 assert.equal(hold.status,'NEWER_FILING');
 assert.equal(hold.expectedEnd,signal.end);
 const next={...company,filed:signal.date,years:[company.years[1],{start:'2026-07-01',end:signal.end,values:[1,2,3]}]};
 assert.equal(filingWatch(next,null,hold,future).status,'VERSION_REVIEW');
 assert.equal(filingWatch({...next,accn:signal.accn},null,hold,future).status,'PERIOD_ONLY');
});
test('late response, relay amendment and subsequent outage re-audit cached claims without a reservation',async()=>{
 const base=structuredClone(saved);
 base.companies[0]=company;
 const pack={cik,accn:company.accn,years:company.years.map(y=>[y.start,y.end])};
 base.observations.BHP={...pack,facts:{}};
 base.extra.BHP={...pack,series:{}};
 let state={...base,attempted:'2026-12-24T01:00:00Z',digest:createHash('sha256').update(JSON.stringify(base.companies)).digest('hex')};
 const db={read:async()=>state,save:async x=>{state=JSON.parse(JSON.stringify(x))},reserve:async()=>assert.fail('unexpected reservation')};
 const tick=async(start,direct,relay)=>{
  const gather=async old=>combine(old,base,direct,relay,new Date(start).toISOString(),start+2000);
  await refresh(db,'',start,gather,async()=>assert.fail('unexpected model'),()=>start+2000);
 };
 const row=annualNotice=>({BHP:{annualNotice,noticesChecked:annualNotice.observed}});
 await tick(now-1000,row(original),{});
 assert.equal(state.filingWatch.BHP.sec.accn,original.accn);
 const later=now+7200000;
 await tick(later,row(original),row({...amendment,observed:new Date(later+1000).toISOString()}));
 assert.equal(state.filingWatch.BHP.status,'AMENDMENT_REVIEW');
 assert.equal(state.reviews[0].audit.confidence,'SUSPENDED');
 assert.ok(state.reviews[0].audit.issues.some(x=>x.includes(amendment.accn)));
 const revised={...amendment,accn:'0001193125-26-999998',date:'2026-12-23',observed:new Date(later+7200000).toISOString()};
 await tick(later+7200000,row(revised),{});
 assert.equal(state.reviews[0].audit.asOf,revised.observed);
 const n=state.history.length;
 await tick(later+14400000,{BHP:{error:'HTTP 403'}},{});
 assert.equal(state.filingWatch.BHP.sec.accn,revised.accn);
 assert.equal(state.history.length,n);
});
test('dashboard links the actual amendment and distinguishes its unknown effect',async()=>{
 const data={companies:[company,...saved.companies.slice(1)],checked:saved.checked,
  filingWatch:{BHP:filingWatch(company,null,null,now,amendment)}};
 const code=readFileSync('web/market.html','utf8').split('<script>')[1].split('</script>')[0].replace('__SNAPSHOT__',JSON.stringify(data));
 const el=()=>({children:[],style:{},append(x){this.children.push(x)},replaceChildren(){this.children=[]},setAttribute(){}});
 const nodes={};
 const document={documentElement:{dataset:{revision:'test'}},createElement:el,getElementById:id=>nodes[id]??=el()};
 vm.runInNewContext(code,{document,setInterval(){},AbortSignal,fetch:async()=>new Response('',{status:403})});
 await new Promise(resolve=>setImmediate(resolve));
 assert.match(nodes.summary.textContent,/AMENDMENT_REVIEW/);
 assert.ok(nodes.feeds.children.some(x=>x.textContent.includes('financial effect is unknown')));
 assert.ok(nodes.feeds.children.some(x=>x.href==='https://www.sec.gov/Archives/edgar/data/811809/000119312526999999/0001193125-26-999999-index.htm'));
});

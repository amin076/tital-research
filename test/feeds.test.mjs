import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {combine,filings} from '../src/feeds.mjs';
import {parse,indicators,submission,benchmark} from '../src/sources.mjs';
const saved=JSON.parse(readFileSync('web/market.json'));
const now=new Date().toISOString();
const record=t=>({company:saved.companies.find(c=>c.ticker===t),observations:saved.observations[t],extra:saved.extra[t],checked:now});
test('independent issuer fallback, wrong CIK and stale annual periods cannot replace current data',()=>{
 const stale=structuredClone(record('WDS'));stale.company.years[1].end='2000-01-01';
 const data=combine(null,saved,{BHP:{error:'HTTP 403'},RIO:record('RIO'),WDS:stale},{BHP:record('BHP'),WDS:record('RIO')},now);
 assert.deepEqual(Object.values(data.origins).map(x=>x.route),['GITHUB','SEC','CACHE']);
 assert.equal(data.origins.WDS.checked,saved.origins.WDS.checked);
});
test('SEC refuses access: stop direct polling across issuers',async()=>{
 let calls=0;
 const r=await filings(async()=>{calls++;return new Response(null,{status:403})});
 assert.equal(calls,1);assert.equal(r.WDS.error,'DEFERRED');
});
test('reject malformed data; isolate feed failures and keep previous date',async()=>{
 assert.throws(()=>parse('rba','<html>error</html>'));
 assert.throws(()=>parse('abs','ABS:CPI(2.0.0),1,10001,10,50,M,2024-11,,IN'));
 assert.equal(parse('fred','observation_date,DEXUSAL\n2024-02-01,0.65\n2024-01-01,0.68').value,0.65);
 const x=await indicators(saved.context,async()=>new Response('',{status:500}));
 assert.equal(x.rba.checked,saved.context.rba.checked);assert.equal(x.rba.status,'HTTP 500');
});
test('only valid reports matching the issuer, no future notices',()=>{
 const raw={cik:'0000811809',filings:{recent:{form:['6-K','20-F','4'],accessionNumber:Array(3).fill('0001193125-25-185641'),filingDate:['2099-01-01','2025-02-01','2025-01-01']}}};
 assert.equal(submission(raw,raw.cik).length,1);assert.throws(()=>submission(raw,'other'));
});
test('fiscal matching requires 12 unique months and handles June year end',()=>{
 const c=saved.companies[0],obs=structuredClone(saved.context);
 assert.equal(benchmark(c,obs).means.length,2);
 obs.copper.months=obs.copper.months.filter(x=>x[0]!==c.years[0].start.slice(0,7));
 assert.equal(benchmark(c,obs),null);
});
test('vendor exports stay offline, reject duplicate dates, invalid prices and formulas',()=>{
 const code=readFileSync('web/market.html','utf8').split('function readQuotes(text){')[1].split("$('prices').onchange")[0];
 const read=vm.runInNewContext('(function readQuotes(text){'+code+')');
 for(const k of ['Close','PX_LAST'])assert.match(read('Date,'+k+'\n2025-02-10,12\n2025-02-09,10'),/20.00%/);
 for(const bad of ['2025-02-10,4','2025-02-30,5','2025-02-11,=3+2'])assert.throws(()=>read('Date,Close\n2025-02-10,10\n'+bad));
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {analyse,extract,refresh,tags} from '../src/market.mjs';
const snapshot=JSON.parse(readFileSync('web/market.json'));
const sample=()=>({cik:811809,entityName:'BHP',facts:{'ifrs-full':Object.fromEntries(tags.map(t=>[t,{units:{USD:[2024,2025].map(y=>({start:y+'-01-01',end:y+'-12-31',val:y*1e6,form:'20-F',filed:'2026-03-01',accn:'0001193125-25-185641'}))}}]))}});
test('only aligned annual facts from one filing',()=>{
 const data=sample();assert.equal(extract('BHP',data,'2026-05-01').years[1].values[0],2025);
 assert.throws(()=>extract('BHP',data,'2026-02-28'));
 data.facts['ifrs-full'].ProfitLoss.units.USD[0].accn='0001193125-24-185641';
 assert.throws(()=>extract('BHP',data,'2026-05-01'));
});
test('reject a missing Gemini issuer or blocked response',async()=>{
 for(const candidate of [{finishReason:'STOP',content:{parts:[{text:'[]'}]}},{finishReason:'SAFETY'}])
 await assert.rejects(analyse(snapshot.companies,'mock',async()=>Response.json({candidates:[candidate]})));
});
test('one daily reservation, fallback and replay of unchanged disclosures',async()=>{
 let saved,attempts=0;const days=new Set();
 const db={read:async()=>saved,save:async x=>{saved=x},reserve:async day=>{if(days.has(day))return false;days.add(day);return true}};
 const run=h=>refresh(db,'mock',h*3600000,async()=>({...snapshot,checked:new Date(h*3600000).toISOString()}),async()=>{if(++attempts===1)throw Error();return [{ticker:'BHP'}]});
 assert.equal(await run(0),'FILINGS_ONLY');assert.equal(await run(0.1),'NOT_DUE');await run(2);assert.equal(attempts,1);
 assert.equal(await run(24),'ANALYSED');await run(48);assert.equal(attempts,2);
});
import {marketInput} from '../src/market.mjs';
test('SEC block: retain original timestamp and allow analysis; throttle rechecks',async()=>{
 let saved;
 const db={read:async()=>saved,reserve:async()=>true,save:async v=>{saved=v}};
 const blocked=()=>{throw Error('BHP SEC HTTP 403')};
 const now=Date.now();
 assert.equal(await refresh(db,'mock',now,old=>marketInput(old,blocked),async companies=>companies.map(c=>({ticker:c.ticker}))),'ANALYSED');
 assert.equal(saved.source,'CACHE');assert.equal(saved.sourceStatus,'403');assert.equal(saved.checked,snapshot.checked);
 assert.equal(saved.analysis.length,3);
 assert.equal(await refresh(db,'mock',now+60000,blocked),'NOT_DUE');
});
test('failed prediction does not lose disclosures',async()=>{
 let result;
 const db={read:async()=>null,reserve:async()=>true,save:async v=>{result=v}};
 await refresh(db,'mock',Date.now(),async()=>({...snapshot}),async()=>{throw Error('Vertex HTTP 403')});
 assert.equal(result.modelStatus,'Vertex HTTP 403');
 assert.equal(result.analysis,undefined);
});

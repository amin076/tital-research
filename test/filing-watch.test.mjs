import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {filingWatch} from '../src/evidence.mjs';
import {refresh} from '../src/market.mjs';

const snapshot=JSON.parse(readFileSync('web/market.json'));
const bhp=snapshot.companies[0], now=Date.parse('2026-12-24T00:00:00Z');
const asx={
 status:'OK',at:'2026-12-23T15:45:32.935177+00:00',
 url:'https://www.asx.com.au/asx/v2/statistics/announcements.do?by=asxCode&asxCode=BHP&timeframe=D&period=M6',
 sha:'169b1879f8500e17a7d6b463c08c5ae3e56a9084864706f6fccc0b0289c7c09c',
 items:[['2026-08-19','03126614','2026 US Annual Report (Form 20-F)']]
};
const updated=()=>({...bhp,accn:'0001193125-26-354647',filed:'2026-08-18',years:[
 {start:'2024-07-01',end:'2025-06-30',values:[51262,11143,18692]},
 {start:'2025-07-01',end:'2026-06-30',values:[58760,13026,21778]}
]});

test('no lookahead or cross-issuer reference, even without ASX data',()=>{
 assert.equal(filingWatch(bhp,asx,null,Date.parse('2026-08-18T16:00Z')),null);
 assert.equal(filingWatch({...bhp,cik:'0000863064'},asx,null,now),null);
 assert.equal(filingWatch(snapshot.companies[1],asx,null,now),null);
 assert.equal(filingWatch(bhp,null,null,now).status,'NEWER_FILING');
});

test('reject stale, malformed, future and misattributed ASX signals',()=>{
 for(const patch of [
  {status:'STALE'},{sha:'no'},{url:asx.url.replace('BHP','RIO')},
  {at:'2026-12-22T00:00Z'},{at:'2026-12-25T00:00Z'},
  {items:[null,{},['2026-11-31','03126614',asx.items[0][2]]]},
  {items:[['2026-12-24','03126614',asx.items[0][2]]]},
  {items:[['2026-06-29','03126614',asx.items[0][2]]]},
  {items:[['2026-08-19','03126614','2026 Annual Report presentation']]}
 ])assert.equal(filingWatch(bhp,{...asx,...patch},null,now).notice,null);
});

test('all six figures, the filing version and both periods must agree',()=>{
 const match=filingWatch(updated(),asx,null,now);
 assert.equal(match.status,'MATCH');
 assert.equal(match.independent,false);
 assert.equal(match.hold,false);
 for(let i=0;i<6;i++){
  const c=updated();
  c.years[Math.floor(i/3)].values[i%3]++;
  const result=filingWatch(c,asx,null,now);
  assert.equal(result.status,'FIGURE_CONFLICT');
  assert.equal(result.issues.length,1);
  assert.ok(result.hold);
 }
 const c=updated();
 c.years[0].start='2024-07-02';
 assert.equal(filingWatch(c,null,null,now).status,'PERIOD_REVIEW');
 assert.equal(filingWatch({...updated(),accn:'0001193125-26-354648'},null,null,now).status,'VERSION_REVIEW');
});

test('synthetic later notice survives a restart, outage and list rollover until catch-up',()=>{
 const future=Date.parse('2027-08-22T00:00Z');
 const feed={...asx,at:'2027-08-21T01:00Z',items:[
  ...asx.items,['2027-08-20','04111111','2027 US Annual Report (Form 20-F)'],...asx.items
 ]};
 const next=filingWatch(updated(),feed,null,future);
 assert.equal(next.expectedEnd,'2027-06-30');
 assert.equal(next.status,'NEWER_FILING');
 const prior=JSON.parse(JSON.stringify(next));
 for(const source of [null,{...feed,items:asx.items},{status:'UNAVAILABLE'}])
  assert.deepEqual(filingWatch(updated(),source,prior,future),next);
 const c=updated();
 c.years=[c.years[1],{start:'2026-07-01',end:'2027-06-30',values:[1,2,3]}];
 c.filed='2027-08-19';
 c.accn='0001193125-27-000001';
 const result=filingWatch(c,null,prior,future);
 assert.equal(result.status,'PERIOD_ONLY');
 assert.equal(result.independent,false);
});

test('cached model is re-audited without reserving usage, filings-only recovery clears the gap',async()=>{
 let saved={...snapshot,attempted:'2026-12-23T12:00Z',
  digest:createHash('sha256').update(JSON.stringify(snapshot.companies)).digest('hex')};
 const db={read:async()=>saved,save:async v=>{saved=structuredClone(v)},reserve:async()=>assert.fail('reservation')};
 const gather=async()=>({...snapshot,attempted:new Date(now).toISOString(),coverage:{BHP:{asx}}});
 assert.equal(await refresh(db,'',now,gather),'ANALYSED');
 assert.equal(saved.reviews[0].audit.confidence,'SUSPENDED');
 assert.match(saved.reviews[0].audit.issues.join(),/NEWER_FILING/);
 assert.equal(saved.filingWatch.BHP.notice.id,'03126614');
 assert.deepEqual(saved.companies,snapshot.companies);
 db.reserve=async()=>false;
 const later=now+7*3600000;
 const fresh=async()=>({companies:[updated()],attempted:new Date(later).toISOString()});
 assert.equal(await refresh(db,'',later,fresh),'FILINGS_ONLY');
 assert.equal(saved.filingWatch.BHP.status,'MATCH');
 assert.equal(saved.filingWatch.BHP.notice.id,'03126614');
 assert.ok(saved.history.at(-1).reports[0].audit.issues.some(x=>x.includes('NEWER_FILING')));
});

test('dashboard shows the gap without model output and clears it on issuer switch',async()=>{
 const data={companies:snapshot.companies,checked:snapshot.checked,filingWatch:{BHP:filingWatch(bhp,asx,null,now)}};
 const code=readFileSync('web/market.html','utf8').split('<script>')[1].split('</script>')[0].replace('__SNAPSHOT__',JSON.stringify(data));
 const el=()=>({children:[],style:{},append(x){this.children.push(x)},replaceChildren(){this.children=[]},setAttribute(){}});
 const nodes={};
 const document={documentElement:{dataset:{revision:'test'}},createElement:el,getElementById:id=>nodes[id]??=el()};
 vm.runInNewContext(code,{document,setInterval(){},AbortSignal,fetch:async()=>new Response('',{status:403})});
 await new Promise(resolve=>setImmediate(resolve));
 assert.match(nodes.summary.textContent,/Historical only.*2026-06-30/);
 assert.ok(nodes.feeds.children.some(x=>x.textContent.includes('03126614')));
 nodes.tabs.children[1].onclick();
 assert.doesNotMatch(nodes.summary.textContent,/Historical only/);
});

import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,rm} from 'node:fs/promises'
import {webAdapter,backtest} from '../src/director/modes.mjs'
import {cycle,price,request} from '../src/director/session.mjs'
import {scienceFixture} from '../src/director/science-fixture.mjs'
import {withStore} from '../src/director/store.mjs'
const csv=Array.from({length:29},(_,i)=>'2024-01-'+String(i+1).padStart(2,'0')+','+(100+i)).join('\n')
async function workspace(t){
 const dir=await mkdtemp('/tmp/tital-profiles-')
 t.after(()=>rm(dir,{recursive:true,force:true}))
 return dir+'/t.sqlite'
}
test('historical test compares walk-forward absolute errors with known baseline',()=>{
 const h=backtest(csv)
 assert.equal(h.results[0].n,8)
 assert.equal(h.results[0].flat,1)
 assert.equal(h.results.length,1)
 assert.throws(()=>backtest(csv+'\n2024-01-29,999'))
 assert.throws(()=>backtest(csv.replace('100','NaN')))
 assert.throws(()=>backtest('2025-01-01,1'))
})
test('profile routing, credit isolation and model tariffs',async()=>{
 const free=webAdapter('free',{TITAL_PRODUCTION:'1',GEMINI_API_KEY:'paid',PARALLEL_API_KEY:'paid'})
 assert.equal(free.local,true)
 assert.throws(()=>free.invoke('plan'))
 assert.equal(webAdapter('economy').model,'gemini-3.1-flash-lite')
 assert.equal(webAdapter('deep').model,'gemini-3.5-flash')
 assert.throws(()=>webAdapter('unknown'))
 assert.equal(request.parse({question:'Study',profile:'free',cycles:20}).cycles,20)
 assert.throws(()=>request.parse({question:'Study',profile:'free',cycles:21}))
 const d={location:'global',input:290930,output:151604,cached:0,calls:93,unknown:1}
 assert.equal(price({...d,model:'gemini-3.1-flash-lite'}).usd,.3001385)
 assert.equal(price({...d,model:'gemini-3.5-flash'}).usd,1.800831)
})
test('free research stores test, enforces zero model requests and deduplicates mirrors',async t=>{
 const path=await workspace(t),adapter=webAdapter('free',{})
 adapter.invoke=async(role,args)=>{
  assert.ok(['search','fetch'].includes(role))
  const result=await scienceFixture.invoke(role,args)
  if(role==='fetch')result.value={...result.value,content:'Fixed voltage produces a measured current through the resistor.'}
  return result
 }
 const {reports:[r]}=await cycle(path,{profile:'free',question:'What is the current at fixed voltage?',historyCsv:csv},adapter)
 assert.equal(r.status,'AWAITING_HUMAN_REVIEW',JSON.stringify(r.diagnostics))
 assert.equal(r.costs.cycle.calls,0)
 assert.equal(r.costs.cycle.usd,0)
 assert.equal(r.sources.length,1)
 assert.ok(r.duplicates>=3)
 assert.ok(r.tree.some(x=>x.ready))
 assert.equal(r.findings[0].verdict,'INSUFFICIENT')
 await withStore(path,async s=>assert.equal(s.runs[0].historyTest.n,29))
})
test('quota ends batch immediately, keeps the branch retryable and never switches backend',async t=>{
 for(const profile of ['free','economy','deep']){
  const path=await workspace(t),adapter=webAdapter(profile,{})
  let count=0
  adapter.invoke=async()=>{count++;throw Error('Provider HTTP 429')}
  const {reports,reason}=await cycle(path,{profile,question:'Test quota',cycles:20},adapter)
  assert.equal(count,1)
  assert.equal(reason,'BUDGET_QUOTA')
  assert.equal(reports.length,1)
  assert.equal(reports[0].tree[0].retryRunId,reports[0].id)
 }
})
test('free mode follows evidence into 20 linked rounds without generated text',async t=>{
 const path=await workspace(t),adapter=webAdapter('free',{})
 let n=0
 adapter.invoke=async(role,args)=>{
   assert.ok(['search','fetch'].includes(role))
   const result=await scienceFixture.invoke(role,args)
   if(role==='fetch')result.value={...result.value,content:'The current evidence contradicts a fixed voltage observation in sample '+(++n)+'.'}
   return result
 }
 const {reports}=await cycle(path,{profile:'free',question:'How does current vary with voltage?',cycles:20},adapter)
 assert.equal(reports.length,20)
 assert.equal(reports.at(-1).costs.tree.usd,0)
 assert.equal(reports[0].tree.find(g=>g.runIds.includes(reports[19].id)).parentRunId,reports[18].id)
})
test('economy and deep use matching meters and evidence checks with offline providers',async t=>{
 for(const profile of ['economy','deep']){
  const adapter=webAdapter(profile,{})
  adapter.invoke=async(role,args)=>({...await scienceFixture.invoke(role,args),tokens:100,input:70,cached:0})
  const {reports:[r]}=await cycle(await workspace(t),{profile,question:'How does current vary with voltage?',historyCsv:csv},adapter)
  assert.equal(r.status,'AWAITING_HUMAN_REVIEW',JSON.stringify(r.diagnostics))
  assert.equal(r.historyTest.n,29)
  assert.equal(r.costs.cycle.rates[0],profile==='economy'?.25:1.5)
  assert.ok(r.costs.cycle.usd>0)
 }
})

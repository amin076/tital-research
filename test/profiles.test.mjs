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
test('free extraction stops a 20-round request when the next question repeats',async t=>{
 const path=await workspace(t),adapter=webAdapter('free',{})
 let n=0
 adapter.invoke=async(role,args)=>{
   assert.ok(['search','fetch'].includes(role))
   const result=await scienceFixture.invoke(role,args)
   if(role==='fetch')result.value={...result.value,content:'The current evidence contradicts a fixed voltage observation in sample '+(++n)+'.'}
   return result
 }
 const {reports,reason}=await cycle(path,{profile:'free',question:'How does current vary with voltage?',cycles:20},adapter)
 assert.ok(reports.length>=2&&reports.length<=3)
 assert.equal(reason,'NO_OPEN_QUESTIONS')
 assert.equal(reports.at(-1).costs.tree.usd,0)
 assert.equal(reports[0].tree.find(g=>g.runIds.includes(reports[1].id)).parentRunId,reports[0].id)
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

import {withNano,cleanQuestion,qualityGate} from '../src/director/modes.mjs'
import {api} from '../src/director/web-api.mjs'
test('filter rejects raw tables, boilerplate, paraphrased repeats and off-topic text',()=>{
 const run={context:{question:'What drives copper prices?'},findings:[]}
 const pass=qualityGate({gaps:[{question:run.context.question}]},run)
 assert.equal(cleanQuestion('What evidence contradicts | --- | copper?'),false)
 assert.equal(pass('What evidence contradicts copper prices?'),false)
 assert.equal(pass('Which copper production changes predict supply?'),true)
 assert.equal(pass('Which supply changes predict copper production?'),false)
 assert.equal(pass('How do penguins reproduce?'),false)
 assert.equal(run.filtered,3)
})
const deviceAnswer={index:0,observation:'Measured current changes.',limitation:'One laboratory only.',hypothesis:'Resistance is stable.',prediction:'Current increases.',falsifier:'Current drops.',rival:'Heating affects resistance.',rivalPrediction:'Current plateaus.',rivalFalsifier:'No thermal effect.',experiment:'Measure resistance under controlled heating.',next:'How does current depend on temperature?'}
function offline(){
 const base=webAdapter('free',{})
 let round=0
 base.invoke=async(role,args)=>{
  assert.ok(['search','fetch'].includes(role))
  const result=await scienceFixture.invoke(role,args)
  if(role==='fetch')result.value={...result.value,content:'| Current | Voltage |\nThe laboratory measured current through the resistor at '+(++round)+' volts.'}
  return result
 }
 return base
}
test('device analysis follows only direct descendants for five rounds, then stops on repeat',async t=>{
 const path=await workspace(t)
 const keys=['temperature','pressure','humidity','resistance','conductivity','geometry']
 const adapter=withNano(offline(),async data=>{
  assert.ok(!data.excerpts.some(x=>x.includes('|')))
  return {...deviceAnswer,next:'How does '+(keys.shift()??'geometry')+' affect measured current?'}
 })
 const root=(await cycle(path,{profile:'free',question:'What determines current at fixed voltage?'},adapter)).reports[0]
 assert.equal(root.deviceCalls,1,JSON.stringify(root.diagnostics))
 const leaf=root.tree.find(x=>x.ready)
 const branch={profile:'free',gapId:leaf.id,question:leaf.question,cycles:5}
 const {reports}=await cycle(path,branch,adapter)
 assert.equal(reports.length,5,JSON.stringify(reports.map(r=>[r.status,r.progress])))
 let parent=root.id
 for(const r of reports){
  assert.equal(r.tree.find(g=>g.runIds.includes(r.id)).parentRunId,parent)
  assert.equal(r.costs.cycle.usd,0)
  assert.equal(r.findings[0].verdict,'INSUFFICIENT')
  parent=r.id
 }
 await assert.rejects(cycle(path,branch,adapter),{code:'BRANCH_UNAVAILABLE'})
 const again=await cycle(path,{...branch,refreshRunId:reports[0].id},adapter)
 assert.equal(again.reason,'BRANCH_COMPLETE')
 assert.equal(again.reports.length,2)
 assert.equal(again.reports[1].tree.find(g=>g.runIds.includes(again.reports[1].id)).parentRunId,reports.at(-1).id)
})
test('authenticated device channel isolates prompts and accepts a single scoped reply',async t=>{
 const app=api({path:await workspace(t),adapter:offline(),authenticate:async token=>({uid:'test',key:'owner',admin:token==='owner'})})
 await new Promise(resolve=>app.listen(0,'127.0.0.1',resolve))
 t.after(()=>app.close())
 const post=(name,data,token='owner')=>fetch('http://127.0.0.1:'+app.address().port+'/api/'+name,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(data)})
 const channel=crypto.randomUUID()
 const result=post('research',{profile:'free',question:'What determines current at fixed voltage?',deviceSession:channel})
 let job
 for(let i=0;i<100&&!job?.id;i++){
  await new Promise(resolve=>setTimeout(resolve,15))
  job=await (await post('nano',{channel})).json()
 }
 assert.ok(job.id)
 assert.equal((await post('nano',{channel},'guest')).status,403)
 assert.deepEqual(await (await post('nano',{channel:crypto.randomUUID()})).json(),{})
 assert.equal((await post('nano',{channel,id:'wrong'})).status,409)
 await post('nano',{channel,id:job.id,value:deviceAnswer})
 const r=(await (await result).json()).reports[0]
 assert.equal(r.model,'gemini-nano')
 assert.equal(r.status,'AWAITING_HUMAN_REVIEW')
 assert.equal(r.deviceCalls,1)
 assert.equal(r.findings[0].text,job.excerpts[0])
})
test('the same evidence cannot grow a branch even with a different suggested question',async t=>{
 const path=await workspace(t)
 const adapter=withNano(offline(),async()=>deviceAnswer)
 const input={profile:'free',question:'What determines current at fixed voltage?'}
 const root=(await cycle(path,input,adapter)).reports[0]
 const leaf=root.tree.find(x=>x.ready)
 const repeat=withNano(offline(),async()=>({...deviceAnswer,next:'How does current vary between copper alloys?'}))
 const result=await cycle(path,{...input,question:leaf.question,gapId:leaf.id,cycles:10},repeat)
 assert.equal(result.reason,'NO_NEW_EVIDENCE')
 assert.equal(result.reports.length,1)
 assert.equal(result.reports[0].progress.freshEvidence,0)
 assert.equal(result.reports[0].tree.length,root.tree.length)
})
test('legacy replication node can generate a cited bridge test and continue beyond round two',async t=>{
 const base=offline(),path=await workspace(t)
 const question='Which independent primary sources replicate the original conclusion about bridge, structural, health, monitoring?'
 const fetch=base.invoke
 let stage=0
 const observations=['Structural health monitoring on the Sydney Harbour Bridge used a large array of strain instruments.','Bridge damage detection under variable traffic load relies on acceleration sensor measurements.','Bridge sensor drift can produce temperature dependent changes in recorded strain.']
 base.invoke=async(role,args)=>{
  if(role==='search')stage++
  const r=await fetch(role,args)
  if(role==='fetch')r.value.content=observations[Math.min(2,Math.floor((stage-1)/2))]
  return r
 }
 const {reports}=await cycle(path,{profile:'free',question,cycles:3},base)
 assert.equal(reports.length,3,JSON.stringify(reports.map(r=>[r.status,r.progress])))
 assert.match(reports[1].question,/bridge/i)
 assert.notEqual(reports[1].question,reports[2].question)
 assert.equal(reports[2].costs.tree.usd,0)
})
test('distinct verbatim bridge abstracts remain separate local findings',()=>{
 const a='This paper presents the results of a large scale Structural Health Monitoring application on the Sydney Harbour Bridge in Australia.'
 const b=a.replace('presents','presented').replace('Bridge','Bridge (SHB)')
 const result=webAdapter('free',{}).localStep('claims',['bridge',[a,b].map((excerpt,id)=>({id,excerpt}))],{question:'bridge'})
 // Novelty screening may recognize related observations, but the local quote
 // ledger must not merge differently worded evidence or discard its citations.
 assert.equal(result.length,2)
 assert.deepEqual(result.map(row=>row.text),[a,b])
 assert.deepEqual(result.map(row=>row.evidenceIds),[[0],[1]])
})
test('both experimental formats produce several siblings and separate numerical comparisons',async t=>{
 for(const benchmark of [true,false]){
  const path=await workspace(t)
  const adapter=offline()
  const historyCsv=benchmark?'condition,auc,f1\nbaseline,0.95,0.96\ndrift,0.62,0.94\nnoise,0.83,0.93\nmissing,0.93,0.94':csv
  const question='What determines current at fixed voltage?'
  const {reports:[root]}=await cycle(path,{question,historyCsv,profile:'free'},adapter)
  const open=root.tree.filter(g=>g.ready&&g.hypothesis)
  assert.equal(open.length,3,JSON.stringify(root.progress))
  assert.ok(open.every(g=>g.parentRunId===root.id&&g.value>0))
  assert.equal(root.progress.checked,0)
  if(benchmark)assert.equal(root.historyTest.results[0].name,'drift')
  else assert.ok(root.historyTest.results[0].reversal>0)
  const {reports}=await cycle(path,{profile:'free',question:open[0].question,gapId:open[0].id,cycles:4},adapter)
  assert.ok(reports.length)
  assert.ok(reports.at(-1).tree.filter(g=>[open[1].id,open[2].id].includes(g.id)).every(g=>!g.runIds.length))
 }
 assert.throws(()=>backtest('condition,auc,f1\nbaseline,1,1\na,0,1\nb,NaN,0'))
})
test('source fragments never become arbitrary paired variables',async()=>{
 const {candidateTests}=await import('../src/director/modes.mjs')
 const input={question:'Can bridge monitoring identify structural damage?',maxItems:5,existingGaps:[],findings:[{text:'The bridge study presents its main objective and tensor processing.',claimId:'a',citations:[{}]}]}
 assert.equal(candidateTests(input,[['main','processing']]).hypotheses.length,0)
 input.findings[0].text='Bridge monitoring recorded temperature together with vibration and strain.'
 assert.equal(candidateTests(input,[['strain']]).hypotheses.length,3)
})

import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createHash,randomBytes} from 'node:crypto'
import {mkdtemp,rm} from 'node:fs/promises'
import {Client} from '@modelcontextprotocol/sdk/client/index.js'
import {StreamableHTTPClientTransport} from '@modelcontextprotocol/sdk/client/streamableHttp.js'
import {api} from '../src/director/web-api.mjs'
import {scienceFixture} from '../src/director/science-fixture.mjs'
test('private HTTP and MCP share a durable research session',async t=>{
 const dir=await mkdtemp('/tmp/tital-web-'),key=randomBytes(32).toString('hex')
 let shared
 const app=api({path:dir+'/test.sqlite',adapter:scienceFixture,authenticate:async token=>token===key?{uid:'test',admin:true,key:'owner'}:token==='guest'?{uid:'guest',admin:false,key:'guest'}:null,
 grants:{list:async()=>[shared],has:async id=>id===shared}})
 await new Promise(r=>app.listen(0,'127.0.0.1',r))
 const url='http://127.0.0.1:'+app.address().port
 const headers={Authorization:'Bearer '+key,'Content-Type':'application/json'}
 const post=(name,data={},h={})=>fetch(url+'/api/'+name,{method:'POST',headers:{...headers,...h},body:JSON.stringify(data)})
 const client=new Client({name:'browser-test',version:'1.0'})
 t.after(async()=>{await client.close();app.close();await rm(dir,{recursive:true,force:true})})
 assert.equal((await post('status',{},{Authorization:''})).status,401)
 assert.equal((await post('status',{},{Origin:'https://evil.invalid'})).status,403)
 assert.equal((await post('research',{question:'bad',cycles:6})).status,400)
 const {reports}=await (await post('research',{question:'قانون اهم چیست؟',cycles:2})).json()
 assert.equal(reports.length,2);assert.ok(reports[0].comparison.primary)
 assert.equal((await (await post('status')).json()).history.length,2)
 await client.connect(new StreamableHTTPClientTransport(new URL(url+'/mcp'),{requestInit:{headers:{Authorization:headers.Authorization}}}))
 const names=(await client.listTools()).tools.map(t=>t.name)
 assert.ok(names.includes('research_search'))
 const runId=reports[0].id
 shared=runId
 const guest=(route,data)=>post(route,data,{Authorization:'Bearer guest'})
 assert.equal((await (await guest('status',{})).json()).history.length,1)
 assert.equal((await guest('run',{runId:reports[1].id})).status,403)
 assert.equal((await (await guest('run',{runId})).json()).tree,undefined)
 for(const route of ['research','review','diagnostics','share','grants'])assert.equal((await guest(route,{})).status,403)
 const proposal={runId,statement:'Test wire heating',question:'Does wire temperature change?',prediction:'Temperature will rise',falsifier:'No rise with calibrated instruments'}
 assert.equal((await guest('hypothesis',proposal)).status,403)
 const saved=await (await post('hypothesis',proposal)).json()
 assert.equal(saved.saved,true)
 const branch=(await (await post('run',{runId})).json()).tree.find(g=>g.id===saved.gapId)
 assert.equal(branch.parentRunId,runId)
 assert.equal(branch.hypothesis.status,'UNTESTED')
 assert.equal(branch.ready,true)
 assert.equal((await (await post('hypothesis',proposal)).json()).saved,false)
 shared=null
 assert.equal((await guest('run',{runId})).status,403)
 assert.equal((await post('diagnostics',{runId},{Authorization:''})).status,401)
 assert.equal((await post('diagnostics',{runId})).status,200)
 const check=await client.callTool({name:'research_diagnostics',arguments:{runId}})
 assert.equal(JSON.parse(check.content[0].text).runId,runId)
 const got=await client.callTool({name:'research_run',arguments:{runId}})
 assert.equal(JSON.parse(got.content[0].text).id,runId)
 assert.equal((await post('review',{runId,claimId:reports[0].findings[0].claimId,decision:'REJECT',reason:'Not independent'})).status,200)
})
test('Firestore web archive survives an independent client and reuses the topic', {skip:!process.env.FIRESTORE_EMULATOR_HOST},async()=>{
 const {cycle}=await import('../src/director/session.mjs')
 const {withStore}=await import('../src/director/store.mjs')
 const db='firestore:test-'+randomBytes(10).toString('hex')
 const q={question:'Does current halve?',cycles:2}
 const a=await cycle(db,q,scienceFixture)
 const b=await cycle(db,q,scienceFixture)
 assert.equal(a.topic,b.topic)
 assert.equal(a.reports.length,2)
 await withStore(db,async s=>{assert.equal(s.runs[0].id,a.reports[0].id);assert.ok(s.runs[0].findings.length)},a.reports[0].id)
})
test('model schemas constrain IDs to the supplied evidence and claims',async()=>{
 const {outputSchema}=await import('../src/director/agents.mjs')
 const s=outputSchema('claims',[{},[{id:'EV-one'}]])
 assert.deepEqual(s.items.properties.evidenceIds.items.enum,['EV-one'])
 assert.ok(!JSON.stringify(s).includes('$schema'))
 assert.deepEqual(outputSchema('reflect',[{findings:[{claimId:'CL-one'}]}]).properties.gaps.items.properties.basedOnClaimIds.items.enum,['CL-one'])
})
import {SignJWT,generateKeyPair} from 'jose'
import {firebaseIdentity} from '../src/director/web-api.mjs'
test('require verified Firebase password identity bound to Tital, reject other projects, tenants and expired tokens',async()=>{
 const {privateKey,publicKey}=await generateKeyPair('RS256')
 const project='tital-research-234612f6c9',now=Math.floor(Date.now()/1000)
 const token=changes=>new SignJWT({aud:project,iss:'https://securetoken.google.com/'+project,iat:now,auth_time:now,exp:now+3600,sub:'test-id',email:'test@example.org',email_verified:true,firebase:{sign_in_provider:'password'},...changes}).setProtectedHeader({alg:'RS256'}).sign(privateKey)
 assert.equal((await firebaseIdentity(await token({}),publicKey)).admin,false)
 for(const change of [{aud:'foreign'},{iss:'foreign'},{email_verified:false},{exp:now-1},{firebase:{sign_in_provider:'password',tenant:'other'}}])
  await assert.rejects(firebaseIdentity(await token(change),publicKey))
 await assert.rejects(firebaseIdentity('a'.repeat(64),publicKey))
})

import {cycle} from '../src/director/session.mjs'
test('choose a lower priority sibling exactly once, preserving lineage',async t=>{
 const dir=await mkdtemp('/tmp/tital-tree-'),path=dir+'/tree.sqlite'
 t.after(()=>rm(dir,{recursive:true,force:true}))
 const adapter={...scienceFixture,async invoke(role,args){
  const out=await scienceFixture.invoke(role,args)
  if(role==='reflect')out.value.gaps.push({...out.value.gaps[0],question:'What about temperature?',importance:1})
  return out
 }}
 const [root]=(await cycle(path,{question:'How does resistance affect current?'},adapter)).reports
 const leaf=root.tree.find(g=>g.question==='What about temperature?')
 assert.equal(leaf.parentRunId,root.id)
 const input={question:leaf.question,gapId:leaf.id}
 const [child]=(await cycle(path,input,adapter)).reports
 assert.equal(child.question,leaf.question)
 assert.ok(child.tree.find(g=>g.question.includes('stable')).ready)
 await assert.rejects(cycle(path,input,adapter),/Branch unavailable/)
})

test('HTTP continuation inherits the archived scope and rejects repeated execution',async t=>{
 const dir=await mkdtemp('/tmp/tital-http-tree-')
 const app=api({path:dir+'/research.sqlite',adapter:scienceFixture,authenticate:async()=>({admin:true,uid:'test',key:'owner'})})
 await new Promise(resolve=>app.listen(0,'127.0.0.1',resolve))
 t.after(async()=>{app.close();await rm(dir,{recursive:true,force:true})})
 const post=async(action,data)=>fetch('http://127.0.0.1:'+app.address().port+'/api/'+action,{
  method:'POST',headers:{Authorization:'Bearer '+randomBytes(32).toString('hex'),'Content-Type':'application/json'},body:JSON.stringify(data)})
 const {reports:[root]}=await (await post('research',{question:'How does resistance affect current?',conditions:'Use 12 V only.'})).json()
 const archive=await (await post('run',{runId:root.id})).json()
 const leaf=archive.tree.find(g=>g.ready)
 const input={question:leaf.question,gapId:leaf.id,cycles:1}
 const response=await post('research',input)
 assert.equal(response.status,200)
 const {reports:[child]}=await response.json()
 assert.equal(child.question,leaf.question)
 assert.ok(child.tree.find(g=>g.id===leaf.id).runIds.includes(child.id))
 assert.equal((await post('research',input)).status,409)
})

import {costs,measured,price,hydrate} from '../src/director/session.mjs'
test('Vertex standard usage excludes reservations, search and fetch, prices cache and reasoning',async()=>{
 const run={id:'a',model:'gemini-3.5-flash',location:'global',companyId:'tree',meter:[
  {role:'plan',actual:1200,input:1000,cached:200},{role:'search',actual:0},{role:'fetch',actual:0},
  {role:'audit',actual:null,reserved:6000}]}
 const d=measured(run)
 assert.equal(d.unknown,1)
 assert.equal(d.external,2)
 assert.equal(d.output,200)
 assert.equal(price(d).usd,0.00303)
 assert.equal(price({...d,model:'unknown'}),null)
 const c={id:'tree',gaps:[{runIds:['a','b','a','c']}]}
 await hydrate(c,[run],async id=>id==='b'?{...run,id,meter:[{role:'verify',input:100,actual:200}]}:null)
 const {tree}=costs(c,run)
 assert.deepEqual([tree.cycles,tree.partial,tree.legacy,tree.missing],[3,1,1,1])
 assert.ok(Math.abs(tree.usd-0.00408)<1e-9)
})

test('Vertex attaches only opaque IDs for attribution and returns cached usage',async t=>{
 const {generalAdapter}=await import('../src/director/general.mjs')
 const adapter=generalAdapter({TITAL_PRODUCTION:'1',GOOGLE_CLOUD_PROJECT:'demo-tital',TITAL_PUBLIC_SEARCH:'1',TITAL_GEMINI_MODEL:'gemini-3.5-flash'},{getAccessToken:async()=>'mock'})
 const labels={tital_tree:'co-test',tital_cycle:'run-test'}
 t.mock.method(globalThis,'fetch',async(url,opt)=>{
  assert.deepEqual(JSON.parse(opt.body).labels,labels)
  return Response.json({candidates:[{content:{role:'model',parts:[{text:'{"primary":"p","challenge":"c"}'}]}}],usageMetadata:{totalTokenCount:21,promptTokenCount:10,cachedContentTokenCount:5}})
 })
 const r=await adapter.invoke('plan',[],{},900,labels)
 assert.equal(r.cached,5)
})

import {withStore} from '../src/director/store.mjs'
test('deferred branch retry uses latest durable run only and preserves earlier attempts',async t=>{
 const dir=await mkdtemp('/tmp/tital-budget-'),path=dir+'/state.json'
 t.after(()=>rm(dir,{recursive:true,force:true}))
 const root=(await cycle(path,{question:'Does voltage stay constant?'},scienceFixture)).reports[0]
 const g=root.tree.find(x=>x.ready)
 const input={gapId:g.id,question:g.question}
 await withStore(path,async(s,save)=>{
  s.policy.dailyCalls=120;s.limits.dailyTokens=500000;s.limits.dailyUnits=1000
  s.policy.callsPerTask=1
  await save(s)
 })
 const deferred=(await cycle(path,input,scienceFixture)).reports[0]
 assert.equal(deferred.status,'BUDGET_DEFERRED')
 assert.equal(deferred.tree.find(x=>x.id===g.id).retryRunId,deferred.id)
 await withStore(path,async(s,save)=>{
  assert.deepEqual([s.policy.dailyCalls,s.limits.dailyTokens,s.limits.dailyUnits],[360,1500000,3000])
  s.policy.callsPerTask=48
  await save(s)
 })
 const retry={...input,retryRunId:deferred.id}
 const resumed=(await cycle(path,retry,scienceFixture)).reports[0]
 assert.deepEqual(resumed.tree.find(x=>x.id===g.id).runIds,[deferred.id,resumed.id])
 await assert.rejects(cycle(path,retry,scienceFixture),/Branch unavailable/)
})
import {metered,limits} from '../src/director/general.mjs'
test('model guard reserves, settles and blocks both limits before calling provider',async()=>{
 const s={mode:'LIVE',limits:limits(),webModelBudget:{daily:2000000,cycle:600000}}
 const run={calls:0},usage={calls:0,byMethod:{}}
 let calls=0
 const adapter={model:'gemini-3.5-flash',location:'global',invoke:async()=>{
  calls++;assert.ok(run.webMicros>36000)
  return {value:{primary:'p',challenge:'c'},input:331,tokens:807}
 }}
 const plan=()=>metered(s,run,usage,adapter,async()=>{},'plan',[],{},Error)
 await plan()
 assert.equal(usage.webMicros,4781)
 run.webMicros=599999
 await assert.rejects(plan,/task/)
 run.webMicros=0;usage.webMicros=1999999
 await assert.rejects(plan,/daily/)
 assert.equal(calls,1)
})

test('five registered questions share one tree and preserve five distinct reports',async t=>{
 const dir=await mkdtemp('/tmp/tital-five-')
 t.after(()=>rm(dir,{recursive:true,force:true}))
 const agenda=['A','B','C','D'].map(x=>'Can we falsify model '+x+'?')
 const {reports}=await cycle(dir+'/study.sqlite',{question:'How does current vary?',cycles:5},scienceFixture,()=>{},agenda)
 assert.equal(reports.length,5)
 assert.deepEqual(reports.slice(1).map(x=>x.question),agenda)
 assert.equal(new Set(reports.map(x=>x.id)).size,5)
 assert.equal(reports[4].costs.tree.cycles,5)
 assert.equal(reports[0].tree.filter(g=>agenda.includes(g.question)&&g.parentRunId===reports[0].id).length,4)
})

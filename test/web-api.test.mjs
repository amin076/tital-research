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
 const app=api({path:dir+'/test.sqlite',adapter:scienceFixture,digest:createHash('sha256').update(key).digest('hex')})
 await new Promise(r=>app.listen(0,'127.0.0.1',r))
 const url='http://127.0.0.1:'+app.address().port
 const headers={Authorization:'Bearer '+key,'Content-Type':'application/json'}
 const post=(name,data={},h={})=>fetch(url+'/api/'+name,{method:'POST',headers:{...headers,...h},body:JSON.stringify(data)})
 const client=new Client({name:'browser-test',version:'1.0'})
 t.after(async()=>{await client.close();app.close();await rm(dir,{recursive:true,force:true})})
 assert.equal((await post('status',{},{Authorization:''})).status,401)
 assert.equal((await post('status',{},{Origin:'https://evil.invalid'})).status,403)
 assert.equal((await post('research',{question:'bad',cycles:4})).status,400)
 const {reports}=await (await post('research',{question:'قانون اهم چیست؟',cycles:2})).json()
 assert.equal(reports.length,2);assert.ok(reports[0].comparison.primary)
 assert.equal((await (await post('status')).json()).history.length,2)
 await client.connect(new StreamableHTTPClientTransport(new URL(url+'/mcp'),{requestInit:{headers:{Authorization:headers.Authorization}}}))
 const names=(await client.listTools()).tools.map(t=>t.name)
 assert.ok(names.includes('research_search'))
 const runId=reports[0].id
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

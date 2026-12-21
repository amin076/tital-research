import {cycle} from './session.mjs'
import {withStore} from './store.mjs'
import {generalAdapter} from './general.mjs'
import {Client} from '@modelcontextprotocol/sdk/client/index.js'
import {InMemoryTransport} from '@modelcontextprotocol/sdk/inMemory.js'
import {directorServer} from './mcp.mjs'
import {Firestore} from '@google-cloud/firestore'
import {randomUUID} from 'node:crypto'
export async function liveCheck(){
 const env={...process.env,TITAL_PRODUCTION:'1',TITAL_SEARCH_TRANSPORT:'mcp',TITAL_PUBLIC_SEARCH:'1'}
 const db=new Firestore({projectId:env.PROJECT_ID,databaseId:env.DATABASE})
 const name='check-'+randomUUID(),path='firestore:'+name
 const receipt=db.collection('integrationChecks').doc(name)
 let last='init'
 try{
  await receipt.create({status:'RUNNING',created:Date.now()})
  const task={question:'What evidence distinguishes the onset of superconductivity from zero resistance in compressed lanthanum scandium hydrides?',conditions:'Public dated studies of La-Sc-H. Report pressure and temperature. Separate warming from cooling. Avoid extrapolation to ambient pressure.'}
  const result=await cycle(path,task,generalAdapter(env),p=>{last=p.stage})
  const r=result.reports[0]
  const roles=new Set(r?.steps.filter(s=>s.actual!==null&&!s.invalid).map(s=>s.role))
  const missing=['plan','search','fetch','extract','pattern','theory','alternative','design','claims','verify','audit','reflect'].filter(role=>!roles.has(role))
  if(!r||r.status!=='AWAITING_HUMAN_REVIEW'||!r.findings?.length||!r.sources.length||missing.length||!r.tokens||!r.comparison)throw Error('Incomplete live cycle')
  last='recall'
  const [a,b]=InMemoryTransport.createLinkedPair()
  const server=directorServer(path),client=new Client({name:'integration',version:'1'})
  try{
   await server.connect(a);await client.connect(b)
   const reply=await client.callTool({name:'research_run',arguments:{runId:r.id}})
   if(reply.isError||JSON.parse(reply.content[0].text).id!==r.id)throw Error('MCP recall failed')
  }finally{await client.close();await server.close()}
  await withStore(path,async s=>{if(!s.companies[0].documentHashes.length&&!r.findings.some(f=>f.citations.length))throw Error('No citations')})
  await receipt.update({status:'PASSED',run:r.id,tokens:r.tokens,calls:r.calls,roles:[...roles],sources:r.sources.length,completed:Date.now()})
  console.log(JSON.stringify({name,run:r.id,status:'PASSED',roles:[...roles]}))
 }catch{
  await receipt.set({status:'FAILED',stage:last,completed:Date.now()},{merge:true})
  console.error('Incomplete live integration at '+last)
  const stages=['init','start','plan','search','fetch','extract','pattern','theory','alternative','design','claims','verify','audit','reflect','recall']
  process.exitCode=20+stages.indexOf(last)
 }finally{await db.terminate()}
}

// One explicitly requested study, guarded against deployment retries.
export async function marketStudy(){
 const env={...process.env,TITAL_PRODUCTION:'1',TITAL_SEARCH_TRANSPORT:'mcp',TITAL_PUBLIC_SEARCH:'1'}
 const db=new Firestore({projectId:env.PROJECT_ID,databaseId:'research-memory'})
 const ref=db.collection('integrationChecks').doc('market-20261221-bhp')
 const question='ASX:BHP | 21 Dec 2026 | What is the 2 to 4 week AUD share price outlook for BHP Group Ltd from the latest Australian closing prices and volatility?'
 const conditions='As of 21 Dec 2026 11:00 Sydney. Only dated public sources available by then. Australia ASX BHP ordinary shares, AUD, not US ADRs. Forecast to 4 and 18 January 2027. Distinguish historical evidence, scenarios and invalidation. Test opposing explanations. Never invent prices. No trading advice. English.'
 const agenda=[
  'Does December 2026 Chinese steel demand and iron ore pricing support or weaken BHP Group ASX shares over 2 to 4 weeks?',
  'Can December 2026 copper prices and BHP copper production offset weaker iron ore earnings for ASX:BHP over 2 to 4 weeks?',
  'Which latest BHP Group FY2027 production guidance, unit costs and operational risks could change the ASX:BHP outlook by January 2027?',
  'What contrary evidence on AUD/USD, commodity markets or BHP catalysts could invalidate a bullish short-term ASX:BHP forecast by 18 January 2027?']
 try{
  await ref.create({status:'RUNNING',expires:Date.now()+7200000})
  let stage=''
  const result=await cycle('firestore:web-research',{question,conditions,cycles:5},generalAdapter(env),async p=>{
   if(stage!==p.round+p.stage){stage=p.round+p.stage;await ref.update({round:p.round,stage:p.stage}).catch(()=>{})}
  },agenda)
  const summary=result.reports.map(r=>({id:r.id,status:r.status,error:r.errorCode??null,calls:r.calls,usage:r.costs.cycle,
   steps:r.steps?.map(s=>s.role)??[],nodes:r.tree.length,pattern:r.pattern??null,comparison:r.comparison??null,
   claims:(r.findings??[]).map(f=>({text:f.text,verdict:f.verdict,reason:f.reason,urls:f.citations.map(x=>x.url)})),
   sources:r.sources.map(x=>x.url)}))
  await ref.update({status:result.reason,summary:JSON.parse(JSON.stringify(summary))})
 }catch(e){
  if(e.code===6)return
  await ref.update({status:'STOPPED'}).catch(()=>{})
  throw Error('Market study stopped. Inspect saved checkpoints.')
 }finally{await db.terminate()}
}

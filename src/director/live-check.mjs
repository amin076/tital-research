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

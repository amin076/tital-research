import {classify,finding,notify,diagnose} from './diagnostics.mjs'
import {createServer} from 'node:http'
import {createHash,timingSafeEqual} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import {z} from 'zod'
import {StreamableHTTPServerTransport} from '@modelcontextprotocol/sdk/server/streamableHttp.js'
import {McpServer} from '@modelcontextprotocol/sdk/server/mcp.js'
import {request,cycle,summary} from './session.mjs'
import {generalAdapter} from './general.mjs'
import {withStore} from './store.mjs'
import {recall} from './topics.mjs'
import {humanReview,status} from './engine.mjs'
const origins=new Set(['https://tital-research-234612f6c9-ui.web.app','https://tital-research-234612f6c9-ui.firebaseapp.com'])
const runId=z.string().regex(/^RUN-[a-f0-9-]{36}$/)
const review=z.strictObject({runId,claimId:z.string().regex(/^CL-[a-f0-9-]{36}$/),decision:z.enum(['APPROVE','REJECT']),reason:z.string().trim().min(1).max(400)})
export function api({path,adapter,digest}){
 if(!/^[0-9a-f]{64}$/.test(digest??'')||!path||!adapter)throw Error('Missing private API configuration')
 let busy=false,progress=null
 async function launch(input){
  if(busy)throw Error('Busy')
  busy=true;progress={stage:'start'}
  try{return await cycle(path,input,adapter,p=>{progress=p})}
  finally{busy=false;progress=null}
 }
 // A storage outage cannot be recorded in the affected store. Keep a bounded
 // instance-local feed and emit the same sanitized events to Cloud Logging.
 const recent=[]
 function incident(stage,e){
   const report={severity:'ERROR',at:new Date().toISOString(),revision:process.env.K_REVISION??null,
     issues:[finding(stage,classify(e?.cause??e))]}
   recent.unshift(report);recent.length=Math.min(20,recent.length)
   notify(report)
   return report
 }
 const actions={
  research_diagnostics:[z.strictObject({runId:runId.optional()}),async i=>{
   if(!i.runId)return {recent,scope:'current instance'}
   return withStore(path,async s=>{
    const run=s?.runs.find(r=>r.id===i.runId)
    if(!run)throw Error('Unknown run')
    return {runId:i.runId,diagnostics:diagnose(run)}
   },i.runId)
  },'Read sanitized diagnostics for a run, or recent API errors on this instance.'],
  research_search:[request,launch,'Run up to three evidence cycles. Uses model credits.'],
  research_recall:[z.strictObject({topicId:z.string().regex(/^CO-[a-f0-9-]{36}$/),question:z.string().min(1).max(500)}),async i=>withStore(path,async s=>recall(s.companies.find(c=>c.id===i.topicId),i.question)),'Read approved prior knowledge for a topic.'],
  research_status:[z.strictObject({}),async()=>busy?{busy,progress}:withStore(path,async s=>s?{...status(s),history:s.companies.flatMap(c=>c.gaps.flatMap(g=>g.runIds.map(id=>({id,topicId:c.id,question:g.question})))).slice(-60).reverse()}:{history:[]}),'List recent research runs and pending review counts.'],
  research_run:[z.strictObject({runId}),async i=>withStore(path,async s=>{
   const r=s?.runs.find(x=>x.id===i.runId)
   if(!r)throw Error('Unknown run')
   return summary(r)
  },i.runId),'Retrieve one report with citations, competing hypotheses and audit stages.']
 }
 async function approve(i){
  return withStore(path,async(s,save)=>{
   humanReview(s,i.runId,i.claimId,i.decision,'operator',i.reason)
   await save(s);return {saved:true}
  },i.runId)
 }
 return createServer(async(req,res)=>{
 const origin=req.headers.origin
 const send=(code,data)=>{if(!res.headersSent){res.writeHead(code,{'Content-Type':'application/json'});res.end(JSON.stringify(data))}}
 res.setHeader('Cache-Control','no-store')
 res.setHeader('X-Content-Type-Options','nosniff')
 if(origin&&!origins.has(origin))return send(403,{error:'ORIGIN'})
 if(origin){res.setHeader('Access-Control-Allow-Origin',origin);res.setHeader('Vary','Origin')}
 if(req.method==='OPTIONS'){
  res.writeHead(204,{'Access-Control-Allow-Methods':'POST','Access-Control-Allow-Headers':'authorization,content-type,mcp-protocol-version,mcp-session-id'});return res.end()
 }
 if(req.method==='GET'&&req.url==='/health')return send(200,{service:'tital',version:1})
 const key=/^Bearer ([a-f0-9]{64})$/.exec(req.headers.authorization??'')?.[1]
 if(!key||!timingSafeEqual(createHash('sha256').update(key).digest(),Buffer.from(digest,'hex')))return send(401,{error:'AUTH'})
 if(req.method!=='POST'||req.headers['content-type']?.split(';')[0]!=='application/json')return send(405,{error:'POST_JSON'})
 try{
  let raw='';req.setEncoding('utf8');for await(const chunk of req){raw+=chunk;if(raw.length>16384)return send(413,{error:'SIZE'})}
  const data=JSON.parse(raw)
  if(req.url==='/mcp'){
   const server=new McpServer({name:'tital-research',version:'1.1.0'})
   for(const [name,[schema,fn,description]] of Object.entries(actions)){
    server.registerTool(name,{description,inputSchema:schema,annotations:{readOnlyHint:name!=='research_search'}},async input=>{
     try{return {content:[{type:'text',text:JSON.stringify(await fn(input))}]}}
     catch(e){return {isError:true,content:[{type:'text',text:JSON.stringify(incident('mcp/'+name,e))}]}}
    })
   }
   const tr=new StreamableHTTPServerTransport({sessionIdGenerator:undefined,enableJsonResponse:true})
   res.once('close',()=>server.close().catch(()=>{}))
   await server.connect(tr);return await tr.handleRequest(req,res,data)
  }
  const a=new Map([['/api/diagnostics',actions.research_diagnostics],['/api/research',actions.research_search],['/api/status',actions.research_status],['/api/run',actions.research_run],['/api/review',[review,approve]]]).get(req.url)
  if(!a)return send(404,{error:'PATH'})
  const parsed=a[0].safeParse(data)
  if(!parsed.success)return send(400,{error:'INPUT'})
  if(busy&&req.url!=='/api/status')return send(409,{error:'BUSY'})
  send(200,await a[1](parsed.data))
 }catch(e){
  const stage=['/api/research','/api/diagnostics','/api/review','/api/status','/api/run','/mcp'].includes(req.url)?req.url:'api'
  send(e instanceof SyntaxError?400:e?.errcode===5?409:503,{error:'REQUEST_FAILED',diagnostics:incident(stage,e)})
 }
 })
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 process.env.TITAL_PRODUCTION='1'
 const adapter=generalAdapter({...process.env,TITAL_SEARCH_TRANSPORT:'mcp',TITAL_PUBLIC_SEARCH:'1'})
 api({path:'firestore:web-research',adapter,digest:process.env.TITAL_ACCESS_SHA256}).listen(Number(process.env.PORT??8080),'0.0.0.0')
}

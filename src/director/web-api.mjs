import {classify,finding,notify,diagnose} from './diagnostics.mjs'
import {createServer} from 'node:http'
import {createHash,randomUUID} from 'node:crypto'
import {Firestore} from '@google-cloud/firestore'
import {createRemoteJWKSet,jwtVerify} from 'jose'
import {pathToFileURL} from 'node:url'
import {z} from 'zod'
import {StreamableHTTPServerTransport} from '@modelcontextprotocol/sdk/server/streamableHttp.js'
import {McpServer} from '@modelcontextprotocol/sdk/server/mcp.js'
import {request,cycle,summary,hydrate,continuation,continueTopic,questionForAttempt} from './session.mjs'
import {scientificActions,mutatingScientificTools} from './research-controls.mjs'
import {webAdapter,backtest,withNano} from './modes.mjs'
import {withStore} from './store.mjs'
import {recall,propose} from './topics.mjs'
import {humanReview,status} from './engine.mjs'
const origins=new Set(['https://tital-research-234612f6c9-ui.web.app','https://tital-research-234612f6c9-ui.firebaseapp.com'])
const runId=z.string().regex(/^RUN-[a-f0-9-]{36}$/)
const review=z.strictObject({runId,claimId:z.string().regex(/^CL-[a-f0-9-]{36}$/),decision:z.enum(['APPROVE','REJECT']),reason:z.string().trim().min(1).max(400)})
const project='tital-research-234612f6c9'
const keys=createRemoteJWKSet(new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'))
const emailKey=email=>createHash('sha256').update(email.trim().toLowerCase()).digest('hex')
const reviewerActor=user=>'operator:'+createHash('sha256').update(user.uid).digest('hex').slice(0,32)
const adminKey='b21a760a43ec69e83027b47e8c7883697e001a0a4a2073e803e56a61f824e369'
export async function firebaseIdentity(token,keySet=keys){
 const {payload:c}=await jwtVerify(token,keySet,{
  issuer:'https://securetoken.google.com/'+project,audience:project,algorithms:['RS256'],
  requiredClaims:['exp','iat','auth_time','sub','email','email_verified'],maxTokenAge:'1h'
 })
 if(c.aud!==project||!c.sub||c.sub.length>128||!Number.isInteger(c.auth_time)||c.auth_time>c.iat||
    c.firebase?.tenant||c.firebase?.sign_in_provider!=='password'||c.email_verified!==true||
    typeof c.email!=='string'||!c.email.trim())throw Error('Invalid identity')
 const key=emailKey(c.email)
 return {uid:c.sub,key,admin:key===adminKey}
}
function permissions(){
 const db=new Firestore({projectId:project,databaseId:process.env.DATABASE||'research-memory'})
 const grants=db.collection('webReportGrants')
 const ref=(id,key)=>grants.doc(id+'_'+key)
 return {
  async list(key){return (await grants.where('key','==',key).get()).docs.map(d=>d.data().runId)},
  async has(id,key){return (await ref(id,key).get()).exists},
  async update(id,email,allow){
   const key=emailKey(email)
   if(allow)await ref(id,key).set({runId:id,key,email,created:new Date()})
   else await ref(id,key).delete()
  },
  async viewers(id){return (await grants.where('runId','==',id).get()).docs.map(d=>d.data().email)}
 }
}
const share=z.strictObject({runId,email:z.string().trim().toLowerCase().max(254).email(),allow:z.boolean()})
// Optional, bounded deployment check using this service's own runtime identity.
// Only a fixed synthetic string reaches countTokens. Never send a user request,
// generate content or contact a provider from the public health handler.
export async function checkVertexAccess(env,auth,post=fetch){
 const projectId=env.GOOGLE_CLOUD_PROJECT||env.PROJECT_ID
 if(projectId!==project || (env.GOOGLE_CLOUD_LOCATION||'global')!=='global' ||
   env.TITAL_PILOT_PROFILE!=='document-v2-vertex')throw Error('Invalid verification scope')
 const token=await auth.getAccessToken()
 if(!token)throw Error('Missing runtime identity')
 const check=async(url,body,validate)=>{
  try{
   const reply=await post(url,{method:'POST',redirect:'error',signal:AbortSignal.timeout(12000),
     headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(body)})
   return reply.ok?(validate(await reply.json())?'ok':'denied'):'http-'+reply.status
  }catch{return 'unavailable'}
 }
 const permission='aiplatform.endpoints.predict'
 const entries=['economy','deep'].map(profile=>{
  const model=webAdapter(profile,env).model
  return check('https://aiplatform.googleapis.com/v1/projects/'+projectId+'/locations/global/publishers/google/models/'+model+':countTokens',
    {contents:[{role:'user',parts:[{text:'Tital connectivity check'}]}]},x=>Number.isInteger(x.totalTokens)&&x.totalTokens>0)
 })
 const [predict,economy,deep]=await Promise.all([
  check('https://cloudresourcemanager.googleapis.com/v1/projects/'+projectId+':testIamPermissions',
    {permissions:[permission]},x=>x.permissions?.includes(permission)),...entries])
 return {predict,economy,deep}
}

export function api({path,adapter,authenticate=firebaseIdentity,grants,vertexCheck}){
 if(!path||!adapter)throw Error('Missing private API configuration')
 const deviceField=z.string().trim().min(1).max(500)
 const reply=z.strictObject({index:z.int().min(0).max(5),observation:deviceField,limitation:deviceField,hypothesis:deviceField,
  prediction:deviceField,falsifier:deviceField,rival:deviceField,rivalPrediction:deviceField,rivalFalsifier:deviceField,experiment:deviceField,next:z.string().trim().max(220)})
 let pending=null
 function device(channel,payload){
  return new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>finish(null),90000)
   function finish(value){
    clearTimeout(timer);pending=null
    if(value)resolve(value)
    else reject(Error('Device response unavailable'))
   }
   pending={channel,id:randomUUID(),payload,finish}
  })
 }
 let busy=false,progress=null
 async function launch(input){
  if(busy)throw Error('Busy')
  busy=true;progress={stage:'start'}
  try{
   const base=typeof adapter==="function"?adapter(input.profile??"free"):adapter
   const instance=input.deviceSession?withNano(base,payload=>device(input.deviceSession,payload)):base
   return await cycle(path,input,instance,p=>{progress=p})
  }
  finally{busy=false;progress=null}
 }
 async function continueManaged(input){
  if(busy)throw Error('Busy')
  busy=true;progress={stage:'resume'}
  try{
   const instance=typeof adapter==='function'?adapter(input.profile??'free'):adapter
   return await continueTopic(path,input,instance,p=>{progress=p})
  }finally{busy=false;progress=null}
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
  ...scientificActions(path),
  research_continue:[continuation,continueManaged,'Resume an enabled topic manager from its saved queue, with up to 20 bounded cycles and unchanged conditions.'],
  research_diagnostics:[z.strictObject({runId:runId.optional()}),async i=>{
   if(!i.runId)return {recent,scope:'current instance'}
   return withStore(path,async s=>{
    const run=s?.runs.find(r=>r.id===i.runId)
    if(!run)throw Error('Unknown run')
    return {runId:i.runId,diagnostics:diagnose(run)}
   },i.runId)
  },'Read sanitized diagnostics for a run, or recent API errors on this instance.'],
  research_search:[request,launch,'Up to 20 cycles with explicit profile. Defaults to free. Economy and deep charge Vertex.'],
  research_recall:[z.strictObject({topicId:z.string().regex(/^CO-[a-f0-9-]{36}$/),question:z.string().min(1).max(500)}),async i=>withStore(path,async s=>recall(s.companies.find(c=>c.id===i.topicId),i.question)),'Read approved prior knowledge for a topic.'],
  research_status:[z.strictObject({}),async()=>busy?{busy,progress}:withStore(path,async s=>s?{...status(s),history:s.companies.flatMap(c=>c.gaps.flatMap(g=>g.runIds.map((id,index)=>({id,topicId:c.id,question:questionForAttempt(g,index)})))).slice(-60).reverse()}:{history:[]}),'List recent research runs and pending review counts.'],
  research_run:[z.strictObject({runId}),async i=>withStore(path,async (s,save,readArchived)=>{
   const r=s?.runs.find(x=>x.id===i.runId)
   if(!r)throw Error('Unknown run')
   const company=s.companies.find(c=>c.id===r.companyId)
   await hydrate(company,s.runs,readArchived)
   return summary(r,company)
  },i.runId),'Retrieve one report with citations, competing hypotheses and audit stages.']
 }
 const field=z.string().trim().min(1).max(500).regex(/[\p{L}\p{N}]/u)
 const hypothesis=z.strictObject({runId,question:field,statement:field,prediction:field,falsifier:field})
 async function addHypothesis(input){
  return withStore(path,async(s,save)=>{
   const parent=s?.runs.find(r=>r.id===input.runId)
   if(!parent||parent.status==='RUNNING')throw Error('Missing completed parent')
   const c=s.companies.find(x=>x.id===parent.companyId)
   let h
   try{h=propose(s,c.id,{...input,author:'operator'})}
   catch{return {saved:false}}
   h.originRunId=parent.id
   const g=c.gaps.find(x=>x.id===h.gapId)
   g.parentRunId=parent.id
   await save(s)
   return {saved:true,gapId:g.id}
  },input.runId)
 }
 async function approve(i,identity){
  if(!identity?.actor)throw Error('Authenticated operator required');
  return withStore(path,async(s,save)=>{
   humanReview(s,i.runId,i.claimId,i.decision,identity.actor,i.reason)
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
 if(req.method==='GET'&&req.url==='/health'){
  const free=webAdapter('free')
  if(process.env.TITAL_PILOT_PROFILE==='document-v2-vertex'){
   return send(200,{service:'tital',version:4,deviceEngine:null,profiles:['free','economy','deep'],
     freeEngine:free.model,freeEvidencePolicy:free.evidencePolicy,revision:process.env.K_REVISION??null,
     vertexModels:{economy:webAdapter('economy').model,deep:webAdapter('deep').model},vertexCheck})
  }
  const pilot=process.env.TITAL_PILOT_PROFILE==='document-v2'
  return send(200,{service:'tital',version:4,deviceEngine:pilot?null:'gemini-nano',
    profiles:pilot?['free']:['free','economy','deep'],freeEngine:free.model,
    ...(pilot?{evidencePolicy:free.evidencePolicy,revision:process.env.K_REVISION??null}:{})})
 }
 const token=/^Bearer (\S{1,8192})$/.exec(req.headers.authorization??'')?.[1]
 if(!token)return send(401,{error:'AUTH'})
 let user
 try{user=await authenticate(token)}catch{return send(401,{error:'AUTH'})}
 if(!user?.uid||!user.key)return send(401,{error:'AUTH'})
 if(!user.admin&&!['/api/me','/api/status','/api/run'].includes(req.url))return send(403,{error:'FORBIDDEN'})
 if(req.method!=='POST'||req.headers['content-type']?.split(';')[0]!=='application/json')return send(405,{error:'POST_JSON'})
 try{
  let raw='';req.setEncoding('utf8');for await(const chunk of req){raw+=chunk;if(raw.length>16384)return send(413,{error:'SIZE'})}
  const data=JSON.parse(raw)
  if(req.url==='/api/nano'){
   if(!pending||data?.channel!==pending.channel)return send(200,{})
   if(!data.id)return send(200,{id:pending.id,...pending.payload})
   if(data.id!==pending.id)return send(409,{error:'STALE'})
   const result=reply.safeParse(data.value)
   pending.finish(result.success?result.data:null)
   return send(200,{accepted:result.success})
  }
  if(req.url==='/api/me')return send(200,{role:user.admin?'admin':'guest'})
  if(req.url==='/api/grants'||req.url==='/api/share'){
   const change=req.url==='/api/share'
   const parsed=(change?share:z.strictObject({runId})).safeParse(data)
   if(!parsed.success)return send(400,{error:'INPUT'})
   const {runId:id,email,allow}=parsed.data
   if(change){
    if(allow)await actions.research_run[1]({runId:id})
    await grants.update(id,email,allow)
   }
   return send(200,{viewers:await grants.viewers(id)})
  }
  if(req.url==='/mcp'){
   const server=new McpServer({name:'tital-research',version:'1.1.0'})
   for(const [name,[schema,fn,description]] of Object.entries(actions)){
    server.registerTool(name,{description,inputSchema:schema,annotations:{readOnlyHint:name!=='research_search'&&!mutatingScientificTools.has(name)}},async input=>{
     try{return {content:[{type:'text',text:JSON.stringify(await fn(input,{actor:reviewerActor(user)}))}]}}
     catch(e){return {isError:true,content:[{type:'text',text:JSON.stringify(incident('mcp/'+name,e))}]}}
    })
   }
   const tr=new StreamableHTTPServerTransport({sessionIdGenerator:undefined,enableJsonResponse:true})
   res.once('close',()=>server.close().catch(()=>{}))
   await server.connect(tr);return await tr.handleRequest(req,res,data)
  }
  const a=new Map([...Object.entries(actions).filter(([name])=>name!=='research_search').map(([name,value])=>['/api/'+name.replace(/^research_/,''),value]),['/api/backtest',[z.strictObject({historyCsv:z.string().min(1).max(11000)}),i=>backtest(i.historyCsv)]],['/api/diagnostics',actions.research_diagnostics],['/api/research',actions.research_search],['/api/status',actions.research_status],['/api/run',actions.research_run],['/api/review',[review,approve]],['/api/hypothesis',[hypothesis,addHypothesis]]]).get(req.url)
  if(!a)return send(404,{error:'PATH'})
  const parsed=a[0].safeParse(data)
  if(!parsed.success)return send(400,{error:'INPUT'})
  if(busy&&req.url!=='/api/status')return send(409,{error:'BUSY'})
  if(!user.admin){
   if(req.url==='/api/status'){
    const ids=new Set(await grants.list(user.key))
    if(!ids.size||busy)return send(200,{history:[],busy})
    const {history}=await actions.research_status[1]()
    return send(200,{history:(history??[]).filter(r=>ids.has(r.id)).map(({id,question})=>({id,question}))})
   }
   if(!await grants.has(parsed.data.runId,user.key))return send(403,{error:'FORBIDDEN'})
   const {id,question,status,findings,pattern,comparison,sources}=await a[1](parsed.data)
   return send(200,{id,question,status,findings:findings.map(({memoryReceipt,...shared})=>shared),pattern,comparison,sources})
  }
  send(200,await a[1](parsed.data,{actor:reviewerActor(user)}))
 }catch(e){
  if(!user.admin)return send(503,{error:'REQUEST_FAILED'})
  if(e.code==='QUESTION_QUALITY'||e.code==='HISTORY_INVALID')return send(400,{error:e.code})
  if(e.code==='BRANCH_UNAVAILABLE')return send(409,{error:e.code,diagnostics:{severity:'ERROR',issues:[{stage:'research',code:e.code,advice:'Reopen the latest report and select an open question. Branches inherit the original scope and only follow their own descendants.'}]}})
  const stage=['/api/research','/api/diagnostics','/api/review','/api/status','/api/run','/mcp'].includes(req.url)?req.url:'api'
  send(e instanceof SyntaxError?400:e?.errcode===5?409:503,{error:'REQUEST_FAILED',diagnostics:incident(stage,e)})
 }
 })
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 process.env.TITAL_PRODUCTION='1'
 const adapter=webAdapter
 let vertexCheck
 const remaining=Number(process.env.TITAL_VERTEX_CHECK_UNTIL)-Date.now()
 if(process.env.TITAL_PILOT_PROFILE==='document-v2-vertex'&&remaining>0&&remaining<=600000){
   const {GoogleAuth}=await import('google-auth-library')
   const auth=new GoogleAuth({scopes:['https://www.googleapis.com/auth/cloud-platform']})
   vertexCheck=await checkVertexAccess(process.env,auth).catch(()=>({predict:'unavailable'}))
 }
 api({path:'firestore:web-research',adapter,grants:permissions(),vertexCheck}).listen(Number(process.env.PORT??8080),'0.0.0.0')
}

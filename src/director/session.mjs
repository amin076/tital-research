import {backtest,cleanQuestion,valueScore} from './modes.mjs'
import {diagnose} from './diagnostics.mjs'
import {z} from 'zod'
import {createDirector,norm,addGap} from './model.mjs'
import {addTopic} from './topics.mjs'
import {limits} from './general.mjs'
import {tick} from './engine.mjs'
import {withStore} from './store.mjs'
import {provenance,causalReview,knowledge} from './specialists.mjs'
import {memoryStatus,memoryEligibility} from './memory.mjs'
import {sourceIndependence} from './provenance.mjs'
import {supervisorStatus,planNext} from './supervisor.mjs'
import {protocolStatus} from './protocol.mjs'
export const request=z.strictObject({
 refreshRunId:z.string().regex(/^RUN-[a-f0-9-]{36}$/).optional(),
 deviceSession:z.string().uuid().optional(),
 retryRunId:z.string().regex(/^RUN-[a-f0-9-]{36}$/).optional(),
 gapId:z.string().regex(/^GAP-[a-f0-9-]{36}$/).optional(),
 question:z.string().trim().min(1).max(500).regex(/[\p{L}\p{N}]/u),
 conditions:z.string().trim().min(1).max(500).optional(),
 profile:z.enum(['free','economy','deep']).optional(),
 historyCsv:z.string().min(1).max(11000).optional(),
 cycles:z.int().min(1).max(20).default(1)
}).refine(x=>x.cycles<=5||!!x.profile)
// USD per million tokens, Vertex standard text pricing (2026-12-21).
// https://cloud.google.com/vertex-ai/generative-ai/pricing
// Keep raw counts so archive estimates can be recomputed independently of budget reservations.
export function measured(run){
 const data={profile:run.profile,brief:run.findings?.[0]?.text?.slice(0,300),verdict:run.findings?.[0]?.verdict,sources:run.research?.snapshots?.length??0,status:run.status,model:run.model,location:run.location||'global',input:0,cached:0,output:0,calls:0,unknown:0,legacy:false,external:0}
 for(const m of run.meter??[]){
  if(['search','fetch'].includes(m.role)){data.external++;continue}
  data.calls++
  const cached=m.cached??0
  if(![m.actual,m.input,cached].every(n=>Number.isSafeInteger(n)&&n>=0)||cached>m.input||m.input>m.actual){
   data.unknown++;continue
  }
  if(m.cached==null||!run.location)data.legacy=true
  data.input+=m.input
  data.cached+=cached
  data.output+=m.actual-m.input
 }
 if(!data.calls&&run.tokens)data.unknown++
 return data
}
export function price(d){
 if(d?.profile==='free')return {rates:[0,0,0],usd:0}
 if(!d||!['gemini-3.5-flash','gemini-3.1-flash-lite'].includes(d.model)||d.calls<=d.unknown)return null
 if(d.model==='gemini-3.1-flash-lite'){
  const rates=d.location==='global'?[.25,.025,1.5]:[.275,.0275,1.65]
  return {rates,usd:((d.input-d.cached)*rates[0]+d.cached*rates[1]+d.output*rates[2])/1e6}
 }
 const rates=d.location==='global'?[1.5,0.15,9]:[1.65,0.165,9.9]
 return {rates,usd:((d.input-d.cached)*rates[0]+d.cached*rates[1]+d.output*rates[2])/1e6}
}
export async function hydrate(company,runs,readArchived){
 if(!company)return
 const ledger=company.tokenLedger??={}
 for(const run of runs)if(run.companyId===company.id)ledger[run.id]=measured(run)
 if(!readArchived)return
 const ids=company.gaps.flatMap(g=>g.runIds).filter(id=>!ledger[id]?.status).slice(-60)
 // Historical stores held meters in individual reports. Limit concurrent decompression.
 while(ids.length)await Promise.all(ids.splice(0,3).map(async id=>{
  try{
   const old=await readArchived(id)
   if(old?.companyId===company.id&&old.id===id)ledger[id]=measured(old)
  }catch{ /* Missing meters remain explicitly unpriced. */ }
 }))
}
export function costs(company,run){
 const ids=new Set(company.gaps.flatMap(g=>g.runIds))
 const tree={cycles:ids.size,usd:0,missing:0,partial:0,legacy:0}
 const cycle=measured(run)
 for(const id of ids){
  const d=id===run.id?cycle:company.tokenLedger?.[id],p=price(d)
  if(!p){tree.missing++;continue}
  tree.usd+=p.usd
  if(d.unknown)tree.partial++
  if(d.legacy)tree.legacy++
 }
 return {cycle:{...cycle,...price(cycle)},tree,treeId:company.id}
}
// Keep archived attempts attached to the question asked at the time.
export function questionForAttempt(gap,index){
 return gap.previousPlans?.find(p=>index<p.runCount)?.question??gap.question
}
const attemptsForPlan=g=>g.previousPlans?.length?g.runIds.length-g.previousPlans.at(-1).runCount:Math.max(g.attempts,g.runIds.length)
export function summary(run,company){
 const hypotheses=new Map(company?.hypotheses?.map(h=>[h.id,h]))
 const tree=company?.gaps.map(g=>{
  const h=hypotheses.get(g.hypothesisId)
  const latest=attemptsForPlan(g)>0?g.runIds.at(-1):undefined
  const retryRunId=latest&&!g.memoryHold&&!g.admission&&company.tokenLedger?.[latest]?.status==='BUDGET_DEFERRED'?latest:undefined
  const m=company.tokenLedger?.[latest]
  return {value:g.runIds.length?undefined:valueScore(g,company),brief:m?.brief,verdict:m?.verdict,sourceCount:m?.sources,runStatus:m?.status,retryRunId,id:g.id,question:g.question,reason:g.reason,parentRunId:g.parentRunId,runIds:g.runIds,
   status:g.memoryHold||(retryRunId?'BUDGET_DEFERRED':g.admission||g.status),ready:!g.memoryHold&&(!!retryRunId||(!attemptsForPlan(g)&&!g.admission)),
   hypothesis:h&&{statement:h.statement,prediction:h.prediction,falsifier:h.falsifier,status:h.status}}
 })
 const evidence=(run.research?.snapshots??[]).map(d=>({id:d.id,digest:d.sha256,origin:new URL(d.url).hostname.replace(/^www\./,'')}))
 const {id,status,comparison,pattern,tokens,calls,coverage,reflection,model,errorCode}=run
 const findings=(run.findings??[]).map(f=>({...f,currentValidity:company&&f.memoryNodeId?
  {...memoryEligibility(company,f.memoryNodeId,f.memoryVersion),observedVersion:f.memoryVersion,lineage:sourceIndependence(company,f.citations)}:
  {eligible:false,status:'LEGACY_UNVERIFIED',reasons:['NO_VERSIONED_CURRENT_REVIEW']}}))
 return {topicId:company?.id,deviceCalls:run.deviceCalls??0,profile:run.profile,progress:run.learning,duplicates:run.duplicates??0,historyTest:run.historyTest,tree,costs:company?costs(company,run):undefined,diagnostics:diagnose(run),id,status,question:run.context?.question,comparison,findings,pattern,tokens,calls,coverage,reflection,model,errorCode,
 scientificMemory:company?memoryStatus(company):undefined,sourceLineage:run.sourceLineage??null,supervisor:company?supervisorStatus(company):undefined,protocols:company?protocolStatus(company):[],supervision:run.supervision??null,
 sources:(run.research?.snapshots??[]).map(({url,title,publishDate,sha256})=>({url,title,publishDate,sha256})),
 steps:run.meter?.map(({role,actual,invalid})=>({role,actual,invalid})),
 provenance:provenance(evidence),causality:pattern?causalReview(null,pattern):null,knowledge:knowledge([],evidence)}
}
export async function cycle(path,input,adapter,onUpdate=()=>{},agenda=[]){
 const {question,conditions='Public sources only. Separate evidence from interpretation. Answer in the question language.',cycles,gapId,retryRunId}=request.parse(input)
 if(adapter.mode==="LIVE"&&input.profile&&input.profile!==adapter.profile)throw Error('Profile mismatch')
 const historyTest=input.historyCsv?backtest(input.historyCsv):null
 const started=Date.now()
 return withStore(path,async(s,save,readArchived)=>{
  s??={...createDirector({mode:adapter.mode,limits:{tasksPerTick:1,dailyCalls:120,maxSources:3}}),domain:'GENERAL',limits:limits(),reviewTasks:false}
  s.scientificControls??={schemaVersion:1,requireReviewedLineage:true}
  if(s.paused||s.domain!=='GENERAL'||s.mode!==adapter.mode||s.reviewTasks||s.policy.tasksPerTick!==1)throw Error('Workspace unavailable')
  if(s.companies.some(c=>c.active)&&!s.webSession)throw Error('Active workspace')
  s.webSession=true
  // Migrate only the old web defaults. Keep any custom limits unchanged.
  if(adapter.profile&&s.policy.maxReflectionItems===3)s.policy.maxReflectionItems=5
  if(s.policy.dailyCalls===120)s.policy.dailyCalls=360
  if(s.limits.dailyTokens===500000)s.limits.dailyTokens=1500000
  if(s.limits.dailyUnits===1000)s.limits.dailyUnits=3000
  if(s.limits.taskTokens===180000)s.limits.taskTokens=240000
  s.webModelBudget??={daily:2000000,cycle:600000}
  if(s.policy.maxGapsPerCompany===40)s.policy.maxGapsPerCompany=5000
  if(s.policy.maxHypothesesPerCompany===20)s.policy.maxHypothesesPerCompany=2500
  for(const c of s.companies)c.active=false
  const owner=gapId&&s.companies.find(c=>c.gaps.some(g=>g.id===gapId))
  let target=owner?.gaps.find(g=>g.id===gapId)
  let retry=false
  if(retryRunId&&target&&attemptsForPlan(target)>0&&target.runIds.at(-1)===retryRunId){
   const old=s.runs.find(r=>r.id===retryRunId)??await readArchived?.(retryRunId)
   retry=old?.status==='BUDGET_DEFERRED'&&old.companyId===owner.id&&old.gapId===gapId
  }
  const refresh=input.refreshRunId&&target&&attemptsForPlan(target)>0&&target.runIds.at(-1)===input.refreshRunId&&!retryRunId
  if(gapId&&adapter.profile&&!cleanQuestion(question)&&/\||<\/?[a-z]|#{2,}|\*\*|^what evidence contradicts /i.test(question))
   throw Object.assign(Error('Malformed legacy question'),{code:'QUESTION_QUALITY'})
  if((input.refreshRunId&&!refresh)||(retryRunId&&!retry)||(gapId&&(!target||target.memoryHold||target.question!==question||(!retry&&!refresh&&attemptsForPlan(target))||target.admission||input.conditions||input.historyCsv||agenda.length)))throw Object.assign(Error('Branch unavailable'),{code:'BRANCH_UNAVAILABLE'})
  const prior=owner||s.companies.find(t=>t.conditions===conditions&&norm(t.gaps[0].question)===norm(question))
  const c=prior??addTopic(s,{name:'Q'+(s.companies.length+1)+' '+question.slice(0,125),question,conditions})
  if(prior){
   c.active=true
   const pending=target??c.gaps.find(g=>!g.memoryHold&&!attemptsForPlan(g)&&!g.admission)
   if(pending)pending.dueAt=new Date().toISOString()
   else if(!c.gaps[0].failures)c.gaps[0].dueAt=new Date().toISOString()
  }
  await hydrate(c,s.runs,readArchived)
  if(historyTest)c.historyTest=historyTest
  const reports=[]
  const subtree=new Set(target?.runIds??[])
  let reason
  for(let i=0;i<cycles;i++){
   if(i&&Date.now()-started>1350000){reason='TIME_WINDOW';break}
   if(i){
    const prev=reports.at(-1)
    // The selected node owns all of its descendants, including untested siblings.
    if(gapId)for(const child of c.gaps)if(subtree.has(child.parentRunId))for(const id of child.runIds)subtree.add(id)
    const available=g=>g.origin!=='MEMORY_CORRECTION'&&!g.memoryHold&&!attemptsForPlan(g)&&!g.admission&&
      (!adapter.profile||cleanQuestion(g.question))&&(!gapId||subtree.has(g.parentRunId))
    const step=agenda[i-1]
    const gap=step?addGap(s,c,{question:step,origin:'OPERATOR',importance:5,
     reason:'Pre-registered independent test '+(i+1),parentRunId:reports[0].id},Date.now()):
     c.gaps.filter(available).map(g=>({g,score:valueScore(g,c)})).sort((a,b)=>b.score-a.score)[0]?.g
    if(!gap){reason=gapId?'BRANCH_COMPLETE':'NO_OPEN_QUESTIONS';break}
    target=gap
    gap.dueAt=new Date().toISOString()
   }
   const today=s.usage[new Date().toISOString().slice(0,10)]??{}
   // Don't start a paid plan if even the first searches cannot be admitted.
   if((today.calls??0)+3>s.policy.dailyCalls||
      (today.units??0)+s.limits.modelUnits+2*s.limits.searchUnits>s.limits.dailyUnits||
      (today.tokens??0)+12000>s.limits.dailyTokens||
      (adapter.profile!=='free'&&(today.webMicros??0)+(adapter.profile==='economy'?12000:70000)>s.webModelBudget.daily)){reason='DAILY_BUDGET';break}
   const result=await tick(s,adapter,async state=>{
    const r=state.runs.at(-1)
    if(r?.companyId===c.id)c.tokenLedger[r.id]=measured(r)
    await save(state)
    if(r)await onUpdate({startGapId:gapId,gapId:r.gapId,id:r.id,round:i+1,stage:r.meter?.at(-1)?.role??'start',calls:r.calls})
   },{onlyGapId:target?.id??c.gaps[0].id})
   reason=result.reason
   const run=s.runs.find(r=>r.companyId===c.id&&r.id===result.runs[0])
   if(!run)break
   reports.push(run);subtree.add(run.id)
   if(run.status==='BUDGET_DEFERRED'){reason=run.errorCode;break}
   if(adapter.profile&&(run.learning?.freshEvidence===0||run.status==='NO_EVIDENCE')){reason='NO_NEW_EVIDENCE';break}
   if(run.status!=='AWAITING_HUMAN_REVIEW'&&(!agenda.length||run.status==='BUDGET_DEFERRED'))break
  }
  c.active=!!c.autonomy?.enabled&&!c.autonomy?.paused
  await save(s)
  const spent=s.usage[new Date().toISOString().slice(0,10)]?.webMicros??0
  const modelBudget={daily:s.webModelBudget.daily/1e6,cycle:s.webModelBudget.cycle/1e6,remaining:Math.max(0,s.webModelBudget.daily-spent)/1e6}
  return {topic:c.id,reason,modelBudget,reports:reports.map(r=>summary(r,c))}
 })
}

export const continuation=z.strictObject({topicId:z.string().regex(/^CO-[a-f0-9-]{36}$/),cycles:z.int().min(1).max(20).default(1),profile:z.enum(['free','economy','deep']).default('free')})
/** Resume the persisted manager's queue without replacing the original scope. */
export async function continueTopic(path,input,adapter,onUpdate=()=>{}){
 const {topicId,cycles,profile}=continuation.parse(input)
 if(adapter.profile&&adapter.profile!==profile)throw Error('Profile mismatch')
 return withStore(path,async(s,save,readArchived)=>{
  const c=s?.companies.find(x=>x.id===topicId)
  if(!c||s.domain!=='GENERAL'||s.mode!==adapter.mode)throw Error('Unknown research topic or mode')
  s.scientificControls??={schemaVersion:1,requireReviewedLineage:true}
  await hydrate(c,s.runs,readArchived)
  const reports=[];let next=planNext(s,c)
  for(let index=0;index<cycles&&['RESEARCH','RECHECK_MEMORY'].includes(next.action);index++){
   c.active=true
   const outcome=await tick(s,adapter,async state=>{
    for(const run of state.runs)if(run.companyId===c.id)c.tokenLedger[run.id]=measured(run)
    await save(state)
    await onUpdate({topicId,round:index+1,action:next.action,gapId:next.gapId})
   },{onlyGapId:next.gapId})
   const run=s.runs.find(r=>r.id===outcome.runs[0]);if(!run)break
   reports.push(run)
   next=planNext(s,c)
   if(['FAILED','INTERRUPTED','BUDGET_DEFERRED'].includes(run.status))break
  }
  await save(s)
  return {topic:topicId,next,supervisor:supervisorStatus(c),reports:reports.map(r=>summary(r,c))}
 })
}

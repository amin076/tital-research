import {diagnose} from './diagnostics.mjs'
import {z} from 'zod'
import {createDirector,norm} from './model.mjs'
import {addTopic} from './topics.mjs'
import {limits} from './general.mjs'
import {tick} from './engine.mjs'
import {withStore} from './store.mjs'
import {provenance,causalReview,knowledge} from './specialists.mjs'
export const request=z.strictObject({
 gapId:z.string().regex(/^GAP-[a-f0-9-]{36}$/).optional(),
 question:z.string().trim().min(1).max(500).regex(/[\p{L}\p{N}]/u),
 conditions:z.string().trim().min(1).max(500).optional(),
 cycles:z.int().min(1).max(3).default(1)
})
// USD per million tokens, Vertex standard text pricing (2026-12-21).
// https://cloud.google.com/vertex-ai/generative-ai/pricing
// Keep raw counts so archive estimates can be recomputed independently of budget reservations.
export function measured(run){
 const data={model:run.model,location:run.location||'global',input:0,cached:0,output:0,calls:0,unknown:0,legacy:false,external:0}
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
 if(!d||d.model!=='gemini-3.5-flash'||d.calls<=d.unknown)return null
 const rates=d.location==='global'?[1.5,0.15,9]:[1.65,0.165,9.9]
 return {rates,usd:((d.input-d.cached)*rates[0]+d.cached*rates[1]+d.output*rates[2])/1e6}
}
export async function hydrate(company,runs,readArchived){
 if(!company)return
 const ledger=company.tokenLedger??={}
 for(const run of runs)if(run.companyId===company.id)ledger[run.id]=measured(run)
 if(!readArchived)return
 const ids=company.gaps.flatMap(g=>g.runIds).filter(id=>!ledger[id]).slice(-60)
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
export function summary(run,company){
 const hypotheses=new Map(company?.hypotheses?.map(h=>[h.id,h]))
 const tree=company?.gaps.map(g=>{
  const h=hypotheses.get(g.hypothesisId)
  return {id:g.id,question:g.question,reason:g.reason,parentRunId:g.parentRunId,runIds:g.runIds,
   status:g.admission||g.status,ready:!g.attempts&&!g.admission&&!g.runIds.length,
   hypothesis:h&&{statement:h.statement,prediction:h.prediction,falsifier:h.falsifier,status:h.status}}
 })
 const evidence=(run.research?.snapshots??[]).map(d=>({id:d.id,digest:d.sha256,origin:new URL(d.url).hostname.replace(/^www\./,'')}))
 const {id,status,comparison,findings,pattern,tokens,calls,coverage,reflection,model,errorCode}=run
 return {tree,costs:company?costs(company,run):undefined,diagnostics:diagnose(run),id,status,question:run.context?.question,comparison,findings,pattern,tokens,calls,coverage,reflection,model,errorCode,
 sources:(run.research?.snapshots??[]).map(({url,title,publishDate,sha256})=>({url,title,publishDate,sha256})),
 steps:run.meter?.map(({role,actual,invalid})=>({role,actual,invalid})),
 provenance:provenance(evidence),causality:pattern?causalReview(null,pattern):null,knowledge:knowledge([],evidence)}
}
export async function cycle(path,input,adapter,onUpdate=()=>{}){
 const {question,conditions='Public sources only. Separate evidence from interpretation. Answer in the question language.',cycles,gapId}=request.parse(input)
 return withStore(path,async(s,save,readArchived)=>{
  s??={...createDirector({mode:adapter.mode,limits:{tasksPerTick:1,dailyCalls:120,maxSources:3}}),domain:'GENERAL',limits:limits(),reviewTasks:false}
  if(s.paused||s.domain!=='GENERAL'||s.mode!==adapter.mode||s.reviewTasks||s.policy.tasksPerTick!==1)throw Error('Workspace unavailable')
  if(s.companies.some(c=>c.active)&&!s.webSession)throw Error('Active workspace')
  s.webSession=true
  // Grow the web tree without increasing call, daily token or per-task allowances.
  if(s.policy.maxGapsPerCompany===40)s.policy.maxGapsPerCompany=5000
  if(s.policy.maxHypothesesPerCompany===20)s.policy.maxHypothesesPerCompany=2500
  for(const c of s.companies)c.active=false
  const owner=gapId&&s.companies.find(c=>c.gaps.some(g=>g.id===gapId))
  let target=owner?.gaps.find(g=>g.id===gapId)
  if(gapId&&(!target||target.question!==question||target.attempts||target.runIds.length||target.admission||input.conditions||cycles!==1))throw Object.assign(Error('Branch unavailable'),{code:'BRANCH_UNAVAILABLE'})
  const prior=owner||s.companies.find(t=>t.conditions===conditions&&norm(t.gaps[0].question)===norm(question))
  const c=prior??addTopic(s,{name:'Q'+(s.companies.length+1)+' '+question.slice(0,125),question,conditions})
  if(prior){
   c.active=true
   const pending=target??c.gaps.find(g=>!g.attempts&&!g.admission)
   if(pending)pending.dueAt=new Date().toISOString()
   else if(!c.gaps[0].failures)c.gaps[0].dueAt=new Date().toISOString()
  }
  await hydrate(c,s.runs,readArchived)
  const reports=[]
  let reason
  for(let i=0;i<cycles;i++){
   if(i){
    const prev=reports.at(-1)
    const gap=c.gaps.find(g=>g.parentRunId===prev.id&&!g.attempts&&!g.admission)
    if(!gap)break
    target=gap
    gap.dueAt=new Date().toISOString()
   }
   const result=await tick(s,adapter,async state=>{
    const r=state.runs.at(-1)
    if(r?.companyId===c.id)c.tokenLedger[r.id]=measured(r)
    await save(state)
    if(r)onUpdate({gapId:r.gapId,id:r.id,round:i+1,stage:r.meter?.at(-1)?.role??'start',calls:r.calls})
   },{onlyGapId:target?.id})
   reason=result.reason
   const run=s.runs.find(r=>r.companyId===c.id&&r.id===result.runs[0])
   if(!run)break
   reports.push(run)
   if(run.status!=='AWAITING_HUMAN_REVIEW')break
  }
  c.active=false
  await save(s)
  return {topic:c.id,reason,reports:reports.map(r=>summary(r,c))}
 })
}

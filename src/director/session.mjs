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
export function summary(run,company){
 const tree=company?.gaps.map(g=>{
  const h=company.hypotheses.find(x=>x.id===g.hypothesisId)
  return {id:g.id,question:g.question,reason:g.reason,parentRunId:g.parentRunId,runIds:g.runIds,
   status:g.admission||g.status,ready:!g.attempts&&!g.admission&&!g.runIds.length,
   hypothesis:h&&{statement:h.statement,prediction:h.prediction,falsifier:h.falsifier,status:h.status}}
 })
 const evidence=(run.research?.snapshots??[]).map(d=>({id:d.id,digest:d.sha256,origin:new URL(d.url).hostname.replace(/^www\./,'')}))
 const {id,status,comparison,findings,pattern,tokens,calls,coverage,reflection,model,errorCode}=run
 return {tree,diagnostics:diagnose(run),id,status,question:run.context?.question,comparison,findings,pattern,tokens,calls,coverage,reflection,model,errorCode,
 sources:(run.research?.snapshots??[]).map(({url,title,publishDate,sha256})=>({url,title,publishDate,sha256})),
 steps:run.meter?.map(({role,actual,invalid})=>({role,actual,invalid})),
 provenance:provenance(evidence),causality:pattern?causalReview(null,pattern):null,knowledge:knowledge([],evidence)}
}
export async function cycle(path,input,adapter,onUpdate=()=>{}){
 const {question,conditions='Public sources only. Separate evidence from interpretation. Answer in the question language.',cycles,gapId}=request.parse(input)
 return withStore(path,async(s,save)=>{
  s??={...createDirector({mode:adapter.mode,limits:{tasksPerTick:1,dailyCalls:120,maxSources:3}}),domain:'GENERAL',limits:limits(),reviewTasks:false}
  if(s.paused||s.domain!=='GENERAL'||s.mode!==adapter.mode||s.reviewTasks||s.policy.tasksPerTick!==1)throw Error('Workspace unavailable')
  if(s.companies.some(c=>c.active)&&!s.webSession)throw Error('Active workspace')
  s.webSession=true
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
  const reports=[]
  for(let i=0;i<cycles;i++){
   if(i){
    const prev=reports.at(-1)
    const gap=c.gaps.find(g=>g.parentRunId===prev.id&&!g.attempts&&!g.admission)
    if(!gap)break
    target=gap
    gap.dueAt=new Date().toISOString()
   }
   const result=await tick(s,adapter,async state=>{
    await save(state)
    const r=state.runs.at(-1)
    if(r)onUpdate({id:r.id,round:i+1,stage:r.meter?.at(-1)?.role??'start',calls:r.calls})
   },{onlyGapId:target?.id})
   const run=s.runs.find(r=>r.companyId===c.id&&r.id===result.runs[0])
   if(!run)break
   reports.push(run)
   if(run.status!=='AWAITING_HUMAN_REVIEW')break
  }
  c.active=false
  await save(s)
  return {topic:c.id,reports:reports.map(r=>summary(r,c))}
 })
}

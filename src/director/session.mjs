import {diagnose} from './diagnostics.mjs'
import {z} from 'zod'
import {createDirector,norm} from './model.mjs'
import {addTopic} from './topics.mjs'
import {limits} from './general.mjs'
import {tick} from './engine.mjs'
import {withStore} from './store.mjs'
import {provenance,causalReview,knowledge} from './specialists.mjs'
export const request=z.strictObject({
 question:z.string().trim().min(1).max(500).regex(/[\p{L}\p{N}]/u),
 conditions:z.string().trim().min(1).max(500).default('Public sources only. Separate evidence from interpretation. Answer in the question language.'),
 cycles:z.int().min(1).max(3).default(1)
})
export function summary(run){
 const evidence=(run.research?.snapshots??[]).map(d=>({id:d.id,digest:d.sha256,origin:new URL(d.url).hostname.replace(/^www\./,'')}))
 const {id,status,comparison,findings,pattern,tokens,calls,coverage,reflection,model,errorCode}=run
 return {diagnostics:diagnose(run),id,status,question:run.context?.question,comparison,findings,pattern,tokens,calls,coverage,reflection,model,errorCode,
 sources:(run.research?.snapshots??[]).map(({url,title,publishDate,sha256})=>({url,title,publishDate,sha256})),
 steps:run.meter?.map(({role,actual,invalid})=>({role,actual,invalid})),
 provenance:provenance(evidence),causality:pattern?causalReview(null,pattern):null,knowledge:knowledge([],evidence)}
}
export async function cycle(path,input,adapter,onUpdate=()=>{}){
 const {question,conditions,cycles}=request.parse(input)
 return withStore(path,async(s,save)=>{
  s??={...createDirector({mode:adapter.mode,limits:{tasksPerTick:1,dailyCalls:120,maxSources:3}}),domain:'GENERAL',limits:limits(),reviewTasks:false}
  if(s.paused||s.domain!=='GENERAL'||s.mode!==adapter.mode||s.reviewTasks||s.policy.tasksPerTick!==1)throw Error('Workspace unavailable')
  if(s.companies.some(c=>c.active)&&!s.webSession)throw Error('Active workspace')
  s.webSession=true
  for(const c of s.companies)c.active=false
  const prior=s.companies.find(t=>t.conditions===conditions&&norm(t.gaps[0].question)===norm(question))
  const c=prior??addTopic(s,{name:'Q'+(s.companies.length+1)+' '+question.slice(0,125),question,conditions})
  if(prior){
   c.active=true
   const pending=c.gaps.find(g=>!g.attempts&&!g.admission)
   if(pending)pending.dueAt=new Date().toISOString()
   else if(!c.gaps[0].failures)c.gaps[0].dueAt=new Date().toISOString()
  }
  const reports=[]
  for(let i=0;i<cycles;i++){
   if(i){
    const prev=reports.at(-1)
    const gap=c.gaps.find(g=>g.parentRunId===prev.id&&!g.attempts&&!g.admission)
    if(!gap)break
    gap.dueAt=new Date().toISOString()
   }
   const result=await tick(s,adapter,async state=>{
    await save(state)
    const r=state.runs.at(-1)
    if(r)onUpdate({id:r.id,round:i+1,stage:r.meter?.at(-1)?.role??'start',calls:r.calls})
   })
   const run=s.runs.find(r=>r.companyId===c.id&&r.id===result.runs[0])
   if(!run)break
   reports.push(summary(run))
   if(run.status!=='AWAITING_HUMAN_REVIEW')break
  }
  c.active=false
  await save(s)
  return {topic:c.id,reports}
 })
}

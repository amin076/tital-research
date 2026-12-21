import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {generalAdapter} from './general.mjs'
export function backtest(csv){
 const proc=spawnSync('python3',['-I',fileURLToPath(new URL('./backtest.py',import.meta.url))],
  {input:csv,encoding:'utf8',timeout:4000,maxBuffer:65536,env:{PATH:process.env.PATH}})
 if(proc.status!==0)throw Object.assign(Error('Check historical data'),{code:'HISTORY_INVALID'})
 return JSON.parse(proc.stdout)
}
function excerpts(question,content){
 const terms=new Set(question.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu))
 return content.replace(/\s+/gu,' ').split(/(?<=[.!?؟])\s+/u)
  .map(s=>s.trim().slice(0,480)).filter(s=>s.length>=10)
  .map(s=>({s,score:[...new Set(s.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu))].filter(w=>terms.has(w)).length}))
  .filter(x=>x.score).sort((a,b)=>b.score-a.score).slice(0,2)
  .map(({s})=>({excerpt:s,interpretation:s,strength:'LOW',uncertainty:'Keyword match only. Check original context.'}))
}
function localStep(role,args,context){
 const [a,b]=args,q=context.question.slice(0,125)
 switch(role){
 case 'search':case 'fetch':return undefined
 case 'plan':return {primary:q,challenge:q+' contrary evidence independent study'}
 case 'extract':return excerpts(context.question,b.content)
 case 'pattern':return {pattern:a.evidence[0].excerpt.slice(0,480),ids:[a.evidence[0].id],confounder:'Extractive search only. No causal inference.'}
 case 'theory':return {statement:a.pattern.pattern,prediction:'An independent measurement reproduces the quoted observation.',falsifier:'A comparable measurement contradicts the observation.',ratio:null}
 case 'alternative':return {rival:null}
 case 'design':return {sameConditions:false,distinct:false,test:'Find a dated independent replication of '+a.primary.statement.slice(0,360),limitations:'No generative model or independent validation.'}
 case 'claims':return b.slice(0,3).map(e=>({text:e.excerpt.slice(0,480),confidence:'LOW',evidenceIds:[e.id],uncertainty:'Verbatim extract, pending review.'}))
 case 'reflect':return {lesson:'Unverified source extracts only.',gaps:a.findings.slice(0,2).map(f=>({question:'What evidence contradicts '+f.text.slice(0,300)+'?',importance:4,reason:'Look for disconfirming evidence',basedOnClaimIds:[f.claimId]})),hypotheses:[]}
 default:throw Error('Unrecognized local step')
 }
}
export function webAdapter(profile,env=process.env){
 if(!['free','economy','deep'].includes(profile))throw Error('Unknown research profile')
 const free=profile==='free'
 // Never inherit the paid API key, cloud identity or search credentials in Free.
 const developer=free&&env.TITAL_FREE_TIER_CONFIRMED==='yes'&&!!env.TITAL_FREE_GEMINI_KEY
 const model=free?'gemini-3.5-flash-lite':profile==='economy'?'gemini-3.1-flash-lite':'gemini-3.5-flash'
 const base=generalAdapter(free?{TITAL_SEARCH_TRANSPORT:'mcp',TITAL_PUBLIC_SEARCH:'1',
   TITAL_MODEL_BACKEND:'developer',GEMINI_API_KEY:developer?env.TITAL_FREE_GEMINI_KEY:undefined,TITAL_GEMINI_MODEL:model}:
   {...env,TITAL_MODEL_BACKEND:'vertex',TITAL_GEMINI_MODEL:model,TITAL_PUBLIC_SEARCH:'1',TITAL_SEARCH_TRANSPORT:'mcp'})
 const local=free&&!developer
 return {...base,profile,local,model:local?'local-extractive':model,
   localStep:local?localStep:profile==='economy'?(role,args,ctx)=>['plan','extract'].includes(role)?localStep(role,args,ctx):undefined:undefined,
   invoke(role,...args){
    if(local&&!['search','fetch'].includes(role))throw Error('No model in local mode')
    return base.invoke(role,...args)
   }}
}

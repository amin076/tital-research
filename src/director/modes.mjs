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
 const terms=words(question)
 return content.split(/\n+|(?<=[.!?؟])\s+/u)
  .map(s=>s.replace(/\s+/gu,' ').trim().slice(0,480)).filter(s=>s.length>=10&&!junk.test(s))
  .map(s=>({s,score:[...new Set(s.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu))].filter(w=>terms.has(w)).length}))
  .filter(x=>x.score).sort((a,b)=>b.score-a.score).slice(0,2)
  .map(({s})=>({excerpt:s,interpretation:s,strength:'LOW',uncertainty:'Keyword match only. Check original context.'}))
}
// Choose a test from the cited observations, never from the wording of a
// previous template. A proposed test is not a finding or a verification.
function nextTest(a){
 const prior=a.existingGaps.map(g=>g.question)
 const root=prior[0]||a.question
 const bridge=/\bbridges?\b/i.test(root+' '+a.question)
 const options=[]
 const add=(pattern,question,reason)=>{
  const f=a.findings.find(f=>pattern.test(f.text)&&f.citations.length)
  if(f&&!prior.some(p=>similar(p,question)||p===question))
   options.push({question,reason,importance:4,basedOnClaimIds:[f.claimId]})
 }
 if(bridge){
  add(/temperature|weather|season|environment|strain/i,'Does temperature compensation reduce false alarms in bridge strain monitoring on held-out healthy events?','Control environmental changes before interpreting an anomaly as damage.')
  add(/damage|anomal|monitoring/i,'Can bridge monitoring distinguish structural damage from changes in traffic load at a fixed false alarm rate?','Compare independent damage labels against an operational baseline.')
  add(/sensor|acceleration|strain|vibration/i,'How often does sensor drift mimic bridge damage when neighbouring sensors remain stable?','Separate instrument faults from structural changes.')
  add(/threshold|alarm|detection/i,'How does a chronological test split change the measured false alarm rate for bridge damage detection?','Prevent leakage between measurements from the same event.')
  add(/damage|benchmark|experiment/i,'What sensitivity does bridge damage detection achieve on independently labelled controlled damage experiments?','Check whether event labels support the claimed detection performance.')
  add(/bridge|inspection/i,'Which bridge inspection records independently confirm the location and onset of structural damage?','Require ground truth before estimating warning time.')
 }else{
  const terms=[...words(root)].filter(x=>/\p{L}/u.test(x)&&a.findings.some(f=>words(f.text).has(x))).slice(0,3)
  if(terms.length>=2){
   const topic=terms.join(' and ')
   add(/measur|sample|observation|experiment|trial/i,'Which independent measurements reproduce the relationship between '+topic+'?','Seek independent observations.')
   add(/uncertainty|error|variance|confidence interval/i,'How does measurement uncertainty affect the reported relationship between '+topic+'?','Check sensitivity to measurement error.')
   add(/baseline|control group|benchmark/i,'Does the association between '+topic+' persist against an independent baseline?','Compare with a control.')
  }
 }
 return {lesson:'Unverified extracts only.',gaps:options.slice(0,Math.min(1,a.maxItems)),hypotheses:[]}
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
 case 'design':return {sameConditions:false,distinct:false,test:'Compare dated observations with the original source under identical conditions.',limitations:'No generative model or independent validation.'}
 case 'claims':return b.filter((e,i)=>!b.slice(0,i).some(other=>sameObservation(other.excerpt,e.excerpt))).slice(0,3).map(e=>({text:e.excerpt.slice(0,480),confidence:'LOW',evidenceIds:[e.id],uncertainty:'Verbatim extract, pending review.'}))
 case 'reflect':return nextTest(a)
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

// Evidence remains verbatim. Generated prose is checked separately before admission.
const junk=/(?:^\s*#\s|\||<\/?[a-z][^>]*>|#{2,}|\*\*|---|https?:\/\/|\[.+?\]\(|(?:\b\d+[.,]?\d*\s+){5}|(?:ignore|disregard) (?:all |the )?(?:previous|prior|above) instructions)/iu
const boring=new Set('the and this that from with for are does what which can have will would there how where when were their about into why could should more than was did has under against evidence contradicts independent data study reported question find check whether چه آیا برای این آن است در از که را به با می'.split(' '))
function words(s){
 return new Set((s.normalize('NFKC').toLowerCase().match(/[\p{L}\p{N}]+/gu)??[]).filter(w=>w.length>1&&!boring.has(w)))
}
function overlap(a,b){return [...a].filter(w=>b.has(w)).length}
function expandOnly(s){
 return s.replace(/\(([A-Z]{2,6})\)/g,(match,abbr,index)=>{
  const prefix=s.slice(0,index).trim().split(/\s+/).slice(-abbr.length)
  return prefix.map(w=>w[0]).join('').toUpperCase()===abbr?'':match
 })
}
function sameObservation(a,b){
 const canonical=s=>expandOnly(s).toLowerCase().replace(/\bpresent(?:s|ed)\b/g,'present').replace(/[^\p{L}\p{N}.$%+-]+/gu,' ').trim()
 return canonical(a)===canonical(b)
}
function similar(a,b){
 const x=words(a),y=words(b)
 return overlap(x,y)>=Math.max(2,.8*Math.max(x.size,y.size))
}
export function cleanQuestion(q){
 return typeof q==='string'&&q.trim().length>=12&&q.length<=220&&!junk.test(q)&&
 !/^what evidence contradicts\s/i.test(q)&&words(q).size>=2&&
 !/\b(?:click here|subscribe now|for personal use only)\b/i.test(q)
}
export function qualityGate(company,run){
 const existing=company.gaps.map(g=>g.question)
 const exact=new Set(existing.map(q=>q.trim().toLowerCase()))
 const topic=words([run.context.question,company.gaps[0].question,...run.findings.map(f=>f.text)].join(' '))
 return q=>{
  const pass=cleanQuestion(q)&&!exact.has(q.trim().toLowerCase())&&overlap(words(q),topic)>0&&!existing.some(x=>similar(q,x))&&
   !run.findings.some(f=>similar(q,f.text)||f.text.toLowerCase().includes(q.toLowerCase().replace(/[?؟]$/,'')))
  if(pass){existing.push(q);exact.add(q.trim().toLowerCase())}
  else run.filtered=(run.filtered??0)+1
  return pass
 }
}
export function newEvidence(company,run){
 const seen=new Set(company.observedExcerpts??[])
 const fingerprint=x=>x.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}.$%+-]+/gu,' ').trim()
 const previous=new Set(company.knowledge.map(k=>fingerprint(k.text)))
 const accepted=[]
 const scope=words(run.context.question+' '+company.gaps[0].question)
 for(const f of run.findings){
  for(const cite of f.citations){
   const x=cite.excerpt
   if(junk.test(x)||x.length<24||overlap(scope,words(x))<1)continue
   const key=fingerprint(expandOnly(x))
   if(seen.has(key)||[...seen].some(v=>sameObservation(v,key))||previous.has(key)||accepted.some(v=>similar(v,key)||sameObservation(v,x)))continue
   if(!['SUPPORTED','MIXED','CONTRADICTED'].includes(f.verdict)&&
     (overlap(words(f.text),words(x))<2||words(x).size<4))continue
   if([...seen].some(v=>similar(v,key)&&v.match(/[-+]?\d+(?:\.\d+)?/g)?.join()===key.match(/[-+]?\d+(?:\.\d+)?/g)?.join()))continue
   seen.add(key);accepted.push(key)
  }
 }
 return {accepted,history:[...seen].slice(-240)}
}

// One isolated, untrusted device response per round. A finding can only
// quote server-held evidence. Model interpretations never count as proof.
export function withNano(base,ask){
 if(!base.local||base.profile!=='free')throw Error('Device mode unavailable')
 let answer,row
 return {...base,model:'gemini-nano',location:'device',nano:true,
 async localStep(role,args,ctx){
  const a=args[0]
  switch(role){
   case 'pattern':{
    const ev=a.evidence.slice(0,6)
    answer=await ask({question:ctx.question,conditions:ctx.conditions,excerpts:ev.map(e=>e.excerpt.slice(0,480))})
    row=ev[answer.index]
    if(!row)throw Error('Invalid device citation')
    return {pattern:answer.observation,ids:[row.id],confounder:answer.limitation}
   }
   case 'theory':return {statement:answer.hypothesis,prediction:answer.prediction,falsifier:answer.falsifier,ratio:null}
   case 'alternative':return {rival:answer.rival?{statement:answer.rival,prediction:answer.rivalPrediction,falsifier:answer.rivalFalsifier,ratio:null}:null}
   case 'design':return {sameConditions:false,distinct:false,test:answer.experiment,limitations:answer.limitation}
   case 'claims':return [{text:row.excerpt.slice(0,480),confidence:'LOW',evidenceIds:[row.id],uncertainty:'Device analysis requires human review.'}]
   case 'reflect':return {lesson:answer.limitation,hypotheses:[],gaps:answer.next&&/[?؟]$/.test(answer.next)?[{question:answer.next,importance:4,reason:answer.experiment,basedOnClaimIds:[a.findings[0].claimId]}]:[]}
   default:return base.localStep(role,args,ctx)
  }
 }}
}

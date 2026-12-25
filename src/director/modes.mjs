import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {generalAdapter} from './general.mjs'
import {selectExcerpts} from './retrieval.mjs'
import {documentQuotes} from './document.mjs'
export function backtest(csv){
 const proc=spawnSync('python3',['-I',fileURLToPath(new URL('./backtest.py',import.meta.url))],
  {input:csv,encoding:'utf8',timeout:4000,maxBuffer:65536,env:{PATH:process.env.PATH}})
 if(proc.status!==0)throw Object.assign(Error('Check historical data'),{code:'HISTORY_INVALID'})
 return JSON.parse(proc.stdout)
}
export function localQuotes(question,content,{localRepetition=false,peerExcerpts=[]}={}){
 return selectExcerpts(content,question,{accept:s=>!junk.test(s),localRepetition,peerExcerpts})
  .map(({text,partialSentence})=>({excerpt:text,interpretation:text,strength:'LOW',
   uncertainty:partialSentence?'Partial source sentence; lexical relevance only. Check omitted context.':'Lexical and source-context selection only. Check the full source.'}))
}
import {execFile} from 'node:child_process'
// The neural model proposes concepts, never measurements or verdicts.
async function concepts(findings){
 const prompts=findings.map(f=>'What are the key words in the following text? '+f.text.slice(0,440))
 const raw=await new Promise((resolve,reject)=>{
  const p=execFile('python3',['-I',fileURLToPath(new URL('./backtest.py',import.meta.url)),'--generate'],
   {timeout:35000,maxBuffer:32000,env:{PATH:process.env.PATH,OPENBLAS_NUM_THREADS:'1'}},
   (err,out)=>err?reject(Error('Server generator failed')):resolve(out))
  p.stdin.on('error',()=>{});p.stdin.end(JSON.stringify(prompts))
 })
 return JSON.parse(raw).map((s,i)=>[...words(s)].filter(w=>words(findings[i].text).has(w)&&/\p{L}/u.test(w)&&w.length>=3).slice(0,6))
}
export function candidateTests(a,keys=[]){
 const hypotheses=[],used=new Set()
 const history=a.existingGaps.map(g=>g.question)
 const root=a.root||history[0]||a.question
 const topic=words(root)
 const rows=a.findings.filter(f=>f.citations.length&&overlap(words(f.text),topic)&&!junk.test(f.text))
 const data=a.experiment
 if(data&&a.initial)rows.sort((x,y)=>(keys[a.findings.indexOf(y)]??[]).filter(t=>topic.has(t)).length-(keys[a.findings.indexOf(x)]??[]).filter(t=>topic.has(t)).length)
 function propose(f,subject,metric,contrast,expected,disproof){
  if(!f||hypotheses.length>=Math.min(5,a.maxItems))return
  const question=subject+' — '+metric+' vs '+contrast+'?'
  if(!cleanQuestion(question)||history.some(q=>similar(question,q))||used.has(subject))return
  history.push(question);used.add(subject)
  hypotheses.push({statement:subject+' — '+expected,prediction:expected,falsifier:disproof,question,basedOnClaimIds:[f.claimId]})
 }
 const anchor=[...topic].filter(x=>/^[\p{L}][\p{L}0-9]{2,}$/u.test(x)&&!['how','detect','before','using','test','explain','compare','evaluate','predict','forecast','estimate','determine','assess','primary','sources','replicate','original','conclusion','about'].includes(x)).slice(0,2).join(' ')
 if(data&&a.initial&&rows.length){
  if(data.kind==='benchmark'){
   const groups=new Set()
   for(const r of data.results){
    const k=r.name
    if(groups.has(k))continue
    groups.add(k)
    const subject=anchor+' · '+r.name.replaceAll('_',' ')
    const direction=r.aucLoss>0?'lower':'higher'
    propose(rows[groups.size%rows.length],subject,'replication of '+direction+' AUC','baseline under identical sampling',
      'On independent observations, '+r.name+' has '+direction+' AUC than the baseline.',
      'A tie or the opposite direction under the same protocol rejects this prediction.')
   }
  }else if(data.kind==='prices'){
   for(const [i,strategy] of ['trend continuation','return reversal','unchanged price'].entries()){
    const rivals=['flat benchmark','momentum','moving forecasts'][i]
    propose(rows[i%rows.length],anchor+' '+strategy,['momentum error','contrarian forecast accuracy','random walk baseline'][i],rivals,
     strategy+' has lower mean absolute error than both alternatives at 10 and 20 sessions on new data.',
     'An equal or higher error than either alternative on either horizon rejects the joint claim.')
   }
  }
 }
 if(!data){
  // An admissible variable must occur verbatim. Never join unrelated tokens.
  const measure=/\b(?:temperature|strain|acceleration|sensor drift|traffic load|vibration|humidity|voltage|current|pressure|resistance|frequency|return|volatility|iron ore price|copper price|exchange rate|error rate|false alarm rate|amplitude|displacement|duration|concentration|dose|speed|rainfall|income|revenue|demand|supply|production|inventory|inflation|interest rate|density|mass|velocity|energy|wavelength|conductivity|load|noise|precision|recall|sensitivity|specificity)s?\b/gi
  for(const f of rows){
   const generated=keys[a.findings.indexOf(f)]??[]
   const measures=[...new Set((f.text.match(measure)??[]).map(m=>m.toLowerCase()))]
   measures.sort((a,b)=>Number(generated.includes(b))-Number(generated.includes(a)))
   for(const term of measures){
    if(!anchor||a.question.includes(' · '+term+' — '))continue
    propose(f,anchor+' · '+term,'incremental predictive value','matched controls without '+term,
     'Including '+term+' reduces held-out error relative to otherwise identical controls.',
     'Removing '+term+' leaves error unchanged or improves it on the same independent observations.')
   }
  }
 }
 return {lesson:'Proposals require independent testing. Source links identify motivation, not verification.',hypotheses,gaps:[]}
}
function nextTest(a){return candidateTests(a)}
export function valueScore(g,c){
 const refs=g.basedOnClaimIds??[]
 const parent=c.tokenLedger?.[g.parentRunId]
 const uncertainty=parent?.verdict==='INSUFFICIENT'?2:0
 const novelty=words(g.question)
 const tested=new Set(c.gaps.filter(x=>x.runIds.length).flatMap(x=>[...words(x.question)]))
 return Math.round((g.importance+(g.hypothesisId?2:0)+uncertainty+Math.min(2,refs.length)+
  4*(novelty.size-overlap(novelty,tested))/Math.max(1,novelty.size))*100)/100
}
function localStep(role,args,context){
 const [a,b]=args,q=context.question.slice(0,125)
 switch(role){
 case 'search':case 'fetch':return undefined
 case 'plan':return {primary:q,challenge:q+' contrary evidence independent study'}
 case 'extract':return localQuotes(context.question,b.content)
 case 'pattern':return {pattern:a.evidence[0].excerpt.slice(0,480),ids:[a.evidence[0].id],confounder:'Extractive search only. No causal inference.'}
 case 'theory':return {statement:a.pattern.pattern,prediction:'An independent measurement reproduces the quoted observation.',falsifier:'A comparable measurement contradicts the observation.',ratio:null}
 case 'alternative':return {rival:{statement:'The observed association does not generalize beyond the original sample.',prediction:'Independent held-out observations do not improve on the matched baseline.',falsifier:'Reproducible improvement under the same conditions rejects the null.',ratio:null}}
 case 'design':return {sameConditions:true,distinct:false,test:'Compare both predictions on the same held-out observations.',limitations:'Independent validation required. See numerical comparison when supplied.'}
 case 'claims':{
  // Keep the bounded extractor's distinct observations and qualifications.
  // Whitespace-equivalent quotations share a claim, but every source citation
  // remains attached. Case and punctuation can distinguish units and values.
  const claims=new Map()
  for(const e of b){
   const key=e.excerpt.normalize('NFC').replace(/\s+/gu,' ').trim()
   const existing=claims.get(key)
   if(existing){if(!existing.evidenceIds.includes(e.id))existing.evidenceIds.push(e.id)}
   else claims.set(key,{text:e.excerpt.slice(0,480),confidence:'LOW',evidenceIds:[e.id],uncertainty:'Verbatim extract, pending review.'})
  }
  return [...claims.values()].slice(0,8)
 }
 case 'reflect':return nextTest(a)
 default:throw Error('Unrecognized local step')
 }
}
export function webAdapter(profile,env=process.env){
 if(!['free','economy','deep'].includes(profile))throw Error('Unknown research profile')
 // The original pilot remains free-only. In the opt-in web configuration only
 // the two explicitly selected paid profiles retain access to Vertex.
 if(env.TITAL_PILOT_PROFILE){
   const mixed=env.TITAL_PILOT_PROFILE==='document-v2-vertex'
   if(!mixed&&(env.TITAL_PILOT_PROFILE!=='document-v2'||profile!=='free'))
     throw Error('Pilot requires the free document-v2 profile')
   if(profile==='free')env={TITAL_LOCAL_EVIDENCE:'document-v2'}
 }
 const free=profile==='free'
 // Never inherit the paid API key, cloud identity or search credentials in Free.
 const developer=free&&env.TITAL_FREE_TIER_CONFIRMED==='yes'&&!!env.TITAL_FREE_GEMINI_KEY
 const model=free?'gemini-3.5-flash-lite':profile==='economy'?'gemini-3.1-flash-lite':'gemini-3.5-flash'
 const base=generalAdapter(free?{TITAL_SEARCH_TRANSPORT:'mcp',TITAL_PUBLIC_SEARCH:'1',
   TITAL_MODEL_BACKEND:'developer',GEMINI_API_KEY:developer?env.TITAL_FREE_GEMINI_KEY:undefined,TITAL_GEMINI_MODEL:model}:
   {...env,TITAL_MODEL_BACKEND:'vertex',TITAL_GEMINI_MODEL:model,TITAL_PUBLIC_SEARCH:'1',TITAL_SEARCH_TRANSPORT:'mcp'})
 const local=free&&!developer
 const neural=local&&env.TITAL_LOCAL_GENERATOR==='flan-t5-small'
 const policy=env.TITAL_LOCAL_EVIDENCE
 const repetition={'context-v1':'contextual','coverage-v1':'coverage','balanced-v1':'balanced',
   'document-v1':'balanced','document-v2':'linked'}
 const contextual=Object.hasOwn(repetition,policy)
 if(env.TITAL_LOCAL_EVIDENCE&&(!contextual||!local||neural))throw Error('Context policy requires the extractive local profile')
 return {...base,profile,local,neural,...(contextual?{evidencePolicy:policy}:{}),model:neural?'flan-t5-small':local?'local-extractive':model,location:neural?'server-cpu':base.location,
   localStep:contextual?(role,args,ctx)=>{
    if(policy==='document-v1'||policy==='document-v2'){
      if(role==='extract'&&ctx.reading)return documentQuotes(args[1].content,ctx.reading)
      if(role==='pattern'||role==='claims'){
        const evidence=role==='pattern'?args[0].evidence:args[1]
        const linked=new Set(),claims=[]
        for(const reading of ctx.readings??[]){
          if(reading.status!=='BOUND')continue
          const rows=evidence.filter(e=>e.snapshotId===reading.snapshotId)
          if(!rows.length)continue
          if(rows.length!==reading.spans.length)throw Error('Incomplete reading')
          linked.add(reading.snapshotId)
          claims.push({text:reading.interpretation,evidenceIds:rows.map(e=>e.id),confidence:'LOW',
            uncertainty:'Linked source reading. Verify the subject, units, conditions and exclusions before review.'})
        }
        if(claims.length&&role==='pattern')return {pattern:claims[0].text,ids:claims[0].evidenceIds,
          confounder:'Reported measurements may have different measurement conditions. No causal inference.'}
        if(claims.length)return [...claims,...localStep('claims',[args[0],evidence.filter(e=>!linked.has(e.snapshotId))],ctx)].slice(0,8)
      }
    }
    if(role!=='extract')return localStep(role,args,ctx)
    return localQuotes(ctx.question,args[1].content,{localRepetition:repetition[policy],peerExcerpts:ctx.peerExcerpts??[]})
   }:neural?async(role,args,ctx)=>{
    if(role!=='reflect')return localStep(role,args,ctx)
    const keys=await concepts(args[0].findings)
    ctx.generatedTerms=keys
    return candidateTests(args[0],keys)
   }:local?localStep:profile==='economy'?(role,args,ctx)=>['plan','extract'].includes(role)?localStep(role,args,ctx):undefined:undefined,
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
function similar(a,b){
 const x=words(a),y=words(b)
 if(a.includes(' — ')&&b.includes(' — ')&&a.split(' — ')[0]!==b.split(' — ')[0])return false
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
 // Novelty controls continuation, so a lexical resemblance must not suppress
 // changed units, negation, conditions, operators or scientific identifiers.
 // Legacy fingerprints erased these distinctions and cannot be authoritative.
 const fingerprint=x=>x.normalize('NFC').replace(/\s+/gu,' ').trim()
 const seen=new Set(company.observedExcerptVersion===2?(company.observedExcerpts??[]).map(fingerprint):[])
 const previous=new Set(company.knowledge.map(k=>fingerprint(k.text)))
 const accepted=[]
 const scope=words(run.context.question+' '+company.gaps[0].question)
 for(const f of run.findings){
  // Count a verified binding as a single observation. A reused header
  // cannot create novelty by itself. Approval remains a separate step.
  const bound=run.documentReadings?.find(r=>r.status==='BOUND'&&r.interpretation===f.text&&
    f.citations.every(c=>c.sha256===r.sourceSHA256))
  if(bound){
    const key='DOCUMENT_V1:'+fingerprint(f.text)
    if(!seen.has(key)&&!previous.has(fingerprint(f.text))){seen.add(key);accepted.push(key)}
    continue
  }
  for(const cite of f.citations){
   const x=cite.excerpt
   if(junk.test(x)||x.length<24||overlap(scope,words(x))<1)continue
   const key=fingerprint(x)
   if(seen.has(key)||previous.has(key))continue
   if(!['SUPPORTED','MIXED','CONTRADICTED'].includes(f.verdict)&&
     (overlap(words(f.text),words(x))<2||words(x).size<4))continue
   seen.add(key);accepted.push(key)
  }
 }
 return {accepted,history:[...seen].slice(-240),historyVersion:2}
}

// One isolated, untrusted device response per round. A finding can only
// quote server-held evidence. Model interpretations never count as proof.
export function withNano(base,ask){
 if(base.neural||!base.local||base.profile!=='free'||base.evidencePolicy==='document-v2')throw Error('Device mode unavailable')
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

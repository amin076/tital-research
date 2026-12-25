import {qualityGate,newEvidence,localQuotes} from './modes.mjs'
import {validated,validatedLocal} from './contracts.mjs';
import {observe,diagnose,notify,classify,finding} from './diagnostics.mjs';
import {recall,investigate,checkRatio} from './topics.mjs';
import {metered} from './general.mjs';
import {coverage} from './coverage.mjs';
import * as core from '../core.mjs';
import {isIP} from 'node:net';
import {DAY,id,iso,norm,textField,event,validateState,selectTask,priority,chooseStrategy,addGap} from './model.mjs';
import {passages,selectPassages} from './retrieval.mjs';
import {readDocument,documentPassage,verifyReading,compareDocumentReadings} from './document.mjs';
import {observeRunSources,rememberRun,reviewMemory,memoryStatus} from './memory.mjs';
import {sourceIndependence} from './provenance.mjs';
import {prepareAutonomy,synchronizeCorrections,recordOutcome,supervisorStatus} from './supervisor.mjs';
import {protocolStatus} from './protocol.mjs';
export {passages} from './retrieval.mjs';
const POLICY_ACTOR='director-policy-v1 (automated; not human)';
const supported='SUPPORTED';
const verdicts=new Set(['SUPPORTED','CONTRADICTED','MIXED','INSUFFICIENT']);
class PersistenceError extends Error { constructor(cause){super('Durable checkpoint failed; worker stopped',{cause});} }
class BudgetError extends Error { constructor(scope){super(`Call budget exhausted: ${scope}`);this.scope=scope;} }
const day=now=>iso(now).slice(0,10);
const nextDay=now=>Date.parse(`${day(now)}T00:00:00Z`)+DAY;
const strategies={
  primary:'Prioritize primary filings, audited statements and official regulators; seek independent corroboration and opposing evidence.',
  challenge:'Actively find disconfirming evidence, alternative explanations and mismatched definitions; seek primary materials.',
  comparative:'Compare reporting periods, peers, industry metrics and credible independent sources; seek opposing evidence.'
};
function contextFor(s,company,gap) {
  const subject=s.domain==="GENERAL"?company.name:`${company.name} (${company.market}:${company.ticker})`;
  const h=company.hypotheses.find(h=>h.id===gap.hypothesisId);
  return {subject,hypothesis:h,objective:`Investigate this specific knowledge gap: ${gap.question}`+(h?` Hypothesis to challenge: ${h.statement}. Prediction: ${h.prediction}. Falsifier: ${h.falsifier}.`:'')};
}
function autoGate(s,field,predicate,reason) {
  for(const row of s[field]){
    const accept=predicate(row);
    core.review(s,row.id,accept?'APPROVE':'REJECT',POLICY_ACTOR,accept?reason:'Not admitted by bounded director policy');
  }
  core.continueGate(s);
}
function validateVerdict(v,ev) {
  if(!v||!verdicts.has(v.verdict)||typeof v.reason!=='string'||!v.reason.trim())throw new Error('Invalid hypothesis assessment');
  for(const k of ['supportIds','oppositionIds'])if(!Array.isArray(v[k])||!v[k].every(x=>ev.some(e=>e.id===x)))throw new Error('Hypothesis assessment invented evidence');
  if(v.supportIds.some(x=>v.oppositionIds.includes(x)))throw new Error('Hypothesis assessment overlaps evidence');
  if(v.verdict==='SUPPORTED'&&(!v.supportIds.length||v.oppositionIds.length))throw new Error('Unsupported hypothesis assessment');
  if(v.verdict==='CONTRADICTED'&&!v.oppositionIds.length)throw new Error('No counterevidence for hypothesis');
  if(v.verdict==='MIXED'&&(!v.supportIds.length||!v.oppositionIds.length))throw new Error('Mixed hypothesis requires both directions');
  return {verdict:v.verdict,reason:v.reason,supportIds:[...new Set(v.supportIds)],oppositionIds:[...new Set(v.oppositionIds)]};
}
function summarize(s) {
  const audit=core.audit(s); if(!audit.passed)throw new Error('Failed structural provenance audit');
  const findings=s.claims.map(c=>{
    const ev=s.evidence.filter(e=>e.status==='APPROVED'&&e.researchQuestionId===c.researchQuestionId);
    const v=validateVerdict(c.verification,ev);
    if(!c.evidenceIds.length||!c.evidenceIds.every(k=>ev.some(e=>e.id===k)))throw new Error('Invalid candidate evidence');
    if(v.verdict===supported&&!c.evidenceIds.every(k=>v.supportIds.includes(k)))throw new Error('Candidate not supported');
    const citations=[...new Set([...c.evidenceIds,...v.supportIds,...v.oppositionIds])].map(k=>{
      const e=ev.find(x=>x.id===k), d=s.snapshots.find(x=>x.id===e.snapshotId);
      return {evidenceId:k,url:d.url,sha256:d.sha256,publishDate:d.publishDate,excerpt:e.excerpt,
        ...(d.sourceRef?{sourceRef:d.sourceRef}:{}),
        role:v.oppositionIds.includes(k)?'OPPOSITION':v.supportIds.includes(k)?'SUPPORT':'PROPOSED'};
    });
    return {claimId:c.id,text:c.text,confidence:c.confidence,uncertainty:c.uncertainty,verdict:v.verdict,reason:v.reason,
      citations,humanStatus:'PENDING'};
  });
  return {findings,audit};
}
function sourceHost(url){return new URL(url).hostname.toLowerCase().replace(/^www\./,'');}
function eligibleSource(row){
  const u=new URL(row.url);const host=u.hostname.toLowerCase();
  // Published HTTPS hostnames only; no local hosts, numeric addresses or custom ports.
  return !u.port&&!isIP(host)&&host.includes('.')&&!host.endsWith('.')&&!/\.(local|internal|localhost|test|invalid)$/.test(host)&&!host.includes(':');
}
function hostStats(company,host){
  if(!Object.hasOwn(company.sources,host))Object.defineProperty(company.sources,host,{value:{snapshots:0,skipped:0},enumerable:true,writable:true,configurable:true});
  return company.sources[host];
}
function refresh(entry) {
    if(entry.memoryReviewRequired){entry.status='NEEDS_REVIEW';return;}
    const active=entry.observations.filter(x=>x.humanStatus!=='REJECTED');
    if(!active.length){entry.status='REJECTED';return;}
    const seen=new Set(active.map(x=>x.verdict));
    entry.status=seen.has('MIXED')||(seen.has('SUPPORTED')&&seen.has('CONTRADICTED'))?'CONTESTED':seen.has('CONTRADICTED')?'CHALLENGED':seen.has('SUPPORTED')?'PROVISIONAL':'INSUFFICIENT';
}
// Preserve financial punctuation, currencies, units and signs.
export const claimKey=text=>text.normalize('NFC').trim().replace(/\s+/gu,' ');
function learn(company,run) {
  let novelDocuments=0,novelClaims=0;
  for(const doc of run.research.snapshots){
    if(!company.documentHashes.includes(doc.sha256)){company.documentHashes.push(doc.sha256);novelDocuments++;}
    const host=sourceHost(doc.url);const st=hostStats(company,host);st.snapshots++;
  }
  for(const e of run.research.events.filter(x=>x.action==='SOURCE_SKIPPED')){
    const src=run.research.sources.find(x=>x.id===e.detail.sourceId);if(!src)continue;
    const host=sourceHost(src.url);const st=hostStats(company,host);st.skipped++;
  }
  for(const finding of run.findings){
    const key=claimKey(finding.text); if(!key)continue;
    let entry=company.knowledge.find(k=>claimKey(k.text)===key);
    if(!entry){entry={key,text:finding.text,observations:[],status:'PROVISIONAL'};company.knowledge.push(entry);novelClaims++;}
    entry.observations.push({runId:run.id,claimId:finding.claimId,verdict:finding.verdict,asOf:run.research.asOf});
    refresh(entry);
  }
  const stat=company.strategies[run.strategy];stat.novelDocuments+=novelDocuments;stat.novelClaims+=novelClaims;
  return {novelDocuments,novelClaims};
}
function aggregateHypothesis(h){
  const seen=new Set(h.assessments.slice(h.reassessFrom??0).map(a=>a.verdict));
  return seen.has('MIXED')||(seen.has('SUPPORTED')&&seen.has('CONTRADICTED'))?'MIXED':seen.has('CONTRADICTED')?'CHALLENGED':seen.has('SUPPORTED')?'PROVISIONALLY_SUPPORTED':'INSUFFICIENT';
}
function reflect(state,company,gap,run,payload,now) {
  if(!payload||!Array.isArray(payload.gaps)||!Array.isArray(payload.hypotheses))throw new Error('Invalid reflection structure');
  const known=new Set(run.findings.map(f=>f.claimId));
  const refs=(xs,required=false)=>{
    if(!Array.isArray(xs)||xs.length>12||(required&&!xs.length)||!xs.every(x=>known.has(x)))throw new Error('Reflection referenced unknown claim');
    return [...new Set(xs)];
  };
  // Validate entire model output before applying it. Model cannot create companies,
  // set costs, mark knowledge true, or modify application code.
  const limit=state.policy.maxReflectionItems;
  if(payload.gaps.length>limit||payload.hypotheses.length>limit)throw new Error('Reflection exceeds item budget');
  const proposedGaps=payload.gaps.map(g=>{
    const question=textField(g.question,'question');if(!norm(question))throw new Error('Empty normalized question');
    const importance=g.importance;if(!Number.isInteger(importance)||importance<1||importance>5)throw new Error('Invalid reflection importance');
    return {question,reason:textField(g.reason,'reason'),importance,basedOnClaimIds:refs(g.basedOnClaimIds),origin:'REFLECTION',parentRunId:run.id};
  });
  const proposedHypotheses=payload.hypotheses.map(h=>{
    const statement=textField(h.statement,'hypothesis'),question=textField(h.question,'test question');
    if(!norm(statement)||!norm(question))throw new Error('Empty normalized hypothesis');
    return {statement,question,prediction:textField(h.prediction,'prediction'),falsifier:textField(h.falsifier,'falsifier'),basedOnClaimIds:refs(h.basedOnClaimIds,true)};
  });
  let gaps=0,hypotheses=0;
  // Hypothesis test gaps are reserved first, so every admitted hypothesis has a task.
  for(const h of proposedHypotheses){
    if(company.hypotheses.length>=state.policy.maxHypothesesPerCompany)break;
    const key=claimKey(h.statement);if(company.hypotheses.some(x=>claimKey(x.statement)===key))continue;
    const hypothesis={id:id('HYP'),key,...h,originRunId:run.id,status:'UNTESTED',assessments:[],createdAt:iso(now)};
    const test=addGap(state,company,{question:h.question,reason:`Test falsifiable hypothesis: ${h.statement}`.slice(0,500),importance:5,origin:'HYPOTHESIS',parentRunId:run.id,basedOnClaimIds:h.basedOnClaimIds,hypothesisId:hypothesis.id,dueAt:now+state.policy.minGapDays*DAY},now);
    if(!test)continue;hypothesis.gapId=test.id;company.hypotheses.push(hypothesis);hypotheses++;gaps++;
  }
  for(const g of proposedGaps)if(addGap(state,company,{...g,dueAt:now+state.policy.minGapDays*DAY},now))gaps++;
  return {gaps,hypotheses};
}
function reflectionInput(company,gap,run,limit) {
  return {company:{name:company.name,ticker:company.ticker,market:company.market},question:gap.question,asOf:run.research.asOf,maxItems:limit,
    findings:run.findings.map(f=>({claimId:f.claimId,text:f.text,verdict:f.verdict,reason:f.reason,uncertainty:f.uncertainty,citations:f.citations.map(c=>({url:c.url,excerpt:c.excerpt.slice(0,1000),role:c.role,publishDate:c.publishDate}))})),
    existingGaps:company.gaps.slice(-40).map(g=>({question:g.question,status:g.status})),existingHypotheses:company.hypotheses.slice(-20).map(h=>({statement:h.statement,status:h.status})),
    priorKnowledge:company.knowledge.filter(k=>!k.memoryReviewRequired&&k.status!=='REJECTED').slice(-20).map(k=>({text:k.text,status:k.status}))};
}
async function execute(s,company,gap,run,adapter,save,clock) {
  run.diagnosticVersion=1;
  run.profile=adapter.profile
  if(company.historyTest)run.historyTest=company.historyTest
  const digests=new Set()
  const linked=adapter.evidencePolicy==='document-v2';
  const documents=linked||adapter.evidencePolicy==='document-v1';
  const scoped=documents||['context-v1','coverage-v1','balanced-v1'].includes(adapter.evidencePolicy);
  if(documents&&adapter.nano)throw Error('Document policy requires the local non-neural profile');
  if(scoped&&(!adapter.local||adapter.profile!=='free'||adapter.neural||s.domain!=='GENERAL'))
    throw Error('Context policy requires local extraction');
  const panels=new Map();
  // Layout and separators are meaningful in a structured table.
  const fingerprint=content=>documents?'DOCUMENT:'+core.hash(content):'EXACT_NFC_WS_V1:'+core.hash(content.normalize('NFC').replace(/\s+/gu,' ').trim());
  if(scoped)run.evidencePolicy=adapter.evidencePolicy;
  const duplicate=()=>{run.duplicates=(run.duplicates??0)+1}
  run.revision=process.env.K_REVISION??null;
  const {subject,objective,hypothesis}=contextFor(s,company,gap);
  const research=run.research=core.createResearch({subject,objective,asOf:day(clock()),mode:s.mode});
  const general=s.domain==='GENERAL';
  const context=general?{topic:subject,conditions:company.conditions,question:gap.question,memory:recall(company,gap.question)}:null;
  if(general){run.context=context;run.model=adapter.model??'fixture';run.location=adapter.location??null;}
  const call=async(method,...args)=>{
    run.activeStage=method;
    if(adapter.profile&&method==='extract'){
      // This identity is transient within one run. Scientific units, symbols
      // and identifiers are case-sensitive; stored exact snapshot hashes keep
      // their separate provenance/novelty meaning and are never a skip list.
      const hash=fingerprint(args[1].content)
      if(digests.has(hash)){duplicate();return []}
      digests.add(hash)
    }
    if(!general&&typeof adapter[method]!=='function')throw new Error(`Adapter missing ${method}`);
    const dayKey=day(clock());const usage=s.usage[dayKey]??={calls:0,byMethod:{}};
    if(usage.calls>=s.policy.dailyCalls)throw new BudgetError('daily');
    if(run.calls>=s.policy.callsPerTask)throw new BudgetError('task');
    if(general){
      const panel=method==='extract'&&scoped?panels.get(args[1].id):null;
      if(method==='extract'&&scoped&&!panel)throw Error('Missing verified local panel');
      const payload=method==='extract'?[args[0],{...args[1],content:panel?.text??passages(args[1].content,gap.question)}]:args;
      const localContext=panel?{...context,peerExcerpts:panel.peers,...(panel.reading?{reading:panel.reading}:{})}:
        documents&&['pattern','claims'].includes(method)?{...context,readings:run.documentReadings}:context;
      const local=await adapter.localStep?.(method,payload,localContext)
      if(method==='pattern'&&adapter.nano)run.deviceCalls=1
      if(local!==undefined)return adapter.local?validatedLocal(method,local):validated(method,local)
      return metered(s,run,usage,adapter,save,method,payload,context,BudgetError);
    }
    // Reserve the call durably before invoking any provider. Failed calls count.
    usage.calls++;usage.byMethod[method]=(usage.byMethod[method]??0)+1;run.calls++;
    await save(s);return adapter[method](...args);
  };
  const enrich=ev=>ev.map(e=>{const d=research.snapshots.find(d=>d.id===e.snapshotId);return {...e,sourceUrl:d?.url,sourceDate:d?.publishDate,sourceHash:d?.sha256};});
  const governed=Object.fromEntries(['search','fetch','extract','claims'].map(k=>[k,(...args)=>call(k,...args)]));
  governed.verify=async(claim,ev)=>{
    const evidence=enrich(ev);
    const lineage=general?sourceIndependence(company,evidence):null;
    if(adapter.local||(adapter.profile&&new Set(evidence.map(e=>sourceHost(e.sourceUrl))).size<2&&!lineage?.sufficientIndependentEvidence)){
      return {verdict:'INSUFFICIENT',supportIds:[],oppositionIds:[],reason:adapter.nano?'Unverified device analysis. Check the source manually.':adapter.local?'Extractive mode requires human verification.':'No independent second host. Seek another source before review.'}
    }
    if(general){
      (run.lineageChecks??=[]).push({claim:claim.text,...lineage});
      if(lineage.status==='DEPENDENT'||lineage.status==='NEEDS_REVIEW'||s.scientificControls?.requireReviewedLineage&&!lineage.sufficientIndependentEvidence)
        return {verdict:'INSUFFICIENT',supportIds:[],oppositionIds:[],reason:'Source lineage unresolved: '+lineage.reason};
    }
    const v=await call('verify',claim,evidence);
    if(!general)return v;
    validateVerdict(v,ev);
    if(adapter.profile&&v.verdict==='INSUFFICIENT')return v;
    const audit=await call('audit',{claim,evidence,verdict:v});
    const cited=[...v.supportIds,...v.oppositionIds];
    const relevant=Array.isArray(audit.relevantIds)&&cited.every(k=>audit.relevantIds.includes(k));
    const sources=evidence.filter(e=>cited.includes(e.id));
    const citedLineage=sourceIndependence(company,sources);
    const diverse=coverage([{claimId:claim.id,verdict:'SUPPORTED',citations:sources.map(e=>({role:'SUPPORT',url:e.sourceUrl,sha256:e.sourceHash,excerpt:e.excerpt}))}]).status==='PROVISIONAL';
    const pass=!(run.comparison?.state==='NEEDS_REVIEW'&&claim.id)&&relevant&&audit.consistent===true&&audit.independent===true&&(
      citedLineage.sufficientIndependentEvidence||
      (!s.scientificControls?.requireReviewedLineage&&citedLineage.status==='UNKNOWN'&&diverse));
    (run.audits??=[]).push({claim:claim.text,verdict:v,audit,citedLineage,pass});
    if(!pass)return {verdict:'INSUFFICIENT',supportIds:[],oppositionIds:[],reason:'Citation, consistency or independence check unresolved: '+textField(audit.reason,'reason')};
    return v;
  };
  // The director already owns the targeted question. It is not replaced by a
  // generic planner; the next research question is chosen from persistent gaps.
  await core.plan(research,{plan:async()=>[{question:gap.question,purpose:gap.reason,priority:'HIGH'}]});
  autoGate(research,'questions',()=>true,'Director-selected persistent knowledge gap');await save(s);
  if(general){
    await core.search(research,{search:async q=>{
      const plan=await call('plan',{strategy:run.strategy,hypothesis:hypothesis?.statement,falsifier:hypothesis?.falsifier});
      run.queries={primary:textField(plan.primary,'primary query',180),challenge:textField(plan.challenge,'challenge query',180)};
      if(norm(plan.primary)===norm(plan.challenge))throw Error('Duplicate challenge query');
      const target=[subject,company.conditions,q.question,hypothesis?.statement,hypothesis?.falsifier].filter(Boolean).join(' ');
      const a=await call('search',{keywords:run.queries.primary,question:target+' Seek original research and reproducible measurements. Approach: '+run.strategy});
      const b=await call('search',{keywords:run.queries.challenge,question:target+' Seek counterexamples, null results, retractions and failed replications.'});
      const rows=Array.from({length:4},(_,i)=>[a[i],b[i]]).flat().filter(Boolean)
      if(!adapter.profile)return rows
      const urls=new Set()
      const fresh=rows.filter(row=>{
        const u=new URL(row.url)
        u.hash=''
        for(const k of [...u.searchParams.keys()])if(/^(utm_|fbclid$|gclid$)/i.test(k))u.searchParams.delete(k)
        u.searchParams.sort()
        if(urls.has(u.href)){duplicate();return false}
        urls.add(u.href);return true
      })
      const seen=new Set(company.recentUrls??[])
      return fresh.sort((a,b)=>Number(seen.has(a.url))-Number(seen.has(b.url)))
    }});
  }else await core.search(research,{search:(q,rs)=>governed.search({...q,question:`${q.question} ${strategies[run.strategy]}${hypothesis?` Hypothesis: ${hypothesis.statement} Falsifier: ${hypothesis.falsifier}`:''}`},rs)});
  const picked=new Set();const hosts=new Set();
  // Prefer source diversity; hostnames are a heuristic, not publisher independence.
  for(const row of research.sources.filter(eligibleSource)){const host=sourceHost(row.url);if(!hosts.has(host)&&picked.size<s.policy.maxSources){picked.add(row.id);hosts.add(host);}}
  for(const row of research.sources.filter(eligibleSource))if(picked.size<s.policy.maxSources)picked.add(row.id);
  autoGate(research,'sources',r=>picked.has(r.id),'Eligible HTTPS discovery record; bounded source selection, not endorsement');await save(s);
  await core.extract(research,governed,{
    prepareBatch:scoped?rows=>{
      // Freeze only the ordinary first quote, before any contextual choices.
      // Repeated source content never supplies its own corroborating words.
      const seen=new Set(),primaries=[];
      for(const {questionId,snapshotId,sourceId,content} of rows){
        const key=fingerprint(content);
        if(seen.has(key))continue;
        seen.add(key);
        const plan=documents?readDocument(content,gap.question):null;
        if(plan)(run.documentReadings??=[]).push({snapshotId,sourceId,...plan});
        const reading=plan&&plan.status!=='FALLBACK'?plan:null;
        const text=reading?documentPassage(content,reading):
          selectPassages(content,gap.question,{linked}).text;
        const quote=reading?null:localQuotes(gap.question,text)[0]?.excerpt;
        const panel={text,questionId,sourceId,peers:[],reading};
        panels.set(snapshotId,panel);
        if(quote)primaries.push({questionId,sourceId,quote});
      }
      for(const panel of panels.values())panel.peers=primaries
        .filter(x=>x.questionId===panel.questionId&&x.sourceId!==panel.sourceId).map(x=>x.quote);
    }:undefined,
    onSnapshot:general?async snapshot=>{
      // A source correction must survive even when no excerpt is extracted.
      // Persist the validated snapshot and invalidate memory before reuse.
      const change=observeRunSources(company,{id:run.id,research:{snapshots:[snapshot]}},clock());
      const ref=change.sources[0];snapshot.sourceRef={sourceId:ref.sourceId,version:ref.version};
      (run.fetchedSnapshots??=[]).push(snapshot);
      (run.sourceRevisions??=[]).push(change);
      context.memory=recall(company,gap.question);
      synchronizeCorrections(s,company,clock());
      await save(s);
    }:undefined,
    onProposalError:general?(e,source)=>observe(run,'extract',e,source.id):undefined,
    onSourceError:(e,source)=>{
      if(e instanceof BudgetError||e instanceof PersistenceError)return false;
      observe(run,run.activeStage,e,source.id);
      return true;
    }
  });
  autoGate(research,'evidence',()=>true,'Exact excerpt and dated snapshot passed structural checks; semantics unconfirmed');await save(s);
  if(general){
    const ev=enrich(research.evidence);
    await investigate(call,company,gap,hypothesis,ev,run);
    const h=run.historyTest
    if(adapter.local&&!hypothesis&&h?.kind){
      const bench=h.kind==='benchmark'
      const target=bench?h.results[0].name:'10 and 20 sessions'
      const primary=bench?'The '+target+' condition reduces discrimination relative to baseline.':'Trend continuation outperforms the unchanged-price baseline.'
      const rival=bench?'The '+target+' condition preserves or improves discrimination.':'Holding the last price is at least as accurate as extrapolating its trend.'
      const measure=bench?'AUC below baseline':'trend MAE < flat MAE'
      const opposite=bench?'AUC at least as high as baseline':'flat MAE <= trend MAE'
      run.comparison={primary:{statement:primary,prediction:measure,falsifier:opposite,ratio:null},
        rival:{statement:rival,prediction:opposite,falsifier:measure,ratio:null},state:'TESTABLE',
        test:'Compare on the same observations for '+target+'. See Python results.',
        limitations:'Exploratory comparison selected after seeing data. Requires independent replication.'}
    }
    if(gap.measurement)run.measurement=structuredClone(gap.measurement);
    for(const key of ['primary','rival']){
      const candidate=run.comparison[key];
      if(!candidate||key==='rival'&&run.comparison.state!=='TESTABLE')continue;
      run.comparison[key+'Review']=await governed.verify({...candidate,text:candidate.statement,evidenceIds:[]},research.evidence);
    }
    for(const key of ['primary','rival'])checkRatio(run.measurement,run.comparison,key);
    if(run.comparison.state==='TESTABLE'&&run.measurement){
      const {primary,rival}=run.comparison;
      if(primary.ratio!=null&&rival.ratio!=null&&Math.abs(primary.ratio-rival.ratio)<=2*run.measurement.tolerance)
        run.comparison.state='INDISTINGUISHABLE';
    }
    await save(s);
  }
  await core.makeClaims(research,governed);await save(s);
  await core.verify(research,governed);await save(s);
  // Deliberately stop at CLAIM_REVIEW. No autonomous final claim approval.
  const summary=summarize(research);run.findings=summary.findings;run.audit=summary.audit;
  if(hypothesis){
    const assessment=validateVerdict(run.comparison?.primaryReview??await governed.verify({text:hypothesis.statement,evidenceIds:[],prediction:hypothesis.prediction,falsifier:hypothesis.falsifier},research.evidence.filter(e=>e.status==='APPROVED')),research.evidence.filter(e=>e.status==='APPROVED'));
    run.hypothesisAssessment={hypothesisId:hypothesis.id,...assessment,
      ...(hypothesis.appliedMemoryVersion?{memoryNodeId:hypothesis.memoryNodeId,memoryVersion:hypothesis.appliedMemoryVersion}:{})};
  }
  if(documents)for(const reading of run.documentReadings??[]){
    if(reading.status!=='BOUND')continue;
    const source=research.snapshots.find(d=>d.id===reading.snapshotId);
    if(!source)throw Error('Missing document snapshot');
    verifyReading(source,gap.question,reading,research.evidence,run.findings);
  }
  if(documents)run.documentComparisons=compareDocumentReadings(run.documentReadings??[]);
  const progress=adapter.profile?newEvidence(company,run):null
  const fresh=!progress||progress.accepted.length>0
  const accept=adapter.profile?qualityGate(company,run):()=>true
  let reflectionPayload=null;
  if(fresh&&s.policy.maxReflectionItems>0&&(general||typeof adapter.reflect==='function')){
    try{const input=reflectionInput(company,gap,run,s.policy.maxReflectionItems);
      if(adapter.profile){
        input.root=company.gaps[0].question
        input.initial=gap.id===company.gaps[0].id
        input.experiment=company.historyTest
      }
      if(general){delete input.company;delete input.priorKnowledge;input.comparison=run.comparison;input.pattern=run.pattern;}
      reflectionPayload=await call('reflect',input)
      if(adapter.profile){
        reflectionPayload.hypotheses=reflectionPayload.hypotheses.filter(h=>accept(h.question))
        reflectionPayload.gaps=reflectionPayload.gaps.filter(g=>accept(g.question))
      }}
    catch(e){if(e instanceof PersistenceError||adapter.profile&&e instanceof BudgetError)throw e;observe(run,'reflect',e);run.reflectionError=e instanceof BudgetError?'BUDGET_EXHAUSTED':'REFLECTION_PROVIDER_ERROR';}
  }
  // Commit derived memory only after successful verification, with no intermediate
  // checkpoint between derived updates; retrying a lost commit cannot double-count.
  const now=clock();
  if(run.hypothesisAssessment){hypothesis.assessments.push({runId:run.id,asOf:research.asOf,...run.hypothesisAssessment});hypothesis.status=aggregateHypothesis(hypothesis);}
  run.learning=learn(company,run);
  if(adapter.profile){
    company.observedExcerpts=progress.history
    company.observedExcerptVersion=progress.historyVersion
    run.learning.freshEvidence=progress.accepted.length
    const latest=research.snapshots.map(d=>d.url)
    company.recentUrls=[...new Set([...latest,...company.recentUrls??[]])].slice(0,80)
    run.learning.unresolved=run.findings.filter(f=>f.verdict==='INSUFFICIENT').length
  }
  if(reflectionPayload){
    try{run.reflection=reflect(s,company,gap,run,reflectionPayload,now);}
    catch{run.reflectionError='REFLECTION_VALIDATION_FAILED';}
  }
  if(general&&run.reflection&&typeof reflectionPayload.lesson==='string'&&reflectionPayload.lesson.trim()){
    company.lessons.push({text:reflectionPayload.lesson.trim().slice(0,500),runId:run.id,status:'PENDING'});
  }
  if(general){
    run.memoryUpdate=rememberRun(company,run,now);
    synchronizeCorrections(s,company,now);
  }
  if(general&&run.pattern&&run.reflection&&run.comparison.primaryReview.verdict==='INSUFFICIENT'){
    const q=run.comparison.test;
    const follow=!adapter.local&&accept(q)&&addGap(s,company,{question:q,reason:'Independent test needed: '+run.comparison.state,importance:5,origin:'AUDIT',parentRunId:run.id,dueAt:now+s.policy.minGapDays*DAY},now);
    if(follow)run.followupId=follow.id;
  }
  if(adapter.profile)run.learning.filtered=run.filtered??0
  if(adapter.profile){
    run.learning.generatedTerms=context.generatedTerms
    run.learning.hypotheses=run.reflection?.hypotheses??0
    run.learning.newHosts=[...new Set(run.findings.flatMap(f=>f.citations.map(c=>sourceHost(c.url))))].filter(host=>host&&!(company.examinedHosts??[]).includes(host))
    company.examinedHosts=[...(company.examinedHosts??[]),...run.learning.newHosts].slice(-500)
    run.learning.newHosts=run.learning.newHosts.length
    run.learning.distinctHosts=new Set(run.findings.flatMap(f=>f.citations.map(c=>sourceHost(c.url)))).size
    run.learning.checked=run.findings.filter(f=>['SUPPORTED','CONTRADICTED','MIXED'].includes(f.verdict)).length
    run.learning.retested=!!run.historyTest&&company.lastExperiment===run.historyTest.digest
    if(run.historyTest)company.lastExperiment=run.historyTest.digest
    if(adapter.neural&&run.reflectionError)run.learning.generatorError=run.reflectionError
  }
  run.coverage=coverage(run.findings);
  if(general){
    run.sourceLineage=sourceIndependence(company,run.findings.flatMap(f=>f.citations));
    if(s.scientificControls?.requireReviewedLineage&&!run.sourceLineage.sufficientIndependentEvidence&&run.coverage.status==='PROVISIONAL')run.coverage.status='PARTIAL';
  }
  if(general&&run.coverage.status==='PROVISIONAL'&&(run.comparison.state!=='TESTABLE'||
      !['SUPPORTED','CONTRADICTED'].includes(run.comparison.primaryReview.verdict)||
      !['SUPPORTED','CONTRADICTED'].includes(run.comparison.rivalReview?.verdict)||
      run.comparison.primaryReview.verdict===run.comparison.rivalReview.verdict))run.coverage.status='PARTIAL';
  if(general&&s.reviewTasks){
    for(const next of company.gaps)if(next.parentRunId===run.id)next.admission='PENDING';
  }
  gap.status=run.coverage.status;
  gap.lastCoverage={runId:run.id,...run.coverage};
  delete gap.reviewTrigger;
  gap.failures=0;gap.dueAt=iso(now+(gap.status==='PROVISIONAL'?s.policy.refreshDays:s.policy.unresolvedDays)*DAY);
  run.status='AWAITING_HUMAN_REVIEW';run.finishedAt=iso(now);event(s,'TASK_RESEARCHED',{runId:run.id,gapId:gap.id,status:gap.status},now);
  if(general)recordOutcome(s,company,run,now);
  await save(s);
}
export async function tick(s,adapter,checkpoint,{clock=Date.now,onlyGapId}={}) {
  validateState(s);if(s.paused)return {reason:'PAUSED',runs:[]};
  if(s.scienceLab?.version===2)throw Error('Use the registered study worker');
  if((s.domain==='GENERAL')!==(adapter?.domain==='GENERAL'))throw Error('Research domain mismatch');
  if(!adapter||adapter.mode!==s.mode)throw new Error('Explicit matching adapter mode required');
  if(typeof checkpoint!=='function')throw new Error('Durable checkpoint callback required');
  const save=async state=>{try{await checkpoint(state);}catch(e){throw new PersistenceError(e);}};
  if(s.domain==='GENERAL')prepareAutonomy(s,clock());
  // After a crash, an in-flight provider request may already have been charged.
  // Archive the incomplete attempt, retain its reserved calls, retry only later.
  for(const run of s.runs.filter(r=>r.status==='RUNNING')){
    const company=s.companies.find(c=>c.id===run.companyId),gap=company?.gaps.find(g=>g.id===run.gapId);
    run.status='INTERRUPTED';run.finishedAt=iso(clock());if(gap){gap.failures++;gap.status='FAILED';gap.dueAt=iso(clock()+s.policy.retryMinutes*60000);}
    if(company)company.strategies[run.strategy].failures++;
    if(company&&s.domain==='GENERAL')recordOutcome(s,company,run,clock());
    notify(diagnose(run));event(s,'TASK_INTERRUPTED',{runId:run.id},clock());await save(s);
  }
  const ran=[],excluded=new Set(onlyGapId?s.companies.flatMap(c=>c.gaps.filter(g=>g.id!==onlyGapId).map(g=>g.id)):[]);let reason='TICK_LIMIT';
  for(let n=0;n<s.policy.tasksPerTick;n++){
    const now=clock();
    if((s.usage[day(now)]?.calls??0)>=s.policy.dailyCalls){reason='DAILY_BUDGET';break;}
    if(s.runs.length>=s.policy.maxRuns){reason='STORAGE_LIMIT';break;}
    const selection=selectTask(s,now,excluded);if(!selection){reason='NO_DUE_TASKS';break;}
    const {company,gap}=selection;excluded.add(gap.id);
    const strategy=chooseStrategy(company,gap);
    const run={id:id('RUN'),companyId:company.id,gapId:gap.id,strategy,status:'RUNNING',startedAt:iso(now),calls:0};
    run.selection={question:gap.question,origin:gap.origin,status:gap.status,
      score:priority(gap,now),dueAt:gap.dueAt,previousCompanyAttempt:company.lastAttemptAt,
      reviewTrigger:gap.reviewTrigger??null};
    s.runs.push(run);gap.runIds.push(run.id);gap.attempts++;gap.lastAttemptAt=iso(now);company.lastAttemptAt=iso(now);company.strategies[strategy].attempts++;
    await save(s);
    try {await execute(s,company,gap,run,adapter,save,clock);}
    catch(error){
      if(error instanceof PersistenceError)throw error;
      // An empty but valid set of responses is a research outcome. Never
      // turn a failed fetch, rejected quote or budget error into a success.
      if(s.domain==='GENERAL'&&error.message==='No grounded evidence'&&
         run.incidents?.length&&run.incidents.every(i=>i.code==='EMPTY')){
        run.status='NO_EVIDENCE';run.finishedAt=iso(clock());
        gap.dueAt=iso(clock()+s.policy.unresolvedDays*DAY);
        event(s,'NO_EVIDENCE',{runId:run.id,gapId:gap.id},clock());
        recordOutcome(s,company,run,clock());
        await save(s);notify(diagnose(run));ran.push(run.id);continue;
      }
      // Do not persist raw provider errors, which can contain credentials or content.
      run.failure=finding(run.activeStage??'start',error.scope==='quota'?'QUOTA':classify(error));
      run.status=error instanceof BudgetError?'BUDGET_DEFERRED':'FAILED';run.errorCode=error instanceof BudgetError?`BUDGET_${error.scope.toUpperCase()}`:'PIPELINE_ERROR';run.finishedAt=iso(clock());
      if(error instanceof BudgetError&&error.scope==='daily'){gap.dueAt=iso(nextDay(clock()));}
      else {gap.failures++;gap.status='FAILED';company.strategies[strategy].failures++;gap.dueAt=iso(clock()+(gap.failures>=s.policy.maxAttempts?s.policy.unresolvedDays*DAY:Math.min(DAY,s.policy.retryMinutes*60000*2**(gap.failures-1))));}
      event(s,'TASK_DEFERRED',{runId:run.id,code:run.errorCode},clock());
      if(s.domain==='GENERAL')recordOutcome(s,company,run,clock());
      await save(s);
      if(error instanceof BudgetError&&error.scope==='daily'){notify(diagnose(run));ran.push(run.id);reason='DAILY_BUDGET';break;}
    }
    notify(diagnose(run));
    ran.push(run.id);
  }
  return {reason,runs:ran};
}
export function humanReview(s,runId,claimId,decision,actor,reason,now=Date.now()) {
  validateState(s);const run=s.runs.find(r=>r.id===runId&&r.status==='AWAITING_HUMAN_REVIEW');if(!run)throw new Error('Run not awaiting review');
  const finding=run.findings.find(f=>f.claimId===claimId);if(!finding||finding.humanStatus!=='PENDING')throw new Error('Claim not awaiting review');
  actor=textField(actor,'human reviewer',100);reason=textField(reason,'review reason');
  if(actor.toLowerCase().includes('director-policy'))throw new Error('Human reviewer required');
  const company=s.companies.find(c=>c.id===run.companyId);
  if(s.domain==='GENERAL'&&finding.memoryNodeId){
    // Validate the core approval rule before applying either review ledger.
    if(decision==='APPROVE'&&finding.verdict!=='SUPPORTED')throw Error('Cannot approve non-supported claim; revise or collect more evidence');
    if(decision==='APPROVE'&&s.scientificControls?.requireReviewedLineage&&!sourceIndependence(company,finding.citations).sufficientIndependentEvidence)throw Error('Reviewed source independence required');
    reviewMemory(company,{nodeId:finding.memoryNodeId,expectedVersion:finding.memoryVersion,writeReceipt:finding.memoryReceipt,decision,actor,reason,eventId:'finding-review:'+runId+':'+claimId+':'+decision},now);
  }
  core.review(run.research,claimId,decision,actor,reason);finding.humanStatus=decision==='APPROVE'?'APPROVED':'REJECTED';finding.humanReview={actor,reason,at:iso(now)};
  if(run.findings.every(f=>f.humanStatus!=='PENDING')){core.continueGate(run.research);core.report(run.research);run.status='REVIEWED';}
  if(s.domain==='GENERAL'){
    const stats=company.strategies[run.strategy];
    const k=decision==='APPROVE'?'approved':'rejected';
    stats[k]=(stats[k]??0)+1;
  }
  for(const entry of company.knowledge){
    const obs=entry.observations.find(o=>o.runId===runId&&o.claimId===claimId);
    if(obs){obs.humanStatus=finding.humanStatus;refresh(entry);}
  }
  if(decision==='REJECT'){
    // A rejected interpretation is not evidence for its opposite. Preserve
    // raw citations and prior assessments, then require a separate retest.
    if(s.domain==='GENERAL'){
      for(const l of company.lessons)if(l.runId===runId&&l.status!=='CORRECTION')l.status='REVOKED';
      company.lessons.push({runId,claimId,status:'CORRECTION',text:reason,actor});
    }
    const affected=[];
    for(const gap of company.gaps){
      const derived=gap.parentRunId===runId&&gap.basedOnClaimIds.includes(claimId);
      const current=gap.id===run.gapId&&gap.runIds.at(-1)===runId;
      if(!derived&&!current)continue;
      const h=company.hypotheses.find(x=>x.id===gap.hypothesisId);
      if(h){
        h.reassessFrom=h.assessments.length;
        h.status='NEEDS_RETEST';
      }
      gap.reviewTrigger={runId,claimId,at:iso(now)};
      gap.status='CONTESTED';
      // Preserve provider backoff and operator pause.
      if(!gap.failures)gap.dueAt=iso(Math.min(Date.parse(gap.dueAt),now));
      affected.push(gap.id);
    }
    event(s,'REVIEW_FOLLOWUP',{runId,claimId,gapIds:affected},now);
  }
  event(s,'HUMAN_REVIEW',{runId,claimId,decision},now);return run;
}
export function status(s,now=Date.now()){
  validateState(s);
  return {...(s.domain==="GENERAL"?{domain:s.domain,limits:s.limits,prices:s.prices??null,reviewTasks:s.reviewTasks??false,consumption:s.usage[day(now)]??{}}:{}),mode:s.mode,paused:s.paused,usageToday:s.usage[day(now)]?.calls??0,dailyCallLimit:s.policy.dailyCalls,runs:s.runs.length+(s.archivedRuns??0),archivedRuns:s.archivedRuns??0,storageLimit:s.policy.maxRuns,
    companies:s.companies.map(c=>({id:c.id,company:c.conditions?c.name:`${c.market}:${c.ticker}`,name:c.name,active:c.active,knowledge:c.knowledge.length,documents:c.documentHashes.length,
      scientificMemory:memoryStatus(c),supervisor:supervisorStatus(c),protocols:protocolStatus(c),
      gaps:c.gaps.reduce((a,g)=>(a[g.status]=(a[g.status]??0)+1,a),{}),pendingTasks:c.gaps.filter(g=>g.admission==='PENDING').length,due:c.active?c.gaps.filter(g=>!g.memoryHold&&!['PENDING','REJECTED'].includes(g.admission)&&Date.parse(g.dueAt)<=now).length:0,hypotheses:c.hypotheses.map(h=>({id:h.id,statement:h.statement,status:h.status})),strategies:c.strategies})),
    pendingHumanClaims:(s.archivedPending??0)+s.runs.reduce((n,r)=>n+(r.status==='AWAITING_HUMAN_REVIEW'?(r.findings??[]).filter(f=>f.humanStatus==='PENDING').length:0),0)};
}

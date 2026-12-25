// Multi-question development series. Measurements come exclusively from
// local synthetic methods. No model, arbitrary code, network or automatic review.
import {createHash} from 'node:crypto';
import {isDeepStrictEqual} from 'node:util';
import {z} from 'zod';
import {createDirector,event} from './model.mjs';
import {addTopic} from './topics.mjs';
import {limits} from './general.mjs';
import {validateAutonomy,configureAutonomy} from './supervisor.mjs';
import {validateProvenance,sourceVersionStatus} from './provenance.mjs';
import {recordMemory,observeRunSources,validateMemory,memoryStatus} from './memory.mjs';
import {registerProtocol,proposeScaling,recordExecution,validateProtocols} from './protocol.mjs';
import {inductionPreview} from './induction.mjs';

import {lessonFor,learningChoice} from './experience.mjs';
const instrument=z.enum(['oscillator','sensor','flexure','switch','wave']);
const context=z.strictObject({method:instrument,epoch:z.string().trim().min(1).max(64),
  bridge:z.string().trim().min(1).max(100).nullable()});
const hash=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const stamp='2025-01-01T00:00:00Z',actor='synthetic-study';
const grid=[.5,1.5,3.5,.75,1.25,1.75,2,2.25,2.5,2.75,3,3.25,4];
const config=z.strictObject({
  method:instrument,
  sequence:z.array(context).min(1).max(32).optional(),
  induction:z.literal('SEGMENTED_RESPONSE_V3').optional(),
  powerArithmetic:z.literal('BASIC_POWERS_V1').optional(),
  samples:z.int().min(1).max(32),
  policy:z.enum(['spacing','coverage','feedback','adaptive','experience']),
  regime:z.enum(['nominal','stationary','drift']),
  seed:z.int().min(0).max(999)
});

// Synthetic instrument responses, with an optional local measurement bias.
// No hidden generator parameters are passed to the decision function.
const methods={
  wave:{input:'depth',unit:'m',output:'speed',outUnit:'m/s',reference:Math.sqrt(9.81),
    run:x=>Math.sqrt(9.81*x)},
  switch:{input:'drive',unit:'V',output:'response',outUnit:'mA',reference:1,
    run:(x,i)=>1+(.18+.01*(i%6))*Math.max(0,x-(1.3+.03*(i%5)))},
  oscillator:{input:'length',unit:'m',output:'period',outUnit:'s',reference:2*Math.PI/Math.sqrt(9.81),
    run:(x,i)=>2*Math.PI*Math.sqrt(x/9.81)},
  sensor:{input:'excitation',unit:'V',output:'signal',outUnit:'V',reference:1,
    run:(x,i)=>1+(.22+.01*(i%7))*(x-1)+(.05+.003*(i%5))*(x-1)**2},
  flexure:{input:'load',unit:'N',output:'response',outUnit:'mm',reference:1,
    run:(x,i)=>1+(.35+.01*(i%4))*(x-1)+(.07+.005*(i%6))*(x-1)*Math.log(x)}
};
function simulate(method,x,index,settings){
  const clean=method.run(x,index+settings.seed);
  // A narrow response band recurs across specimens. The centre can move
  // halfway through the sequence. Failure-free controls are also included.
  const moved=settings.regime==='drift'&&index>=Math.floor(settings.samples/2);
  const centre=grid[3+(settings.seed+(moved?5:0))%(grid.length-3)];
  const bias=settings.regime==='nominal'?0:Math.max(0,1-Math.abs(x-centre)/.24)*.08;
  return {input:x,value:clean+method.reference*bias};
}
function local(settings,i){
  return settings.sequence?{...settings,...settings.sequence[i]}:settings;
}
function validateSequence(settings){
  if(settings.policy==='experience'){
    if(settings.sequence?.length!==settings.samples||settings.method!==settings.sequence[0].method)
      throw Error('Declare a complete instrument sequence beginning with the initial method');
  }else if(settings.sequence)throw Error('Only the experience policy accepts an instrument sequence');
}
function design(settings,i){
  settings=local(settings,i);
  const m=methods[settings.method],id='trial-'+i;
  const method={id:settings.method+'-synthetic-v1',
    implementationSHA256:hash([m.run.toString(),simulate.toString(),grid])};
  const levels=grid.map((x,j)=>({x,observationId:'probe-'+j}));
  const members=['anchor',...levels.map(l=>l.observationId)].map(k=>({
    id:k,clusterId:id+'-'+k,sha256:hash([method,i,k,settings.regime,settings.seed,settings.samples]),availableAt:stamp}));
  const induction=settings.induction?{kind:settings.induction,panelIds:levels.map(l=>l.observationId)}:
    {kind:'SPARSE_RESPONSE_V1',fitIds:levels.slice(0,3).map(l=>l.observationId)};
  return proposeScaling({id,question:'How does '+m.output+' change with '+m.input+' for synthetic specimen '+i+'?',
    conditions:'Synthetic '+settings.method+' series, normalized reference input, fixed instrument settings'+
      (settings.sequence?' context '+hash(settings.sequence[i]):''),
    method,asOf:stamp,maximumCost:5,maximumAttempts:5,partitions:{development:members,evaluation:[]},
    observations:levels.map(({observationId:id})=>({id,metric:m.output,unit:m.outUnit,cost:1,tolerance:.00001})),
    scaling:{kind:'RATIO_SCALE_V3',requireRuntimeSetting:true,reference:{x:1,y:m.reference,memberId:'anchor'},
      ...(settings.powerArithmetic?{powerArithmetic:settings.powerArithmetic}:{}),
      levels,inputMetric:m.input,inputUnit:m.unit,induction}}).protocol;
}

export function initStudy(input,now){
  const parsed=config.parse(input);
  // The marker belongs to newly initialized V3 studies only. Restores use
  // the exact setting, or absence thereof, in the original registration.
  // Parse again so the hashed configuration uses the same field order on replay.
  const settings=parsed.induction?config.parse({...parsed,powerArithmetic:'BASIC_POWERS_V1'}):parsed;
  validateSequence(settings);
  const state={...createDirector({mode:'FIXTURE',limits:{tasksPerTick:1},now}),domain:'GENERAL',limits:limits(),
    reviewTasks:true,scientificControls:{schemaVersion:1,requireReviewedLineage:true},
    scienceLab:{version:2,runIds:[],pending:false,receipt:null,settings,settingsSHA256:hash(settings)}};
  for(let i=0;i<settings.samples;i++){
    const spec=design(settings,i);
    const c=addTopic(state,{name:'Synthetic '+local(settings,i).method+' '+i,question:spec.question,conditions:spec.conditions},now);
    configureAutonomy(state,c,{enabled:true,paused:false},actor,now);
    registerProtocol(c,spec,actor,now);
    c.study={choices:[],outcome:null};
  }
  return state;
}

// Recoverable procedural memory. Only the previous frozen forecast misses
// are available, never their labels, raw values, fitting data or future panels.
// Smoothed counts determine a search priority, not an estimated probability.
export function selectStudyProbe(plan,policy,history){
  if(plan.status==='FIT')return {observationId:plan.observationId,rule:'DECLARED_FIT'};
  if(!plan.options?.length)throw Error('No eligible probe');
  const stats=new Map();
  const resets=[];
  if(policy!=='spacing')for(const [index,prior] of history.entries()){
    // In the adaptive variant a previously failing probe passing again
    // invalidates the ranking window. Rebuild from the whole conflicting
    // specimen so that the order of its two tests cannot affect the reset.
    if(policy==='adaptive'){
      const changed=prior.checks.filter(r=>r.allFailed===false&&stats.get(r.observationId)?.failed>0);
      if(changed.length){
        resets.push({index,observationIds:changed.map(r=>r.observationId).sort()});
        stats.clear();
      }
    }
    for(const row of prior.checks){
      if(row.allFailed===null)continue;
      const a=stats.get(row.observationId)??{n:0,failed:0};
      a.n++;a.failed+=Number(row.allFailed);
      stats.set(row.observationId,a);
    }
  }
  const choices=plan.options.map(o=>{
    const {n,failed}=stats.get(o.observationId)??{n:0,failed:0};
    return {observationId:o.observationId,n,failed,priority:(failed+1)/(n+2)};
  });
  if(policy==='coverage')choices.sort((a,b)=>a.n-b.n);
  if(policy==='feedback'||policy==='adaptive'){
    // Preserve an exploration slot every fourth specimen.
    const explore=history.length%4===3&&!plan.checks.length;
    choices.sort((a,b)=>explore?a.n-b.n:b.priority-a.priority||a.n-b.n);
  }
  return {observationId:choices[0].observationId,rule:policy,choices,...(policy==='adaptive'?{resets}:{}),
    historySHA256:hash(policy==='spacing'?[]:history.map(h=>h.receipts))};
}

function propose(p,settings,history){
  const plan=inductionPreview(p);
  const decision=settings.sequence&&plan.status!=='FIT'?
    learningChoice(p,plan,settings.sequence[history.length],history):selectStudyProbe(plan,settings.policy,history);
  return {...decision,protocolSHA256:p.sha256,step:p.attempts.length,
    forecastSHA256:plan.forecastSHA256??null,fittedOnIds:plan.fittedOnIds};
}

function execute(p,choice,settings,i){
  const s=p.spec,id=choice.observationId,level=s.scaling.levels.find(l=>l.observationId===id);
  const m=methods[local(settings,i).method];
  const sample=simulate(m,level.x,i,settings);
  const setting={metric:m.input,unit:m.unit,value:level.x};
  return {id:'reading-'+choice.step,protocolId:p.id,protocolSHA256:p.sha256,
    observationId:id,methodId:s.method.id,implementationSHA256:s.method.implementationSHA256,
    conditions:s.conditions,partition:'development',exitCode:0,cost:1,
    inputData:[s.partitions.development.find(v=>v.id===id)],fittedOnIds:choice.fittedOnIds,
    setting,runtimeSetting:{...setting,value:sample.input},
    ...(choice.forecastSHA256?{forecastSHA256:choice.forecastSHA256}:{}),
    result:{metric:m.output,unit:m.outUnit,value:sample.value}};
}
function isFinished(p){
  if(p.attempts.length===p.spec.maximumAttempts||p.attempts.some(a=>a.conformance!=='MATCHES_REGISTERED_METADATA'))return true;
  if(p.spec.scaling.induction.kind==='SPARSE_RESPONSE_V1')return false;
  // A failed model class needs a fresh design. Do not spend the leftover
  // budget on an empty set of frozen predictions.
  return inductionPreview(p).status==='CONFLICT';
}
function outcome(p,settings,history){
  const v=inductionPreview(p);
  if(v.status==='REVIEW_EXECUTION')return {status:v.status,checks:[],receipts:p.attempts.map(a=>a.sha256)};
  return {status:v.status,receipts:p.attempts.map(a=>a.sha256),
    ...(settings.sequence?{lesson:lessonFor(p,v,settings.sequence[history.length],history)}:{}),
    ...(v.consensus?{consensus:v.consensus}:{}),
    forecastSHA256:v.forecastSHA256,initial:v.frozen.families.length,
    checks:v.checks.map(a=>({observationId:a.observationId,allFailed:v.frozen.families.length?
      a.rejected.length===v.frozen.families.length:null})),
    proposals:v.frozen.families.filter(h=>v.remaining.includes(h.id)).map(({id,expression,coefficients})=>
      ({id,expression,coefficients})),nextQuestion:v.nextQuestion};
}
function snapshotContent(p,result){
  return JSON.stringify({protocol:p.sha256,measurements:p.attempts.map(a=>a.receipt),result});
}
function writeOutcome(c,p,now,settings,history){
  const result=outcome(p,settings,history);
  const content=snapshotContent(p,result),url='https://example.org/synthetic/'+p.sha256;
  const observed=observeRunSources(c,{id:p.id,research:{snapshots:[{id:p.id,url,content,publishDate:stamp.slice(0,10)}]}},now);
  const {sourceId,version}=observed.sources[0],ref={sourceId,version};
  const note=recordMemory(c,{kind:'claim',key:p.id,text:'Synthetic '+p.id+' result '+result.status+
    '. Receipts '+hash(result.receipts)+'. No scientific approval.',verdict:'INSUFFICIENT',sourceRefs:[ref]},now);
  const follow=result.nextQuestion??'Which execution condition failed?';
  recordMemory(c,{kind:'lesson',key:'challenge-'+p.id,text:follow,dependsOn:[note.nodeId]},now);
  c.study.outcome={result,ref,nodeId:note.nodeId,version:note.version};
}

// Verify the original procedure on restart without re-running a measurement.
// Cache only successful deterministic validations keyed by full ledger content.
const verified=new Map();
function verifyTrial(c,settings,i,history){
  const p=c.protocols?.records[0],s=c.study;
  const key=hash([settings,i,c.conditions,c.protocols,s,history.map(o=>o.receipts)]);
  if(verified.has(key))return;
  validateProtocols(c);
  if(c.protocols.records.length!==1||!isDeepStrictEqual(design(settings,i),p.spec)||p.spec.conditions!==c.conditions||
     !Array.isArray(s?.choices)||![p.attempts.length,p.attempts.length+1].includes(s.choices.length)||
     s.choices.length>p.spec.maximumAttempts)throw Error('Unexpected study protocol or decision count');
  for(const [k,recorded] of s.choices.entries()){
    const prior={...p,attempts:p.attempts.slice(0,k),cost:k};
    const expected=propose(prior,settings,history);
    if(!isDeepStrictEqual(expected,recorded)||p.attempts[k]?.receipt.observationId!==undefined&&
       p.attempts[k].receipt.observationId!==expected.observationId)
      throw Error('Study decision changed');
  }
  const finished=isFinished(p);
  if(finished!==!!s.outcome||finished&&!isDeepStrictEqual(outcome(p,settings,history),s.outcome.result))
    throw Error('Study outcome inconsistent');
  if(verified.size>=256)verified.delete(verified.keys().next().value);
  verified.set(key,true);
}

export function inspectStudy(state){
  const lab=state.scienceLab,settings=config.parse(lab.settings);
  validateSequence(settings);
  if(state.mode!=='FIXTURE'||state.domain!=='GENERAL'||state.policy.tasksPerTick!==1||
    !state.reviewTasks||!state.scientificControls?.requireReviewedLineage||lab.version!==2||
    state.runs.length||state.archivedRuns||!Array.isArray(lab.runIds)||lab.runIds.length||
    typeof lab.pending!=='boolean'||hash(settings)!==lab.settingsSHA256||settings.samples!==state.companies.length)
    throw Error('Unexpected study workspace');
  const history=[],blocked=[],counts={};
  let current=null,attempts=0,cost=0;
  for(const [i,c] of state.companies.entries()){
    validateAutonomy(c);validateMemory(c);validateProvenance(c);
    verifyTrial(c,settings,i,history);
    const p=c.protocols.records[0],out=c.study.outcome;
    attempts+=p.attempts.length;cost+=p.cost;
    if(current&&c.study.choices.length)throw Error('Out of order study');
    if(!out){current??=c;continue;}
    const source=sourceVersionStatus(c,out.ref);
    const note=c.scientificMemory.nodes.find(n=>n.id===out.nodeId);
    const raw=snapshotContent(p,out.result);
    if(source.sha256!==createHash('sha256').update(raw).digest('hex')||!note||
       !note.versions[out.version-1]?.sourceRefs.some(r=>isDeepStrictEqual(r,out.ref)))
      throw Error('Study source binding changed');
    if(!source.active||note.currentVersion!==out.version||
       note.reviews.some(r=>r.version===out.version&&r.decision==='REJECT')||
       out.result.status==='REVIEW_EXECUTION')blocked.push(c.id);
    counts[out.result.status]=(counts[out.result.status]??0)+1;
    history.push(out.result);
  }
  const paused=state.paused||current&&(!current.active||!current.autonomy?.enabled||current.autonomy.paused);
  const phase=blocked.length?'REVIEW_REQUIRED':!current?'COMPLETE':paused?'PAUSED':
    current.study.choices.length>current.protocols.records[0].attempts.length?'MEASURE':'PLAN';
  return {phase,settings,history,blocked,current,attempts,cost,counts};
}

export function advanceStudy(state,inspected,now){
  const {phase,current:c,settings,history}=inspected;
  if(!['PLAN','MEASURE'].includes(phase))return {work:phase};
  const p=c.protocols.records[0];
  if(phase==='PLAN'){
    const choice=propose(p,settings,history);
    c.study.choices.push(choice);
    event(state,'STUDY_PROBE_RESERVED',{topicId:c.id,choiceSHA256:hash(choice)},now);
    return {work:'RESERVED',reading:null};
  }
  const choice=c.study.choices.at(-1);
  const input=execute(p,choice,settings,history.length);
  const receipt=recordExecution(c,input,actor,now);
  const saved=c.protocols.records[0];
  if(isFinished(saved))
    writeOutcome(c,saved,now,settings,history);
  event(state,'STUDY_PROBE_RECORDED',{topicId:c.id,receipt:receipt.sha256},now);
  return {work:'MEASURED',reading:receipt.id};
}

export function studyStatus(state){
  const {current:c,phase,blocked,settings,history,attempts,cost,counts}=inspectStudy(state);
  return {phase,settings,blocked,attempts,cost,counts,completed:history.length,
    currentTopic:c?.id??null,reservation:phase==='MEASURE'?c.study.choices.at(-1):null,
    lastResult:history.at(-1)??null,review:state.companies.map(t=>memoryStatus(t).counts),
    scientificStatus:'UNVERIFIED',scope:'Synthetic procedural feedback only. Factual claims remain subject to review.'};
}

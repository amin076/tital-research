import {event,id,iso,norm,addGap,textField,STRATEGIES,validateState} from './model.mjs';
import {recallMemory,reviewMemory,migrateMemory} from './memory.mjs';

// Keep the original storage keys so the same scheduler, SQLite history and
// reviewer can operate on a topic without a second queue or a database fork.
export function addTopic(s,{name,question,conditions},now=Date.now()){
  validateState(s);
  if(s.domain!=='GENERAL'||s.companies.length>=s.policy.maxCompanies)throw Error('General topic store required or capacity reached');
  name=textField(name,'topic',160);
  const key='topic:'+norm(name);
  if(!norm(name)||s.companies.some(c=>c.key===key))throw Error('Invalid or duplicate topic');
  const c={id:id('CO'),key,name,conditions:textField(conditions,'fixed conditions'),active:true,
    lastAttemptAt:null,gaps:[],hypotheses:[],knowledge:[],lessons:[],documentHashes:[],sources:{},
    strategies:Object.fromEntries(STRATEGIES.map(k=>[k,{attempts:0,novelDocuments:0,novelClaims:0,failures:0}]))};
  addGap(s,c,{question,importance:5,origin:'OPERATOR',reason:'Initial research question'},now);
  s.companies.push(c);event(s,'TOPIC_ADDED',{topicId:c.id},now);return c;
}
export function topic(s,topicId){
  const c=s.companies.find(x=>x.id===topicId);
  if(s.domain!=='GENERAL'||!c?.conditions)throw Error('Unknown research topic');
  return c;
}
export function propose(s,topicId,input,now=Date.now()){
  const c=topic(s,topicId);
  const statement=textField(input.statement,'statement');
  if(c.hypotheses.length>=s.policy.maxHypothesesPerCompany||c.hypotheses.some(h=>h.statement===statement))throw Error('Duplicate hypothesis or capacity reached');
  const h={id:id('HYP'),statement,key:statement,prediction:textField(input.prediction,'prediction'),
    falsifier:textField(input.falsifier,'falsifier'),question:textField(input.question,'test question'),
    author:textField(input.author,'author',100),status:'UNTESTED',assessments:[],createdAt:iso(now),basedOnClaimIds:[]};
  const g=addGap(s,c,{question:h.question,reason:h.statement,importance:5,origin:'OPERATOR',hypothesisId:h.id},now);
  if(!g)throw Error('Use a distinct test question or free capacity');
  h.gapId=g.id;c.hypotheses.push(h);event(s,'HYPOTHESIS_ADDED',{topicId,hypothesisId:h.id,author:h.author},now);return h;
}
export function recall(c,question){
  if(!c)throw Error('Unknown research topic');
  // Legacy approval without a versioned dependency history cannot enter the
  // next planner prompt before the first source has been fetched.
  if(!c.scientificMemory)migrateMemory(c);
  const result=recallMemory(c,question);
  result.avoid=[...(c.lessons??[]).filter(l=>l.status==='CORRECTION').slice(-3),...result.avoid];
  return result;
}
export function reviewLesson(s,topicId,runId,decision,actor,reason,now=Date.now()){
  const c=topic(s,topicId);
  if(!c.scientificMemory)migrateMemory(c,now);
  const l=c.lessons.find(x=>x.runId===runId&&x.status==='PENDING');
  if(!l||!['APPROVE','REJECT'].includes(decision))throw Error('Invalid lesson review');
  if(l.memoryNodeId){
    const node=c.scientificMemory.nodes.find(n=>n.id===l.memoryNodeId);
    const observed=l.memoryReceipt?.version??l.memoryVersion;
    const record=node?.versions[observed-1];
    if(!record||record.text!==l.text.trim()||node.kind!=='lesson'||(!l.memoryReceipt&&
       (record.origin.runId!==runId||node.currentVersion!==1)))throw Error('Stale lesson review; inspect the exact memory version');
    reviewMemory(c,{nodeId:l.memoryNodeId,expectedVersion:observed,writeReceipt:l.memoryReceipt,
      decision,actor,reason,eventId:'lesson-review:'+runId+':'+decision},now);
  }
  l.review={actor:textField(actor,'actor',100),reason:textField(reason,'reason'),at:iso(now)};
  l.status=decision==='APPROVE'?'APPROVED':'REJECTED';
  event(s,'LESSON_REVIEW',{topicId,runId,decision,...l.review},now);return l;
}
export function inspectPair(a,b,check){
  if(!b)return 'NO_RIVAL';
  if(check.sameConditions!==true)return 'CHANGED_CONDITIONS';
  if(check.distinct!==true||a.prediction.trim()===b.prediction.trim())return 'INDISTINGUISHABLE';
  if(a.ratio!=null&&b.ratio!=null){
    if(!Number.isFinite(a.ratio)||!Number.isFinite(b.ratio))throw Error('Invalid prediction ratio');
    if(Math.abs(a.ratio-b.ratio)<=1e-10*Math.max(1,Math.abs(a.ratio),Math.abs(b.ratio)))return 'INDISTINGUISHABLE';
  }
  return 'TESTABLE';
}
export async function investigate(call,c,g,h,ev,run){
  const context={question:g.question,conditions:c.conditions,evidence:ev};
  const p=await call('pattern',context);
  if(!Array.isArray(p.ids)||!p.ids.length||!p.ids.every(k=>ev.some(e=>e.id===k)))throw Error('Uncited pattern');
  run.pattern={pattern:textField(p.pattern,'pattern'),confounder:textField(p.confounder,'confounder'),ids:p.ids};
  const frame={...context,pattern:run.pattern};
  function theory(x){
    if(x.ratio!=null&&!Number.isFinite(x.ratio))throw Error('Invalid ratio');
    return {statement:textField(x.statement,'statement'),prediction:textField(x.prediction,'prediction'),falsifier:textField(x.falsifier,'falsifier'),ratio:x.ratio??null};
  }
  const primary=theory(h??await call('theory',frame));
  const rival=(await call('alternative',{...frame,primary})).rival;
  const candidate=rival==null?null:theory(rival);
  const design=await call('design',{...frame,primary,rival:candidate});
  const state=inspectPair(primary,candidate,design);
  run.comparison={primary,rival:candidate,state,test:textField(design.test,'test'),limitations:textField(design.limitations,'limitations')};
  if(state!=='TESTABLE')run.comparison.followup='Seek a discriminating observation without changing the fixed conditions.';
}

// Operator measurements are held out of generation. They check the verdict,
// never replace citations or certify the assumptions of an experiment.
export function registerTest(s,topicId,gapId,input,now=Date.now()){
  const g=topic(s,topicId).gaps.find(g=>g.id===gapId);
  const {initial,final,tolerance}=input;
  if(!g||![initial,final,tolerance].every(Number.isFinite)||initial===0||!Number.isFinite(final/initial)||tolerance<0)throw Error('Invalid measurement');
  const measurement={initial,final,tolerance,source:textField(input.source,'measurement source'),actor:textField(input.actor,'operator'),at:iso(now)};
  g.measurement=measurement;event(s,'REGISTERED_TEST',{gapId,measurement},now);
  if(!g.failures)g.dueAt=iso(now);
  return measurement;
}
export function checkRatio(measurement,comparison,key){
  const v=comparison[key+'Review'];
  if(!measurement||!v)return;
  const ratio=comparison[key].ratio;
  const observed=measurement.final/measurement.initial;
  const expected=ratio==null?'INSUFFICIENT':Math.abs(observed-ratio)<=measurement.tolerance?'SUPPORTED':'CONTRADICTED';
  comparison[key+'Check']={observed,expected,original:v.verdict};
  if(v.verdict!==expected){
    comparison[key+'Review']={verdict:'INSUFFICIENT',supportIds:[],oppositionIds:[],reason:'Registered measurement and model assessment require review'};
    comparison.state='NEEDS_REVIEW';
  }
}

export function decideTask(s,topicId,gapId,decision,actor,reason,now=Date.now()){
  const g=topic(s,topicId).gaps.find(g=>g.id===gapId);
  if(g?.admission!=='PENDING'||!['APPROVE','REJECT'].includes(decision))throw Error('Task not pending or invalid decision');
  g.admissionReview={decision,actor:textField(actor,'operator',100),reason:textField(reason,'reason'),at:iso(now)};
  g.admission=decision==='APPROVE'?'APPROVED':'REJECTED';
  event(s,'TASK_REVIEW',{topicId,gapId,decision,...g.admissionReview},now);
  return g;
}

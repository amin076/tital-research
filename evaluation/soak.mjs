// Supplemental synthetic persistence exercise. The clock is accelerated; this
// does not claim an elapsed multi-day or cloud-production run.
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {sourceIdentity} from './identity.mjs';
const args=process.argv.slice(2),arg=key=>{const i=args.indexOf(key);if(i<0||!args[i+1])throw Error('Missing '+key);return args[i+1];};
const repo=resolve(arg('--repo')),out=resolve(arg('--out'));
const load=name=>import(pathToFileURL(join(repo,'src/director',name+'.mjs')));
const app=Object.assign({},...await Promise.all(['model','topics','memory','supervisor','engine','store','science-fixture','general'].map(load)));
await mkdir(out);const path=join(out,'state.sqlite'),T=Date.parse('2026-01-01T00:00:00Z');
const protocol={steps:60,storage:'sqlite',restart:'Reload from persistent store before every step',clock:'12 simulated hours per step; no real-time duration claim',
 controls:{operatorPauseSteps:[15,16],forcedDailyBudgetSteps:[21],syntheticProviderFailureSteps:[10,25],newDocumentRevisionEverySteps:6},
 assertions:['Valid memory and scheduler on every restoration','One active corrective task per target and configured bound respected','No calls while paused or waiting for budget','No automatic scientific approval','Reports remain archived after hot-run eviction','Only synthetic adapter functions are used']};
await writeFile(join(out,'protocol.json'),JSON.stringify(protocol,null,2)+'\n');
let state={...app.createDirector({now:T,limits:{tasksPerTick:1,maxGapsPerCompany:200,minGapDays:1,unresolvedDays:1,dailyCalls:80}}),domain:'GENERAL',limits:app.limits(),scientificControls:{schemaVersion:1,requireReviewedLineage:true}};
const company=app.addTopic(state,{name:'Synthetic restart exercise',question:'Does current halve when resistance doubles?',conditions:'Fixed voltage; synthetic source revisions and scripted agents only.'},T);
app.configureAutonomy(state,company,{enabled:true,maxCorrectionTasks:20,maxUnproductiveRuns:3},'test-operator',T);
await app.withStore(path,async(_,save)=>save(state));
let externalAttempts=0;globalThis.fetch=async()=>{externalAttempts++;throw Error('External access disabled for soak');};
const rows=[];let providerCalls=0;
for(let index=0;index<protocol.steps;index++){
 const now=T+index*12*3600000,version=Math.floor(index/6)+1,before=providerCalls;
 await app.withStore(path,async(s,save)=>{
  const c=s.companies[0];app.validateMemory(c);app.validateAutonomy(c);
  if(index===15)app.configureAutonomy(s,c,{paused:true},'test-operator',now);
  if(index===17)app.configureAutonomy(s,c,{paused:false},'test-operator',now);
  if(index===21)s.usage[new Date(now).toISOString().slice(0,10)]={calls:s.policy.dailyCalls,byMethod:{}};
  const next=app.planNext(s,c,now);await save(s);
  const adapter={...app.scienceFixture,async invoke(role,args,context){
   providerCalls++;
   if(protocol.controls.syntheticProviderFailureSteps.includes(index)&&role==='search')throw Error('Synthetic upstream unavailable');
   const result=await app.scienceFixture.invoke(role,args,context);
   if(role==='fetch')result.value={...result.value,content:result.value.content+' Archived document revision '+version+'.'};
   return result;
  }};
  let result={runs:[]};
  if(['RESEARCH','RECHECK_MEMORY'].includes(next.action))result=await app.tick(s,adapter,save,{clock:()=>now,onlyGapId:next.gapId});
  app.validateMemory(c);app.validateAutonomy(c);
  const active=c.autonomy.queue.filter(q=>!['RESOLVED','CANCELLED'].includes(q.status));
  const checks={pausedCallsBlocked:next.action!=='PAUSED'||providerCalls===before,budgetCallsBlocked:next.action!=='WAIT_BUDGET'||providerCalls===before,
   queueUnique:new Set(active.map(q=>q.targetId)).size===active.length,queueBounded:active.length<=c.autonomy.maxCorrectionTasks,
   noAutomaticApproval:!(c.scientificMemory?.nodes??[]).some(n=>n.reviews.some(r=>r.decision==='APPROVE'))};
  const row={index,simulatedTime:new Date(now).toISOString(),action:next.action,newRuns:result.runs,providerCalls:providerCalls-before,
   hotRuns:s.runs.length,archivedRuns:s.archivedRuns??0,memory:app.memoryStatus(c),manager:app.supervisorStatus(c),checks};
  rows.push(row);await save(s);
 });
}
// Reload a report older than the SQLite five-run hot window.
const firstRun=rows.flatMap(r=>r.newRuns)[0];
const oldReport=await app.withStore(path,async s=>s.runs.find(r=>r.id===firstRun),firstRun);
const summary={steps:rows.length,runs:rows.reduce((n,r)=>n+r.newRuns.length,0),restorations:rows.length+1,
 pausedSteps:rows.filter(r=>r.action==='PAUSED').length,budgetWaitSteps:rows.filter(r=>r.action==='WAIT_BUDGET').length,
 correctiveRuns:rows.filter(r=>r.action==='RECHECK_MEMORY'&&r.newRuns.length).length,scriptedAdapterCalls:providerCalls,externalAttempts,paidModelCalls:0,
 oldReportRetrieved:oldReport?.id===firstRun,allChecksPassed:rows.every(r=>Object.values(r.checks).every(Boolean))&&oldReport?.id===firstRun&&externalAttempts===0,
 interpretation:'Accelerated-clock, synthetic-agent persistence/control exercise; not evidence of real-world scientific accuracy or 24/7 production reliability.'};
await writeFile(join(out,'results.json'),JSON.stringify({identity:await sourceIdentity(repo),protocol,summary,rows},null,2)+'\n');
console.log(JSON.stringify(summary,null,2));if(!summary.allChecksPassed)process.exitCode=1;

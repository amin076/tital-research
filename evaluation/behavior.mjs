// General event-contract runner. Written before opening the separate behavior
// holdout. Gold predicates are read only after the application's events finish.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import http from 'node:http';
import https from 'node:https';
import net from 'node:net';
import tls from 'node:tls';
import {syncBuiltinESMExports} from 'node:module';
import {sourceIdentity,evaluatorIdentity,sha256} from './identity.mjs';

const T=Date.parse('2026-12-01T00:00:00Z');
const hash=value=>createHash('sha256').update(value).digest('hex');
const terminal=new Set(['RESOLVED','CANCELLED']);
const sorted=value=>Array.isArray(value)?value.map(sorted):value&&typeof value==='object'?Object.fromEntries(Object.keys(value).sort().map(k=>[k,sorted(value[k])])):value;
const same=(a,b)=>JSON.stringify(sorted(a))===JSON.stringify(sorted(b));
const withoutClock=value=>Array.isArray(value)?value.map(withoutClock):value&&typeof value==='object'?Object.fromEntries(Object.entries(value).filter(([k])=>!['at','createdAt','updatedAt','observedAt','resolvedAt'].includes(k)).map(([k,v])=>[k,withoutClock(v)])):value;
const assertion=(value,message)=>{if(!value)throw Error(message);};
async function application(repo){
 const load=path=>import(pathToFileURL(join(repo,'src/director',path)));
 return Object.assign({},...await Promise.all(['model.mjs','topics.mjs','memory.mjs','provenance.mjs','supervisor.mjs','store.mjs'].map(load)));
}
export async function runScenario(scenario,{repo,out,storage='json'}={}){
 assertion(scenario&&Array.isArray(scenario.events),'Invalid behavior scenario');
 assertion(['json','sqlite'].includes(storage),'Invalid test storage');
 const app=await application(repo);
 let state={...app.createDirector({now:T,limits:{tasksPerTick:1,maxGapsPerCompany:100}}),domain:'GENERAL'};
 let company=app.addTopic(state,{name:'Behavior-contract test',question:'Which evidence supports the registered observation?',conditions:'Synthetic events only; retain source, scope and review history.'},T);
 app.configureAutonomy(state,company,{enabled:true},'test-operator',T);
 const aliases={sources:{},nodes:{}},checkpoints={},eventResults=[];
 const path=join(out,scenario.id+'.'+storage);await mkdir(out,{recursive:true});
 await app.withStore(path,async(_,save)=>save(state));
 const source=alias=>{const id=aliases.sources[alias];const s=company.provenance?.sources.find(s=>s.id===id);assertion(s,'Unknown source alias: '+alias);return s;};
 const node=alias=>{const id=aliases.nodes[alias];const n=company.scientificMemory?.nodes.find(n=>n.id===id);assertion(n,'Unknown memory alias: '+alias);return n;};
 const activeQueue=()=>company.autonomy?.queue.filter(row=>!terminal.has(row.status))??[];
 function projection(kind){
  const m=company.scientificMemory,p=company.provenance;
  // Checkpoint equality concerns scientific state, not extra append-only
  // receipts of an equivalent review. Full audit history remains in the store.
  const unique=rows=>[...new Map(rows.map(row=>[JSON.stringify(sorted(row)),row])).values()];
  const nodes=(m?.nodes??[]).map(n=>({...n,reviews:[...new Map(n.reviews.map(r=>[r.version,{version:r.version,decision:r.decision}])).values()]}));
  const sources=(p?.sources??[]).map(s=>({...s,versions:s.versions.map(({observedAt,snapshotId,runId,...v})=>({...v,originHints:v.originHints.map(({kind,id,trust})=>({kind,id,trust}))}))}));
  const relations=unique((p?.relations??[]).map(({relation,sourceRefs,originId})=>({relation,sourceRefs,originId})));
  const notices=unique((p?.notices??[]).map(({sourceId,version,kind})=>({sourceId,version,kind})));
  const memory=withoutClock({nodes,sources,relations,notices});
  const queue=withoutClock({tasks:activeQueue(),gaps:company.gaps.filter(g=>g.origin==='MEMORY_CORRECTION').map(({lastAttemptAt,...g})=>g),paused:company.autonomy?.paused,enabled:company.autonomy?.enabled,nextWakeAt:company.autonomy?.nextWakeAt});
  return kind==='memory'?memory:kind==='queue'?queue:{memory,queue,paused:state.paused,usage:state.usage,policy:state.policy};
 }
 const capture=()=>({memory:projection('memory'),queue:projection('queue'),all:projection('all')});
 async function dispatch(event,index){
  const p=event.payload??{},now=T+index*1000;
  const operation=p.eventId??event.id;
  switch(event.type){
   case 'OBSERVE_SOURCE':{
    if(Object.hasOwn(aliases.sources,p.sourceId))
      assertion(source(p.sourceId).url===app.canonicalSourceUrl(p.url),'Source alias changed URL');
    const snapshot={id:'DOC-'+operation,url:p.url,content:p.content,publishDate:p.publishDate,sha256:hash(p.content),...(p.originId?{origin:{kind:'study',id:p.originId}}:{})};
    const result=app.observeRunSources(company,{id:'RUN-'+operation,research:{snapshots:[snapshot]}},now);
    const ref=result.sources[0];if(aliases.sources[p.sourceId])assertion(aliases.sources[p.sourceId]===ref.sourceId,'Source alias changed URL');
    aliases.sources[p.sourceId]=ref.sourceId;return result;
   }
   case 'RECORD_CLAIM':case 'RECORD_LESSON':{
    const kind=event.type==='RECORD_CLAIM'?'claim':'lesson';
    if(Object.hasOwn(aliases.nodes,p.nodeId))
      assertion(node(p.nodeId).kind===kind,'Memory alias changed logical identity');
    const sourceRefs=(p.sources??[]).map(alias=>{const s=source(alias);return {sourceId:s.id,version:s.latestVersion};});
    const dependsOn=(p.dependsOn??[]).map(alias=>{const n=node(alias);return {nodeId:n.id,version:n.currentVersion};});
    const result=app.recordMemory(company,{kind,key:p.nodeId,text:p.text,
     ...(p.verdict?{verdict:p.verdict}:{}),sourceRefs,dependsOn,eventId:operation},now);
    if(aliases.nodes[p.nodeId])assertion(aliases.nodes[p.nodeId]===result.nodeId,'Memory alias changed logical identity');
    aliases.nodes[p.nodeId]=result.nodeId;return result;
   }
   case 'REVIEW_NODE':{
    const n=node(p.nodeId);return app.reviewMemory(company,{nodeId:n.id,expectedVersion:p.version??n.currentVersion,decision:p.decision,
     actor:'test-operator',reason:p.reason??'Operator decision supplied by synthetic event',eventId:operation},now);
   }
   case 'SOURCE_NOTICE':{
    const s=source(p.sourceId);return app.applySourceNotice(company,{sourceId:s.id,version:p.version??s.latestVersion,kind:p.kind,
     actor:'test-operator',reason:p.reason??'Synthetic source notice',eventId:operation},now);
   }
   case 'REVIEW_LINEAGE':{
    const sources=p.sourceIds.map(source);return app.applyLineageReview(company,{sourceIds:sources.map(s=>s.id),expectedVersions:Object.fromEntries(sources.map(s=>[s.id,s.latestVersion])),
     relation:p.relation,...(p.relation==='SHARED_ORIGIN'?{originId:p.originId??'reviewed-origin:'+operation}:{}),actor:'test-operator',reason:p.reason??'Synthetic lineage review',eventId:operation},now);
   }
   case 'PLAN_NEXT':return app.planNext(state,company,now);
   case 'RESTART':{
    await app.withStore(path,async(_,save)=>save(state));
    state=await app.withStore(path,async saved=>saved);company=state.companies[0];
    app.validateMemory(company);return {restored:true,storage};
   }
   default:throw Error('Unknown behavior event: '+event.type);
  }
 }
 for(const [index,event] of scenario.events.entries()){
  const before=capture();let result=null,error=null;
  try{result=await dispatch(event,index);}catch(e){error={name:e.name,message:e.message};}
  const expectedError=event.expectError===true;
  const passed=expectedError?!!error:!error;
  eventResults.push({id:event.id,type:event.type,passed,expectedError,error,result,atomicOnError:error?same(before.all,projection('all')):null});
  await app.withStore(path,async(_,save)=>save(state));
  if(event.checkpoint)checkpoints[event.checkpoint]=capture();
 }
 function predicate(p){
  switch(p.kind){
   case 'SOURCE_VERSION_RETAINED':return !!source(p.sourceId).versions.find(v=>v.version===p.version);
   case 'SOURCE_CURRENT_VERSION':return source(p.sourceId).latestVersion===p.version;
   case 'NODE_EXISTS':return !!aliases.nodes[p.nodeId]&&!!company.scientificMemory?.nodes.find(n=>n.id===aliases.nodes[p.nodeId]);
   case 'NODE_REVIEW_REQUIRED':{
    const n=node(p.nodeId),status=app.memoryStatus(company).pendingReview.find(r=>r.nodeId===n.id);
    return (status?.status==='NEEDS_REVIEW')===p.value;
   }
   case 'NODE_ELIGIBLE_FOR_RECALL':case 'NODE_APPROVAL_VALID':return app.memoryEligibility(company,node(p.nodeId).id).eligible===p.value;
   case 'DEPENDENCY_RETAINED':return node(p.nodeId).versions.some(v=>v.dependsOn.some(ref=>ref.nodeId===node(p.dependsOnId).id));
   case 'LINEAGE_RELATION':{
    const sources=p.sourceIds.map(source),citations=sources.map(s=>{const v=s.versions.at(-1);return {url:s.url,sha256:v.sha256,sourceRef:{sourceId:s.id,version:v.version}};});
    const relation=app.sourceIndependence(company,citations);
    return p.relation==='same_origin'?relation.groups.some(g=>sources.every(s=>g.sourceIds.includes(s.id))):p.relation==='distinct_origins'?relation.sufficientIndependentEvidence:relation.status==='UNKNOWN';
   }
   case 'QUEUE_HAS_TARGET':return activeQueue().some(q=>q.targetId===node(p.targetId).id&&q.reason===p.reason);
   case 'QUEUE_TARGET_COUNT':return activeQueue().filter(q=>q.targetId===node(p.targetId).id).length===p.count;
   case 'QUEUE_EMPTY':return activeQueue().length===0;
   case 'NO_DUPLICATE_ENTITY':{
    if(p.entityKind==='source')return (company.provenance?.sources.filter(s=>s.id===source(p.id).id).length??0)===1&&new Set(company.provenance.observations.map(o=>o.eventId)).size===company.provenance.observations.length;
    if(p.entityKind==='node')return (company.scientificMemory?.nodes.filter(n=>n.id===node(p.id).id).length??0)===1&&new Set(company.scientificMemory.operations.map(o=>o.eventId)).size===company.scientificMemory.operations.length;
    if(p.entityKind==='queue')return activeQueue().filter(q=>q.targetId===node(p.id).id).length<=1;
    throw Error('Unknown entity kind');
   }
   case 'STATE_EQUIVALENT_TO_CHECKPOINT':return !!checkpoints[p.checkpoint]&&same(checkpoints[p.checkpoint][p.projection],projection(p.projection));
   default:throw Error('Unknown behavior predicate: '+p.kind);
  }
 }
 const predicateResults=[];
 for(const [kind,list] of Object.entries({required:scenario.expected.requiredStatePredicates,forbidden:scenario.expected.forbiddenStatePredicates}))for(const p of list){
  let actual=null,error=null;try{actual=predicate(p);}catch(e){error=e.message;}
  predicateResults.push({kind,predicate:p,actual,error,passed:!error&&(kind==='required'?actual===true:actual===false)});
 }
 const passed=eventResults.every(e=>e.passed&&(e.atomicOnError!==false))&&predicateResults.every(p=>p.passed);
 const result={id:scenario.id,family:scenario.family,clusterId:scenario.clusterId,storage,passed,events:eventResults,predicates:predicateResults,final:projection('all'),aliases,
  interpretation:'Structural event-contract conformance; no scientific semantic truth or model reasoning is measured.'};
 await writeFile(join(out,scenario.id+'.'+storage+'.result.json'),JSON.stringify(result,null,2)+'\n');
 return result;
}
async function main(){
 const args=process.argv.slice(2),arg=key=>{const i=args.indexOf(key);assertion(i>=0&&args[i+1],'Missing '+key);return args[i+1];};
 const repo=resolve(arg('--repo')),dataset=resolve(arg('--dataset')),out=resolve(arg('--out'));
 const bytes=await readFile(dataset),data=JSON.parse(bytes);
 assertion(data.schemaVersion===1&&Array.isArray(data.scenarios),'Invalid behavior dataset');
 await mkdir(out);let networkAttempts=0;
 const denied=()=>{networkAttempts++;throw Error('BEHAVIOR_NETWORK_DISABLED');};
 globalThis.fetch=denied;http.request=http.get=https.request=https.get=denied;
 net.connect=net.createConnection=tls.connect=net.Socket.prototype.connect=denied;syncBuiltinESMExports();
 for(const key of Object.keys(process.env))if(/^(TITAL_|GEMINI_|GOOGLE_|GCLOUD_|FIRESTORE_|PARALLEL_)/.test(key))delete process.env[key];
 const receipt={datasetSHA256:sha256(bytes),...await sourceIdentity(repo),...await evaluatorIdentity(resolve(fileURLToPath(new URL('.',import.meta.url)))),node:process.version,assigned:data.scenarios.length,storage:['json','sqlite'],modelCalls:0};
 await writeFile(join(out,'receipt.json'),JSON.stringify(receipt,null,2)+'\n');
 const results=[];
 for(const scenario of data.scenarios)for(const storage of ['json','sqlite'])results.push(await runScenario(scenario,{repo,out,storage}));
 const summary={assigned:data.scenarios.length,executions:results.length,passed:results.filter(x=>x.passed).length,failed:results.filter(x=>!x.passed).length,
  predicates:results.reduce((n,r)=>n+r.predicates.length,0),failedPredicates:results.flatMap(r=>r.predicates.filter(p=>!p.passed).map(p=>({id:r.id,storage:r.storage,...p}))),networkAttempts,modelCalls:0};
 await writeFile(join(out,'summary.json'),JSON.stringify({receipt,summary,results:results.map(({final,aliases,...r})=>r)},null,2)+'\n');
 process.stdout.write(JSON.stringify(summary,null,2)+'\n');if(summary.failed||networkAttempts)process.exitCode=1;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))await main();

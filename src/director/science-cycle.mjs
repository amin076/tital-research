// Isolated, opt-in synthetic integration worker. No provider selection or
// executable methods from stored input. The lab cannot approve evidence.
import {createHash,randomUUID} from 'node:crypto';
import {gzipSync,gunzipSync} from 'node:zlib';
import {isDeepStrictEqual} from 'node:util';
import {createDirector,validateState} from './model.mjs';
import {addTopic} from './topics.mjs';
import {limits} from './general.mjs';
import {scienceFixture} from './science-fixture.mjs';
import {tick} from './engine.mjs';
import {configureAutonomy,planNext,validateAutonomy,supervisorStatus} from './supervisor.mjs';
import {validateMemory,memoryStatus} from './memory.mjs';
import {validateProvenance} from './provenance.mjs';
import {proposeScaling,registerProtocol,recordExecution,nextObservation,validateProtocols} from './protocol.mjs';
import {initStudy,inspectStudy,advanceStudy,studyStatus} from './study.mjs';
import {studyReport} from './study-report.mjs';
import {withStore} from './store.mjs';

const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const stamp='2025-01-01T00:00:00Z';
const question='How does current change with resistance at fixed terminal voltage?';
const conditions='Ideal resistor, fixed 12 V, synthetic DC measurements';
const simulate=ohms=>12/ohms;
// Preserve the original computation and digest for restored v1 snapshots.
const legacyMethod={id:'ideal-dc-v1',implementationSHA256:sha(simulate.toString())};
const measuredCurrent=ohms=>({
  runtimeSetting:{metric:'resistance',unit:'ohm',value:ohms},
  value:12/ohms
});
const measuredMethod={id:'ideal-dc-v2',implementationSHA256:sha(measuredCurrent.toString())};
const settings=[['anchor',3],['double',6],['partial',4.5],['triple',9]];
const membersFor=method=>settings.map(([id,x])=>({id,clusterId:id,availableAt:stamp,sha256:sha(JSON.stringify({id,x,method}))}));
function design(legacy=false){
  const method=legacy?legacyMethod:measuredMethod,members=membersFor(method);
  const levels=settings.slice(1).map(([observationId,x])=>({observationId,x}));
  return proposeScaling({id:'synthetic-circuit',question,conditions,asOf:stamp,method,
    maximumAttempts:3,maximumCost:3,partitions:{development:members,evaluation:[]},
    observations:levels.map(({observationId:id})=>({id,metric:'current',unit:'A',tolerance:.01,cost:1})),
    scaling:{kind:'RATIO_SCALE_V3',...(legacy?{}:{requireRuntimeSetting:true}),sharedGainError:.03,inputMetric:'resistance',inputUnit:'ohm',
      reference:{memberId:'anchor',x:3,y:4},levels}}).protocol;
}
function initialize(now){
  const state={...createDirector({mode:'FIXTURE',limits:{tasksPerTick:1},now}),domain:'GENERAL',
    limits:limits(),reviewTasks:true,scientificControls:{schemaVersion:1,requireReviewedLineage:true},
    scienceLab:{version:1,runIds:[],pending:false,receipt:null}};
  const topic=addTopic(state,{name:'Synthetic circuit',question,conditions},now);
  configureAutonomy(state,topic,{enabled:true,paused:false},'fixture-operator',now);
  registerProtocol(topic,design(),'fixture-operator',now);
  return state;
}
function check(state){
  validateState(state);
  if(state.scienceLab?.version===2)return inspectStudy(state);
  const lab=state.scienceLab,c=state.companies[0];
  if(state.mode!=='FIXTURE'||state.domain!=='GENERAL'||lab?.version!==1||
     !state.scientificControls?.requireReviewedLineage||state.reviewTasks!==true||
     state.companies.length!==1||c.conditions!==conditions||state.policy.tasksPerTick!==1||
     typeof lab.pending!=='boolean'||!Array.isArray(lab.runIds)||new Set(lab.runIds).size!==lab.runIds.length||
     lab.runIds.some(id=>!/^RUN-[a-f0-9-]{36}$/.test(id))||
     state.runs.some(r=>!lab.runIds.includes(r.id)||r.companyId!==c.id)||
     state.runs.length+(state.archivedRuns??0)!==lab.runIds.length)
    throw Error('Unexpected synthetic workspace');
  validateAutonomy(c);validateMemory(c);validateProvenance(c);validateProtocols(c);
  if(c.protocols.records.length!==1||!isDeepStrictEqual(c.protocols.records[0].spec,design(c.protocols.records[0].spec.method.id===legacyMethod.id)))
    throw Error('Unregistered synthetic experiment');
  return c;
}
function measure(topic,now){
  const p=topic.protocols.records[0],plan=nextObservation(topic,p.id);
  const proposal=plan.robustDesign??plan;
  const id=proposal.status==='PROPOSED'?proposal.observationId:proposal.challenge?.observationId;
  if(!id||p.attempts.some(a=>a.conformance!=='MATCHES_REGISTERED_METADATA'))return null;
  const level=p.spec.scaling.levels.find(l=>l.observationId===id);
  const method=p.spec.method,members=membersFor(method);
  const sample=method.id===legacyMethod.id?{value:simulate(level.x)}:measuredCurrent(level.x);
  const receipt={id:'reading-'+id,protocolId:p.id,protocolSHA256:p.sha256,observationId:id,
    methodId:method.id,implementationSHA256:method.implementationSHA256,conditions,
    partition:'development',exitCode:0,cost:1,inputData:[members.find(m=>m.id===id)],
    fittedOnIds:['anchor'],setting:{metric:'resistance',unit:'ohm',value:level.x},
    ...(sample.runtimeSetting?{runtimeSetting:sample.runtimeSetting}:{}),
    result:{metric:'current',unit:'A',value:sample.value}};
  return recordExecution(topic,receipt,'fixture-operator',now).id;
}
const maxBytes=32000000;
async function snapshot(state,readRun){
  const {archivedRuns,archivedPending,runs,...root}=state;
  const byId=new Map(runs.map(r=>[r.id,r]));
  const full={...root,scienceLab:{...root.scienceLab,receipt:null,pending:false},runs:[]};
  for(const id of root.scienceLab.runIds){
    const run=byId.get(id)??await readRun?.(id);
    if(run?.id!==id)throw Error('Missing historical run');
    full.runs.push(run);
  }
  check(full);
  const raw=Buffer.from(JSON.stringify(full));
  if(raw.length>maxBytes)throw Error('Synthetic backup capacity exceeded');
  const bytes=gzipSync(raw);
  return {bytes,sha:sha(bytes)};
}
// The receipt must come from trusted metadata, never the downloaded object.
export function verifyScienceSnapshot(bytes,receipt){
  if(!Buffer.isBuffer(bytes)||sha(bytes)!==receipt?.sha||bytes.length!==receipt.size)
    throw Error('Invalid snapshot digest or length');
  const state=JSON.parse(gunzipSync(bytes,{maxOutputLength:maxBytes}));
  check(state);
  if(!isDeepStrictEqual(state.runs.map(r=>r.id),state.scienceLab.runIds))throw Error('Incomplete history');
  return state;
}
export async function restoreScienceSnapshot(path,bytes,receipt){
  if(path.startsWith('firestore:'))throw Error('Restore only to a new local store');
  const state=verifyScienceSnapshot(bytes,receipt);
  return withStore(path,async(old,save)=>{
    if(old)throw Error('Refusing to replace existing research');
    await save(state);
    return {restoredRuns:state.runs.length,scientificStatus:'UNVERIFIED'};
  });
}
export async function scienceCycle(path,command,{clock=Date.now,upload,study}={}){
  if(!['init','init-study','report-study','tick','pause','resume','status','backup'].includes(command))throw Error('Unknown science command');
  const cloud=path.startsWith('firestore:');
  if(cloud&&!/^firestore:science-lab-[a-z0-9-]{1,48}$/.test(path))throw Error('Isolated synthetic workspace required');
  if(cloud&&!['status','report-study'].includes(command)&&!upload)throw Error('Archive required');
  return withStore(path,async(state,save,readRun)=>{
    if(command==='init'||command==='init-study'){
      if(state)throw Error('Workspace already initialized');
      state=command==='init-study'?initStudy(study,clock()):initialize(clock());
    }
    if(!state)throw Error('Explicit science-init required');
    const c=check(state),lab=state.scienceLab;
    if(command==='report-study'){
      if(lab.version!==2)throw Error('Study workspace required');
      return studyReport(state);
    }
    const checkpoint=async()=>{
      for(const r of state.runs)if(!lab.runIds.includes(r.id))lab.runIds.push(r.id);
      lab.pending=true;
      await save(state);
    };
    async function archive(){
      if(!upload||!lab.pending)return;
      // Legacy pending stores can carry invalidated memory with no queue.
      // Persist the reconciled identifiers before freezing the retry bytes.
      // Losing another acknowledgement must not create new correction IDs.
      if(work==='BACKUP_RETRY')await save(state);
      const packed=await snapshot(state,readRun);
      const name='science-lab/'+(cloud?path.slice(10):'local')+'/'+randomUUID()+'-'+packed.sha+'.json.gz';
      const receipt=await upload(name,packed.bytes);
      if(receipt?.name!==name||typeof receipt.generation!=='string'||!/^[1-9]\d{0,24}$/.test(receipt.generation)||
         ![packed.bytes.length,String(packed.bytes.length)].includes(receipt.size))
        throw Error('Invalid science backup receipt');
      lab.receipt={name,sha:packed.sha,size:packed.bytes.length,generation:String(receipt.generation)};
      lab.pending=false;
      await save(state);
    }
    let work='NONE',reading=null;
    if(command==='init'||command==='init-study'||command==='backup'||command==='pause'||command==='resume'){
      if(command==='pause'||command==='resume')state.paused=command==='pause';
      if(command==='backup'&&!upload)throw Error('Archive required');
      await checkpoint();
    }else if(command==='tick'){
      if(lab.pending&&upload)work='BACKUP_RETRY';
      else if(lab.version===2){
        ({work,reading=null}=advanceStudy(state,c,clock()));
        if(['RESERVED','MEASURED'].includes(work))await checkpoint();
      }
      else if(state.paused||c.autonomy?.paused||!c.autonomy?.enabled)work='PAUSED';
      else{
        const before=JSON.stringify(c);
        const next=planNext(state,c,clock());
        const interrupted=state.runs.some(r=>r.status==='RUNNING');
        work=next.action;
        if(interrupted||['RESEARCH','RECHECK_MEMORY'].includes(work)){
          const result=await tick(state,scienceFixture,checkpoint,{clock,onlyGapId:next.gapId});
          work=result.runs.length?'RESEARCH_RECORDED':result.reason;
        }
        if(!interrupted&&!['WAIT_BUDGET','WAIT_NEW_EVIDENCE','PAUSED','MANUAL'].includes(next.action))
          reading=measure(c,clock());
        if(before!==JSON.stringify(c)||interrupted)await checkpoint();
      }
    }
    if(command!=='status')await archive();
    if(lab.version===2)return {...studyStatus(state),work,reading,paused:state.paused,
      backupPending:lab.pending,receipt:lab.pending?null:lab.receipt};
    const memory=memoryStatus(c),protocol=c.protocols.records[0];
    return {work,reading,paused:state.paused,runs:lab.runIds.length,attempts:protocol.attempts.length,
      review:memory.counts,supervisor:supervisorStatus(c).phase,scientificStatus:'UNVERIFIED',
      next:nextObservation(c,protocol.id,{comparePortfolio:true}),backupPending:lab.pending,receipt:lab.pending?null:lab.receipt};
  });
}

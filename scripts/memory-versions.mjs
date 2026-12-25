// Offline, synthetic development cases for the application memory and control paths.
// Retain each failed expectation. No registered evaluation material is loaded.
import {mkdtemp,rm,readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {isDeepStrictEqual} from 'node:util';
import {createDirector} from '../src/director/model.mjs';
import {addTopic,reviewLesson} from '../src/director/topics.mjs';
import {withStore} from '../src/director/store.mjs';
import {scientificActions} from '../src/director/research-controls.mjs';
import {observeRunSources,rememberRun,recordMemory,reviewMemory,recallMemory,memoryEligibility,validateMemory} from '../src/director/memory.mjs';
import {sha256,sourceIdentity} from '../evaluation/identity.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const T=Date.parse('2026-10-01T00:00:00Z');
const operator={actor:'synthetic reviewer'};
function fixture(){
  const state={...createDirector({now:T}),domain:'GENERAL'};
  const topic=addTopic(state,{name:'Photometer record',question:'What did the photometer report?',conditions:'Synthetic dry chamber'},T);
  const content='The dry-chamber photometer registered 17 pulses.';
  const snapshot={id:'measurement',url:'https://instrument.example.org/record',content,
    publishDate:'2026-09-30',sha256:sha256(content)};
  const run={id:'observation',research:{snapshots:[snapshot]},findings:[{claimId:'pulse',text:content,verdict:'SUPPORTED',
    citations:[{url:snapshot.url,sha256:snapshot.sha256,excerpt:content}]}]};
  observeRunSources(topic,run,T);
  return {state,topic,run};
}
const checkReview=(t,r,decision='APPROVE',eventId='reviewed')=>reviewMemory(t,{nodeId:r.nodeId,expectedVersion:r.version,
  decision,eventId,...operator,reason:'Checked this observation'},T+20);
async function refused(fn,why){
  try{await fn();return false;}catch(e){if(!why.test(e.message))throw e;return true;}
}
export async function exercise(path){
  const checks={};
  const {state,topic,run}=fixture();
  topic.lessons.push({runId:run.id,text:'Keep the chamber dry.',status:'PENDING'});
  const stored=rememberRun(topic,run,T+1),claim=stored.findings[0],lesson=stored.derived[0];
  const find=(c,r)=>c.scientificMemory.nodes.find(x=>x.id===r.nodeId);
  const original=structuredClone(find(topic,claim).versions[0]);
  checks.write_receipt=!!claim.writeReceipt&&isDeepStrictEqual(claim.writeReceipt,run.findings[0].memoryReceipt);
  checkReview(topic,claim);
  const revisedLesson=recordMemory(topic,{kind:'lesson',key:find(topic,lesson).key,text:'Check humidity and calibration.',
    dependsOn:[claim.nodeId],eventId:'replacement-lesson'},T+25);
  checks.never_approve_replacement_from_original_lesson=await refused(
    ()=>reviewLesson(state,topic.id,run.id,'APPROVE',operator.actor,'Approve the original lesson',T+26),/Stale|Invalid lesson|superseded/i);
  checks.replacement_lesson_pending=!memoryEligibility(topic,revisedLesson.nodeId).eligible;
  await withStore(path,async(_,save)=>save(state));
  const actions=scientificActions(path);
  const request=(name,input,who=operator)=>{
    const [schema,fn]=actions['research_memory'+name];
    return fn(schema.parse({topicId:topic.id,...input}),who);
  };
  const spec={nodeId:claim.nodeId,expectedVersion:1,verdict:'SUPPORTED',sourceRefs:claim.sourceRefs,
    dependsOn:[],text:'17 pulses were reported only in the dry chamber.',reason:'Limit the statement to the chamber.',eventId:'narrow-scope'};
  const first=(await request('_revision',spec)).result;
  checks.new_version_pending=first.version===2&&first.status==='PENDING';
  checks.revision_receipt=first.writeReceipt?.version===2&&first.writeReceipt?.eventId===spec.eventId;
  const replay=(await request('_revision',spec)).result;
  checks.identical_retry_once=replay.replayed&&replay.version===2;
  checks.changed_reason_rejected=await refused(()=>request('_revision',{...spec,reason:'Different motivation'}),/reused|mismatch|conflict/i);
  checks.changed_actor_rejected=await refused(()=>request('_revision',spec,{actor:'other operator'}),/reused|mismatch|conflict/i);
  checks.changed_base_rejected=await refused(()=>request('_revision',{...spec,expectedVersion:2}),/reused|mismatch|conflict|stale/i);
  checks.stale_proposal_rejected=await refused(()=>request('_revision',{...spec,eventId:'late'}),/stale/i);
  const review={nodeId:claim.nodeId,expectedVersion:1,decision:'APPROVE',reason:'Stale request',eventId:'late-review'};
  checks.stale_approval_rejected=await refused(()=>request('_review',review),/stale/i);
  const read=()=>withStore(path,async s=>s.companies[0]);
  const after=await read();
  checks.previous_version_unchanged=isDeepStrictEqual(find(after,claim).versions[0],original);
  checks.quarantined_descendant=!memoryEligibility(after,lesson.nodeId).eligible;
  checks.no_premature_recall=recallMemory(after,'pulses').claims.length===0;
  const retry=rememberRun(structuredClone(after),structuredClone(run),T+60);
  checks.derived_retry_targets_original=retry.derived[0].version===lesson.version&&retry.derived[0].replayed;
  const stale=structuredClone(after);
  stale.lessons.push({runId:'late-note',text:'Record the original observed setup.',status:'PENDING',basedOnClaimIds:['pulse']});
  const late=rememberRun(stale,{id:'late-note',research:{snapshots:[]},findings:[]},T+61).derived[0];
  checks.late_note_pinned=find(stale,late).versions.at(-1).dependsOn[0].version===1&&!memoryEligibility(stale,late.nodeId).eligible;
  await request('_review',{...review,eventId:'approve-correction',expectedVersion:2,reason:'Checked revised scope'});
  const approved=await read();
  checks.only_revised_text_recalled=isDeepStrictEqual(recallMemory(approved,'pulses').claims.map(x=>x.text),[spec.text]);
  checks.old_approval_no_longer_eligible=!memoryEligibility(approved,claim.nodeId,1).eligible;
  const reject={...review,decision:'REJECT',eventId:'reject-earlier',reason:'Original lacked scope'};
  const result=(await request('_review',reject)).result;
  checks.historical_rejection_targets_v1=result.historical&&result.reviewedVersion===1&&result.version>2;
  const repeated=(await request('_review',reject)).result;
  const restored=await read();
  checks.historical_replay_once=repeated.replayed&&find(restored,claim).reviews.filter(r=>r.eventId===reject.eventId).length===1;
  checks.recheck_after_rejection=!memoryEligibility(restored,claim.nodeId).eligible&&recallMemory(restored,'pulses').claims.length===0;
  const old=(await request('_revision',spec)).result;
  checks.durable_original_receipt=old.replayed&&old.currentVersion>2&&!!old.writeReceipt&&isDeepStrictEqual(old.writeReceipt,first.writeReceipt);
  checks.valid_after_restart=validateMemory(await read()).valid;
  return {checks,passed:Object.values(checks).filter(Boolean).length,total:Object.keys(checks).length,
    failed:Object.keys(checks).filter(k=>!checks[k])};
}

if(process.argv[1]===fileURLToPath(import.meta.url)){
  const dir=await mkdtemp(join(tmpdir(),'tital-versioning-'));
  try{
    const sourceSHA256=(await sourceIdentity(root)).repositorySourceSHA256;
    const result={scope:'Synthetic development. The two storage paths replay the same scenarios. No model calls or external data.',
      node:process.version,sourceSHA256,scriptSHA256:sha256(await readFile(fileURLToPath(import.meta.url))),stores:{}};
    for(const ext of ['json','sqlite'])result.stores[ext]=await exercise(join(dir,'state.'+ext));
    if(sourceSHA256!==(await sourceIdentity(root)).repositorySourceSHA256)throw Error('Source changed during the run');
    await writeFile(process.argv[2],JSON.stringify(result,null,2)+'\n',{flag:'wx'});
    for(const [ext,row] of Object.entries(result.stores)){
      console.log(ext,row.passed,row.total,row.failed);
      if(row.failed.length)process.exitCode=1;
    }
  }finally{await rm(dir,{recursive:true,force:true});}
}

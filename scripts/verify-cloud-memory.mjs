// A bounded synthetic storage check. No scheduler, live research, deployment,
// provider key, IAM edit, existing workspace, document listing or user input.
import {randomUUID} from 'node:crypto';
import {mkdtemp,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL,fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {GoogleAuth} from 'google-auth-library';
import {withStore} from '../src/director/store.mjs';
import {scienceCycle,restoreScienceSnapshot} from '../src/director/science-cycle.mjs';
import {scienceUpload,downloadScienceArchive,withVerificationWriter} from '../src/director/research-store.mjs';
import {applySourceNotice,memoryEligibility} from '../src/director/memory.mjs';
import {sourceIdentity} from '../evaluation/identity.mjs';

const project='tital-research-234612f6c9';
const database='research-memory';
const writerEmail='research-worker@'+project+'.iam.gserviceaccount.com';
const isTest=()=>process.env.GOOGLE_CLOUD_PROJECT==='demo-tital'&&
  /^127\.0\.0\.1:\d+$/.test(process.env.FIRESTORE_EMULATOR_HOST||'');

async function probe(bucket,writer,reader,transport,space='science-lab-'+randomUUID()){
  const path='firestore:'+space;
  const upload=scienceUpload(bucket,writer,transport);
  const run=op=>scienceCycle(path,op,{upload});
  const init=await run('init');
  assert.ok(!init.backupPending&&init.runs===0);
  const first=await run('tick');
  assert.equal(first.runs,1);
  assert.equal(first.attempts,1);
  assert.equal((await run('pause')).paused,true);
  const targets=await withStore(path,async(state,save)=>{
    assert.equal(state.mode,'FIXTURE');
    const c=state.companies[0];
    const change=applySourceNotice(c,{sourceId:c.provenance.sources[0].id,version:1,
      kind:'CORRECTION',actor:'storage-check',reason:'Synthetic reference calibration change',eventId:'storage-correction'},Date.now());
    await save(state);
    assert.equal(state.scienceLab.pending,true);
    return change.invalidatedNodeIds.sort();
  });
  assert.equal(targets.length,2);
  const saved=await run('tick');
  assert.equal(saved.work,'BACKUP_RETRY');
  assert.equal(saved.runs,1);
  assert.equal(saved.attempts,1);
  assert.equal(saved.backupPending,false);
  const reopened=await run('status');
  assert.deepEqual(reopened.receipt,saved.receipt);
  assert.ok(reopened.paused&&!reopened.backupPending);
  const bytes=await downloadScienceArchive(bucket,space,reopened.receipt,reader,transport);
  const dir=await mkdtemp(join(tmpdir(),'tital-recovery-'));
  try{
    const local=join(dir,'recovered.sqlite');
    const restored=await restoreScienceSnapshot(local,bytes,reopened.receipt);
    assert.equal(restored.restoredRuns,1);
    const inspect=async (state,_save,readRun)=>{
      assert.equal(state.paused,true);
      const c=state.companies[0];
      assert.deepEqual(c.autonomy.queue.map(row=>row.targetId).sort(),targets);
      for(const id of targets)assert.equal(memoryEligibility(c,id).eligible,false);
      // Completed Firestore runs are stored separately. A matching list of
      // IDs cannot establish that the referenced history still exists.
      const ids=state.scienceLab.runIds;
      assert.equal(ids.length,1);
      const run=await readRun(ids[0]);
      assert.equal(run?.id,ids[0],'Missing stored run');
      const protocol=c.protocols.records[0];
      assert.equal(protocol.attempts.length,1);
      assert.equal(protocol.attempts[0].id,first.reading);
      assert.equal(protocol.attempts[0].conformance,'MATCHES_REGISTERED_METADATA');
      assert.ok(Object.values(state.usage).some(day=>day.calls>0));
      return {run,protocol,queue:c.autonomy.queue,usage:state.usage};
    };
    const recovered=await withStore(local,inspect);
    assert.deepEqual(recovered,await withStore(path,inspect),'Recovered history, protocol, queue or usage changed');
    assert.equal((await scienceCycle(local,'tick')).work,'PAUSED');
    // Exercise continuation only on disposable SQLite. The cloud record
    // stays paused at exactly one reading and receives no extra uploads.
    assert.equal((await scienceCycle(local,'resume')).paused,false);
    const continued=await scienceCycle(local,'tick');
    assert.equal(continued.attempts,2);
    assert.ok(continued.reading&&continued.reading!==first.reading);
    await scienceCycle(local,'pause');
    const final=await scienceCycle(local,'status');
    assert.equal(final.paused,true);
    assert.equal(final.attempts,2);
    await withStore(local,async(state,_save,readRun)=>{
      assert.deepEqual(await readRun(recovered.run.id),recovered.run);
      assert.deepEqual(state.companies[0].protocols.records[0].attempts[0],recovered.protocol.attempts[0]);
    });
    return {runs:1,readings:1,corrections:targets.length,paused:true,restored:true,
      workspace:space,archiveSHA256:reopened.receipt.sha,generation:reopened.receipt.generation,
      scientificStatus:'UNVERIFIED',releaseAuthorized:false};
  }finally{await rm(dir,{recursive:true,force:true});}
}

// This entry point never attributes an identity or issues a live receipt by
// itself. The operator runner must establish the two principals independently.
export async function verifyWithScopedWriter(space,authClient,writer,reader){
  requireTarget(process.env);
  return withVerificationWriter(space,authClient,
    ()=>probe(project+'-documents-v2',writer,reader,fetch,space));
}

// The injected path can never emit a live verification.
export async function emulateMemoryCheck(writer,reader,transport){
  if(!isTest()||typeof transport!=='function')throw Error('Local emulator and synthetic transport required');
  return {...await probe('demo-tital-documents-v2',writer,reader,transport),live:false};
}
export function requireTarget(env){
  if(env.GOOGLE_CLOUD_PROJECT!==project||env.DATABASE!==database||
     (env.PROJECT_ID&&env.PROJECT_ID!==project)||env.TITAL_PRODUCTION==='1'||
     env.FIRESTORE_EMULATOR_HOST||env.STORAGE_EMULATOR_HOST||env.GOOGLE_API_USE_MTLS_ENDPOINT==='always')
    throw Error('Unexpected cloud target');
}
async function live(){
  let stage='configuration';
  try{
    if(process.argv.length!==3||process.argv[2]!=='--live-synthetic')throw Error('Explicit storage check required');
    requireTarget(process.env);
    // Storage can be checked independently of scientific acceptance.
    // Bind its own receipt to the actual runtime, including development drift.
    stage='source';
    const identify=async()=>(await sourceIdentity(fileURLToPath(new URL('../',import.meta.url)))).repositorySourceSHA256;
    const sourceSHA256=await identify();
    stage='existing-writer';
    const writer=new GoogleAuth({scopes:['https://www.googleapis.com/auth/devstorage.read_write']});
    if((await writer.getCredentials()).client_email!==writerEmail)throw Error('Unexpected writer');
    stage='existing-reader';
    // Require an independently provisioned, read-only recovery identity.
    // Do not grant read access to the create-only worker.
    const config=process.env.TITAL_RECOVERY_CREDENTIALS;
    if(!config)throw Error('Missing recovery identity');
    const reader=new GoogleAuth({keyFilename:config,scopes:['https://www.googleapis.com/auth/devstorage.read_only']});
    const mail=(await reader.getCredentials()).client_email;
    if(!mail||mail===writerEmail)throw Error('Unexpected reader');
    if(!await reader.getAccessToken()||!await writer.getAccessToken())throw Error('Identity unavailable');
    stage='isolated-storage';
    const result=await probe(project+'-documents-v2',writer,reader,fetch);
    stage='source-confirmation';
    assert.equal(await identify(),sourceSHA256);
    console.log(JSON.stringify({...result,live:true,sourceSHA256}));
  }catch{
    console.error(JSON.stringify({live:false,completed:false,stage,releaseAuthorized:false}));
    process.exitCode=2;
  }
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await live();

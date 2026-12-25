// One fixed-target software cutover. No job execution, data migration, IAM or schedule edits.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {setTimeout as sleep} from 'node:timers/promises';
import {google,root,site,project,production,sha} from '../staging/inspect.mjs';
import {inspectPilot} from '../../scripts/pilot-health.mjs';

const region='australia-southeast1', worker='research-worker@'+project+'.iam.gserviceaccount.com';
const run='https://run.googleapis.com/v2/projects/'+project+'/locations/'+region+'/';
const origin='https://'+site+'.web.app', endpoint='https://tital-api-891170111945.'+region+'.run.app';
const target='sites/'+site, channel=root+target+'/channels/live';
const current=process.env.GITHUB_SHA, image=process.env.DEPLOY_IMAGE;
const repo=region+'-docker.pkg.dev/'+project+'/research/director@sha256:';
const digest=value=>typeof value==='string' && value.startsWith(repo) && /^[a-f0-9]{64}$/.test(value.slice(repo.length));
const gc=(...args)=>execFileSync('gcloud',['--project='+project,'--quiet',...args],{encoding:'utf8',stdio:['ignore','pipe','inherit'],timeout:300000});
const updateJob=id=>gc('run','jobs','update','research-v2','--region='+region,'--image='+id);
const updateAPI=(id,profile)=>gc('run','services','update','tital-api','--region='+region,'--image='+id,
  profile?'--update-env-vars=TITAL_PILOT_PROFILE='+profile:'--remove-env-vars=TITAL_PILOT_PROFILE');
const api=()=>google(run+'services/tital-api');
const job=()=>google(run+'jobs/research-v2');
const live=async()=>version((await google(channel)).release.version.name);
const revision=s=>s.latestReadyRevision.split('/').at(-1);
function version(name){
  const v=name.replace(/^projects\/(891170111945|tital-research-234612f6c9)\//,'');
  assert(v.startsWith(target+'/versions/') && /^[a-zA-Z0-9_-]+$/.test(v.slice((target+'/versions/').length)),'Wrong site');
  return v;
}
async function release(name,message){
  const result=await google(root+target+'/releases?versionName='+version(name),'POST',{message});
  assert.equal(version(result.version.name),name);
}
async function retry(label,check){
  for(const delay of [0,2,4,7,12,18,25]){
    if(delay)await sleep(delay*1000);
    try{return await check()}catch(err){if(delay===25)throw err;}
    console.log('Waiting for',label);
  }
}
function runtime(record,isAPI){
  const t=isAPI?record.template:record.template.template;
  assert(t.serviceAccount===worker && t.containers.length===1,'Unexpected worker account or container count');
  const c=t.containers[0], env=Object.fromEntries((c.env||[]).map(x=>[x.name,x.value]));
  assert(digest(c.image),'Image not pinned to director repository');
  assert(env.DATABASE==='research-memory' && env.PROJECT_ID===project,'Unexpected data target');
  if(isAPI){
    assert(c.command?.[0]==='node' && c.args?.[0]==='src/director/web-api.mjs','Unexpected API entrypoint');
    assert(record.trafficStatuses?.some(x=>x.percent===100 && x.revision?.split('/').at(-1)===revision(record)),'Expected 100% on the ready revision');
    assert(record.traffic?.some(x=>x.percent===100 && x.type==='TRAFFIC_TARGET_ALLOCATION_TYPE_LATEST'),'Expected automatic latest traffic');
  }else{
    assert(record.terminalCondition?.state==='CONDITION_SUCCEEDED','Job not ready');
  }
  return {image:c.image,profile:env.TITAL_PILOT_PROFILE};
}
const http=(url,opts={})=>fetch(url,{...opts,signal:AbortSignal.timeout(20000),redirect:'error'});
async function page(rev,expected){
  const res=await http(origin+'/?verify='+rev+'&time='+Date.now(),{headers:{'Cache-Control':'no-cache'}});
  const html=await res.text();
  assert(res.ok && html.includes('data-revision="'+rev+'"'),'Unexpected Hosting revision');
  if(expected)assert(sha(html)===sha(expected),'Hosting bytes differ');
  return html;
}
async function health(expected){
  const response=await http(endpoint+'/health',{headers:{Origin:origin}});
  const h=await response.json();
  assert(response.ok && h.service==='tital','API unavailable');
  if(expected){
    assert(inspectPilot(h,expected).profileMatches,'Wrong engine, model profiles or revision');
    assert.equal(response.headers.get('access-control-allow-origin'),origin);
  }
  const denied=await http(endpoint+'/api/status',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:'{}'});
  assert.equal(denied.status,401);
}
async function prepare(html){
  const bytes=gzipSync(html),hash=sha(bytes);
  const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
  const name=version((await google(root+target+'/versions','POST',{config:{headers:[{glob:'**',headers}]}})).name);
  const {uploadRequiredHashes=[],uploadUrl}=await google(root+name+':populateFiles','POST',{files:{'/index.html':hash}});
  if(uploadRequiredHashes.length){
    assert.deepEqual(uploadRequiredHashes,[hash]);
    assert.equal(uploadUrl,'https://upload-firebasehosting.googleapis.com/upload/'+name+'/files');
    await google(uploadUrl+'/'+hash,'POST',bytes);
  }
  const ready=await google(root+name+'?updateMask=status','PATCH',{status:'FINALIZED'});
  assert.equal(ready.status,'FINALIZED');
  return name;
}

assert(digest(image) && /^[a-f0-9]{40}$/.test(current));
execFileSync('bash',['.github/rollout/verify.sh'],{stdio:'inherit'});
process.env.STAGE_GOOGLE=gc('auth','print-access-token').trim();
const oldService=await api(), oldJob=await job(), oldWeb=await live();
assert.equal(revision(oldService),'tital-api-00020-qcq');
const oldAPI=runtime(oldService,true), oldWorker=runtime(oldJob,false);
assert(!oldAPI.profile);
assert.equal(oldAPI.image,repo+'3c57c42bda79b2d048222c8ee7487ca0458048d5724cb2276f17d0b7f6d36b2a');
assert.equal(oldWorker.image,repo+'ed849a912d886a7aefb0d47ce1ab5bc8b757ea3e6fd513d6dd1b2d6c52da85b6');
assert.equal(oldWeb,target+'/versions/027f49a2b97c1e6a');
const previousAttempt=await google(run+'services/tital-api/revisions/tital-api-00019-n9n');
console.log('RESOLVED_MANIFEST',previousAttempt.containers[0].image===image,'worker',previousAttempt.serviceAccount===worker);
const oldHTML=await retry('previous site',()=>page(production));
await retry('previous API',()=>health());
const config=await (await http(origin+'/__/firebase/init.json')).json();
assert(config.projectId===project && config.apiKey,'Firebase app missing');
console.log('BASELINE',oldWeb,revision(oldService),oldAPI.image,oldWorker.image);
const html=readFileSync('web/index.html','utf8').replaceAll('__REVISION__',current);
assert(html.includes(endpoint) && html.includes('data-revision="'+current+'"'));
const next=await prepare(html);
console.log('PREPARED',next,image);
let changedJob=false,changedAPI=false,changedWeb=false;
try{
  assert.equal((await job()).generation,oldJob.generation);
  changedJob=true;
  updateJob(image);
  const verifyJob=async()=>{
    const now=await job();
    assert(now.uid===oldJob.uid && runtime(now,false).image===image,'Worker image mismatch');
    assert.equal(now.executionCount,oldJob.executionCount);
    return now.generation;
  };
  console.log('WORKER_READY',await retry('job readiness',verifyJob),'no execution');
  assert.equal((await api()).generation,oldService.generation);
  changedAPI=true;
  updateAPI(image,'document-v2');
  const verifyAPI=async()=>{
    const now=await api(), state=runtime(now,true);
    assert(now.uid===oldService.uid && state.image===image && state.profile==='document-v2','API image or profile mismatch');
    const rev=revision(now);
    assert.notEqual(rev,revision(oldService));
    const detail=await google(run+'services/tital-api/revisions/'+rev);
    assert(detail.serviceAccount===worker,'Active revision identity mismatch');
    const running=detail.containers[0].image;
    if(running!==image)console.log('Active revision image suffix',running?.match(/sha256:[a-f0-9]{64}$/)?.[0]??'unavailable');
    assert(running===image,'Active revision image mismatch');
    await health(rev);
    return rev;
  };
  const rev=await retry('API readiness',verifyAPI);
  console.log('API_READY',rev,'100% document-v2 free, anonymous 401');
  assert.equal(await live(),oldWeb);
  changedWeb=true;
  await release(next,'Operator software upgrade '+current);
  await retry('Hosting publication',async()=>{assert.equal(await live(),next);await page(current,html)});
  await retry('final checks',async()=>{await verifyJob();assert.equal(await verifyAPI(),rev)});
  console.log('PRODUCTION_VERIFIED',origin,current,next,rev,image);
}catch(error){
  // Restore only our own updates. Do not touch a newer, independent deployment.
  const restore=async(label,fn)=>{
    try{await fn();console.log('RESTORED',label)}
    catch(e){console.error('::error::Check recovery of '+label+' ('+e.name+')')}
  };
  if(changedWeb)await restore('Hosting',async()=>{
    if(await live()===next)await release(oldWeb,'Restore previous site after failed upgrade');
    await retry('restore web',()=>page(production,oldHTML));
  });
  if(changedAPI)await restore('API',async()=>{
    const state=await api();
    if(state.uid===oldService.uid && state.template.containers[0].image===image)updateAPI(oldAPI.image,oldAPI.profile);
    await retry('restore API',async()=>{assert.equal(runtime(await api(),true).image,oldAPI.image);await health()});
  });
  if(changedJob)await restore('worker',async()=>{
    const state=await job();
    if(state.uid===oldJob.uid && state.template.template.containers[0].image===image)updateJob(oldWorker.image);
    await retry('restore worker',async()=>assert.equal(runtime(await job(),false).image,oldWorker.image));
  });
  throw error;
}

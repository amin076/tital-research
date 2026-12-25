import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';

export const project='tital-research-234612f6c9',site=project+'-ui';
export const candidate='c0313c2ce609133d21330e163a9e5febee6d0ed7';
export const production='686824a120957d7c3085f058a98c11e79598657c';
export const root='https://firebasehosting.googleapis.com/v1beta1/';
export const sha=b=>createHash('sha256').update(b).digest('hex');
const runBase='https://run.googleapis.com/v2/projects/'+project+'/locations/australia-southeast1/';
const specific=new Set(['firebasehosting.googleapis.com','upload-firebasehosting.googleapis.com','cloudresourcemanager.googleapis.com','run.googleapis.com']);
export async function google(url,method='GET',data){
  const u=new URL(url);
  assert(u.protocol==='https:' && specific.has(u.host) && !u.username && !u.password);
  const token=process.env.STAGE_GOOGLE;
  if(!token)throw Error('Missing short-lived CI credentials');
  const raw=Buffer.isBuffer(data);
  const result=await fetch(url,{method,redirect:'error',signal:AbortSignal.timeout(35000),
    headers:{Authorization:'Bearer '+token,'Content-Type':raw?'application/octet-stream':'application/json'},
    body:raw?data:JSON.stringify(data)});
  if(!result.ok){
    const message=await result.json().catch(()=>({}));
    const reason=message?.error?.status;
    const desc=typeof reason==='string'&&/^[A-Z_]{1,50}$/.test(reason)?reason:'rejected';
    throw Object.assign(Error(u.hostname+' '+method+' '+result.status+' '+desc),{status:result.status});
  }
  return raw?null:result.json();
}
export async function baseline(){
  const live=await google(root+'sites/'+site+'/channels/live');
  const release=live.release;
  assert(release?.name && release.version?.name,'Live channel identifiers missing');
  const page=await fetch('https://'+site+'.web.app/?guard='+Date.now(),{redirect:'error',signal:AbortSignal.timeout(25000)});
  const html=await page.text();
  assert(page.ok && html.includes('data-revision="'+production+'"'),'Unexpected live revision');
  const api=await google(runBase+'services/tital-api?fields=uid,generation,latestReadyRevision,traffic');
  const job=await google(runBase+'jobs/research-v2?fields=uid,generation');
  assert(api.uid && api.generation && api.latestReadyRevision && job.uid && job.generation,'Missing Cloud Run metadata');
  const health=await fetch('https://tital-api-891170111945.australia-southeast1.run.app/health',{redirect:'error',signal:AbortSignal.timeout(20000)});
  assert(health.ok && (await health.json()).service==='tital','Existing API health failed');
  const fingerprint=sha(JSON.stringify([release.name,release.version.name,sha(html),api,job]));
  console.log('PRODUCTION_CHECK',production,api.latestReadyRevision.split('/').at(-1),'healthy',fingerprint);
  return fingerprint;
}
export async function capabilities(){
  const permissions=['run.services.create','iam.serviceAccounts.create','iam.serviceAccounts.actAs','firebasehosting.channels.create','firebasehosting.versions.create'];
  const r=await google('https://cloudresourcemanager.googleapis.com/v1/projects/'+project+':testIamPermissions','POST',{permissions});
  const grants=Object.fromEntries(permissions.map(p=>[p,r.permissions?.includes(p)??false]));
  console.log('STAGING_CAPABILITIES',JSON.stringify(grants));
  return grants;
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  await capabilities();
  await baseline();
}

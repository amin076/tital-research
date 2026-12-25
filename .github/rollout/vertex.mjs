// One reviewed change to the existing web service. No actions on the database,
// job, scheduler, Hosting, IAM policies or user accounts.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {setTimeout as sleep} from 'node:timers/promises'
import {google,project,site} from '../staging/inspect.mjs'
const region='australia-southeast1'
const repo=region+'-docker.pkg.dev/'+project+'/research/director@sha256:'
const prior=repo+'5dc125537d8a16565c3649f211e90ed48f2efa9b2dcbe78f60ed0e6bb7341f3c'
const image=process.env.DEPLOY_IMAGE
assert(image?.startsWith(repo)&&/^[a-f0-9]{64}$/.test(image.slice(repo.length))&&image!==prior)
const origin='https://'+site+'.web.app',url='https://tital-api-891170111945.'+region+'.run.app'
const resource='https://run.googleapis.com/v2/projects/'+project+'/locations/'+region+'/services/tital-api'
const identity='research-worker@'+project+'.iam.gserviceaccount.com'
const gc=(...args)=>execFileSync('gcloud',['--project='+project,'--quiet',...args],{encoding:'utf8',stdio:['ignore','pipe','inherit'],timeout:300000})
const update=(target,...args)=>gc('run','services','update','tital-api','--region='+region,'--image='+target,...args)
const lookup=()=>google(resource)
function check(s,expected,profile){
 const t=s.template,c=t.containers[0],revision=s.latestReadyRevision.split('/').at(-1)
 const env=Object.fromEntries(c.env.map(x=>[x.name,x.value]))
 assert(t.serviceAccount===identity && t.containers.length===1 && c.image===expected,'Unexpected runtime')
 assert(env.DATABASE==='research-memory'&&env.PROJECT_ID===project&&env.TITAL_PILOT_PROFILE===profile,'Unexpected service environment')
 assert(c.command[0]==='node' && c.args[0]==='src/director/web-api.mjs','Unexpected API entrypoint')
 assert(s.traffic.some(x=>x.type==='TRAFFIC_TARGET_ALLOCATION_TYPE_LATEST'&&x.percent===100),'Traffic policy changed')
 assert(s.trafficStatuses.some(x=>x.percent===100&&x.revision?.split('/').at(-1)===revision),'Revision not serving all traffic')
 return revision
}
async function health(rev){
 const get=(path,opts={})=>fetch(url+path,{redirect:'error',signal:AbortSignal.timeout(20000),headers:{Origin:origin},...opts})
 const res=await get('/health'), h=await res.json()
 assert(res.ok&&h.service==='tital'&&h.version===4&&h.revision===rev)
 assert.equal(res.headers.get('access-control-allow-origin'),origin)
 assert(h.freeEngine==='local-extractive'&&h.deviceEngine===null)
 for(const path of ['/api/status','/api/research']){
   const denied=await get(path,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:'{}'})
   assert.equal(denied.status,401)
 }
 return h
}
async function retry(fn){
 for(const seconds of [0,3,7,12,18]){
  if(seconds)await sleep(seconds*1000)
  try{return await fn()}catch(err){if(seconds===18)throw err}
 }
}
process.env.STAGE_GOOGLE=gc('auth','print-access-token').trim()
const base=await lookup(),before=check(base,prior,'document-v2')
assert.equal(before,'tital-api-00021-wld')
assert(!base.template.containers[0].env.some(e=>e.name==='TITAL_VERTEX_CHECK_UNTIL'))
assert.deepEqual((await retry(()=>health(before))).profiles,['free'])
const html=await fetch(origin+'/?before='+Date.now(),{redirect:'error',signal:AbortSignal.timeout(20000)})
assert(html.ok&&(await html.text()).includes('data-revision="07d7d03d9339ca81c3d9979283f91f286507d34e"'))
console.log('BASELINE_VERIFIED',before)
assert.equal((await lookup()).generation,base.generation)
try{
 update(image,'--update-env-vars=TITAL_PILOT_PROFILE=document-v2-vertex,TITAL_VERTEX_CHECK_UNTIL='+(Date.now()+420000))
 const {h,rev}=await retry(async()=>{
  const s=await lookup(),rev=check(s,image,'document-v2-vertex')
  assert(s.uid===base.uid&&rev!==before)
  const details=await google(resource+'/revisions/'+rev)
  assert(details.containers[0].image===image&&details.serviceAccount===identity)
  return {rev,h:await health(rev)}
 })
 assert.equal(h.freeEvidencePolicy,'document-v2')
 assert.deepEqual(h.profiles,['free','economy','deep'])
 assert.deepEqual(h.vertexModels,{economy:'gemini-3.1-flash-lite',deep:'gemini-3.5-flash'})
 console.log('VERTEX_CHECK',h.vertexCheck?.predict,h.vertexCheck?.economy,h.vertexCheck?.deep)
 assert.deepEqual(h.vertexCheck,{predict:'ok',economy:'ok',deep:'ok'})
 console.log('WEB_VERTEX_VERIFIED',rev,'100% free economy deep 401',image)
}catch(error){
 const s=await lookup()
 if(s.uid===base.uid&&s.template.containers[0].image===image){
  update(prior,'--update-env-vars=TITAL_PILOT_PROFILE=document-v2','--remove-env-vars=TITAL_VERTEX_CHECK_UNTIL')
  const rev=check(await lookup(),prior,'document-v2')
  assert.deepEqual((await retry(()=>health(rev))).profiles,['free'])
  console.log('PREVIOUS_PROFILE_RESTORED',rev)
 }
 throw error
}

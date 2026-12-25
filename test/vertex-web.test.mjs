import {test} from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {mkdtemp,rm} from 'node:fs/promises'
import {api,checkVertexAccess} from '../src/director/web-api.mjs'
import {webAdapter} from '../src/director/modes.mjs'
import {scienceFixture} from '../src/director/science-fixture.mjs'

const models={economy:'gemini-3.1-flash-lite',deep:'gemini-3.5-flash'}
const env={TITAL_PILOT_PROFILE:'document-v2-vertex',TITAL_PRODUCTION:'1',PROJECT_ID:'tital-research-234612f6c9',
 TITAL_LOCAL_GENERATOR:'flan-t5-small',TITAL_FREE_GEMINI_KEY:'unused',TITAL_FREE_TIER_CONFIRMED:'yes',
 GEMINI_API_KEY:'unused',TITAL_MODEL_BACKEND:'developer'}

test('Vertex choices preserve free-only deployment and never upgrade free requests',()=>{
 const free=webAdapter('free',env)
 assert.equal(free.model,'local-extractive')
 assert.equal(free.evidencePolicy,'document-v2')
 assert.throws(()=>free.invoke('plan'),/No model/)
 for(const key of Object.keys(models)){
  const paid=webAdapter(key,env)
  assert.equal(paid.model,models[key])
  assert.equal(paid.local,false)
  assert.equal(paid.location,'global')
  assert.throws(()=>webAdapter(key,{...env,TITAL_PILOT_PROFILE:'document-v2'}))
  assert.throws(()=>webAdapter(key,{...env,TITAL_PILOT_PROFILE:'invalid'}))
 }
})

test('startup probes use only permission lookup and synthetic token counts',async()=>{
 const urls=[],auth={getAccessToken:async()=>'offline-fixture'}
 const check=await checkVertexAccess(env,auth,async(url,options)=>{
  urls.push(url)
  if(options.headers.Authorization!=='Bearer offline-fixture')throw Error('Wrong identity')
  const body=JSON.parse(options.body)
  if(url.endsWith(':testIamPermissions'))return Response.json({permissions:body.permissions})
  assert.deepEqual(body,{contents:[{role:'user',parts:[{text:'Tital connectivity check'}]}]})
  return Response.json({totalTokens:4})
 })
 assert.deepEqual(check,{predict:'ok',economy:'ok',deep:'ok'})
 assert.deepEqual(urls.sort(),[
  ...Object.values(models).map(m=>'https://aiplatform.googleapis.com/v1/projects/'+env.PROJECT_ID+'/locations/global/publishers/google/models/'+m+':countTokens'),
  'https://cloudresourcemanager.googleapis.com/v1/projects/'+env.PROJECT_ID+':testIamPermissions'
 ].sort())
 const denied=await checkVertexAccess(env,auth,async()=>new Response('private',{status:403}))
 assert.deepEqual(denied,{predict:'http-403',economy:'http-403',deep:'http-403'})
 await assert.rejects(checkVertexAccess({...env,PROJECT_ID:'other'},auth))
})

test('web mode discovery, authorization and both metered research paths on synthetic providers',async t=>{
 const tmp=await mkdtemp('/tmp/tital-vertex-web-')
 const saved=process.env.TITAL_PILOT_PROFILE
 process.env.TITAL_PILOT_PROFILE=env.TITAL_PILOT_PROFILE
 t.after(async()=>{
   if(saved===undefined)delete process.env.TITAL_PILOT_PROFILE
   else process.env.TITAL_PILOT_PROFILE=saved
   await rm(tmp,{recursive:true,force:true})
 })
 const seen=[]
 const server=api({path:tmp+'/research.sqlite',authenticate:async key=>({uid:key,key,admin:key==='admin'}),
  adapter:profile=>{
   seen.push(profile)
   const a=webAdapter(profile,env)
   a.invoke=async(role,args)=>({...await scienceFixture.invoke(role,args),tokens:100,input:70,cached:0})
   return a
  }})
 server.listen(0,'127.0.0.1')
 await once(server,'listening')
 t.after(()=>server.close())
 const origin='http://127.0.0.1:'+server.address().port
 const health=await (await fetch(origin+'/health')).json()
 assert.equal(health.freeEngine,'local-extractive')
 assert.equal(health.freeEvidencePolicy,'document-v2')
 assert.equal(health.evidencePolicy,undefined)
 assert.equal(health.deviceEngine,null)
 assert.deepEqual(health.profiles,['free','economy','deep'])
 assert.deepEqual(health.vertexModels,models)
 for(const key of Object.keys(models)){
  const request=actor=>fetch(origin+'/api/research',{method:'POST',headers:{
    'Content-Type':'application/json',...(actor?{Authorization:'Bearer '+actor}:{})},
    body:JSON.stringify({profile:key,cycles:1,question:'How does current vary with voltage in the '+key+' circuit?'})})
  assert.equal((await request()).status,401)
  assert.equal((await request('guest')).status,403)
  const response=await request('admin')
  assert.equal(response.status,200)
  const {reports:[r]}=await response.json()
  assert.equal(r.model,models[key])
  assert.equal(r.status,'AWAITING_HUMAN_REVIEW')
  assert.ok(r.costs.cycle.usd>0)
 }
 assert.deepEqual(seen,['economy','deep'])
})

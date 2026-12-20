import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,rm} from 'node:fs/promises'
import {scienceFixture} from '../src/director/science-fixture.mjs'
import {cycle} from '../src/director/session.mjs'
import {diagnose,classify} from '../src/director/diagnostics.mjs'
import {withStore} from '../src/director/store.mjs'

async function trial(t,extract){
 const dir=await mkdtemp('/tmp/diag-')
 t.after(()=>rm(dir,{recursive:true,force:true}))
 const path=dir+'/db.sqlite'
 const adapter={...scienceFixture,async invoke(role,args){
   const result=await scienceFixture.invoke(role,args)
   if(role==='extract')result.value=extract(result.value[0])
   return result
 }}
 const {reports:[report]}=await cycle(path,{question:'How does current change?'},adapter)
 const archived=await withStore(path,async s=>diagnose(s.runs[0]),report.id)
 assert.deepEqual(archived,report.diagnostics)
 return report
}
test('mixed extract keeps only validated exact quotes without new calls',async t=>{
 const r=await trial(t,v=>[v,{...v,excerpt:'this quotation is fabricated'},{}])
 assert.equal(r.status,'AWAITING_HUMAN_REVIEW')
 assert.equal(r.diagnostics.accepted,2)
 assert.equal(r.steps.filter(s=>s.role==='extract').length,2)
 assert.deepEqual(new Set(r.diagnostics.issues.map(i=>i.code)),new Set(['SCHEMA','QUOTE']))
})
test('empty responses cannot produce research claims',async t=>{
 const r=await trial(t,()=>[])
 assert.equal(r.status,'FAILED')
 assert.equal(r.diagnostics.skipped,2)
 assert.equal(r.diagnostics.issues.at(-1).code,'NO_EVIDENCE')
 assert.equal(r.steps.some(s=>s.role==='claims'),false)
})
test('no fabricated quotes survive, provider data never included',async t=>{
 const r=await trial(t,v=>[{...v,excerpt:'this quotation is fabricated'}])
 assert.equal(r.diagnostics.accepted,0)
 const bad=await trial(t,()=>{throw Error('Provider HTTP 429 SECRET_SENTINEL')})
 assert.equal(bad.diagnostics.issues[0].code,'QUOTA')
 assert.equal(bad.diagnostics.unconfirmed,2)
 assert.doesNotMatch(JSON.stringify(bad),/SECRET_SENTINEL/)
})
test('old archive distinguishes skipped sources and invalid responses from unknown causes',()=>{
 const d=diagnose({status:'FAILED',meter:[{role:'extract',invalid:true,actual:10}],research:{stage:'EXTRACT',events:[{action:'SOURCE_SKIPPED'}]}})
 assert.equal(d.legacy,true)
 assert.deepEqual(d.issues.map(i=>i.code),['NO_EVIDENCE','SCHEMA'])
 assert.equal(diagnose({status:'FAILED'}).issues[0].code,'LEGACY')
 assert.equal(classify(Error('Director lease lost')),'STORE')
 assert.equal(classify(Error('Parallel tool returned an error')),'MCP')
})

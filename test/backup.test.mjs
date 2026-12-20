import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash,randomUUID} from 'node:crypto'
import {uploadVersion} from '../src/director/research-store.mjs'
test('backup is immutable and failures do not create false receipts',async()=>{
 const bytes=Buffer.from('sample'),sha=createHash('sha256').update(bytes).digest('hex'),id='RUN-'+randomUUID()
 const backup=fn=>uploadVersion('test-bucket',id,{bytes,sha},fn)
 const r=await backup(async url=>{
  const q=new URL(url).searchParams
  assert.equal(q.get('ifGenerationMatch'),'0')
  return Response.json({name:q.get('name'),size:'6',generation:'42'})
 })
 assert.equal(r.generation,'42')
 assert.equal((await backup(async()=>new Response('',{status:412}))).existing,true)
 await assert.rejects(backup(async()=>new Response('',{status:403})))
})

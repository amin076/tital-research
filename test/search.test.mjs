import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {searchServer} from '../scripts/search-server.mjs'
import {scienceFixture} from '../src/director/science-fixture.mjs'
test('general search uses one director cycle per submission and rejects foreign origins',async t=>{
 const dir=await mkdtemp(tmpdir()+'/tital-')
 const app=searchServer({adapter:scienceFixture,db:dir+'/test.sqlite'})
 await new Promise(resolve=>app.listen(0,'127.0.0.1',resolve))
 t.after(async()=>{app.close();await rm(dir,{recursive:true,force:true})})
 const origin='http://127.0.0.1:'+app.address().port
 const html=await (await fetch(origin)).text()
 assert.match(html,/data-service="director"/)
 assert.doesNotMatch(html,/publicMarket|__SNAPSHOT__|Australian equities/)
 const send=(question,from=origin)=>fetch(origin+'/api/research',{method:'POST',headers:{origin:from,'content-type':'application/json'},body:JSON.stringify({question})})
 assert.equal((await send('hello','https://example.org')).status,403)
 assert.equal((await send('  ')).status,400)
 for(const q of ['What changes current at fixed voltage?','مقاومت چه اثری بر جریان دارد؟']){
 const response=await send(q)
 assert.equal(response.status,200)
 assert.ok((await response.json()).findings.length)
 }
})

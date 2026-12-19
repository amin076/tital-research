import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {createDirector} from '../src/director/model.mjs'
import {addTopic} from '../src/director/topics.mjs'
import {generalAdapter,limits} from '../src/director/general.mjs'
import {tick} from '../src/director/engine.mjs'
import {withStore} from '../src/director/store.mjs'
const page=readFileSync(new URL('../web/index.html',import.meta.url),'utf8')
export function searchServer({adapter,db='output/search.sqlite'}={}){
 let busy=false
 return createServer(async(req,res)=>{
 const host='127.0.0.1:'+res.socket.localPort
 res.setHeader('Cache-Control','no-store')
 res.setHeader('X-Frame-Options','DENY')
 const end=(code,data={})=>{res.writeHead(code,{'Content-Type':'application/json'});res.end(JSON.stringify(data))}
 if(req.headers.host!==host)return end(403)
 if(req.method==='GET'&&req.url==='/'){
 res.setHeader('Content-Type','text/html; charset=utf-8')
 return res.end(adapter?page.replace('<html ','<html data-service="director" '):page)
 }
 if(!adapter||req.url!=='/api/research'||req.method!=='POST')return end(404)
 if(req.headers.origin!=='http://'+host||req.headers['content-type']!=='application/json')return end(403)
 if(busy)return end(409)
 busy=true
 try{
 let body='';req.setEncoding('utf8')
 for await(const chunk of req){body+=chunk;if(body.length>4096)return end(413)}
 const question=JSON.parse(body).question
 if(typeof question!=='string'||question.length>500||!/[\p{L}\p{N}]/u.test(question))return end(400)
 const run=await withStore(db,async(s,save)=>{
 s??={...createDirector({mode:adapter.mode,limits:{tasksPerTick:1}}),domain:'GENERAL',reviewTasks:true,limits:limits()}
 if(s.paused||s.mode!==adapter.mode||s.domain!=='GENERAL'||s.companies.some(c=>c.active))return null
 const c=addTopic(s,{name:'Q'+(s.companies.length+1)+' '+question.slice(0,130),question,conditions:'Public sources. State scope, dates, competing evidence and limitations. Respond in the language of the question.'})
 try{
 const result=await tick(s,adapter,save)
 return s.runs.find(r=>r.id===result.runs[0]&&r.companyId===c.id)
 }finally{c.active=false;await save(s)}
 })
 if(run?.status!=='AWAITING_HUMAN_REVIEW')return end(503)
 end(200,{id:run.id,findings:run.findings})
 }catch{end(500)}finally{busy=false}
 })
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const adapter=process.env.TITAL_SEARCH_LIVE==='1'?generalAdapter():null
 searchServer({adapter}).listen(4173,'127.0.0.1',()=>console.log('http://127.0.0.1:4173'))
}

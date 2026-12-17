import { createServer } from 'node:http';
import { timingSafeEqual,createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { validateState } from './model.mjs';
import { status } from './engine.mjs';
const digest=x=>createHash('sha256').update(x).digest();

// Local read-only integration boundary. Atomic state replacement permits a
// concurrent snapshot read; mutating workers still use withStore. No CORS or
// network exposure by default. Replace token auth with workload IAM in cloud.
export function createApi({path,token,clock=Date.now}){
  if(!path||typeof token!=='string'||token.length<32)throw new Error('State path and a random API token of at least 32 characters required');
  const expected=digest(`Bearer ${token}`);
  return createServer(async(req,res)=>{
    const json=(code,data)=>{res.writeHead(code,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(data));};
    const route=String(req.url??'').split('?')[0];
    if(req.method==='GET'&&route==='/healthz'){json(200,{ok:true});return;}
    if(!timingSafeEqual(digest(req.headers.authorization??''),expected)){json(401,{error:'Unauthorized'});return;}
    if(req.method!=='GET'){json(405,{error:'Read-only API'});return;}
    try{
      const state=validateState(path.endsWith('.sqlite')?(await import('./sqlite.mjs')).readSnapshot(path,route):JSON.parse(await readFile(path,'utf8')));
      if(route==='/v1/status'){json(200,status(state,clock()));return;}
      if(route==='/v1/runs'){json(200,{mode:state.mode,runs:state.runs.map(r=>({id:r.id,companyId:r.companyId,gapId:r.gapId,strategy:r.strategy,status:r.status,calls:r.calls,startedAt:r.startedAt,finishedAt:r.finishedAt}))});return;}
      const c=route.match(/^\/v1\/companies\/(CO-[0-9a-f-]+)$/);
      if(c){const company=state.companies.find(x=>x.id===c[1]);if(!company){json(404,{error:'Company not found'});return;}json(200,{mode:state.mode,company});return;}
      const r=route.match(/^\/v1\/runs\/(RUN-[0-9a-f-]+)$/);
      if(r){const run=state.runs.find(x=>x.id===r[1]);if(!run){json(404,{error:'Run not found'});return;}const {research,...summary}=run;json(200,{mode:state.mode,run:{...summary,research:research?{subject:research.subject,objective:research.objective,asOf:research.asOf,stage:research.stage}:null}});return;}
      json(404,{error:'Not found'});
    }catch{json(503,{error:'Research state unavailable'});}
  });
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const path=process.argv[2],port=Number(process.argv[3]??8787);
  if(!Number.isInteger(port)||port<1||port>65535)throw new Error('Invalid port');
  const server=createApi({path,token:process.env.TITAL_RESEARCH_API_TOKEN});
  server.listen(port,'127.0.0.1',()=>console.log(`Private local research API: http://127.0.0.1:${port}`));
}

// Development only. This process sees questions and synthetic sources.
// No answer key, source relevance, family or expected verdicts.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import http from 'node:http';
import https from 'node:https';
import net from 'node:net';
import tls from 'node:tls';
import {syncBuiltinESMExports} from 'node:module';
let networkAttempts=0,modelAttempts=0;
function deny(){networkAttempts++;throw Error('Offline only');}
globalThis.fetch=http.request=http.get=https.request=https.get=net.connect=net.createConnection=
  net.Socket.prototype.connect=tls.connect=deny;
syncBuiltinESMExports();
const [input,out,policy]=process.argv.slice(2);
for(const key in process.env)if(key!=='PATH')delete process.env[key];
const {cycle}=await import('../src/director/session.mjs');
const {webAdapter}=await import('../src/director/modes.mjs');
mkdirSync(out);
for(const c of JSON.parse(readFileSync(input,'utf8'))){
  assert.match(c.id,/^d\d{3}$/);
  const path=join(out,c.id+'.state');
  const adapter=webAdapter('free',{TITAL_LOCAL_EVIDENCE:policy});
  assert.ok(adapter.local&&!adapter.neural&&adapter.evidencePolicy===policy);
  const local=adapter.localStep,selections=[],trace=[];
  adapter.localStep=async (role,args,context)=>{
    const v=await local(role,args,context);
    if(role==='extract')selections.push({url:args[1].url,selectedText:args[1].content,
      sourceId:c.sources.find(s=>s.url===args[1].url).id,excerpts:v.map(x=>x.excerpt)});
    return v;
  };
  adapter.invoke=async (role,args)=>{
    if(role==='search'){
      trace.push(['search',args[0].keywords]);
      return {tokens:0,value:c.sources.map(({content,...rest})=>({title:rest.title,url:rest.url,publishDate:rest.publishDate}))};
    }
    if(role==='fetch'){
      trace.push(['fetch',args[0].url]);
      const {content,publishDate,url}=c.sources.find(s=>s.url===args[0].url);
      return {tokens:0,value:{content,publishDate,url}};
    }
    modelAttempts++;
    throw Error('No model');
  };
  let result,failure=null;
  try {result=await cycle(path,{profile:'free',question:c.question,cycles:1},adapter);}
  catch(e){failure=e.message;}
  const run=JSON.parse(readFileSync(path)).runs.at(-1);
  const sourceId=url=>c.sources.find(s=>s.url===url)?.id;
  const evidence=run.research.evidence.map(e=>({sourceId:sourceId(run.research.snapshots.find(s=>s.id===e.snapshotId).url),
    excerpt:e.excerpt,strength:e.strength}));
  const findings=(run.status==='NO_EVIDENCE'?(run.findings??[]):run.findings).map(({verdict,humanStatus,confidence,text,citations})=>({verdict,humanStatus,confidence,text,
    citations:citations.map(({url,excerpt,sha256})=>({sourceId:sourceId(url),excerpt,sha256}))}));
  const counts=result?.reports[0]?.costs?.cycle;
  const row={id:c.id,status:run.status,model:run.model,policy:run.evidencePolicy,failure,selections,trace,
    modelCalls:counts?.calls,modelCost:counts?.usd,modelAttempts,networkAttempts,structuralAudit:run.audit,evidence,findings};
  writeFileSync(join(out,c.id+'.json'),JSON.stringify(row),{flag:'wx'});
}
assert.equal(modelAttempts+networkAttempts,0);

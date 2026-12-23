// No answer key or model/network client. Only the real local director may
// select passages, propose a reading and send it to the claim review queue.
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {syncBuiltinESMExports} from 'node:module';
import http from 'node:http';
import https from 'node:https';
import net from 'node:net';
import tls from 'node:tls';
import assert from 'node:assert/strict';

const [input,out,policy]=process.argv.slice(2);
for(const k of Object.keys(process.env))if(k!=='PATH')delete process.env[k];
let network=0,models=0;
function denied(){network++;throw Error('Network disabled');}
globalThis.fetch=http.get=http.request=https.get=https.request=net.connect=net.createConnection=
  net.Socket.prototype.connect=tls.connect=denied;
syncBuiltinESMExports();
const {webAdapter}=await import('../src/director/modes.mjs');
const {cycle}=await import('../src/director/session.mjs');
mkdirSync(out);
for(const {id,question,content} of JSON.parse(readFileSync(input))){
  assert.match(id,/^m\d{3}$/u);
  const adapter=webAdapter('free',{TITAL_LOCAL_EVIDENCE:policy});
  assert.ok(adapter.local&&!adapter.neural&&adapter.evidencePolicy===policy);
  const local=adapter.localStep;
  const page={url:'https://archive.example.org/'+id,publishDate:'2025-02-21',title:'Synthetic report'};
  const trace=[],selected=[];
  adapter.localStep=async(role,args,ctx)=>{
    const result=await local(role,args,ctx);
    if(role==='extract')selected.push({passage:args[1].content,quotes:result.map(x=>x.excerpt)});
    return result;
  };
  adapter.invoke=async (role,args)=>{
    if(role==='search'){trace.push([role,args[0].keywords]);return {tokens:0,value:[page]};}
    if(role==='fetch'&&args[0].url===page.url){trace.push([role,page.url]);return {tokens:0,value:{...page,content}};}
    models++;throw Error('No external provider');
  };
  const path=join(out,id+'.state');
  let result,failure=null;
  try{result=await cycle(path,{profile:'free',question,cycles:1},adapter);}
  catch(e){failure=e.message;}
  const run=JSON.parse(readFileSync(path)).runs.at(-1);
  const cost=result?.reports?.[0]?.costs?.cycle;
  writeFileSync(join(out,id+'.json'),JSON.stringify({id,trace,policy:run.evidencePolicy,model:run.model,
    selected,status:run.status,failure,network,models,charged:cost?.usd,calls:cost?.calls,
    audit:run.audit?.passed,readings:run.documentReadings??[],evidence:run.research?.evidence??[],
    findings:run.findings??[],incidents:run.incidents?.map(r=>r.code)??[]}),{flag:'wx'});
}
assert.equal(network+models,0);

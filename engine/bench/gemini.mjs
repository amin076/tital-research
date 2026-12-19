import {research} from '../engine.mjs';
import {readFileSync,writeFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
const cases=JSON.parse(readFileSync(new URL('cases.json',import.meta.url)));
const c=cases[Number(process.argv[2])];
if(!c||!process.env.GEMINI_API_KEY) throw Error('Supply GEMINI_API_KEY and case index 0–2');
const trials=[];
const agent={name:'gemini-flash-latest',async generate({role,system,data,schema}){
 const p=schema.properties;
 for(const k of ['ids','primaryIds','rivalIds'])if(p[k]){
  p[k].items={enum:data.evidence.map(x=>x.id)};p[k].maxItems=data.evidence.length;
 }
 if(role==='extract'){
  const d=data.documents[0];p.quotes.maxItems=1;
  p.quotes.items.properties.doc={enum:[d.id]};
  p.quotes.items.properties.quote={enum:d.body.split('\n')};
 }
 const body={systemInstruction:{parts:[{text:system+' Use short phrases, under 14 words each. No markdown.'}]},contents:[{role:'user',parts:[{text:JSON.stringify(data)}]}],generationConfig:{temperature:0,responseMimeType:'application/json',responseJsonSchema:schema}};
 const res=spawnSync('python',['-c',`
import urllib.request as u,os,sys
r=u.Request('https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent',data=sys.stdin.buffer.read(),headers={'x-goog-api-key':os.environ['GEMINI_API_KEY'],'Content-Type':'application/json'})
try: print(u.urlopen(r,timeout=60).read().decode())
except u.HTTPError as e: sys.exit('HTTP '+str(e.code))
`],{input:JSON.stringify(body),encoding:'utf8'});
 if(res.status!==0)throw Error(res.stderr.slice(-100));
 const j=JSON.parse(res.stdout),value=JSON.parse(j.candidates[0].content.parts.at(-1).text);
 trials.push({role,model:j.modelVersion,tokens:j.usageMetadata.totalTokenCount,value});
 console.error(c.scope,role,j.modelVersion);
 return {value,usage:j.usageMetadata};
}};
let i=0;
const out={scope:c.scope,trials};
try{
 const r=await research({topic:c.topic,scope:c.scope,models:{default:agent},tools:{
 async search(){return [{body:c.docs[i++],url:'https://example.org/'+i,origin:'synthetic'}]},
 async measure(){return {unit:'ratio',method:'ratio of observations',source:'benchmark',result:String(c.readings[1]/c.readings[0])}}
 }});
 out.status=r.status;
}catch(e){console.error(e.message);out.status='FAILED';process.exitCode=1}
writeFileSync(process.argv[3],JSON.stringify(out,null,2));

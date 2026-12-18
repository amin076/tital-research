// Optional CPU integration. Install node-llama-cpp@3.22.4 separately.
import {research} from '../engine.mjs';
import {writeFileSync} from 'node:fs';
const {getLlama,LlamaChatSession}=await import(process.env.LLAMA_MODULE||'node-llama-cpp');
const llama=await getLlama({gpu:false,build:'never'});
const model=await llama.loadModel({modelPath:process.argv[2]});
const ctx=await model.createContext({contextSize:4096,threads:5});
const seq=ctx.getSequence();
const trials=[];
let chain=Promise.resolve();
const agent={name:model.filename,generate(input){
 const response=chain.then(()=>run(input));chain=response.catch(()=>{});return response;
}};
async function run({role,system,schema,data,signal}){
 const p=schema.properties;
 if(process.env.ASSIGNED==='1'&&['primary','rival'].includes(role)){
  const pair=JSON.parse(process.env.CASES).find(t=>t.topic===data.topic).candidates;
  const prediction=pair[role==='primary'?0:1];
  p.prediction={enum:[prediction]};
  if(process.env.LOCKED==='1')p.statement={enum:[prediction]};
  system+=' Defend this assigned prediction: '+prediction;
 }
 for(const key of ['ids','primaryIds','rivalIds'])if(p[key]){
  p[key].items={enum:data.evidence.map(x=>x.id)};p[key].maxItems=data.evidence.length;
 }
 if(role==='extract'){
  const d=data.documents[0];p.quotes.maxItems=1;
  p.quotes.items.properties.doc={enum:[d.id]};
  p.quotes.items.properties.quote={enum:d.body.split('\n')};
 }
 const grammar=await llama.createGrammarForJsonSchema(schema);
 await seq.clearHistory();
 const session=new LlamaChatSession({contextSequence:seq,systemPrompt:system+' Use short phrases, under 14 words each. No markdown.'});
 const before=seq.tokenMeter.getState();
 const raw=await session.prompt(JSON.stringify(data),{grammar,temperature:0,maxTokens:325,signal});
 const usage=seq.tokenMeter.diff(before);
 session.dispose({disposeSequence:false});
 console.error(role,raw.slice(0,95));
 trials.push({role,raw,usage});
 return {usage,value:JSON.parse(raw)};
}
const results=[];
for(const test of JSON.parse(process.env.CASES)){
 let i=0;trials.length=0;
 try{
 const result=await research({topic:test.topic,scope:test.scope,models:{default:agent},tools:{
  async search(){const n=i++;return [{body:test.docs[n],url:'https://example.org/'+n,origin:'synthetic'}]},
  predictions:process.env.LOCKED==='1'?()=>({unit:'ratio',primary:test.ratios[0],rival:test.ratios[1]}):undefined,
  async measure(){return {unit:'ratio',method:'ratio of observations',source:'benchmark',result:String(test.readings[1]/test.readings[0])}}
 }});
 results.push({scope:test.scope,verdict:result.verdict,status:result.status,numeric:result.review.numeric,primary:result.primary,rival:result.rival,trials:[...trials]});
 }catch(e){console.error(e.message.slice(0,240));results.push({scope:test.scope,error:e.message.slice(0,180),trials:[...trials]})}
 writeFileSync(process.argv[3],JSON.stringify(results,null,2));
}
await ctx.dispose();await model.dispose();

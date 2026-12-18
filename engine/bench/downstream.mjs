// Optional CPU integration. Install node-llama-cpp@3.22.4 separately.
import {research,jobs} from '../engine.mjs';
import {z} from 'zod';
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
 const [a,b]=test.candidates;
 const evidence=test.docs.map((x,i)=>({id:'e'+(i+1),quote:x.split('\n')[0]}));
 const data={topic:test.topic,evidence,primary:a,rival:b};
 const prompts={
  design:{...data},critic:data,judge:data,reflect:{...data,gap:'What might change the result?'}
 };
 const attempt={scope:test.scope,answers:{}};
 for(const [role,item] of Object.entries(prompts)){
  const [task,shape]=jobs[role],schema=z.strictObject(shape);
  try{
   const out=await run({role,system:task+' Compare the two supplied hypotheses using numerical observations. Use reference ids e1 and e2.',data:item,schema:z.toJSONSchema(schema)});
   attempt.answers[role]=schema.parse(out.value);
  }catch(e){attempt.answers[role]={error:e.message.slice(0,120)}}
 }
 results.push(attempt);writeFileSync(process.argv[3],JSON.stringify({results,trials},null,2));
}
await ctx.dispose();await model.dispose();

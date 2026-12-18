export function provider({kind,model,key,url,request=fetch}){
 const gem=kind==='gemini',claude=kind==='anthropic',local=kind==='local';
 if(!['gemini','anthropic','local','openai'].includes(kind)||!model||(!local&&!key))throw Error('Provider configuration');
 const endpoint=local?new URL(url):new URL(gem?'https://generativelanguage.googleapis.com/v1beta/models/'+encodeURIComponent(model)+':generateContent':claude?'https://api.anthropic.com/v1/messages':'https://api.openai.com/v1/chat/completions');
 if(local&&!['localhost','127.0.0.1','[::1]'].includes(endpoint.hostname))throw Error('Local must be loopback');
 return {name:kind+'/'+model,async generate({system,data,schema,signal}){
  const headers={'Content-Type':'application/json'};
  if(gem)headers['x-goog-api-key']=key;
  else if(claude)Object.assign(headers,{'x-api-key':key,'anthropic-version':'2023-06-01'});
  else if(key)headers.Authorization='Bearer '+key;
  const content=JSON.stringify({schema,data});
  const body=gem?{systemInstruction:{parts:[{text:system}]},contents:[{role:'user',parts:[{text:content}]}],generationConfig:{responseMimeType:'application/json',maxOutputTokens:3000}}:
   claude?{model,system,max_tokens:3000,messages:[{role:'user',content}]}:
   {model,...(local?{max_tokens:3000}:{max_completion_tokens:3000}),messages:[{role:'system',content:system},{role:'user',content}]};
  const res=await request(endpoint,{headers,body:JSON.stringify(body),redirect:'error',method:'POST',signal});
  if(!res.ok)throw Error('Provider HTTP '+res.status);
  const r=await res.json(),usage=r.usageMetadata??r.usage??null;
  const raw=gem?r.candidates?.[0]?.content?.parts?.filter(p=>!p.thought).map(p=>p.text).join(''):claude?r.content?.find(x=>x.type==='text')?.text:r.choices?.[0]?.message?.content;
  let value;try{value=JSON.parse(raw)}catch{value=null}
  return {usage,value}
 }};
}

import {BaseLlm,LlmAgent,InMemoryRunner} from '@google/adk';
import {GoogleAuth} from 'google-auth-library';

// One non-streaming provider request per reservation, no automatic model retries.
class MeteredGemini extends BaseLlm {
  constructor(model,send){super({model});this.send=send;}
  async *generateContentAsync(request){
    if(this.used)throw Error('One provider request per reservation');
    this.used=true;
    const {temperature,maxOutputTokens,responseMimeType,systemInstruction}=request.config;
    const data=await this.send({contents:request.contents,systemInstruction:typeof systemInstruction==='string'?{parts:[{text:systemInstruction}]}:systemInstruction,
      generationConfig:{temperature,maxOutputTokens,responseMimeType}});
    const candidate=data.candidates?.[0];
    if(!candidate?.content||candidate.finishReason&&candidate.finishReason!=='STOP')throw Error('Incomplete model response');
    yield {content:{...candidate.content,role:'model'},usageMetadata:data.usageMetadata};
  }
}
export function geminiTransport(env,model,post,auth){
  const vertex=env.TITAL_MODEL_BACKEND==='vertex'||(!env.TITAL_MODEL_BACKEND&&!env.GEMINI_API_KEY);
  if(env.TITAL_MODEL_BACKEND&&!['vertex','developer'].includes(env.TITAL_MODEL_BACKEND))throw Error('Unknown model backend');
  if(!vertex){
    if(!env.GEMINI_API_KEY)throw Error('Missing developer API key');
    return body=>post('https://generativelanguage.googleapis.com/v1beta/models/'+model+':generateContent',{'x-goog-api-key':env.GEMINI_API_KEY},body);
  }
  const project=env.GOOGLE_CLOUD_PROJECT||env.PROJECT_ID;
  const region=env.GOOGLE_CLOUD_LOCATION||'global';
  if(!/^[a-z][a-z0-9-]{4,28}[a-z0-9]$/.test(project??'')||!/^[a-z0-9-]+$/.test(region))throw Error('Invalid Vertex configuration');
  const credentials=auth??new GoogleAuth({scopes:['https://www.googleapis.com/auth/cloud-platform']});
  const host=(region==='global'?'':region+'-')+'aiplatform.googleapis.com';
  const url='https://'+host+'/v1/projects/'+project+'/locations/'+region+'/publishers/google/models/'+model+':generateContent';
  return async body=>{
    const token=await credentials.getAccessToken();
    if(!token)throw Error('Vertex identity missing');
    return post(url,{Authorization:'Bearer '+token},body);
  };
}
export async function runRole({role,model,send,instruction,args,context,output}){
  const agent=new LlmAgent({name:'tital_'+role,model:new MeteredGemini(model,send),
    instruction:async()=>instruction,
    generateContentConfig:{temperature:0,responseMimeType:'application/json',maxOutputTokens:output}});
  const runner=new InMemoryRunner({agent});
  const newMessage={role:'user',parts:[{text:JSON.stringify({context,args})}]};
  let usage,value;
  for await(const event of runner.runEphemeral({userId:'director',newMessage})){
    if(event.errorCode)throw Error('ADK role failed');
    if(event.usageMetadata)usage=event.usageMetadata;
    if(event.content?.role==='model'&&!event.partial){
      const text=event.content.parts.filter(p=>!p.thought).map(p=>p.text||'').join('');
      value=JSON.parse(text);
    }
  }
  return {value,tokens:usage?.totalTokenCount,input:usage?.promptTokenCount};
}

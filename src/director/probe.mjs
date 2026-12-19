import {generalAdapter} from './general.mjs';
import {validated} from './contracts.mjs';

export async function probe(service,env=process.env){
 const model=env.TITAL_GEMINI_MODEL||'gemini-3.5-flash';
 const adapter=generalAdapter({...env,TITAL_PRODUCTION:'1',TITAL_GEMINI_MODEL:model,TITAL_SEARCH_TRANSPORT:'mcp',TITAL_PUBLIC_SEARCH:'1'});
 const query={question:'Find an educational physics source deriving the period of a simple pendulum under the small angle approximation',keywords:'simple pendulum period openstax physics'};
 if(service==='vertex'){
   const r=await adapter.invoke('plan',[{strategy:'primary'}],{question:query.question,conditions:'Fixed gravity'},2048);
   const plan=validated('plan',r.value);
   if(!Number.isSafeInteger(r.tokens)||r.tokens<1||plan.primary===plan.challenge)throw Error('Invalid plan or usage');
   return {service,model,tokens:r.tokens,valid:true};
 }
 if(service!=='parallel')throw Error('Unknown probe');
 const rows=(await adapter.invoke('search',[query])).value;
 for(const row of rows.filter(x=>x.publishDate).slice(0,2)){
   try{
     const page=(await adapter.invoke('fetch',[row])).value;
     if(page.publishDate===row.publishDate&&page.content.length>200&&/pendulum/i.test(page.content))
       return {service,results:rows.length,url:page.url,date:page.publishDate,characters:page.content.length};
   }catch{}
 }
 throw Error('No dated matching pendulum page');
}

export async function bootstrapWorkspace(){
 const {withStore}=await import('./store.mjs');
 const {createDirector,validateState}=await import('./model.mjs');
 const {limits}=await import('./general.mjs');
 const db='firestore:'+(process.env.TITAL_WORKSPACE||'research');
 await withStore(db,async(s,save)=>{
   if(!s)await save({...createDirector({mode:'LIVE',limits:{tasksPerTick:1,dailyCalls:40}}),domain:'GENERAL',paused:true,reviewTasks:true,limits:limits()});
   else if(validateState(s).mode!=='LIVE'||s.domain!=='GENERAL')throw Error('Unexpected workspace');
 });
 return withStore(db,async s=>({ready:validateState(s).mode==='LIVE',paused:s.paused}));
}

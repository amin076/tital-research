import {createHmac,randomUUID} from 'node:crypto';
import {gzipSync,gunzipSync} from 'node:zlib';
import {pathToFileURL} from 'node:url';
import {createDirector,addCompany,validateState} from './model.mjs';
import {directorFixture} from './fixture.mjs';
import {tick} from './engine.mjs';

function sign(key,value){
  if(!key||key.length<32)throw Error('Missing integrity secret');
  return createHmac('sha256',key).update(value).digest('hex');
}
export function encode(value,key){
  const bytes=gzipSync(JSON.stringify(value));
  if(bytes.length>850000)throw Error('Memory capacity exceeded');
  return {payload:{bytesValue:bytes.toString('base64')},signature:{stringValue:sign(key,bytes)}};
}
export function decode(fields,key){
  const bytes=Buffer.from(fields.payload.bytesValue,'base64');
  if(sign(key,bytes)!==fields.signature.stringValue)throw Error('Integrity check failed');
  return JSON.parse(gunzipSync(bytes,{maxOutputLength:16000000}));
}

export async function connect(env,request=fetch){
  const {PROJECT_ID:project,DATABASE:db,DOC_BUCKET:bucket,INTEGRITY_KEY:key}=env;
  if(project!=='tital-research-234612f6c9'||db!=='research-memory'||bucket!==project+'-documents-v2')throw Error('Unexpected resource');
  const token=await request('http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token',
    {headers:{'Metadata-Flavor':'Google'},signal:AbortSignal.timeout(5000),redirect:'error'});
  if(!token.ok)throw Error('Identity unavailable');
  const {access_token}=await token.json();
  if(!access_token)throw Error('Missing token');
  const root='projects/'+project+'/databases/'+db+'/documents';
  const url='https://firestore.googleapis.com/v1/'+root;
  async function call(endpoint,data,allowMissing=false){
    const response=await request(endpoint,{redirect:'error',signal:AbortSignal.timeout(30000),
      method:data?'POST':'GET',headers:{Authorization:'Bearer '+access_token,'Content-Type':'application/json'},
      body:data?JSON.stringify(data):undefined});
    if(allowMissing&&response.status===404)return null;
    if(!response.ok)throw Error('Storage HTTP '+response.status);
    return response.json();
  }
  return {
    async load(){
      const row=await call(url+'/director/current',null,true);
      if(!row)return null;
      return {state:decode(row.fields,key),version:row.updateTime};
    },
    async archive(run){
      const name='runs/'+run.id+'.json';
      const result=await call('https://storage.googleapis.com/upload/storage/v1/b/'+bucket+'/o?uploadType=media&ifGenerationMatch=0&name='+encodeURIComponent(name),run);
      if(result.name!==name||!result.generation)throw Error('Archive incomplete');
      return {name,generation:result.generation,signature:sign(key,JSON.stringify(run))};
    },
    async commit(state,version,records){
      const writes=[{update:{name:root+'/director/current',fields:encode(state,key)},
        currentDocument:version?{updateTime:version}:{exists:false}}];
      for(const record of records)writes.push({update:{name:root+'/history/'+record.id,fields:encode(record,key)},currentDocument:{exists:false}});
      await call(url+':commit',{writes});
    }
  };
}

// This optimistic transaction boundary is safe only for non-billable model fixtures.
// Orphaned, unreferenced archive objects are possible on a lost commit race.
export async function runCloud(store,mode='tick',clock=Date.now){
  if(!['tick','smoke','init'].includes(mode))throw Error('Unsupported command');
  let snapshot=await store.load();
  if(!snapshot&&mode!=='init')throw Error('Memory missing. Refusing automatic reset');
  if(!snapshot){
    const state=createDirector({now:clock(),limits:{tasksPerTick:1,dailyCalls:60}});
    addCompany(state,{name:'Synthetic Cloud Pilot',ticker:'DEMO',market:'SYNTHETIC'},clock());
    state.total=0;
    await store.commit(state,null,[]);
    snapshot=await store.load();
  }
  const s=validateState(snapshot.state);
  if(!snapshot.version||s.mode!=='FIXTURE'||s.runs.length||!Number.isSafeInteger(s.total))throw Error('Unexpected state');
  if(mode==='smoke'){
    const probe={id:'probe-'+randomUUID(),mode:'FIXTURE',time:clock()};
    const receipt=await store.archive(probe);
    if(!receipt.generation)throw Error('Missing probe receipt');
    return {mode,total:s.total,verified:true};
  }
  if(mode==='init')return {mode,total:s.total};
  const result=await tick(s,directorFixture,async()=>{},{clock});
  const records=[];
  for(const run of s.runs){
    const archive=await store.archive(run);
    records.push({id:run.id,selection:run.selection,status:run.status,archive,finishedAt:run.finishedAt});
  }
  if(records.length){
    s.total+=records.length;
    s.runs=[];
    await store.commit(s,snapshot.version,records);
  }
  if(records.some(r=>r.status!=='AWAITING_HUMAN_REVIEW'))throw Error('Unsuccessful research cycle');
  return {mode,reason:result.reason,total:s.total,executed:records.length,at:new Date(clock()).toISOString()};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  if(process.argv[2]?.startsWith('science-')){
    const {scienceCycle}=await import('./science-cycle.mjs');
    const {scienceUpload}=await import('./research-store.mjs');
    if(process.env.FIRESTORE_EMULATOR_HOST)throw Error('Use injected offline test storage with the emulator');
    const path='firestore:'+(process.env.TITAL_SCIENCE_WORKSPACE||'science-lab-synthetic');
    const result=await scienceCycle(path,process.argv[2].slice(8),{upload:scienceUpload(process.env.DOC_BUCKET)});
    console.log(JSON.stringify(result));
  }else if(process.argv[2]==='backup-web'){console.log(await (await import('./research-store.mjs')).backfillWeb())}else if(process.argv[2]==='live-check'){process.env.TITAL_PRODUCTION='1';await (await import('./live-check.mjs')).liveCheck()}else if(['vertex-probe','parallel-probe','general-bootstrap'].includes(process.argv[2])){
    const {bootstrapWorkspace,probe}=await import('./probe.mjs');
    console.log(JSON.stringify(process.argv[2]==='general-bootstrap'?await bootstrapWorkspace():await probe(process.argv[2].split('-')[0])));
  }else if(process.argv[2]==='general'||(process.env.TITAL_DIRECTOR==='general'&&(!process.argv[2]||process.argv[2]==='tick'))){
    process.env.TITAL_PRODUCTION='1';
    process.env.TITAL_MODEL_BACKEND='vertex';
    const name=process.env.TITAL_WORKSPACE||'research';
    const args=process.argv.slice(3);
    process.argv.splice(2,Infinity,args.shift()||'tick','firestore:'+name,...args);
    await import('./cli.mjs');
  }else{
  if(["tick","market"].includes(process.argv[2]??"tick")){
    const {scheduled}=await import("../market.mjs");
    try {console.log(JSON.stringify({mode:"market",result:await scheduled(process.argv[2]==='market')}));}
    catch(e){if(process.argv[2]==="market")throw e;console.error(JSON.stringify({severity:"ERROR",mode:"market",result:"REFRESH_FAILED",reason:e.message.slice(0,120)}))}
    if(process.argv[2]==="market")process.exit(0);
  }
  const store=await connect(process.env);
  console.log(JSON.stringify(await runCloud(store,process.argv[2])));
  }
}

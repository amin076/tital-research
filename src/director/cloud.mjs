import {mkdtemp, readFile, writeFile, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {withDatabase,readSnapshot} from './sqlite.mjs';
import {createDirector,addCompany,validateState} from './model.mjs';
import {status,tick} from './engine.mjs';
import {directorFixture} from './fixture.mjs';

const limit=64*1024*1024;
export function storage(bucket,request=fetch){
  if(!/^[a-z0-9][a-z0-9-]{2,62}$/.test(bucket))throw Error('Invalid bucket');
  const name='fixture.sqlite';
  const base='https://storage.googleapis.com';
  const object='/storage/v1/b/'+bucket+'/o';
  async function call(url,opts={}){
    const res=await request(url,{signal:AbortSignal.timeout(60000),redirect:'error',...opts});
    if(!res.ok)throw Error('Cloud request failed HTTP '+res.status);
    return res;
  }
  async function auth(){
    const token=await call('http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token',{headers:{'Metadata-Flavor':'Google'}});
    const {access_token}=await token.json();
    if(!access_token)throw Error('Missing identity');
    return {Authorization:'Bearer '+access_token};
  }
  return {
    async load(){
      const headers=await auth();
      const url=base+object+'/'+name;
      const {generation,size}=await (await call(url,{headers})).json();
      if(!/^[1-9]\d*$/.test(generation)||!(Number(size)>0&&Number(size)<=limit))throw Error('Invalid snapshot metadata');
      const blob=await call(url+'?alt=media&ifGenerationMatch='+generation,{headers});
      const bytes=Buffer.from(await blob.arrayBuffer());
      if(bytes.length!==Number(size))throw Error('Incomplete snapshot');
      return {generation,bytes};
    },
    async save(bytes,generation){
      if(bytes.length>limit)throw Error('Snapshot too large');
      await call(base+'/upload'+object+'?uploadType=media&name='+name+'&ifGenerationMatch='+generation,
        {method:'POST',headers:{...await auth(),'Content-Type':'application/octet-stream'},body:bytes});
    }
  };
}

// Only deterministic work may use snapshot-level optimistic concurrency.
// A losing writer cannot undo paid calls, so live execution is forbidden here.
export async function cycle(store,command='tick',clock=Date.now){
  if(!['init','tick','status','pause','resume'].includes(command))throw Error('Unknown operation');
  const dir=await mkdtemp(join(tmpdir(),'director-'));
  const path=join(dir,'state.sqlite');
  try{
    let generation='0';
    if(command!=='init'){
      const old=await store.load();
      generation=old.generation;
      await writeFile(path,old.bytes,{mode:0o600});
    }
    const result=await withDatabase(path,async(s,save)=>{
      if(command==='init'){
        s=createDirector({mode:'FIXTURE',now:clock(),limits:{tasksPerTick:1}});
        addCompany(s,{name:'Synthetic Cloud Pilot',ticker:'DEMO',market:'SYNTHETIC'},clock());
        await save(s);
      }
      validateState(s);
      if(s.mode!=='FIXTURE')throw Error('Only FIXTURE allowed');
      if(command==='tick')return tick(s,directorFixture,save,{clock});
      if(command==='pause'||command==='resume'){
        s.paused=command==='pause';
        await save(s);
      }
      return {reason:command,runs:[]};
    });
    const report=status(readSnapshot(path,'/v1/status'),clock());
    // The first successful upload is the commit point for a whole fixture cycle.
    if(command!=='status'&&(command!=='tick'||result.runs.length))await store.save(await readFile(path),generation);
    return {reason:result.reason,mode:report.mode,paused:report.paused,total:report.runs,
      pending:report.pendingHumanClaims,logicalCalls:report.usageToday,at:new Date(clock()).toISOString()};
  } finally {await rm(dir,{recursive:true,force:true});}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  console.log(JSON.stringify(await cycle(storage(process.env.STATE_BUCKET??''),process.argv[2])));
}

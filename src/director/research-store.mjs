import {AsyncLocalStorage} from 'node:async_hooks';
import {Firestore} from '@google-cloud/firestore';
import {randomUUID,createHash} from 'node:crypto';
import {gzipSync,gunzipSync} from 'node:zlib';
import {validateState} from './model.mjs';

const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const chunkSize=600000;
const leaseMs=300000;
const busy=()=>Object.assign(Error('Director writer busy'),{errcode:5});
function pack(value){
  const raw=Buffer.from(JSON.stringify(value));
  if(raw.length>32000000)throw Error('Director record too large');
  const bytes=gzipSync(raw);
  return {bytes,sha:digest(bytes),count:Math.ceil(bytes.length/chunkSize)};
}
async function unpack(ref,meta){
  if(!Number.isInteger(meta.count)||meta.count<1||meta.count>14)throw Error('Invalid chunk count');
  const chunks=await Promise.all(Array.from({length:meta.count},(_,i)=>ref.collection('chunks').doc(String(i)).get()));
  const bytes=Buffer.concat(chunks.map(c=>c.get('data')));
  if(digest(bytes)!==meta.sha)throw Error('Incomplete director record');
  return JSON.parse(gunzipSync(bytes,{maxOutputLength:32000000}));
}
function writeChunks(tx,ref,packed,oldCount){
  for(let i=0;i<packed.count;i++)
    tx.set(ref.collection('chunks').doc(String(i)),{data:packed.bytes.subarray(i*chunkSize,(i+1)*chunkSize)});
  for(let i=packed.count;i<oldCount;i++)tx.delete(ref.collection('chunks').doc(String(i)));
}

// The operator test must never inherit a Cloud Shell user's Firestore access.
// Bind an in-memory client to a single synthetic workspace for this async call.
const verification = new AsyncLocalStorage();
export function withVerificationWriter(name,authClient,run){
  if(!/^science-lab-verify-[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(name)||
     !authClient||typeof authClient.getRequestHeaders!=='function'||verification.getStore())
    throw Error('Invalid verification context');
  return verification.run({name,authClient},run);
}

// Only the owner may persist reservations. No model or search call is inside
// a replayable Firestore transaction. A lost lease fences off the old process.
export async function withResearchStore(name,fn,runId,env=process.env){
  if(!/^[a-zA-Z0-9_-]{1,80}$/.test(name)||runId&&!/^RUN-[a-f0-9-]+$/.test(runId))throw Error('Invalid research address');
  const projectId=env.GOOGLE_CLOUD_PROJECT||env.PROJECT_ID;
  if(!projectId)throw Error('Set GOOGLE_CLOUD_PROJECT');
  const scoped=verification.getStore();
  if(scoped&&(scoped.name!==name||projectId!=='tital-research-234612f6c9'||
     env.DATABASE!=='research-memory'||env.TITAL_PRODUCTION==='1'||process.env.FIRESTORE_EMULATOR_HOST))
    throw Error('Verification scope mismatch');
  const db=new Firestore({projectId,databaseId:env.DATABASE||'research-memory',
    ...(scoped?{authClient:scoped.authClient}:{})});
  const ref=db.collection('generalDirectors').doc(name);
  const history=ref.collection('runs');
  const owner=randomUUID();
  let acquired=false;
  try{
    let meta=await db.runTransaction(async tx=>{
      const doc=await tx.get(ref);
      const data=doc.data()??{total:0,pending:0};
      if(data.owner&&data.until>Date.now())throw busy();
      tx.set(ref,{...data,owner,until:Date.now()+leaseMs});
      return data;
    });
    acquired=true;
    const cache=new Map();
    let state=null;
    if(meta.count){
      state=validateState({...await unpack(ref,meta),runs:[]});
      if(state.domain!=='GENERAL')throw Error('General store required');
      const ids=new Set([meta.running,runId].filter(Boolean));
      state.runs=[];
      for(const id of ids){
        const record=await history.doc(id).get();
        if(!record.exists){
          if(id===meta.running)throw Error('Missing running checkpoint');
          continue;
        }
        cache.set(id,record.data());
        state.runs.push(await unpack(record.ref,record.data()));
      }
      state.archivedRuns=meta.total-cache.size;
      state.archivedPending=meta.pending-[...cache.values()].reduce((n,m)=>n+m.pending,0);
    }
    async function save({runs,archivedRuns,archivedPending,...rest}){
      if(rest.domain!=='GENERAL')throw Error('Cannot mix financial memory and general research');
      const root=pack(rest),changed=[];
      const next={owner,count:root.count,sha:root.sha,total:meta.total,pending:meta.pending,
        running:runs.find(r=>r.status==='RUNNING')?.id??null};
      let size=root.sha===meta.sha?0:root.bytes.length;
      for(const r of runs){
        const packed=pack(r),old=cache.get(r.id);
        if(old?.sha===packed.sha)continue;
        size+=packed.bytes.length;
        const pending=r.findings?.filter(f=>f.humanStatus==='PENDING').length??0;
        next.pending+=pending-(old?.pending??0);
        if(!old)next.total++;
        changed.push({id:r.id,packed,row:{sha:packed.sha,count:packed.count,status:r.status,pending,startedAt:r.startedAt}});
      }
      if(size>7500000)throw Error('Director checkpoint exceeds atomic write limit');
      await db.runTransaction(async tx=>{
        const doc=await tx.get(ref);
        if(doc.get('owner')!==owner||doc.get('until')<=Date.now())throw Error('Director lease lost');
        if(root.sha!==meta.sha)writeChunks(tx,ref,root,meta.count??0);
        for(const {id,packed,row} of changed){
          const record=history.doc(id);
          tx.set(record,row);
          writeChunks(tx,record,packed,cache.get(id)?.count??0);
        }
        tx.set(ref,{...next,until:Date.now()+leaseMs});
      });
      meta=next;
      if(name==='web-research'&&env.TITAL_PRODUCTION==='1'&&!env.FIRESTORE_EMULATOR_HOST){
        for(const {id,row,packed} of changed){
          if(row.status==='RUNNING')continue;
          try{await mirror(history.doc(id),packed,env.DOC_BUCKET||projectId+'-documents-v2')}
          catch{console.error(JSON.stringify({severity:'ERROR',component:'tital-diagnostics',code:'BACKUP_PENDING',runId:id}))}
        }
      }
      for(const {id,row} of changed)cache.set(id,row);
    }
    return await fn(state,save,async id=>{
      if(!/^RUN-[a-f0-9-]{36}$/.test(id))return
      const record=await history.doc(id).get()
      if(record.exists)return unpack(record.ref,record.data())
    });
  }finally{
    try{
      if(acquired)await db.runTransaction(async tx=>{
        const doc=await tx.get(ref);
        if(doc.get('owner')===owner)tx.update(ref,{owner:null,until:0});
      });
    }finally{await db.terminate();}
  }
}

// Firestore is authoritative. Immutable per-version snapshots use the worker's
// existing create-only grant. A failed mirror must never repeat model work.
import {GoogleAuth} from 'google-auth-library'
const storageAuth=new GoogleAuth({scopes:['https://www.googleapis.com/auth/devstorage.read_write']})
export async function uploadVersion(bucket,id,packed,request=fetch){
  if(!/^[a-z0-9-]+$/.test(bucket)||!/^RUN-[a-f0-9-]{36}$/.test(id)||digest(packed.bytes)!==packed.sha)throw Error('Invalid backup')
  const name='web-research/runs/'+id+'/'+packed.sha+'.json.gz'
  const url='https://storage.googleapis.com/upload/storage/v1/b/'+bucket+'/o?uploadType=media&ifGenerationMatch=0&name='+encodeURIComponent(name)
  const response=await request(url,{method:'POST',headers:{'Content-Type':'application/gzip'},body:packed.bytes,redirect:'error',signal:AbortSignal.timeout(25000)})
  if(response.status===412)return {name,sha:packed.sha,existing:true}
  if(!response.ok)throw Error('Backup upload failed')
  const data=await response.json()
  if(data.name!==name||!data.generation||Number(data.size)!==packed.bytes.length)throw Error('Invalid backup receipt')
  return {name,sha:packed.sha,generation:data.generation}
}
async function mirror(ref,packed,bucket){
  const token=await storageAuth.getAccessToken()
  if(!token)throw Error('Missing storage identity')
  const receipt=await uploadVersion(bucket,ref.id,packed,(url,opts)=>fetch(url,{...opts,headers:{...opts.headers,Authorization:'Bearer '+token}}))
  await ref.update({backup:receipt})
}
export async function backfillWeb(env=process.env){
 const db=new Firestore({projectId:env.PROJECT_ID,databaseId:env.DATABASE||'research-memory'})
 try{
  const runs=db.collection('generalDirectors').doc('web-research').collection('runs')
  let count=0
  for await(const record of runs.stream()){
   const meta=record.data()
   if(meta.status==='RUNNING')continue
   if(meta.backup?.sha!==meta.sha){
    const value=await unpack(record.ref,meta)
    const packed=pack(value)
    if(value.id!==record.id)throw Error('Run identity mismatch')
    await mirror(record.ref,packed,env.DOC_BUCKET)
   }
   count++
  }
  return {count}
 }finally{await db.terminate()}
}

// Worker has objectCreator only. A fresh object name per attempt avoids
// claiming success for an existing object that this identity cannot inspect.
export function scienceUpload(bucket,auth=storageAuth,request=fetch){
  if(typeof bucket!=='string'||!/^[a-z0-9][a-z0-9-]{2,62}$/.test(bucket))throw Error('Invalid science bucket');
  return async(name,bytes)=>{
    if(!Buffer.isBuffer(bytes)||!/^science-lab\/science-lab-[a-z0-9-]{1,48}\/[a-f0-9-]{36}-[a-f0-9]{64}\.json\.gz$/.test(name)||
      !name.endsWith('-'+digest(bytes)+'.json.gz'))throw Error('Invalid science object');
    const token=await auth.getAccessToken();
    if(!token)throw Error('Missing storage identity');
    const url='https://storage.googleapis.com/upload/storage/v1/b/'+bucket+'/o?uploadType=media&ifGenerationMatch=0&name='+encodeURIComponent(name);
    const response=await request(url,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/gzip'},
      body:bytes,redirect:'error',signal:AbortSignal.timeout(25000)});
    if(!response.ok)throw Error('Science archive not acknowledged: '+response.status);
    return response.json();
  };
}

// Recovery uses a separate, explicitly supplied reader identity. The writer
// remains create-only. The trusted receipt must travel independently.
export async function downloadScienceArchive(bucket,workspace,receipt,reader,request=fetch){
  const {name,generation,size,sha}=receipt??{};
  if(typeof bucket!=='string'||!/^[a-z0-9][a-z0-9-]{2,62}$/.test(bucket)||
    typeof workspace!=='string'||!/^science-lab-[a-z0-9-]{1,48}$/.test(workspace)||
    typeof name!=='string'||!name.startsWith('science-lab/'+workspace+'/')||
    !/^[a-f0-9-]{36}-[a-f0-9]{64}\.json\.gz$/.test(name.slice(('science-lab/'+workspace+'/').length))||
    typeof sha!=='string'||!/^[a-f0-9]{64}$/.test(sha)||!name.endsWith('-'+sha+'.json.gz')||
    typeof generation!=='string'||!/^[1-9]\d{0,24}$/.test(generation)||
    !Number.isSafeInteger(size)||size<1||size>33000000)throw Error('Invalid science recovery receipt');
  const token=await reader?.getAccessToken();
  if(!token||typeof token!=='string')throw Error('Missing recovery identity');
  const url='https://storage.googleapis.com/storage/v1/b/'+bucket+'/o/'+encodeURIComponent(name)+
    '?alt=media&generation='+generation+'&ifGenerationMatch='+generation;
  const response=await request(url,{method:'GET',redirect:'error',signal:AbortSignal.timeout(25000),
    headers:{Authorization:'Bearer '+token}});
  if(response.status!==200||response.headers.get('x-goog-generation')!==generation||!response.body)
    throw Error('Missing or unexpected archive generation');
  const parts=[];
  let length=0;
  for await(const part of response.body){
    length+=part.length;
    if(length>size)throw Error('Oversized science archive');
    parts.push(part);
  }
  const bytes=Buffer.concat(parts);
  if(length!==size||digest(bytes)!==sha)throw Error('Science archive integrity mismatch');
  return bytes;
}

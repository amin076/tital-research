import {execFileSync} from 'node:child_process';
import {gunzipSync} from 'node:zlib';
import {pathToFileURL} from 'node:url';

const project='tital-research-234612f6c9', region='australia-southeast1';
const timer='research-v2-cycle', job='research-v2';
const period=300000;
export function audit(active,legacy,logs,executions,state,now){
  const issues=[];
  const check=(ok,msg)=>{if(!ok) issues.push(msg)};
  check(active.state==='ENABLED' && active.schedule==='*/5 * * * *' &&
    active.httpTarget?.uri==='https://run.googleapis.com/v2/projects/'+project+'/locations/'+region+'/jobs/'+job+':run','Check scheduler or target');
  check(['PAUSED','DISABLED'].includes(legacy.state),'Check legacy schedule');
  check(state.mode==='FIXTURE' && Number.isSafeInteger(state.total) && state.total>0 &&
    state.runs?.length===0,'Unexpected memory snapshot');
  const end=Math.floor((now-120000)/period)*period;
  const slots=[];
  let previous=0;
  for(let t=end-2*period;t<=end;t+=period){
    const date=new Date(t).toISOString();
    const matches=logs.filter(l=>l.jsonPayload?.['@type']?.endsWith('AttemptStarted') &&
      Date.parse(l.jsonPayload.scheduledTime)===t && Math.abs(Date.parse(l.timestamp)-t)<90000);
    check(matches.length===1,'Missing or duplicate scheduler start '+date);
    const candidates=executions.filter(e=>{
      const d=Date.parse(e.metadata?.creationTimestamp)-t;
      return d>=-5000 && d<110000 && e.metadata.name!=='research-v2-pdm5f';
    });
    const e=candidates[0], id=e?.metadata.name;
    check(candidates.length===1 && e?.status?.conditions?.some(c=>c.type==='Completed' && c.status==='True'),'Missing, duplicate or unsuccessful execution '+date);
    const ticks=logs.filter(l=>id && l.labels?.['run.googleapis.com/execution_name']===id)
      .map(l=>{if(l.jsonPayload)return l.jsonPayload;
        try{return JSON.parse(l.textPayload)}catch{return null}})
      .filter(p=>p?.mode==='tick');
    const tick=ticks[0];
    check(ticks.length===1 && Number.isSafeInteger(tick.total) && tick.total>=previous &&
      tick.total<=state.total && [0,1].includes(tick.executed) &&
      (!slots.length || tick.total===previous+tick.executed),'Missing or inconsistent tick '+date);
    previous=tick?.total;
    slots.push({date,id,total:previous,executed:tick?.executed,reason:tick?.reason});
  }
  return {ok:!issues.length,slots,memoryTotal:state.total,issues};
}

async function main(){
  const gc=(...args)=>JSON.parse(execFileSync('gcloud',[...args,'--project='+project,'--format=json'],
    {encoding:'utf8',timeout:60000,maxBuffer:8000000}));
  const describe=name=>gc('scheduler','jobs','describe',name,'--location='+region);
  const now=Date.now(), active=describe(timer), legacy=describe('tital-cycle');
  const executions=gc('run','jobs','executions','list','--job='+job,'--region='+region,'--limit=40');
  const logs=gc('logging','read',
    '(resource.type="cloud_scheduler_job" AND resource.labels.job_id="'+timer+'" AND resource.labels.location="'+region+'") OR '+
    '(resource.type="cloud_run_job" AND resource.labels.job_name="'+job+'" AND resource.labels.location="'+region+'")',
    '--freshness=30m','--limit=500');
  const token=execFileSync('gcloud',['auth','print-access-token'],{encoding:'utf8',timeout:30000}).trim();
  const response=await fetch('https://firestore.googleapis.com/v1/projects/'+project+'/databases/research-memory/documents/director/current?mask.fieldPaths=payload',
    {headers:{Authorization:'Bearer '+token,'x-goog-user-project':project},redirect:'error',signal:AbortSignal.timeout(20000)});
  if(!response.ok)throw Error('Firestore HTTP '+response.status);
  const data=(await response.json()).fields.payload.bytesValue;
  const state=JSON.parse(gunzipSync(Buffer.from(data,'base64'),{maxOutputLength:16000000}));
  const result=audit(active,legacy,logs,executions,state,now);
  console.log(JSON.stringify(result,null,2));
  if(!result.ok)process.exitCode=1;
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href)
  main().catch(err=>{console.error('Audit incomplete:',err.message.split('\n')[0].slice(0,200));process.exitCode=2});

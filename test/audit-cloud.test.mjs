import {test} from 'node:test';
import assert from 'node:assert/strict';
import {audit} from '../scripts/audit-cloud.mjs';
function fixture(){
  const logs=[],runs=[];
  for(let i=0;i<3;i++){
    const time=new Date(i*300000).toISOString(),name='run'+i;
    logs.push({timestamp:time,jsonPayload:{'@type':'AttemptStarted',scheduledTime:time}},
      {labels:{'run.googleapis.com/execution_name':name},jsonPayload:{mode:'tick',total:i?2:1,executed:i===1?1:0}});
    runs.push({metadata:{creationTimestamp:time,name},status:{conditions:[{type:'Completed',status:'True'}]}});
  }
  return [{state:'ENABLED',schedule:'*/5 * * * *',httpTarget:{uri:'https://run.googleapis.com/v2/projects/tital-research-234612f6c9/locations/australia-southeast1/jobs/research-v2:run'}},
    {state:'PAUSED'},logs,runs,{mode:'FIXTURE',total:2,runs:[]},750000];
}
test('idle ticks and newer memory are valid',()=>{
 const f=fixture();f[4].total=3;assert.equal(audit(...f).ok,true);
});
for(const [label,change] of Object.entries({
 legacy:f=>f[1].state='ENABLED',manual:f=>f[2].shift(),duplicate:f=>f[3].push(f[3][0]),
 failed:f=>f[3][0].status.conditions[0].status='False',rollback:f=>f[4].total=1,
 gap:f=>f[2][3].jsonPayload.total=1,stale:f=>f[5]+=300000,
 bootstrap:f=>f[3][0].metadata.name='research-v2-pdm5f'
}))test('reject '+label,()=>{const f=fixture();change(f);assert.equal(audit(...f).ok,false)});

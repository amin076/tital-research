// Offline soak. All timestamps are simulated, each transition reopens SQLite.
import {campaign,restoreCampaign} from '../src/director/campaign.mjs';
import {monitorCampaign} from './research-ops.mjs';
import {mkdtemp,rm,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import assert from 'node:assert/strict';
const dir=await mkdtemp(join(tmpdir(),'tital-goals-'));
try{
  const samples=6;
  const goals=['sensor','wave','flexure'].map((method,i)=>({id:method,after:i===2?['sensor']:[],priority:4-i,
    study:{method,samples,seed:i,regime:i===1?'drift':'nominal',policy:'adaptive'}}));
  const config={maximumCost:90,goals};
  let now=Date.parse('2026-01-01T00:00:00Z'),path=join(dir,'start.sqlite');
  const clock=()=>now;
  let state=await campaign(path,'init',{config,clock});
  const schedule=[],recovered=[],signals={};
  let denied=0,pauses=0,actions=0;
  for(let i=0;i<220&&state.next;i++){
    now+=12*3600000;
    const prior=state;
    state=await campaign(path,'tick',{revision:prior.revision,clock});
    actions++;
    assert.equal(state.spent,prior.spent+Number(prior.phase==='MEASURE'));
    assert.ok(state.spent+state.reserved<=config.maximumCost&&state.modelCalls===0);
    const health=monitorCampaign(state);
    signals[health.signal]=(signals[health.signal]??0)+1;
    if(i%10===0)schedule.push(prior.next);
    if(i%13===0){
      await assert.rejects(campaign(path,'tick',{revision:prior.revision,clock}),/Stale/);
      denied++;
    }
    if(i%23===0){
      const paused=await campaign(path,'pause',{revision:state.revision,clock});
      assert.deepEqual(await campaign(path,'tick',{revision:paused.revision,clock}),paused);
      state=await campaign(path,'resume',{revision:paused.revision,clock});
      pauses++;
    }
    if(i%17===0){
      const {bytes,receipt}=await campaign(path,'snapshot');
      const next=join(dir,'recovery-'+i+'.sqlite');
      await assert.rejects(restoreCampaign(next,bytes.subarray(0,-1),receipt),/digest/);
      assert.deepEqual(await restoreCampaign(next,bytes,receipt),state);
      path=next;
      recovered.push({step:actions,phase:state.phase,spent:state.spent,revision:state.revision});
    }
  }
  assert.equal(state.phase,'COMPLETE');
  assert.equal(actions,180);assert.equal(state.spent,90);
  assert.deepEqual(await campaign(path,'tick',{revision:state.revision,clock}),state);
  const result={scope:'Simulated 12-hour ticks. Execution and recovery checks only, no claim of wall-clock uptime.',
    simulatedDays:actions/2,actions,pauses,staleTicksRejected:denied,schedule,recovered,signals,final:state};
  await writeFile(process.argv[2],JSON.stringify(result,null,2)+'\n',{flag:'wx'});
  console.log(JSON.stringify({actions,pauses,recoveries:recovered.length,denied,signals,spent:state.spent}));
}finally{await rm(dir,{force:true,recursive:true});}

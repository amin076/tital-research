// Simulated time only. Each wake reopens SQLite. No credentials or services.
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {scienceCycle,verifyScienceSnapshot} from '../src/director/science-cycle.mjs';
import {scientificActions} from '../src/director/research-controls.mjs';
const root=await mkdtemp(join(tmpdir(),'tital-endurance-')),path=join(root,'state.sqlite');
try{
  let sequence=0,now=Date.parse('2025-01-01T00:00:00Z'),bytes,fail=false,attempts=0;
  const upload=async(name,data)=>{
    if(fail){fail=false;throw Error('simulated disconnect');}
    bytes=data;
    return {name,generation:String(++sequence),size:data.length};
  };
  const run=command=>scienceCycle(path,command,{clock:()=>now,upload});
  const counts={};
  await run('init');
  for(let h=0;h<24*90;h++){
    if(h===1||h===2)fail=true;
    if(h===100)await run('pause');
    if(h===110)await run('resume');
    try{
      const s=await run('tick');
      counts[s.work]=(counts[s.work]??0)+1;
      assert.ok(s.attempts>=attempts&&s.attempts<=3);
      attempts=s.attempts;
    }catch(e){
      if(e.message!=='simulated disconnect')throw e;
      counts.lost=(counts.lost??0)+1;
    }
    now+=3600000;
  }
  const last=await run('status'),state=verifyScienceSnapshot(bytes,last.receipt);
  const [company]=state.companies;
  const agenda=await scientificActions(path).research_agenda[1]({topicId:company.id});
  assert.equal(last.backupPending,false);
  assert.equal(last.runs,state.runs.length);
  assert.equal(last.runs,company.autonomy.outcomes.length);
  assert.equal(attempts,3);
  assert.equal(last.next.settingCoverage.required,true);
  assert.equal(last.next.settingCoverage.distinctValues,3);
  assert.deepEqual(last.next.settingCoverage.mismatches,[]);
  assert.equal(last.next.familyWitness.status,"UNIQUE_ONLY_WITHIN_NOMINAL_SET");
  assert.equal(counts.lost,2);
  assert.equal(counts.PAUSED,10);
  assert.equal(last.review.APPROVED,0);
  assert.equal(agenda.reviewGroups.reduce((n,r)=>n+r.items.length,0),last.review.PENDING);
  console.log(JSON.stringify({counts,archives:sequence,attempts,runs:last.runs,review:last.review,
    restored:state.runs.length,displayGroups:agenda.reviewGroups.length}));
}finally{await rm(root,{recursive:true,force:true});}

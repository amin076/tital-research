// Bounded synthetic multi-goal worker. A caller may request one transition
// per revision. It cannot supply a reading, select an adapter or approve a claim.
import {createHash} from 'node:crypto';
import {gzipSync,gunzipSync} from 'node:zlib';
import {z} from 'zod';
import {withStore} from './store.mjs';
import {createDirector,validateState} from './model.mjs';
import {initStudy,inspectStudy,advanceStudy} from './study.mjs';

const name=z.string().regex(/^[a-zA-Z0-9_-]{1,50}$/);
const input=z.strictObject({
  maximumCost:z.int().min(1).max(1280),
  goals:z.array(z.strictObject({id:name,priority:z.int().min(1).max(10),
    after:z.array(name).max(7),study:z.record(z.string(),z.unknown())})).min(1).max(8)
});
const sha=x=>createHash('sha256').update(x).digest('hex');
const seal=value=>sha(JSON.stringify(value));
const limit=32000000;
function address(path){
  if(process.env.TITAL_PRODUCTION==='1')throw Error('Offline campaigns only');
  if(path.startsWith('firestore:')){
    if(!/^firestore:science-lab-[a-z0-9-]{1,48}$/.test(path)||
       !/^127\.0\.0\.1:\d+$/.test(process.env.FIRESTORE_EMULATOR_HOST??'')||
       process.env.GOOGLE_CLOUD_PROJECT!=='demo-tital')throw Error('Only the isolated emulator is allowed');
  }else if(!path.endsWith('.sqlite'))throw Error('Use a local SQLite campaign');
}
function validateGoals(goals){
  const ids=new Set(goals.map(g=>g.id)),done=new Set();
  if(ids.size!==goals.length||goals.some(g=>new Set(g.after).size!==g.after.length))throw Error('Duplicate goal or prerequisite');
  for(let i=0;i<goals.length;i++)for(const g of goals)if(g.after.every(id=>done.has(id)))done.add(g.id);
  if(done.size!==ids.size)throw Error('Unknown or cyclic goal prerequisite');
}
function initialize(config,now){
  const {maximumCost,goals}=input.parse(config);
  validateGoals(goals);
  const state=createDirector({mode:'FIXTURE',limits:{tasksPerTick:1},now});
  state.domain='GENERAL';
  state.campaign={version:1,maximumCost,goals:goals.map(g=>({...g,study:initStudy(g.study,now)})),
    paused:false,revision:0,events:[]};
  return state;
}
function inspect(state){
  validateState(state);
  const c=state.campaign;
  if(!c||state.mode!=='FIXTURE'||state.runs.length||c.version!==1||
     c.revision!==c.events.length||typeof c.paused!=='boolean')throw Error('Unexpected campaign');
  input.parse({maximumCost:c.maximumCost,goals:c.goals});
  validateGoals(c.goals);
  const goals=c.goals.map(g=>{
    validateState(g.study);
    const p=inspectStudy(g.study);
    const current=p.current?.protocols.records[0];
    const pending=p.phase==='MEASURE';
    const started=!!current&&(pending||current.attempts.length>0);
    const reserve=started?current.spec.maximumCost-current.cost:0;
    const last=c.events.findLast(e=>e.goal===g.id)?.revision??0;
    const wait=c.revision-last;
    const corrective=p.history.at(-1)?.status==='CONFLICT';
    const score=g.priority+Math.floor(wait/10)+(corrective?2:0);
    return {id:g.id,after:g.after,phase:p.phase,completed:p.history.length,cost:p.cost,score,wait,
      reserve,started,corrective,blocked:p.blocked.length,required:current?current.spec.maximumCost-current.cost:0};
  });
  const cost=goals.reduce((s,r)=>s+r.cost,0),remaining=c.maximumCost-cost;
  const active=goals.filter(g=>g.started);
  if(active.length>1||remaining<0||active.some(g=>g.reserve>remaining))throw Error('Campaign budget or reservation mismatch');
  const counts=new Map(goals.map(g=>[g.id,0]));
  let spent=0;
  for(const [i,e] of c.events.entries()){
    if(e.revision!==i+1)throw Error('Nonconsecutive revision');
    if(e.work==='MEASURED'){
      if(!counts.has(e.goal))throw Error('Unknown campaign reading');
      counts.set(e.goal,counts.get(e.goal)+1);spent++;
    }
    if(e.spent!==spent)throw Error('Inconsistent charge history');
  }
  if(goals.some(g=>counts.get(g.id)!==g.cost))throw Error('Charge not backed by receipts');
  const complete=new Set(goals.filter(g=>g.phase==='COMPLETE').map(g=>g.id));
  const eligible=goals.filter(g=>['PLAN','MEASURE'].includes(g.phase)&&
    g.after.every(id=>complete.has(id))&&g.required<=remaining);
  eligible.sort((a,b)=>b.score-a.score||b.wait-a.wait||a.id.localeCompare(b.id));
  const chosen=active[0]??eligible[0];
  const phase=(c.paused||state.paused)?'PAUSED':goals.some(g=>g.blocked)?'REVIEW_REQUIRED':
    complete.size===goals.length?'COMPLETE':chosen?chosen.phase:'BUDGET_HELD';
  const next=['PLAN','MEASURE'].includes(phase)?chosen.id:null;
  return {phase,next,revision:c.revision,goals,spent:cost,maximumCost:c.maximumCost,
    reserved:active[0]?.reserve??0,remaining,completed:complete.size,
    modelCalls:0,scientificStatus:'UNVERIFIED'};
}
function check(state){
  if(!state?.campaign||seal(state.campaign)!==state.campaignSHA256)throw Error('Unexpected campaign checkpoint');
  return inspect(state);
}
function payload(state){
  const {archivedRuns,archivedPending,...data}=state;
  const raw=Buffer.from(JSON.stringify(data));
  if(raw.length>limit)throw Error('Campaign checkpoint capacity exceeded');
  return raw;
}
export async function campaign(path,command,{config,revision,clock=Date.now}={}){
  address(path);
  return withStore(path,async(state,save)=>{
    if(command==='init'){
      if(state)throw Error('Campaign already exists');
      state=initialize(config,clock());
    }else{
      const before=check(state);
      if(command==='status')return before;
      if(command==='snapshot'){
        const bytes=gzipSync(payload(state));
        return {bytes,receipt:{sha256:sha(bytes),size:bytes.length,revision:before.revision}};
      }
      if(!['tick','pause','resume'].includes(command))throw Error('Invalid campaign command');
      if(revision!==before.revision)throw Error('Stale campaign revision');
      const c=state.campaign;
      let work,goal=null;
      if(command==='tick'){
        if(!before.next)return before;
        goal=before.next;
        const study=c.goals.find(g=>g.id===goal).study;
        work=advanceStudy(study,inspectStudy(study),clock()).work;
        if(!['RESERVED','MEASURED'].includes(work))throw Error('Unexpected campaign transition');
      }else{
        if(c.paused===(command==='pause'))return before;
        c.paused=command==='pause';work=c.paused?'PAUSED':'RESUMED';
      }
      c.events.push({revision:++c.revision,goal,work,spent:before.spent+Number(work==='MEASURED')});
    }
    state.campaignSHA256=seal(state.campaign);
    const after=check(state);
    payload(state);
    await save(state);
    return after;
  });
}

// Receipts must be provided by the caller's trusted, separate checkpoint log.
export async function restoreCampaign(path,bytes,receipt){
  address(path);
  if(path.startsWith('firestore:')||!Buffer.isBuffer(bytes)||bytes.length!==receipt?.size||
     sha(bytes)!==receipt.sha256)throw Error('Invalid restore destination or checkpoint digest');
  const state=JSON.parse(gunzipSync(bytes,{maxOutputLength:limit}));
  const status=check(state);
  if(receipt.revision!==status.revision)throw Error('Wrong checkpoint revision');
  return withStore(path,async(old,save)=>{
    if(old)throw Error('Refusing to replace a campaign');
    await save(state);
    return status;
  });
}

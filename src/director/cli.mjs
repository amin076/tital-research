import {addTopic,propose,topic,reviewLesson,recall,registerTest,decideTask} from './topics.mjs';
import {limits as budget,generalAdapter,pricing} from './general.mjs';
import {scienceFixture} from './science-fixture.mjs';
import { setTimeout as sleep } from 'node:timers/promises';
import { withStore } from './store.mjs';
import { createDirector,addCompany,addGap,validateState,event,policy } from './model.mjs';
import { tick,status,humanReview } from './engine.mjs';
import { directorFixture } from './fixture.mjs';
import {scientificActions} from './research-controls.mjs';

const [command,path,...args]=process.argv.slice(2);
const print=x=>console.log(JSON.stringify(x,null,2));
const usage='Usage: director <init|topic|hypothesis|measurement|gate|decide|lesson|recall|prices|budget|prioritize|gap|status|dossier|run|tick|watch|pause|resume|company-pause|company-resume|configure|review|science> STATE.json [arguments]';
async function adapterFor(s){
  if(s.domain==='GENERAL')return s.mode==='FIXTURE'?scienceFixture:generalAdapter();
  if(process.env.TITAL_ENABLE_MARKETS!=='yes')throw Error('Financial research disabled. Use a separate general store.');
  return s.mode==='FIXTURE'?directorFixture:(await import('../live.ts')).adapter;}
async function once(){return withStore(path,async(s,save)=>{
  validateState(s);if(s.paused)return {reason:'PAUSED',runs:[]};
  if(s.domain==='GENERAL')s.scientificControls??={schemaVersion:1,requireReviewedLineage:true};
  return tick(s,await adapterFor(s),save);
});}
async function main(){
  if(!command||!path)throw new Error(usage);
  if(command==='science'){
    const action=scientificActions(path)[args[0]];
    if(!action)throw Error('Unknown scientific control action');
    print(await action[1](action[0].parse(JSON.parse(args[1]??'{}')),{actor:args[2]??'operator'}));return;
  }
  if(command==='watch'){
    const seconds=Number(args[0]??300);if(!Number.isInteger(seconds)||seconds<5||seconds>86400)throw new Error('Watch interval must be 5–86400 seconds');
    let stop=false;const stopWatch=()=>{stop=true;};process.once('SIGINT',stopWatch);process.once('SIGTERM',stopWatch);
    while(!stop){try { print(await once()); }
      catch(e) {
        if(e.errcode!==5)throw e;
        print({reason:'WRITER_BUSY'});
      }
      for(let i=0;i<seconds&&!stop;i++)await sleep(1000);}
    return;
  }
  if(command==='tick'){print(await once());return;}
  await withStore(path,async(s,save)=>{
    if(command==='init'){
      if(s)throw new Error('Store already exists; refusing to overwrite memory');
      const mode=args[0]??'FIXTURE';if(mode==='LIVE'&&args[1]!=='--enable-paid-calls')throw new Error('LIVE requires explicit --enable-paid-calls');
      const raw=mode==='LIVE'?args[2]:args[1];const limits=raw?JSON.parse(raw):{};
      s=createDirector({mode,limits});s.domain="GENERAL";s.limits=budget();s.scientificControls={schemaVersion:1,requireReviewedLineage:true};await save(s);print(status(s));return;
    }
    validateState(s);
    if(command==='status'){print(status(s));return;}
    if(command==='dossier'){const c=s.companies.find(c=>c.id===args[0]);if(!c)throw new Error('Company not found');print(c);return;}
    if(command==='run'){const r=s.runs.find(r=>r.id===args[0]);if(!r)throw new Error('Run not found');print(r);return;}
    if(command==='topic')print(addTopic(s,{name:args[0],question:args[1],conditions:args[2]}));
    else if(command==='hypothesis')print(propose(s,args[0],JSON.parse(args[1])));
    else if(command==='gate'&&s.domain==='GENERAL'){
      if(!['on','off'].includes(args[0]))throw Error('Expected on or off');
      s.reviewTasks=args[0]==='on';event(s,'TASK_GATE',{enabled:s.reviewTasks},Date.now());print({reviewTasks:s.reviewTasks});
    }
    else if(command==='decide')print(decideTask(s,...args));
    else if(command==='measurement')print(registerTest(s,args[0],args[1],JSON.parse(args[2])));
    else if(command==='lesson')print(reviewLesson(s,...args));
    else if(command==='recall'){print(recall(topic(s,args[0]),args[1]));return;}
    else if(command==='prices'&&s.domain==='GENERAL'){
      s.prices=pricing(JSON.parse(args[0]));event(s,'PRICES_SET',{prices:s.prices},Date.now());print(s.prices);
    }
    else if(command==='budget'&&s.domain==='GENERAL'){
      s.limits=budget({...s.limits,...JSON.parse(args[0])});
      event(s,'BUDGET_CHANGED',{limits:s.limits},Date.now());print(s.limits);
    }
    else if(command==='prioritize'){
      const g=topic(s,args[0]).gaps.find(g=>g.id===args[1]);
      if(!g||!/^[1-5]$/.test(args[2]))throw Error('Specify gap and priority 1–5');
      g.importance=Number(args[2]);event(s,'PRIORITY_CHANGED',{gapId:g.id,importance:g.importance},Date.now());print(g);
    }
    else if(command==='add')print(addCompany(s,{name:args[0],ticker:args[1],market:args[2]}));
    else if(command==='gap'){
      const c=s.companies.find(c=>c.id===args[0]);if(!c)throw new Error('Company not found');const g=addGap(s,c,{question:args[1],reason:args[2],importance:Number(args[3]??4),origin:'OPERATOR'},Date.now());if(!g)throw new Error('Duplicate question or gap capacity reached');print(g);
    }
    else if(command==='pause'||command==='resume'){s.paused=command==='pause';event(s,s.paused?'PAUSED':'RESUMED',{},Date.now());}
    else if(['topic-pause','topic-resume','company-pause','company-resume'].includes(command)){const c=s.companies.find(c=>c.id===args[0]);if(!c)throw new Error('Company not found');c.active=command.endsWith('-resume');if(c.autonomy)c.autonomy.paused=!c.active;event(s,'COMPANY_ACTIVE',{companyId:c.id,active:c.active},Date.now());}
    else if(command==='configure'){const overrides=JSON.parse(args[0]);s.policy=policy({...s.policy,...overrides});event(s,'POLICY_CHANGED',{policy:s.policy},Date.now());print(s.policy);}
    else if(command==='review'){const r=humanReview(s,args[0],args[1],args[2],args[3],args[4]);print({id:r.id,status:r.status,findings:r.findings});}
    else throw new Error(usage);
    await save(s);
  }, ['review','run'].includes(command)?args[0]:undefined);
}
try{await main();}
catch(e){console.error(e instanceof Error?e.message:String(e));process.exitCode=1;}

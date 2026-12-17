import { setTimeout as sleep } from 'node:timers/promises';
import { withStore } from './store.mjs';
import { createDirector,addCompany,addGap,validateState,event,policy } from './model.mjs';
import { tick,status,humanReview } from './engine.mjs';
import { directorFixture } from './fixture.mjs';

const [command,path,...args]=process.argv.slice(2);
const print=x=>console.log(JSON.stringify(x,null,2));
const usage='Usage: director <init|add|gap|status|dossier|run|tick|watch|pause|resume|company-pause|company-resume|configure|review> STATE.json [arguments]';
async function adapterFor(s){return s.mode==='FIXTURE'?directorFixture:(await import('../live.ts')).adapter;}
async function once(){return withStore(path,async(s,save)=>{
  validateState(s);if(s.paused)return {reason:'PAUSED',runs:[]};
  return tick(s,await adapterFor(s),save);
});}
async function main(){
  if(!command||!path)throw new Error(usage);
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
      s=createDirector({mode,limits});await save(s);print(status(s));return;
    }
    validateState(s);
    if(command==='status'){print(status(s));return;}
    if(command==='dossier'){const c=s.companies.find(c=>c.id===args[0]);if(!c)throw new Error('Company not found');print(c);return;}
    if(command==='run'){const r=s.runs.find(r=>r.id===args[0]);if(!r)throw new Error('Run not found');print(r);return;}
    if(command==='add')print(addCompany(s,{name:args[0],ticker:args[1],market:args[2]}));
    else if(command==='gap'){
      const c=s.companies.find(c=>c.id===args[0]);if(!c)throw new Error('Company not found');const g=addGap(s,c,{question:args[1],reason:args[2],importance:Number(args[3]??4),origin:'OPERATOR'},Date.now());if(!g)throw new Error('Duplicate question or gap capacity reached');print(g);
    }
    else if(command==='pause'||command==='resume'){s.paused=command==='pause';event(s,s.paused?'PAUSED':'RESUMED',{},Date.now());}
    else if(command==='company-pause'||command==='company-resume'){const c=s.companies.find(c=>c.id===args[0]);if(!c)throw new Error('Company not found');c.active=command==='company-resume';event(s,'COMPANY_ACTIVE',{companyId:c.id,active:c.active},Date.now());}
    else if(command==='configure'){const overrides=JSON.parse(args[0]);s.policy=policy({...s.policy,...overrides});event(s,'POLICY_CHANGED',{policy:s.policy},Date.now());print(s.policy);}
    else if(command==='review'){const r=humanReview(s,args[0],args[1],args[2],args[3],args[4]);print({id:r.id,status:r.status,findings:r.findings});}
    else throw new Error(usage);
    await save(s);
  }, ['review','run'].includes(command)?args[0]:undefined);
}
main().catch(e=>{console.error(e instanceof Error?e.message:String(e));process.exitCode=1;});

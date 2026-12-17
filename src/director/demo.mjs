import {withStore} from './store.mjs';
import {createDirector,addCompany,DAY} from './model.mjs';
import {tick,status} from './engine.mjs';
import {directorFixture} from './fixture.mjs';

const path=process.argv[2]??'output/director-demo.json';
const start=Date.parse('2025-02-01T00:00:00Z');
await withStore(path,async(s,save)=>{
  if(s)throw new Error('Choose a new demo state path; existing research memory is never overwritten');
  s=createDirector({mode:'FIXTURE',now:start,limits:{tasksPerTick:3,dailyCalls:100}});
  for(const [name,ticker] of [['Fictional Cedar Mining','FCM'],['Fictional Banksia Software','FBS'],['Fictional Wattle Energy','FWE']])addCompany(s,{name,ticker,market:'SYNTHETIC'},start);
  await save(s);
  for(const clock of [()=>start,()=>start+DAY,()=>start+2*DAY]){
    const result=await tick(s,directorFixture,save,{clock});console.log(JSON.stringify({date:new Date(clock()).toISOString(),...result,status:status(s,clock())},null,2));
  }
});

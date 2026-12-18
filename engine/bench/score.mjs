import {readFileSync} from 'node:fs';
import {adjudicate} from '../specialists.mjs';
const read=file=>JSON.parse(readFileSync(new URL(file+'.json',import.meta.url)));
const cases=read('cases'),baseline=read('observed/baseline'),downstream=read('observed/downstream');
const trials=[...baseline.flatMap(x=>x.trials),...downstream.trials];
const summary=cases.map(c=>{
 const r=downstream.results.find(x=>x.scope===c.scope);
 const ratio=c.readings[1]/c.readings[0];
 if(ratio!==c.value)throw Error('Bad reference measurement');
 const [primary,rival]=c.ratios;
 const check=adjudicate({result:String(ratio),unit:'ratio'},{unit:'ratio',primary,rival},r.answers.judge,0);
 return {scope:c.scope,ratio,correct:2-check.disagreements.length,bothCorrect:check.disagreements.length===0,baselineFailure:baseline.find(x=>x.scope===c.scope).error};
});
console.log(JSON.stringify({summary,distinctRoles:new Set(trials.map(t=>t.role)).size,calls:trials.length,input:trials.reduce((a,t)=>a+t.usage.usedInputTokens,0),output:trials.reduce((a,t)=>a+t.usage.usedOutputTokens,0)},null,2));
const more=[...read('observed/assigned'),...read('observed/locked')];
for(const r of more)console.log(r.scope,r.status??r.error,r.numeric??'',r.trials.length);
const all=[...trials,...more.flatMap(x=>x.trials)];
console.log('All archived requests',all.length,'input',all.reduce((a,x)=>a+x.usage.usedInputTokens,0),'output',all.reduce((a,x)=>a+x.usage.usedOutputTokens,0));

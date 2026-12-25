import {replay,nextMeasurement,planMeasurements} from './screening-replay.mjs';
import {pathToFileURL} from 'node:url';
function* orders(xs){
  if(!xs.length){ yield []; return; }
  for(const x of xs) for(const tail of orders(xs.filter(y=>y!==x))) yield [x,...tail];
}
export function stress(){
  const item=(id,text)=>({id,text,root:id,scope:'synthetic'});
  const reviewed=['sensor drift','billing'].map((t,i)=>({...item('review'+i,t),include:i===0,status:'reviewed',at:1}));
  const pool=['sensor drift','offset absent','billing','sensor invoice','temperature'].map((t,i)=>item(String(i),t));
  const result={};
  for(const shift of [false,true]) for(const limit of [1,2,3,4,5]){
    const label=shift?'shifted':'aligned';
    const summary={};
    for(const candidates of orders(pool)){
      const actual=replay({reviewed,candidates,cutoff:1,scope:'synthetic'},
        {relevant:shift?['1','2']:['0','1'],opposing:['1']},limit);
      for(const strategy of ['original','reranked','fusion','diverse']){
        const x=summary[strategy]??={n:0,hits:0,opposition:0,losses:0};
        const s=actual[strategy];
        x.n++; x.hits+=s.recall*2; x.opposition+=s.opposingRecall;
        x.losses+=Number(s.opposingRecall<actual.original.opposingRecall);
      }
    }
    result[label+'-'+limit]=summary;
  }
  // Counterexample to the greedy ratio. Cheap test consumes the budget
  // required for a later, fully discriminative measurement.
  const hypotheses=['a','b','c','d','e'];
  const choices=[{id:'partial',cost:1,predictions:{a:'1',b:'1',c:'2',d:'2',e:'2'}},
    {id:'complete',cost:2,predictions:Object.fromEntries(hypotheses.map(h=>[h,h]))}];
  return {result,exact:planMeasurements(hypotheses,choices,2),greedy:nextMeasurement(hypotheses,choices,2),alternative:nextMeasurement(hypotheses,choices.slice(1),2)};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href) console.log(JSON.stringify(stress(),null,2));

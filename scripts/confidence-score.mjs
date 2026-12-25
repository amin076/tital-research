// No generator imports and no hidden labels in the feature/forecast interface.
import {createInterface} from 'node:readline';
import {diagnostics,assessResponse,provisionalCheck,checkResponseOutcome} from '../src/director/response-confidence.mjs';
import {setup} from './peak-worker.mjs';

const mode=process.argv[2];
for await(const line of createInterface({input:process.stdin})){
  const data=JSON.parse(line);
  let result;
  if(mode==='verify'){
    const {report,values}=data;
    result=values.map((value,i)=>checkResponseOutcome(report,{value,observationId:'t'+i,
      lock:report.lock,source:'synthetic-reference'}));
  }else{
    const {grid,meter,families,forecast,ranges,advice,revision,change}=data;
    const input={grid,meter,families,forecast,ranges,advice,revision,change,
      method:setup(0,'TREND',grid).method,receipts:meter.map(m=>m.sha)};
    if(mode==='fit')result=diagnostics(input)?.map(row=>row?.features??null)??[null,null,null,null];
    else if(mode==='predict')result=assessResponse(input);
    else if(mode==='grouped')result=provisionalCheck(assessResponse(input));
    else throw Error('Unknown diagnostic mode');
  }
  process.stdout.write(JSON.stringify(result)+'\n');
}

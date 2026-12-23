// Local only. A scheduler may invoke 'step' with the last observed revision.
import {readFile,writeFile} from 'node:fs/promises';
import {campaign,restoreCampaign} from '../src/director/campaign.mjs';
const [op,path,arg,other]=process.argv.slice(2);
if(!path?.endsWith('.sqlite')||path.startsWith('firestore:'))throw Error('Expected a local .sqlite path');
const json=async file=>JSON.parse(await readFile(file,'utf8'));
let result;
if(op==='init')result=await campaign(path,'init',{config:await json(arg)});
else if(op==='restore')result=await restoreCampaign(path,await readFile(arg),await json(other));
else if(op==='snapshot'){
  const {bytes,receipt}=await campaign(path,'snapshot');
  await writeFile(arg,bytes,{flag:'wx',mode:0o600,flush:true});
  await writeFile(other,JSON.stringify(receipt)+'\n',{flag:'wx',mode:0o600,flush:true});
  result=receipt;
}else if(op==='run'){
  const cap=Number(arg);
  if(!Number.isSafeInteger(cap)||cap<1||cap>2560)throw Error('Expected a bounded step count');
  result=await campaign(path,'status');
  for(let i=0;i<cap&&result.next;i++)result=await campaign(path,'tick',{revision:result.revision});
}else result=await campaign(path,op==='step'?'tick':op,{revision:Number(arg)});
console.log(JSON.stringify(result));

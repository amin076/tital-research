// Offline exercise and recovery. No credentials or provider calls.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {scienceCycle,restoreScienceSnapshot,verifyScienceSnapshot} from '../src/director/science-cycle.mjs';

const [command,path,archive,receiptPath]=process.argv.slice(2);
if(!path||path.startsWith('firestore:')||!archive)throw Error('Expected COMMAND LOCAL_STATE ARCHIVE_DIRECTORY or restore LOCAL_STATE SNAPSHOT TRUSTED_RECEIPT');
if(command==='restore'){
  const receipt=JSON.parse(await readFile(receiptPath,'utf8'));
  console.log(JSON.stringify(await restoreScienceSnapshot(path,await readFile(archive),receipt)));
}else{
  const upload=async(name,bytes)=>{
    const target=join(archive,name);
    await mkdir(join(archive,'science-lab','local'),{recursive:true,mode:0o700});
    await writeFile(target,bytes,{flag:'wx',mode:0o600,flush:true});
    return {name,generation:'1',size:bytes.length};
  };
  const study=command==='init-study'?JSON.parse(receiptPath):undefined;
  const run=async op=>{
    const result=await scienceCycle(path,op,{upload,study});
    if(op!=='status'&&result.receipt&&!result.backupPending){
      if(!/^science-lab\/local\/[a-f0-9-]{36}-[a-f0-9]{64}\.json\.gz$/.test(result.receipt.name))throw Error('Unexpected local archive name');
      const target=join(archive,result.receipt.name);
      verifyScienceSnapshot(await readFile(target),result.receipt);
      try{await writeFile(target+'.receipt.json',JSON.stringify(result.receipt),{flag:'wx',mode:0o600,flush:true});}
      catch(e){
        if(e.code!=='EEXIST'||await readFile(target+'.receipt.json','utf8')!==JSON.stringify(result.receipt))throw e;
      }
    }
    return result;
  };
  let result=await run(command==='run-study'?'status':command);
  if(command==='run-study'){
    if(!result.settings)throw Error('Expected a study workspace');
    const steps=10*result.settings.samples+1;
    for(let i=0;i<steps&&(result.backupPending||['PLAN','MEASURE'].includes(result.phase));i++)
      result=await run('tick');
  }
  if(command==='run-study')result.synthesis=await run('report-study');
  console.log(JSON.stringify(result));
}

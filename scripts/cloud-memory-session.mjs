// Internal child of the Cloud Shell operator. Only short-lived delegated
// credentials enter through stdin. This child never grants release authority.
import {OAuth2Client} from 'google-auth-library';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {sourceIdentity} from '../evaluation/identity.mjs';
import {requireTarget,verifyWithScopedWriter} from './verify-cloud-memory.mjs';

export function sessionAuth({space,writer,reader}){
  if(!/^science-lab-verify-[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(space)||
     ![reader,writer].every(t=>typeof t==='string'&&t.length>=10&&t.length<=16384&&!/\s/.test(t))||
     writer===reader)throw Error('Invalid session');
  const authClient=new OAuth2Client();
  authClient.setCredentials({access_token:writer});
  // The Firestore SDK may stringify client options for diagnostics.
  Object.defineProperty(authClient,'toJSON',{value:()=>'[temporary writer]'});
  return {space,authClient,write:{getAccessToken:async()=>writer},read:{getAccessToken:async()=>reader}};
}

async function main(){
  requireTarget(process.env);
  if(process.argv.length!==2||process.stdin.isTTY)throw Error('Operator pipe required');
  const root=fileURLToPath(new URL('../',import.meta.url));
  const source=async()=>(await sourceIdentity(root)).repositorySourceSHA256;
  const sourceSHA256=await source();
  let input='';
  for await(const chunk of process.stdin){
    input+=chunk;
    if(input.length>35000)throw Error('Input too large');
  }
  const {space,authClient,write,read}=sessionAuth(JSON.parse(input));
  const receipt=await verifyWithScopedWriter(space,authClient,write,read);
  if(await source()!==sourceSHA256)throw Error('Source changed');
  console.log(JSON.stringify({...receipt,sourceSHA256}));
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  main().catch(()=>{console.error('Storage verification did not complete');process.exitCode=2;});
}

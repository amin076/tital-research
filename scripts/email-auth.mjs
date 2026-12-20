// No user passwords or shared access codes are created by deployment.
import {execFileSync} from 'node:child_process'
const project='tital-research-234612f6c9'
const endpoint='https://identitytoolkit.googleapis.com/admin/v2/projects/'+project+'/config'
const token=execFileSync('gcloud',['auth','print-access-token'],{encoding:'utf8'}).trim()
const headers={Authorization:'Bearer '+token,'Content-Type':'application/json','X-Goog-User-Project':project}
const get=await fetch(endpoint,{headers,redirect:'error',signal:AbortSignal.timeout(15000)})
if(!get.ok){
 console.warn('::warning::Firebase Authentication configuration unavailable to release identity (HTTP '+get.status+'). Check Email/Password in Firebase console.')
}else{
 const config=await get.json()
 if(config.signIn?.email?.enabled&&config.signIn.email.passwordRequired)console.log('PASS Firebase password provider')
 else if(config.signIn?.email?.enabled)console.warn('::warning::Review existing passwordless provider before changing it')
 else{
  const result=await fetch(endpoint+'?updateMask=signIn.email.enabled,signIn.email.passwordRequired',{
   method:'PATCH',headers,redirect:'error',signal:AbortSignal.timeout(15000),
   body:JSON.stringify({signIn:{email:{enabled:true,passwordRequired:true}}})})
  if(result.ok)console.log('PASS Firebase password provider enabled')
  else console.warn('::warning::Enable Firebase email/password in console (HTTP '+result.status+')')
 }
}

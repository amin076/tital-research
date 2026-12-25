// Inspect a /health snapshot, without cloud credentials or external requests.
// Compare against the operator's expected immutable revision, never a value
// selected from the response under test. Do not echo the response body.
import {pathToFileURL} from 'node:url';

export function inspectPilot(health,expectedRevision){
  const blockers=[];
  if(health?.service!=='tital'||health.version!==4)blockers.push('UNEXPECTED_SERVICE');
  if(health?.freeEngine!=='local-extractive'||health?.evidencePolicy!=='document-v2')
    blockers.push('WRONG_EVIDENCE_ENGINE');
  if(health?.deviceEngine!==null||!Array.isArray(health?.profiles)||
     health.profiles.length!==1||health.profiles[0]!=='free')blockers.push('UNRESTRICTED_PROFILE');
  if(typeof expectedRevision!=='string'||!/^[a-z][a-z0-9-]{0,61}[a-z0-9]$/.test(expectedRevision))
    blockers.push('EXPECTED_REVISION_REQUIRED');
  else if(health?.revision!==expectedRevision)blockers.push('REVISION_MISMATCH');
  return {profileMatches:blockers.length===0,blockers,releaseAuthorized:false,
    scope:'Health response only. Verify artifact digest, identity, persistence and acceptance separately.'};
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  let health=null;
  try{
    let body='';
    process.stdin.setEncoding('utf8');
    for await(const chunk of process.stdin){
      body+=chunk;
      if(body.length>16384)throw Error('Unexpected response size');
    }
    health=JSON.parse(body);
  }catch{ /* Missing, oversized and unreadable input cannot match. */ }
  const result=inspectPilot(health,process.argv[2]);
  console.log(JSON.stringify(result,null,2));
  if(!result.profileMatches)process.exitCode=2;
}

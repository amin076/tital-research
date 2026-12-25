// Only create a new USER_SITE. No release to the original site, no Firebase
// app registration, linked services, credentials in the bundle or rewrites.
import {readFile,readdir,lstat} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {gzipSync} from 'node:zlib';
import {setTimeout as sleep} from 'node:timers/promises';
import assert from 'node:assert/strict';
import {candidate,site,project,google,baseline,capabilities,root,sha} from './inspect.mjs';

const stage='tital-stage-c0313c2-a9e5';
const url='https://'+stage+'.web.app';
const projectKey='projects/891170111945';
const target='sites/'+stage;
const dir=resolve(process.argv[2]);
const files=['index.html','preview.js','runtime.js'];
const prefix='https://upload-firebasehosting.googleapis.com/upload/';
const content={},uploads=new Map(),manifest={};
assert.notEqual(stage,site);
assert.match(stage,/^tital-stage-[a-f0-9]{7}-[a-f0-9]{4}$/);
assert.equal(stage.split('-')[2],candidate.slice(0,7));
assert.deepEqual((await readdir(dir)).sort(),files);
for(const file of files){
  const path=join(dir,file),stat=await lstat(path);
  assert(stat.isFile() && stat.size>1000 && stat.size<2500000);
  const bytes=await readFile(path);
  assert(!/tital-api-|tital-research-234612f6c9|AIza[\w-]{26,}|BEGIN PRIVATE KEY|identitytoolkit\.googleapis\.com/.test(bytes.toString()));
  const zipped=gzipSync(bytes),hash=sha(zipped);
  uploads.set(hash,zipped);
  manifest['/'+file]=hash;
  content[file]=bytes;
}
const html=content['index.html'].toString();
assert(html.includes('data-revision="'+candidate+'"')&&html.includes("connect-src 'none'"));
const policy=html.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)?.[1];
assert(policy?.startsWith("default-src 'none'") && policy.includes("script-src 'self'"));
const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY',
  'Content-Security-Policy':policy+"; frame-ancestors 'none'",'X-Robots-Tag':'noindex, nofollow, noarchive',
  'Referrer-Policy':'no-referrer','Permissions-Policy':'camera=(), microphone=(), geolocation=()'};
const before=await baseline();
const grants=await capabilities();
assert(grants['firebasehosting.sites.create']&&grants['firebasehosting.sites.update']);
try {
  // A collision stops the job. Never take ownership of an existing site.
  const created=await google(root+projectKey+'/sites?siteId='+stage,'POST',{});
  assert([projectKey+'/sites/'+stage,'projects/'+project+'/sites/'+stage].includes(created.name));
  assert.equal(created.type,'USER_SITE');
  assert.equal(new URL(created.defaultUrl).origin,url);
  console.log('STAGING_CREATED',url);
  const {name}=await google(root+target+'/versions','POST',{config:{headers:[{glob:'**',headers}]}});
  assert.match(name,new RegExp('^'+target+'/versions/[a-zA-Z0-9_-]+$'));
  const {uploadRequiredHashes=[],uploadUrl}=await google(root+name+':populateFiles','POST',{files:manifest});
  assert(uploadRequiredHashes.every(h=>uploads.has(h)));
  for(const hash of uploadRequiredHashes){
    assert.equal(uploadUrl,prefix+name+'/files');
    await google(uploadUrl+'/'+hash,'POST',uploads.get(hash));
  }
  const ready=await google(root+name+'?updateMask=status','PATCH',{status:'FINALIZED'});
  assert.equal(ready.status,'FINALIZED');
  const release=await google(root+target+'/releases?versionName='+name,'POST',{message:'Isolated document-v2 stage '+candidate});
  assert.equal(release.version?.name,name);
  console.log('STAGING_RELEASE',name);
  // New Firebase domains can take time to reach all edges.
  let confirmed=false;
  for(const seconds of [0,3,6,10,15,25,30,40,45,50]){
    await sleep(seconds*1000);
    try{
      for(const file of files){
        const response=await fetch(url+'/'+(file==='index.html'?'':file)+'?check='+Date.now(),
          {redirect:'error',signal:AbortSignal.timeout(12000),headers:{'Cache-Control':'no-cache'}});
        if(!response.ok||!response.headers.get('content-security-policy')?.includes("connect-src 'none'")||
           !Buffer.from(await response.arrayBuffer()).equals(content[file]))throw Error('Waiting for new preview');
      }
      confirmed=true;
      break;
    }catch{console.log('STAGING_EDGE_PENDING');}
  }
  assert(confirmed,'Confirm preview content before handing out its URL');
  console.log('STAGING_VERIFIED',url+'/?lang=fa',candidate);
} finally {
  const after=await baseline();
  assert.equal(after,before,'Production fingerprint changed');
  console.log('PRODUCTION_CHECK unchanged before and after staging');
}

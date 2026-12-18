import {filings} from '../src/feeds.mjs';
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
const rows=await filings(async url=>{
 const cik=url.match(/CIK(\d+)\.json$/)[1],type=url.includes('submissions')?'sub':'facts';
 const file=type+'-'+cik+'.json';
 return existsSync(file)?new Response(readFileSync(file)):new Response('',{status:404});
});
for(const [k,x] of Object.entries(rows)){
 if(existsSync('facts-date.txt'))x.archiveDate=readFileSync('facts-date.txt','utf8').trim();
 console.log(k,x.checked||x.error,x.noticesChecked||x.noticeError);
}
if(!Object.values(rows).some(x=>x.company))throw Error('No fresh issuer reports. Retaining the previous snapshot.');
writeFileSync('annual.json',JSON.stringify({version:1,created:new Date().toISOString(),rows}));

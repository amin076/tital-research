import {filings} from '../src/feeds.mjs';
import {writeFileSync} from 'node:fs';
const rows=await filings();
for(const [k,x] of Object.entries(rows))console.log(k,x.checked||x.error,x.noticesChecked||x.noticeError);
if(!Object.values(rows).some(x=>x.company))throw Error('No fresh issuer reports. Retaining the previous snapshot.');
writeFileSync('annual.json',JSON.stringify({version:1,created:new Date().toISOString(),rows}));

import {get,indicators,reason,submission,benchmark} from './sources.mjs';
import {issuers,extract} from './market.mjs';
import {discover,latestBhpAnnual} from './evidence.mjs';
import {extraFacts} from './priority.mjs';
import {readFile} from 'node:fs/promises';
const mirror='https://raw.githubusercontent.com/amin076/tital-research/market-data/annual.json';
// Keep the annual record separate from the three recent notices shown in the UI.
export function bhpAnnualSubmission(raw,observed){
 const r=raw?.filings?.recent;
 if(raw?.cik!==issuers.BHP||!Array.isArray(r?.form)||
    ![r.accessionNumber,r.filingDate,r.reportDate].every(a=>Array.isArray(a)&&a.length===r.form.length))return null;
 const candidates=[];
 for(const [i,form] of r.form.entries()){
  if(form==='20-F'||form==='20-F/A')candidates.push({cik:raw.cik,form,observed,
   accn:r.accessionNumber[i],date:r.filingDate[i],end:r.reportDate[i]});
 }
 return latestBhpAnnual(candidates,Date.parse(observed));
}
export async function filings(request=fetch){
 const rows={};
 for(const [ticker,cik] of Object.entries(issuers)){
  const row=rows[ticker]={};
  if(Object.values(rows).some(x=>['HTTP 403','HTTP 429'].includes(x.error)||['HTTP 403','HTTP 429'].includes(x.noticeError))){row.error='DEFERRED';continue}
  try{
   const raw=JSON.parse(await get('https://data.sec.gov/api/xbrl/companyfacts/CIK'+cik+'.json',request,11000));
   const c=extract(ticker,raw);
   row.company=c;row.observations=discover(c,raw);row.extra=extraFacts(c,raw);
   row.checked=new Date().toISOString();
  }catch(e){row.error=reason(e)}
  if(['HTTP 403','HTTP 429'].includes(row.error))continue;
  await new Promise(resolve=>setTimeout(resolve,250));
  try{
   const raw=JSON.parse(await get('https://data.sec.gov/submissions/CIK'+cik+'.json',request,8000));
   row.notices=submission(raw,cik);
   row.noticesChecked=new Date().toISOString();
   if(ticker==='BHP')row.annualNotice=bhpAnnualSubmission(raw,row.noticesChecked);
  }catch(e){row.noticeError=reason(e)}
  await new Promise(resolve=>setTimeout(resolve,250));
 }
 return rows;
}
function valid(x,ticker){
 const c=x?.company;
 return c?.ticker===ticker&&c.cik===issuers[ticker]&&/^\d{10}-\d\d-\d{6}$/.test(c.accn)&&
 /^\d{4}-\d\d-\d\d$/.test(c.filed)&&c.filed<=new Date().toISOString().slice(0,10)&&
 Number.isFinite(Date.parse(x.checked))&&Date.parse(x.checked)<=Date.now()+60000&&c.years?.length===2&&
 c.years.every(y=>y.values?.length===3&&y.values.every(Number.isFinite)&&Date.parse(y.start)<Date.parse(y.end)&&y.end<=c.filed)&&
 [x.extra,x.observations].every(p=>p?.accn===c.accn&&p.cik===c.cik);
}
function cached(data,ticker){
 const company=data?.companies?.find(c=>c.ticker===ticker);
 if(!company)return null;
 const info=data.origins?.[ticker];
 return {company,archiveDate:info?.archiveDate,checked:info?.checked??data.checked,observations:data.observations?.[ticker],extra:data.extra?.[ticker],notices:info?.notices,noticesChecked:info?.noticesChecked};
}
export function combine(old,saved,direct,relay,attempted,completed=Date.now()){
 const companies=[],origins={},observations={},extra={};
 for(const ticker of Object.keys(issuers)){
  const records=[['SEC',direct[ticker]],['GITHUB',relay[ticker]],['CACHE',cached(old,ticker)],['CACHE',cached(saved,ticker)]];
  const candidates=records.filter(([,x])=>valid(x,ticker)).sort(([,a],[,b])=>b.company.years[1].end.localeCompare(a.company.years[1].end)||b.company.filed.localeCompare(a.company.filed)||Date.parse(b.checked)-Date.parse(a.checked));
  if(!candidates.length)throw Error('Missing '+ticker);
  const [route,x]=candidates[0];
  const recent=records.filter(([,r])=>r?.notices?.length&&Date.parse(r.noticesChecked)<=Date.now()+60000).sort(([,a],[,b])=>Date.parse(b.noticesChecked)-Date.parse(a.noticesChecked))[0];
  companies.push(x.company);observations[ticker]=x.observations;extra[ticker]=x.extra;
  origins[ticker]={route,archiveDate:x.archiveDate,checked:x.checked,direct:direct[ticker]?.error||'OK',notices:recent?.[1].notices,noticesChecked:recent?.[1].noticesChecked,noticeRoute:recent?.[0],noticeError:direct[ticker]?.noticeError};
  if(ticker==='BHP'){
   // A valid submission can arrive even when the facts request failed.
   const signals=[direct.BHP,relay.BHP].filter(r=>r?.annualNotice&&r.annualNotice.observed===r.noticesChecked);
   origins.BHP.annualNotice=latestBhpAnnual(signals.map(r=>r.annualNotice),completed);
  }
 }
 const values=Object.values(origins);
 const source=values.every(r=>r.route==='SEC')?'SEC':values.some(r=>r.route==='CACHE')?'CACHE':'RELAY';
 return {companies,observations,extra,origins,source,attempted,checked:values.map(x=>x.checked).sort()[0],sourceStatus:values.find(x=>x.direct!=='OK')?.direct};
}
export async function connected(old){
 const saved=JSON.parse(await readFile(new URL('../web/market.json',import.meta.url),'utf8'));
 const attempted=new Date().toISOString();
 const [direct,context,coverage]=await Promise.all([filings(),indicators(old?.context??saved.context),loadCoverage(old?.coverage)]);
 let relay={},relayStatus='NOT_NEEDED';
 if(Object.values(direct).some(x=>x.error||x.noticeError)){
  try{
   const bundle=JSON.parse(await get(mirror,fetch,12000));
   if(bundle.version!==1||!(Date.parse(bundle.created)<=Date.now()+60000)||Date.now()-Date.parse(bundle.created)>48*3600000)throw Error('INVALID');
   relay=bundle.rows;relayStatus='OK';
  }catch(e){relayStatus=reason(e)}
 }
 const result=combine(old,saved,direct,relay,attempted);
 return {...result,context,coverage,relayStatus,benchmarks:Object.fromEntries(result.companies.map(c=>[c.ticker,benchmark(c,context)]))};
}
async function loadCoverage(old={}){
 let data={};
 try{data=JSON.parse(await get(mirror.replace('annual.json','coverage.json'),fetch,12000))}catch{}
 const output={};
 for(const t of Object.keys(issuers)){
  const row=output[t]={};
  for(const k of ['asx','prices','annual','operations']){
   const x=data?.[t]?.[k],previous=old[t]?.[k];
   const age=Date.now()-Date.parse(x?.at);
   if(x?.status==='OK'&&age>=-60000&&age<48*3600000&&
      (['annual','operations'].includes(k)?x.pages>0:Array.isArray(x.items)&&x.items.length>0&&x.items.length<=30)){
    row[k]=x;
   }else row[k]={...(previous?.sha?previous:x),status:x?.status==='OK'?'STALE':x?.status||'UNAVAILABLE'};
  }
 }
 return output;
}

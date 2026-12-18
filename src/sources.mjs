import {createHash} from 'node:crypto';
export const ua='Tital Research amin076@users.noreply.github.com';
const year=new Date().getUTCFullYear();
export const links={
 asx:'https://www.asx.com.au/asx/research/ASXListedCompanies.csv',
 rba:'https://www.rba.gov.au/statistics/cash-rate/',
 abs:'https://data.api.abs.gov.au/rest/data/ABS,CPI,2.0.0/1.10001.10.50.M?startPeriod=2025-01&format=csv',
 ust:'https://home.treasury.gov/resource-center/data-chart-center/interest-rates/pages/xml?data=daily_treasury_yield_curve&field_tdr_date_value='+year,
 bls:'https://api.bls.gov/publicAPI/v1/timeseries/data/CUUR0000SA0',
 fred:'https://fred.stlouisfed.org/graph/fredgraph.csv?id=DEXUSAL',
 brent:'https://fred.stlouisfed.org/graph/fredgraph.csv?id=POILBREUSDM',
 copper:'https://fred.stlouisfed.org/graph/fredgraph.csv?id=PCOPPUSDM'
};
function num(x){
 if(!/^-?\d+(\.\d+)?$/.test(String(x))||!Number.isFinite(+x))throw Error('INVALID');
 return +x;
}
function latest(list,label,unit){
 const [date,value]=list.sort((a,b)=>b[0].localeCompare(a[0]))[0]||[];
 if(!/^\d{4}-\d\d(-\d\d)?$/.test(date)||!Number.isFinite(Date.parse(date))||date>new Date().toISOString().slice(0,10))throw Error('INVALID');
 return {label,unit,date,value:num(value)};
}
export function parse(id,body){
 const rows=body.trim().split(/\r?\n/);
 switch(id){
 case 'asx':{
 const date=rows[0].match(/as at (\w+ \w+ \d+)[^\n]+ (\d{4})$/);
 if(!date)throw Error('INVALID');
 const names={};
 for(const row of rows){
 const m=row.match(/^"([^"]+)","(BHP|WDS|RIO)","([^"]+)"$/);
 if(m)names[m[2]]=m[1]+' · '+m[3];
 }
 if(!Object.keys(names).length)throw Error('INVALID');
 return {label:'ASX · listed entities',date:new Date(date[1]+' '+date[2]+' UTC').toISOString().slice(0,10),names};
 }
 case 'rba':return latest([...body.matchAll(/<th scope="row">(\d+ \w+ \d{4})<\/th>\s*<td>[^<]*<\/td>\s*<td>([\d.]+)<\/td>/g)].map(m=>[new Date(m[1]+' UTC').toISOString().slice(0,10),m[2]]),'RBA · cash rate target','%');
 case 'abs':return latest(rows.filter(r=>r.startsWith('ABS:CPI(2.0.0),1,10001,10,50,M,')).map(r=>r.split(',').slice(6,8)),'ABS · Australian CPI','index');
 case 'ust':return latest(body.split('<entry>').slice(1).flatMap(r=>{
 const date=r.match(/<d:NEW_DATE[^>]*>([\d-]+)T/)?.[1],v=r.match(/<d:BC_10YEAR[^>]*>([\d.]+)</)?.[1];
 return date&&v?[[date,v]]:[];
 }),'US Treasury · 10-year yield','%');
 case 'bls':{
 const series=JSON.parse(body).Results.series.find(x=>x.seriesID==='CUUR0000SA0');
 return latest(series.data.filter(r=>/^M(0[1-9]|1[0-2])$/.test(r.period)).map(r=>[r.year+'-'+r.period.slice(1),r.value]),'US BLS · CPI-U','index');
 }
 case 'fred':case 'brent':case 'copper':{
 const copper=id==='copper',oil=id==='brent';
 if(rows[0]!=='observation_date,'+(copper?'PCOPPUSDM':oil?'POILBREUSDM':'DEXUSAL'))throw Error('INVALID');
 const list=rows.slice(1).filter(x=>/^\d{4}-\d\d-\d\d,[\d.]+$/.test(x)).map(x=>x.split(','));
 const obs=latest(list,copper?'IMF via FRED · copper':oil?'IMF via FRED · Brent':'Federal Reserve · AUD/USD',copper?'USD/t':oil?'USD per barrel':'USD per AUD');
 if(copper||oil)obs.months=list.slice(0,60).map(([d,v])=>[d.slice(0,7),num(v)]);
 return obs;
 }
 default:throw Error('Unknown series');
 }
}
export async function get(url,request=fetch,timeout=29000){
 const res=await request(url,{headers:{'User-Agent':ua},signal:AbortSignal.timeout(timeout),redirect:'error'});
 if(!res.ok)throw Error('HTTP '+res.status);
 const chunks=[];let size=0;
 for await(const chunk of res.body){size+=chunk.length;if(size>6000000)throw Error('SIZE');chunks.push(chunk)}
 return Buffer.concat(chunks).toString('utf8');
}
export function reason(e){return /^HTTP \d+$/.test(e.message)?e.message:e.name==='TimeoutError'?'TIMEOUT':e.message==='INVALID'?'INVALID':'UNAVAILABLE'}
export async function indicators(old={},request=fetch){
 const result={};
 await Promise.all(Object.entries(links).map(async([id,url])=>{
 const attempted=new Date().toISOString();
 try{
 const body=await get(url,request);
 result[id]={...parse(id,body),url,attempted,checked:attempted,status:'OK',sha256:createHash('sha256').update(body).digest('hex')};
 }catch(e){result[id]={...old?.[id],url,attempted,status:reason(e)}}
 }));
 return result;
}
export function submission(raw,cik){
 if(raw.cik!==cik)throw Error('INVALID');
 const r=raw.filings.recent;
 const rows=r.form.flatMap((form,i)=>{
 const accn=r.accessionNumber[i],date=r.filingDate[i];
 if(!['6-K','20-F','20-F/A','6-K/A'].includes(form)||!/^\d{10}-\d\d-\d{6}$/.test(accn)||!/^\d{4}-\d\d-\d\d$/.test(date)||date>new Date().toISOString().slice(0,10))return [];
 return [{form,accn,date}];
 });
 if(!rows.length)throw Error('INVALID');
 return rows.sort((a,b)=>b.date.localeCompare(a.date)).slice(0,3);
}
// Compare matched fiscal windows, never a current quote against a historical annual total.
export function benchmark(c,context){
 const key=c.ticker==='WDS'?'brent':'copper',obs=context?.[key];
 if(!obs?.months)return null;
 const means=c.years.map(y=>{
  const data=obs.months.filter(([m])=>m>=y.start.slice(0,7)&&m<=y.end.slice(0,7));
  if(data.length!==12||new Set(data.map(r=>r[0])).size!==12||data.some(([,v])=>!Number.isFinite(v)||v<=0))return null;
  return data.reduce((sum,[,n])=>sum+n,0)/12;
 });
 if(means.includes(null))return null;
 return {key,means,change:100*(means[1]/means[0]-1)};
}

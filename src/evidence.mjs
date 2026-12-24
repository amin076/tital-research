import {createHash} from 'node:crypto';
const hash=x=>createHash('sha256').update(x).digest('hex');
const fields={
 expenses:'OperatingExpense',operating:'ProfitLossFromOperatingActivities',
 impairment:'ImpairmentLossReversalOfImpairmentLossRecognisedInProfitOrLoss',
 materials:'RawMaterialsAndConsumablesUsed',finance:'FinanceCosts',
 tax:'IncomeTaxExpenseContinuingOperations',
 inventory:'AdjustmentsForDecreaseIncreaseInInventories',
 receivables:'AdjustmentsForDecreaseIncreaseInTradeAndOtherReceivables',
 payables:'AdjustmentsForIncreaseDecreaseInTradeAndOtherPayables',
 depreciation:'AdjustmentsForDepreciationAndAmortisationExpense'
};
export const metrics=Object.keys(fields);
export function discover(c,raw){
 if(Number(c.cik)!==Number(raw.cik))throw Error('Wrong CIK');
 const facts={};
 for(const [key,tag] of Object.entries(fields)){
  const rows=raw.facts?.['ifrs-full']?.[tag]?.units?.USD??[];
  const values=c.years.map(y=>{
   const matches=new Set(rows.filter(x=>x.form==='20-F'&&x.filed===c.filed&&x.accn===c.accn&&x.start===y.start&&x.end===y.end&&Number.isFinite(x.val)).map(x=>x.val));
   return matches.size===1?[...matches][0]/1e6:null;
  });
  if(values.every(Number.isFinite))facts[key]=values;
 }
 return {cik:c.cik,accn:c.accn,years:c.years.map(y=>[y.start,y.end]),facts};
}
// Reviewed translations of the first three live claims. Never attach them by ticker alone.
const legacy={
 '836554d74d78923ac9ac834718095064e9c63b24e0c1a136307e747f95d89644':'cost',
 '04a13271c7a47ea8dd91527dba650223f93915296fefa9914c263ae112519fd7':'input',
 'b3db6434982e7ef556ec09bf51bf6585765989c02e8bff9cb88b9f3a67f34c1b':'cash'
};
export function evaluate(c,claim,pack){
 const id=hash(claim.hypothesis);
 const plan=legacy[id]??'direction';
 const report={id,plan,accn:c.accn,status:'INSUFFICIENT',checks:[],evidence:[],
  revision:'No judgement until comparable observations are available.',
  next:'Which note provides the missing comparable amounts for both years?'};
 if(!pack||pack.accn!==c.accn||pack.cik!==c.cik||JSON.stringify(pack.years)!==JSON.stringify(c.years.map(y=>[y.start,y.end])))return report;
 const f=pack.facts;
 const [a,b]=c.years.map(y=>y.values);
 const diff=k=>f[k][1]-f[k][0];
 const num=x=>Number(x.toFixed(2)).toLocaleString('en-US');
 const add=(prediction,ok,observed)=>report.checks.push({prediction,ok,observed});
 const need=(...keys)=>{
  for(const k of keys)if(f[k]&&!report.evidence.some(e=>e.tag===fields[k]))report.evidence.push({tag:fields[k],values:f[k]});
  const missing=keys.filter(k=>!f[k]);
  if(missing.length)report.next='Can the filing notes supply both years for '+missing.map(k=>fields[k]).join(', ')+'?';
  return !missing.length;
 };
 if(plan==='cost'){
  if(!need('expenses','operating','impairment'))return report;
  const saving=-diff('expenses'),lost=a[0]-b[0],op=diff('operating'),adjusted=saving+diff('impairment');
  add('Expenses fell enough to offset lost revenue',saving>0&&saving>=lost,'Savings '+num(saving)+' vs revenue loss '+num(lost));
  add('Operating profit rose',op>0,'Change '+num(op));
  add('Stress test: savings still cover the loss after removing the change in net impairment',adjusted>=lost,'Adjusted savings '+num(adjusted));
  report.revision=saving<=0?'Expense reduction is contradicted.':adjusted<lost?'Lower reported expenses helped, but recurring cost savings alone are not established. The impairment adjustment is a sensitivity test.':'Expense savings survive the impairment sensitivity test. Pricing effects remain unresolved.';
  report.next=adjusted<lost?'Which exceptional items and joint-venture results explain the remaining operating profit movement?':'Do unit costs still fall after controlling for volume and exchange rates?';
 }else if(plan==='input'){
  if(!need('impairment','materials','expenses'))return report;
  if(a[0]<=0||b[0]<=0)return report;
  const spread=k=>100*(f[k][1]/b[0]-f[k][0]/a[0]);
  add('Net impairment increased',diff('impairment')>0,'Change '+num(diff('impairment')));
  add('Materials absorbed a larger share of sales',spread('materials')>0,num(spread('materials'))+' percentage points');
  add('Overall expense intensity rose',spread('expenses')>0,num(spread('expenses'))+' percentage points');
  report.revision=(diff('impairment')>0?'Retain':'Drop')+' the higher impairment explanation. '+(spread('materials')>0?'Materials intensity increased, but price and quantity remain confounded.':'Materials intensity did not rise.');
  report.next=spread('materials')>0?'After comparing input prices with external benchmarks, does the increase persist at constant output and product mix?':'Which non-material expense categories changed most relative to sales?';
 }else if(plan==='cash'){
  const wc=['inventory','receivables','payables'];
  if(!need(...wc,'depreciation'))return report;
  const w=[0,1].map(i=>wc.reduce((sum,k)=>sum+f[k][i],0));
  const delta=w[1]-w[0],da=diff('depreciation'),bridge=b[2]-a[2]-(b[1]-a[1]),residual=bridge-delta-da;
  add('Selected working-capital adjustments were positive',w[1]>0,num(w[0])+' → '+num(w[1]));
  add('Working capital improved year over year',delta>0,'Change '+num(delta));
  add('Depreciation and amortisation add-back increased',da>0,'Change '+num(da));
  add('Stress test: those changes cover the full cash–profit divergence',bridge>0&&residual<=0,'Combined '+num(delta+da)+' of '+num(bridge)+' · residual '+num(residual));
  report.revision=(w[1]<=0?'Selected working capital was not a positive inflow. ':'Selected working capital was a positive inflow. ')+(delta>0?'Its year-on-year movement helped. ':'Its movement did not help. ')+'Other adjustments to reconcile: '+num(residual)+'.';
  report.next='How much of the '+num(residual)+' residual comes from cash taxes, impairments and other non-cash items?';
 }else{
  const k=claim.metric;
  if(!metrics.includes(k)||!['UP','DOWN'].includes(claim.direction)||!need(k))return report;
  const sign=claim.direction==='UP'?1:-1;
  const ok=sign*diff(k)>0;
  add(fields[k]+' moves '+claim.direction,ok,'Change '+num(diff(k)));
  report.revision=ok?'The predicted direction holds. Causation remains open.':'Discard the directional prediction and test a competing explanation.';
  report.next=ok?'Does the effect persist after controlling for revenue and non-recurring items?':'Which competing driver explains the change despite the failed prediction?';
 }
 const passed=report.checks.filter(x=>x.ok).length;
 report.status=passed===0?'REJECTED':passed===report.checks.length?'SUPPORTED':'MIXED';
 return report;
}

// A second publication of an issuer's figures is a consistency check only.
export function crosscheck(c,sources={}){
 const {annual,prices,asx}=sources;
 const y=c.years.at(-1);
 const comparable=annual?.status==='OK'&&annual.end===y.end&&Number.isFinite(annual.revenue);
 const reconciliation=comparable?(annual.revenue===y.values[0]?'MATCH':'CONFLICT'):'UNVERIFIED';
 const out={reconciliation};
 if(comparable)Object.assign(out,{reported:annual.revenue,filed:y.values[0],end:y.end});
 if(asx?.status!=='OK'||prices?.status!=='OK')return out;
 const days=prices.items;
 const event=asx.items[0];
 if(!event)return out;
 const i=days.findIndex(x=>x[0]===event[0]);
 if(i<0||days.length<i+6)return out;
 const baseline=days.slice(i+1,i+6).reduce((n,x)=>n+x[2],0)/5;
 if(!(baseline>0&&days[i+1][1]>0))return out;
 out.activity={date:event[0],ratio:days[i][2]/baseline,change:100*(days[i][1]/days[i+1][1]-1),above:days[i][2]>baseline};
 return out;
}

// Manually reviewed assertions, bound to exact annual-report bytes and periods.
const assertions={
 RIO:{sha:'ef6f279dc6c3e7fc1c7c38a6759d48629a3a0d02b5a4b915c2c05ff186babcac',page:31,key:'copper',direction:1,text:'Copper LME price rose 9% (direction only)'},
 WDS:{sha:'316ca7f3b8d28e5a3b669894bb030ee0d225e8e4e9ff5940e49dd0e94774a0be',page:256,key:'brent',direction:-1,text:'Lower Brent markers in the operating revenue discussion'}
};
export function audit(snap,c,r,prior){
 const t=c.ticker,src=snap.coverage?.[t]??{},a=src.annual,b=snap.benchmarks?.[t],claim=assertions[t];
 const obs=snap.context?.[claim?.key],origin=snap.origins?.[t];
 const sources=[];
 // Ordinal suitability for the stated task, never a probability.
 function add(name,root,ok,traceable,scope){
  sources.push({name,root,grade:!ok?0:traceable?2:1,scope});
 }
 add('SEC filing','issuer',r.checks.length>0,!!origin?.checked&&origin.route!=='CACHE','financial statements');
 for(const [k,name,scope] of [['annual','Annual PDF','reported figures'],['operations','Operations PDF','operating context'],['asx','ASX notice','disclosure timing'],['prices','Stock Analysis','trading activity']]){
  const x=src[k];add(name,k==='prices'?'market':'issuer',x?.status==='OK',!!x?.sha&&!!x.url,scope);
 }
 const issues=[];
 const watch=snap.filingWatch?.[t];
 if(watch?.hold){
  const filing=watch.sec?.end===watch.expectedEnd?' · '+watch.sec.form+' '+watch.sec.accn:'';
  issues.push('Historical use only · annual filing check '+watch.status+' · expected through '+watch.expectedEnd+filing);
 }
 if(r.external.reconciliation==='CONFLICT')issues.push('Revenue differs between publications');
 const bound=claim&&a?.sha===claim.sha&&a.status==='OK'&&c.years.every((y,i)=>y.start===(2024+i)+'-01-01'&&y.end===(2024+i)+'-12-31')&&c.years.length===2;
 const available=obs?.status==='OK'&&b?.key===claim?.key&&Number.isFinite(b?.change);
 if(claim)add('IMF via FRED · '+claim.key,'benchmark',available,!!obs?.sha256&&!!obs?.url,'price context only');
 let management;
 if(bound){
  const status=!available||Math.abs(b.change)<0.01?'UNRESOLVED':Math.sign(b.change)===claim.direction?'CONSISTENT':'DIRECTION_CONFLICT';
  management={text:claim.text,page:claim.page,status,key:claim.key,change:available?+b.change.toFixed(2):null};
  if(status==='DIRECTION_CONFLICT')issues.push('External price direction conflicts with issuer statement');
 }
 const failed=r.checks.filter(x=>!x.ok).map(x=>x.prediction);
 const n=r.checks.length;
 // No independent evidence for the causal mechanism. No bonus for mirrors.
 const support=n?Math.round(100*(n-failed.length)/n):null;
 const confidence=watch?.hold?'SUSPENDED':!n?'UNKNOWN':r.external.reconciliation==='CONFLICT'?'SUSPENDED':support===100&&sources[0].grade===2?'MODERATE':support>=50?'LIMITED':'WEAK';
 const previous=prior?.id===r.id&&prior.accn===r.accn?prior.audit:null;
 const past=previous?.past?.slice(-4)??[];
 if(previous&&(previous.confidence!==confidence||previous.support!==support))past.push({confidence:previous.confidence,support:previous.support,at:previous.asOf});
 return {sources,issues,management,failed,support,confidence,past,asOf:previous&&previous.confidence===confidence&&previous.support===support&&JSON.stringify(previous.issues)===JSON.stringify(issues)?previous.asOf:snap.attempted};
}

// BHP Form 20-F, section 5.3, USD millions.
// https://www.bhp.com/-/media/documents/investors/annual-reports/2026/bhpform20f2026.pdf
// Manual cross-check only. Both publications originate with the issuer.
const bhp26={
 accn:'0001193125-26-354647',filed:'2026-08-18',
 rows:[[51262,11143,18692],[58760,13026,21778]]
};
function isoDay(day){
 return typeof day==='string'&&/^20\d\d-\d\d-\d\d$/.test(day)&&Number.isFinite(Date.parse(day))&&new Date(day).toISOString().slice(0,10)===day;
}
function validNotice(x,today){
 return Number.isInteger(x?.year)&&isoDay(x.date)&&x.date>=x.year+'-06-30'&&x.date<=today&&
  typeof x.id==='string'&&/^\d{8}$/.test(x.id)&&typeof x.sha==='string'&&/^[a-f0-9]{64}$/.test(x.sha);
}
function annualNotice(asx,prior,now,today){
 // Retain the strongest observed period through outages and rolling list eviction.
 let best=validNotice(prior,today)?prior:null;
 const age=now-Date.parse(asx?.at);
 if(asx?.status!=='OK'||!(age>=0&&age<48*3600000)||!Array.isArray(asx.items)||asx.items.length>30||
    asx.url!=='https://www.asx.com.au/asx/v2/statistics/announcements.do?by=asxCode&asxCode=BHP&timeframe=D&period=M6')return best;
 const observed=new Date(Date.parse(asx.at)).toISOString().slice(0,10);
 for(const row of asx.items){
  if(!Array.isArray(row)||typeof row[2]!=='string')continue;
  const m=/^(20\d\d) (?:US )?Annual Report \(Form 20-F\)$/i.exec(row[2].trim());
  if(!m)continue;
  const candidate={year:Number(m[1]),date:row[0],id:row[1],sha:asx.sha};
  if(validNotice(candidate,observed)&&(!best||candidate.year>best.year||
     (candidate.year===best.year&&candidate.date>best.date)))best=candidate;
 }
 return best;
}
// Annual disclosure metadata is a review trigger, never a replacement for facts.
// Revalidate relay and persisted records. Retain only bounded, public fields.
export function latestBhpAnnual(candidates,now){
 if(!Number.isFinite(now))return null;
 const key=r=>[r.end,r.form==='20-F/A'?1:0,r.date,r.accn].join('|');
 let best=null;
 for(const x of candidates){
  if(x?.cik!=='0000811809'||!['20-F','20-F/A'].includes(x.form))continue;
  const {cik,form,accn,date,end,observed}=x;
  if(typeof accn!=='string'||!/^\d{10}-\d{2}-\d{6}$/.test(accn)||
     !isoDay(date)||!isoDay(end)||!end.endsWith('-06-30')||date<end||
     typeof observed!=='string'||!Number.isFinite(Date.parse(observed))||
     new Date(observed).toISOString()!==observed||Date.parse(observed)>now||date>observed.slice(0,10))continue;
  // An amendment takes precedence over the original for the same period.
  // A later correction to an older year cannot displace a newer fiscal year.
  const row={cik,form,accn,date,end,observed};
  if(!best||key(row)>key(best))best=row;
 }
 return best;
}
export function filingWatch(c,asx,previous,now,annual){
 if(c.ticker!=='BHP'||c.cik!=='0000811809')return null;
 const today=new Date(now).toISOString().slice(0,10);
 // Filing date has day precision. Wait for the following UTC day in historical replays.
 if(today<=bhp26.filed)return null;
 const notice=annualNotice(asx,previous?.notice,now,today);
 const sec=latestBhpAnnual([previous?.sec,annual],now);
 const expectedEnd=['2026-06-30',notice?notice.year+'-06-30':'',sec?.end??''].sort().at(-1);
 const end=c.years?.[1]?.end;
 const result={expectedEnd,notice,sec,independent:false,issues:[]};
 const finish=(status,hold=true)=>({...result,status,hold});
 if(!isoDay(end)||!end.endsWith('-06-30')||!isoDay(c.filed)||c.filed<end||c.filed>today)return finish('PERIOD_REVIEW');
 const y=Number(end.slice(0,4));
 if(c.years.length!==2||!c.years.every((row,i)=>row?.start===(y-2+i)+'-07-01'&&row.end===(y-1+i)+'-06-30'&&
    Array.isArray(row.values)&&row.values.length===3&&row.values.every(Number.isFinite)))return finish('PERIOD_REVIEW');
 if(end<expectedEnd)return finish('NEWER_FILING');
 if(sec?.end===end){
  if(sec.form==='20-F/A')return finish('AMENDMENT_REVIEW');
  if(sec.accn!==c.accn||sec.date!==c.filed)return finish('VERSION_REVIEW');
 }
 if(end!=='2026-06-30')return finish('PERIOD_ONLY',false);
 if(c.accn!==bhp26.accn||c.filed!==bhp26.filed)return finish('VERSION_REVIEW');
 for(const [i,expected] of bhp26.rows.entries()){
  const row=c.years[i];
  for(const [j,label] of ['Revenue','ProfitLoss','OperatingCashFlow'].entries()){
   if(row.values[j]!==expected[j])result.issues.push(row.end+' '+label);
  }
 }
 return result.issues.length?finish('FIGURE_CONFLICT'):finish('MATCH',false);
}

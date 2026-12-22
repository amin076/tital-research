import {createHash} from 'node:crypto';
const digest=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const fmt=n=>n.toLocaleString('en-US',{maximumFractionDigits:2});
const fields={
 taxBack:'AdjustmentsForIncomeTaxExpense',
 writeDown:'AdjustmentsForImpairmentLossReversalOfImpairmentLossRecognisedInProfitOrLoss',
 derivative:'AdjustmentsForGainsLossesOnChangeInFairValueOfDerivatives',
 other:'OtherIncome', netFinance:'FinanceIncomeCost', pretax:'ProfitLossBeforeTax',
 wages:'EmployeeBenefitsExpense', raw:'RawMaterialsAndConsumablesUsed',
 costs:'OperatingExpense',sales:'Revenue',income:'ProfitLossFromOperatingActivities'
};
export function extraFacts(c,raw){
 if(Number(c.cik)!==Number(raw.cik))throw Error('Wrong issuer');
 const [a,b]=c.years,years=[a,b].map(y=>[y.start,y.end]);
 const eligible=k=>(raw.facts?.['ifrs-full']?.[fields[k]]?.units?.USD??[]).filter(x=>
  x.accn===c.accn&&x.filed===c.filed&&x.form==='20-F'&&Number.isFinite(x.val));
 const prev=eligible('sales').filter(x=>Date.parse(a.start)-Date.parse(x.end)===86400000&&
  Math.abs((Date.parse(x.end)-Date.parse(x.start))/86400000-364)<=6);
 const starts=new Set(prev.map(x=>x.start));
 const earlier=starts.size===1?[prev[0].start,prev[0].end]:[null,null];
 const series={};
 for(const k of Object.keys(fields)){
  const rows=eligible(k);
  series[k]=[earlier,...years].map(([start,end])=>{
   const vals=new Set(rows.filter(r=>start&&r.start===start&&r.end===end).map(r=>r.val));
   return vals.size===1?[...vals][0]/1e6:null;
  });
 }
 return {accn:c.accn,cik:c.cik,years:[earlier,...years],series};
}
const needs={cash:['taxBack','writeDown'],derivative:['derivative'],cost:['other','income','sales','costs'],finance:['netFinance','pretax','income'],input:['raw','sales'],wages:['wages','sales'],direction:['income','sales'],margin:['income','sales']};
// Manually transcribed from BHP 20-F, consolidated income statement and
// Note 29, Group share including related impairments and expenses (USD m).
// https://www.sec.gov/Archives/edgar/data/811809/000119312525185641/d941636d20f.htm
// These are signed line items, not the 100% investee results or cash flows.
const equityNote={
 ticker:'BHP',cik:'0000811809',accn:'0001193125-25-185641',filed:'2025-08-22',
 periods:[['2023-07-01','2024-06-30'],['2024-07-01','2025-06-30']],
 equity:[-2656,153],samarco:[-3032,-245]
};
function applicableNote(c,now){
 const n=equityNote;
 // Only a filing date is stored. Allow the next UTC day, not a partial day.
 return c.ticker===n.ticker&&c.cik===n.cik&&c.accn===n.accn&&c.filed===n.filed&&
  now>=Date.parse(n.filed)+86400000&&c.years.length===2&&
  n.periods.every(([a,b],i)=>c.years[i].start===a&&c.years[i].end===b)?n:null;
}
function checkOperatingBridge(c,s,note,evidence,review){
 const periods=note.periods.map(pair=>pair[1]);
 const residuals=note.equity.map((value,i)=>{
  const j=i+1;
  return s.income[j]-(s.sales[j]+s.other[j]-s.costs[j]+value);
 });
 for(const [label,values] of [['Equity-accounted result incl. related charges',note.equity],
   ['Samarco component',note.samarco],['Operating residual',residuals]]){
  evidence.push({tag:'20-F Note 29 check · '+label,periods,values:[...values]});
 }
 const trace={accn:note.accn,independent:false,residuals};
 const agrees=key=>{
  const rows=review.evidence?.filter(e=>e.tag===fields[key]);
  return rows?.length===1&&rows[0].values?.length===2&&rows[0].values.every((v,i)=>v===s[key][i+1]);
 };
 if(review.external?.reconciliation==='CONFLICT'||!agrees('income')||!agrees('costs')||
    residuals.some(x=>x!==0)||c.years.some((y,i)=>y.values[0]!==s.sales[i+1])){
  return {...trace,status:'CONFLICT'};
 }
 const samarcoChange=note.samarco[1]-note.samarco[0];
 return {...trace,status:'RECONCILED',equityChange:note.equity[1]-note.equity[0],
  samarcoChange,operatingChangeExSamarco:s.income[2]-s.income[1]-samarcoChange};
}
function compute(job,c,review,pack,note){
 const {series:s,years}=pack;
 const keys=needs[job.kind];
 const first=['margin','input'].includes(job.kind)?0:1;
 const missing=keys.filter(k=>![0,1,2].slice(first).every(i=>Number.isFinite(s[k]?.[i])&&(k!=='sales'||s[k][i]>0)));
 const evidence=keys.map(k=>({tag:fields[k],values:s[k]?.slice(first),periods:years.slice(first).map(y=>y[1])}));
 const block=q=>({state:'WAITING_FOR_EVIDENCE',finding:'Insufficient comparable data.',next:q,evidence});
 if(missing.length)return block('Find comparable '+missing.map(k=>fields[k]).join(', ')+' for the missing period.');
 const d=k=>s[k][2]-s[k][1];
 const ratio=(k,i)=>100*s[k][i]/s.sales[i];
 const result=(finding,next,child=null)=>({finding,next,evidence,child,state:child?'FOLLOW_UP':'OPEN_QUESTION'});
 switch(job.kind){
 case 'cash':{
  const old=Object.fromEntries(review.evidence.map(x=>[x.tag,x.values]));
  const names=['AdjustmentsForDecreaseIncreaseInInventories','AdjustmentsForDecreaseIncreaseInTradeAndOtherReceivables','AdjustmentsForIncreaseDecreaseInTradeAndOtherPayables','AdjustmentsForDepreciationAndAmortisationExpense'];
  if(!names.every(k=>old[k]?.length===2&&old[k].every(Number.isFinite)))return block('Locate all working capital and depreciation adjustments.');
  const [a,b]=c.years.map(y=>y.values);
  const gap=b[2]-a[2]-(b[1]-a[1])-names.reduce((n,k)=>n+old[k][1]-old[k][0],0);
  const left=gap-d('taxBack')-d('writeDown');
  const q='Does the derivative fair-value adjustment reduce the remaining '+fmt(left)+'?';
  return result('Starting residual '+fmt(gap)+'. Tax expense add-back changed by '+fmt(d('taxBack'))+' and impairment by '+fmt(d('writeDown'))+'. Residual '+fmt(left)+'. The tax add-back is not cash tax paid.',left?q:'Confirm reconciliation against the cash flow note.',left?{kind:'derivative',left}:null);
 }
 case 'derivative':{
  const remaining=job.left-d('derivative');
  return result('Derivative adjustment change '+fmt(d('derivative'))+'. Absolute gap '+(Math.abs(remaining)<Math.abs(job.left)?'narrowed':'did not narrow')+'. Signed residual '+fmt(remaining)+'.',remaining?'Which other reconciliation entries account for '+fmt(remaining)+' after checking signs and overlap?':'Do the reported subtotals agree with this reconciliation?');
 }
 case 'cost':{
  const gap=d('income')-d('sales')+d('costs')-d('other');
  if(note){
   const bridge=checkOperatingBridge(c,s,note,evidence,review);
   if(bridge.status==='CONFLICT')return {...block('Compare both years of revenue and operating inputs with the original filing.'),
    finding:'Operating figures conflict with the filing reconciliation. Attribution suspended.',bridge};
   const finding='Operating profit change '+fmt(d('income'))+'. The equity-accounted line changed by '+fmt(bridge.equityChange)+
    ', closing the gap in both years. The Samarco component changed by '+fmt(bridge.samarcoChange)+
    '. Excluding that movement, the change would be '+fmt(bridge.operatingChangeExSamarco)+
    ' USD million. Same issuer, arithmetic sensitivity only. Recurring savings remain unverified.';
   return {...result(finding,'Does the operating profit movement carry through to pretax earnings after net finance income?',
    {kind:'finance',checkSamarco:true}),bridge};
  }
  return result('Operating profit change '+fmt(d('income'))+'. Other income changed by '+fmt(d('other'))+'. Revenue, expenses and other income leave '+fmt(gap)+' unassigned. Joint venture attribution is unverified.', 'Does the operating profit movement carry through to pretax earnings after net finance income?',{kind:'finance'});
 }
 case 'finance':{
  const residual=d('pretax')-d('income')-d('netFinance');
  const next=job.checkSamarco?'Which Samarco items in Note 4 explain the movement, and which have independent corroboration?':
   'Which exceptional charges explain the operating residual in the equity-accounted investments note?';
  return result('Net finance result changed by '+fmt(d('netFinance'))+'. Pretax change '+fmt(d('pretax'))+'. Unreconciled movement '+fmt(residual)+'.',next);
 }
 case 'input':{
  const a=ratio('raw',0),b=ratio('raw',1),v=ratio('raw',2);
  return result('Materials as a share of revenue: '+[a,b,v].map(fmt).join('% → ')+'%. '+(v>b&&b>a?'Two successive increases.':'No sustained increase across both intervals.')+' Price and volume are not separated.', 'Did employee costs as a share of revenue move in the same direction?',{kind:'wages',trend:Math.sign(v-b)});
 }
 case 'wages':{
  const move=ratio('wages',2)-ratio('wages',1);
  return result('Employee cost share changed by '+fmt(move)+' percentage points. '+(Math.sign(move)===job.trend?'Same direction.':'Different direction.'),'Can external input prices and production volumes separate price from product mix?');
 }
 case 'direction':{
  const move=ratio('income',2)-ratio('income',1);
  return result('Operating margin changed by '+fmt(move)+' percentage points. This is a separate cross-check.','Was the margin movement already present one year earlier?',{kind:'margin',trend:Math.sign(move)});
 }
 case 'margin':{
  const move=ratio('income',1)-ratio('income',0);
  return result('Earlier margin movement '+fmt(move)+' percentage points. '+(Math.sign(move)===job.trend?'Same direction.':'Different direction.'),'Does the pattern persist in comparable segment results?');
 }
 }
}
function ranked(queue){
 return queue.map(x=>{
  const score=x.impact+x.conflict+Math.min(x.wait*5,20)-10*(x.depth-1);
  return {...x,score};
 }).sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id));
}
function investigate(job,snap,c,r){
 const t=c.ticker;
 const wait={state:'WAITING_FOR_EVIDENCE',evidence:[],finding:'No comparable data for this recheck.',next:'Obtain a comparable period and unit.'};
 if(job.kind==='reconcile'){
  const p=snap.extra?.[t],y=c.years[1];
  if(p?.accn!==c.accn||p.cik!==c.cik||p.years?.[2]?.[0]!==y.start||p.years[2][1]!==y.end||!Number.isFinite(p.series?.sales?.[2]))return wait;
  const values=[r.external.reported,r.external.filed,p.series.sales[2]];
  return {state:'OPEN_QUESTION',finding:'Issuer PDF minus filing: '+fmt(values[0]-values[1])+' USD million. Filing re-extraction '+(values[1]===values[2]?'agrees':'differs')+'. Same issuer; conflict unresolved.',next:'Check amendments and revenue definitions.',evidence:[{tag:'Revenue',periods:['PDF','SEC','SEC raw series'],values}]};
 }
 const m=r.audit.management;
 const months=snap.context?.[m.key]?.months??[];
 const values=[],periods=[];
 for(let i=1;i<=12;i++){
  const month=String(i).padStart(2,'0');
  const pair=[2024,2025].map(y=>months.filter(x=>x[0]===y+'-'+month));
  if(pair.some(x=>x.length!==1||!Number.isFinite(x[0][1])||x[0][1]<=0))return wait;
  periods.push(month);values.push(+((pair[1][0][1]/pair[0][0][1]-1)*100).toFixed(3));
 }
 const count=values.filter(x=>Math.sign(x)===Math.sign(m.change)).length;
 return {state:'OPEN_QUESTION',finding:count+' of 12 calendar months agree with the external annual direction. This sensitivity test uses the same series.',next:'Compare realised prices, contract lags and benchmark definitions.',evidence:[{tag:m.key+' YoY %',periods,values}]};
}
export function advance(snap,previous,now){
 const roots=snap.reviews??[];
 if(!roots.length)return null;
 const inputs=[snap.companies,roots.map(({audit,external,...r})=>[r,external?.reconciliation,external?.reported,audit?.management]),snap.extra];
 // Only invalidate a saved queue when the reviewed input actually applies.
 const note=roots.some(r=>r.plan==='cost'&&r.ticker===equityNote.ticker&&r.accn===equityNote.accn)&&
  snap.companies.some(c=>applicableNote(c,now))?equityNote:null;
 if(note)inputs.push(note);
 const key=digest(inputs);
 const state=previous?.key===key?structuredClone(previous):{key,queue:[],runs:[],blocked:[]};
 if(previous?.key!==key){
  for(const r of roots){
   const c=snap.companies.find(x=>x.ticker===r.ticker),p=snap.extra?.[r.ticker];
   if(c&&r.accn===c.accn&&r.audit){
    const enqueue=(kind,question)=>state.queue.push({ticker:r.ticker,id:r.ticker+'-'+kind,kind,question,impact:40,conflict:60,depth:1,wait:0});
    if(r.external.reconciliation==='CONFLICT')enqueue('reconcile','Can the revenue discrepancy be reproduced from filing facts?');
    if(r.audit.management?.status==='DIRECTION_CONFLICT')enqueue('monthly','Does the contrary annual price direction persist across months?');
   }
   if(!c||!p||p.cik!==c.cik||r.accn!==c.accn||p.accn!==c.accn||JSON.stringify(p.years.slice(1))!==JSON.stringify(c.years.map(y=>[y.start,y.end]))||!needs[r.plan]||!r.checks.length){
    state.blocked.push({ticker:r.ticker,question:r.next});continue;
   }
   const [old,current]=c.years.map(y=>y.values[1]);
   const impact=Math.min(40,Math.round(100*Math.abs(current-old)/Math.max(Math.abs(old),1)));
   const conflict=Math.round(40*r.checks.filter(x=>!x.ok).length/r.checks.length);
   const question=({input:'Has materials intensity increased over two consecutive years?',cost:'How much of the operating profit movement remains after other income?',cash:'How much of the cash–profit residual is covered by tax and impairment add-backs?',direction:'How did operating margin move alongside the predicted driver?'})[r.plan];
   state.queue.push({ticker:r.ticker,id:r.ticker+'-1',kind:r.plan,question,origin:r.next,impact,conflict,depth:1,wait:0});
  }
 }
 if(state.last&&now-Date.parse(state.last)<240000)return state;
 for(let n=0;n<2&&state.queue.length&&state.runs.length<12;n++){
  const [job,...rest]=ranked(state.queue);
  state.queue=rest.map(x=>({...x,wait:x.wait+1}));
  const c=snap.companies.find(x=>x.ticker===job.ticker);
  const r=roots.find(x=>x.ticker===job.ticker);
  const {child,...out}=['monthly','reconcile'].includes(job.kind)?investigate(job,snap,c,r):compute(job,c,r,snap.extra[job.ticker],applicableNote(c,now));
  state.last=new Date(now).toISOString();
  state.runs.push({...job,...out,at:state.last,rank:state.runs.length+1});
  if(child&&job.depth<2)state.queue.push({...job,...child,question:out.next,parent:job.id,id:job.ticker+'-2',wait:0,depth:2});
 }
 state.queue=ranked(state.queue);
 state.status=state.queue.length?'QUEUED':'WAITING_FOR_NEW_EVIDENCE';
 return state;
}

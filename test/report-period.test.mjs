import test from 'node:test';
import assert from 'node:assert/strict';
import {readDocument,documentPassage,verifyReading,compareDocumentReadings} from '../src/director/document.mjs';
import {webAdapter} from '../src/director/modes.mjs';

const q='What was the pressure of PL-9 in 2026?';
const fiscal=q.replace('2026','FY2026');
const field='ID,Period,Pressure (kPa)\n';
const held=(text,query=q)=>assert.equal(readDocument(text,query).status,'ABSTAIN',text);

test('missing period cannot be supplied by an ID, heading or a different column',()=>{
 for(const text of ['ID,Pressure (kPa)\nPL-9,762','# Year 2026\nID,Pressure (kPa)\nPL-9,762',
   'ID,Batch,Pressure (kPa)\nPL-9,2026,762',field+'PL-9,2025,762',
   'ID,Period,Year,Pressure (kPa)\nPL-9,2026,2026,762'])held(text);
 held('ID,Condition,Pressure (kPa)\nPL-9,wet,762',q.replace('in 2026','under wet conditions in 2026'));
 assert.equal(readDocument('ID,Pressure (Pa)\nPL-2026,2026','What was the pressure of PL-2026?').fact.canonical,'2026');
});
test('fiscal and calendar observations do not substitute for each other',()=>{
 const data=field+'PL-9,2026,7\nPL-9,FY2026,12';
 assert.equal(readDocument(data,q).fact.canonical,'7000');
 assert.equal(readDocument(data,fiscal).fact.canonical,'12000');
 held(field+'PL-9,2026,7',fiscal);
 held(field+'PL-9,FY2026,7');
 held(data,q.replace('2026','2026 and 2027'));
 held(data,q.replace('2026','2026-27'));
 assert.equal(readDocument('ID,سال مالی,Pressure (Pa)\nPL-9,۲۰۲۶,۱۴','فشار PL-9 در سال مالی ۲۰۲۶ چقدر بود؟').fact.canonical,'14');
});
test('prose must bind the year locally and retain it in the comparison context',()=>{
 const sample='PL-9 recorded pressure of 12 kPa';
 for(const suffix of ['.',' in 2025.',' in FY2026.',' in 2026 and 2027.'])held(sample+suffix);
 const a=readDocument(sample+' in 2026.',q);
 const b=readDocument(sample+' in FY2026.',fiscal);
 assert.equal(a.fact.conditions[0].value,'2026');
 assert.equal(b.fact.conditions[0].value,'FY2026');
 const [check]=compareDocumentReadings([{...a,sourceId:'one'},{...b,sourceId:'two'}]);
 assert.equal(check.relation,'CONTEXT_MISMATCH');
});

// Developer-normalized TSV, not a quotation or a live download.
// BHP FY26 20-F section 5.3, consolidated totals in millions of US dollars.
// https://www.bhp.com/-/media/documents/investors/annual-reports/2026/bhpform20f2026.pdf
const metrics=['Revenue','Profit after taxation','Net operating cash flows'];
const header=['Ticker','Fiscal year',...metrics.map(x=>x+' (US$M)')].join('\t');
const prior='BHP\t2025\t51,262\t11,143\t18,692';
const current='BHP\t2026\t58,760\t13,026\t21,778';
const report=[header,prior,current].join('\n');
const ask=(metric='Revenue',year=2026)=>"What was BHP's "+metric+" in FY"+year+'?';
const adapter=webAdapter('free',{TITAL_PILOT_PROFILE:'document-v2-vertex'});

test('both fiscal rows and all three BHP group measures survive free extraction and citation verification',()=>{
 for(const [year,values] of [[2025,[51262,11143,18692]],[2026,[58760,13026,21778]]]){
  for(const [index,value] of values.entries()){
   const query=ask(metrics[index],year);
   const plan=readDocument(report,query);
   assert.equal(plan.status,'BOUND');
   assert.equal(plan.fact.unit,'USD');
   assert.equal(plan.fact.canonical,String(value*1000000));
   const reading={...plan,snapshotId:'snapshot',sourceId:'source'};
   const snapshot={id:'snapshot',sourceId:'source',url:'https://example.org/normalized.tsv',content:report,sha256:plan.sourceSHA256};
   const selected=documentPassage(report,plan);
   const rows=adapter.localStep('extract',[{},{content:selected}],{reading,question:query});
   assert.deepEqual(rows.map(r=>r.excerpt),[header,year===2026?current:prior]);
   const ev=rows.map((r,i)=>({...r,id:'E'+i,snapshotId:snapshot.id,sourceId:snapshot.sourceId}));
   const [claim]=adapter.localStep('claims',[{},ev],{question:query,readings:[reading]});
   assert.equal(claim.confidence,'LOW');
   const citations=ev.map(e=>({evidenceId:e.id,excerpt:e.excerpt,sha256:snapshot.sha256,url:snapshot.url}));
   assert.ok(verifyReading(snapshot,query,reading,ev,[{text:claim.text,citations}]));
   assert.throws(()=>verifyReading(snapshot,ask(metrics[index],year===2026?2025:2026),reading,ev,[{text:claim.text,citations}]));
  }
 }
});
test('ambiguous rows, missing scale, extra scope, stale and non-group figures are withheld',()=>{
 for(const text of [[header,prior].join('\n'),report+'\n'+current,report.replaceAll('US$M','AUD'),
   report.replaceAll('US$M','$'),report.replaceAll('BHP','RIO'),report.replace('Fiscal year','Year'),
   report.replace('58,760','58,76'),report.replace('Revenue','Revenue %'),
   report.replace('Ticker','Ticker\tSegment').replaceAll('BHP','BHP\tCopper'),
   '# Forecast\n'+report,report+'\nCorrection: figures withdrawn.'])held(text,ask());
 held(report.replace('Profit after taxation','Profit after taxation attributable to shareholders'),ask(metrics[1]));
});
test('revised financial observations stay pending even if their printed units agree',()=>{
 const read=(data,id)=>({...readDocument(data,ask()),sourceId:id,snapshotId:id});
 const a=read(report,'a');
 const b=read('Issuer,Period,Revenue (USD million)\nBHP,FY2026,(2.000001)','b');
 assert.equal(b.fact.canonical,'-2000001');
 const c=read(report.replace('58,760','58,761'),'c');
 const [pair]=compareDocumentReadings([a,c]);
 assert.equal(pair.relation,'DIFFERENT_REPORTED_VALUES');
 assert.equal(pair.humanStatus,'PENDING');
 assert.equal(pair.independence,'UNVERIFIED');
});
test('reformatted monetary units compare exactly, with no extra corroboration',()=>{
 const a=readDocument('Issuer,Period,Revenue (USD)\nBHP,FY2026,"58,760,000,000"',ask());
 const b=readDocument('Issuer,Period,Revenue (US$M)\nBHP,FY2026,58760',ask());
 const [pair]=compareDocumentReadings([{...a,sourceId:'a'},{...b,sourceId:'b'}]);
 assert.equal(pair.relation,'SAME_REPORTED_VALUE');
 assert.equal(pair.independence,'UNVERIFIED');
});

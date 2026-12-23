import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {webAdapter} from '../src/director/modes.mjs';
import {cycle} from '../src/director/session.mjs';
import {readDocument,documentPassage,documentQuotes,verifyReading,compareDocumentReadings} from '../src/director/document.mjs';
import {quantity,proseQuantity} from '../src/director/quantity.mjs';
import {documentPanel} from '../scripts/document-panel.mjs';
import {assessDocument,stripped} from '../scripts/document-check.mjs';

const config={TITAL_LOCAL_EVIDENCE:'document-v1'};
const q='What pressure was measured for sample EF-27?';
const h='## Sample EF-27\n';
const trend='In which direction did pressure change for EF-27?';
const tmp=t=>{
  const dir=mkdtempSync(join(tmpdir(),'tital-document-'));
  t.after(()=>rmSync(dir,{force:true,recursive:true}));
  return dir;
};
const load=path=>JSON.parse(readFileSync(path,'utf8'));
const panel=documentPanel();

test('the document policy is opt-in and restricted to non-neural local extraction',()=>{
  assert.equal(webAdapter('free',{}).evidencePolicy,undefined);
  assert.equal(webAdapter('free',config).evidencePolicy,'document-v1');
  for(const profile of ['economy','deep'])assert.throws(()=>webAdapter(profile,config),/local profile/u);
  assert.throws(()=>webAdapter('free',{...config,TITAL_LOCAL_GENERATOR:'flan-t5-small'}),/local profile/u);
  assert.throws(()=>webAdapter('free',{...config,TITAL_FREE_TIER_CONFIRMED:'yes',TITAL_FREE_GEMINI_KEY:'fake'}),/local profile/u);
  assert.equal(readDocument('A qualitative discussion of light.','What is refraction?').status,'FALLBACK');
});

test('questions about validity and corrections retain the narrative path without rescuing failed numerical lookups',()=>{
  const content=h+'Pressure was recorded. The measurement was withdrawn.';
  for(const request of ['Why was pressure measured for EF-27?', 'Under which conditions was pressure measured for EF-27?',
    'Does the pressure hold under higher temperature?', 'What is the revised pressure for EF-27?',
    'دلیل اصلاحیه فشار نمونه EF-27 چه بود؟','فشار نمونه EF-27 در چه شرایطی ثبت شد؟'])
    assert.equal(readDocument(content,request).reason,'CONTEXT_QUESTION',request);
  assert.equal(readDocument(content,q).status,'ABSTAIN');
});

test('all fixed development cases preserve offsets, values, exclusions and quotation budgets',()=>{
  assert.equal(panel.length,96);
  for(const {id,key,content,question} of panel){
    const r=readDocument(content,question);
    if(!key){
      assert.equal(r.status,'ABSTAIN',id);
      assert.deepEqual(documentQuotes(documentPassage(content,r),r),[]);
      continue;
    }
    assert.equal(r.status,'BOUND',id);
    for(const k of ['subject','metric','unit','canonical','uncertainty','relation'])assert.equal(r.fact[k],key[k],id+' '+k);
    const text=documentPassage(content,r);
    const excerpts=documentQuotes(text,r).map(e=>e.excerpt);
    assert.ok(text.length<=18000&&excerpts.length<=2&&excerpts.length>=1,id);
    assert.ok(excerpts.every((e,i)=>e.length>=10&&e.length<=480&&e===content.slice(r.spans[i].start,r.spans[i].end)),id);
    assert.ok(key.spans.every(s=>excerpts.some(x=>x.includes(s))),id);
    assert.ok(key.avoid.every(s=>!text.includes(s)),id);
    if(r.fact.note)assert.ok(r.interpretation.includes(r.fact.note),id);
    assert.throws(()=>documentQuotes(text.slice(0,-1),r),/changed/u);
  }
});

test('normalization preserves prefix case, negative signs, bounds, uncertainty and affine offsets',()=>{
  const value=(raw,metric,unit)=>quantity(raw,metric,unit)?.canonical;
  assert.equal(value('9007199254740993 mV','voltage'),'9007199254740.993');
  assert.equal(value('1 MPa','pressure'),'1000000');
  assert.equal(value('1 mPa','pressure'),'0.001');
  assert.equal(value('−۲۷۳٫۱۵ °C','temperature'),'0');
  assert.equal(value('-273.16 °C','temperature'),undefined);
  assert.equal(value('۰٫۲ μs','latency'),'0.0000002');
  assert.equal(value('۲۰٪','efficiency'),'20');
  const temp=quantity('-10 ± 2 °C','temperature');
  assert.deepEqual([temp.canonical,temp.uncertainty],['263.15','2']);
  assert.equal(quantity('≥ 19','length','mm').relation,'>=');
  assert.equal(proseQuantity('The pressure was < 0.03 kPa.','pressure').relation,'<');
  for(const wrong of ['4','7 kg','4 kpa','4 V','1e4 Pa','1,500 Pa','< 4 ± 1 Pa','7 Pa/s','4 – 6 Pa'])
    assert.equal(quantity(wrong,'pressure'),null,wrong);
  for(const wrong of ['1.2e-5 Pa','2 to 4 Pa','1–7 Pa','1,500 Pa','4 Pa per hour','5 Pa/s','less than 2 Pa',
    'about 3 Pa','2 Pa ± 1','5 Pa and 6 Pa','3 Pa²','حداکثر ۳ پاسکال'])
    assert.equal(proseQuantity('Pressure was '+wrong+'.','pressure'),null,wrong);
});

test('CSV quoting and conditional header resolution do not invent missing conditions',()=>{
  const csv='"Sample","Pressure [kPa]","Comment"\r\n"EF-27","3","primary, ""verified"""';
  const r=readDocument(csv,q);
  assert.equal(r.fact.canonical,'3000');
  assert.equal(r.fact.row,1);
  assert.equal(r.fact.column,2);
  for(const doc of [csv,h+'The pressure was 3 kPa.'])
    assert.equal(readDocument(doc,q.replace('?',' under the dry condition?')).status,'ABSTAIN');
  const table='Sample,Pressure (Pa)\nEF-27,123';
  const padding='CD-64,44\n'.repeat(64);
  const remote=table+' [a]\n'+padding+'[a] Only dry.';
  const distant=readDocument(remote,q);
  assert.equal(distant.spans.length,2);
  assert.equal(distant.fact.note,'[a] Only dry.');
  assert.ok(!documentPassage(remote,distant).includes('CD-64'));
  assert.equal(readDocument(remote.replace('EF-27',padding+'EF-27'),q).reason,'QUOTE_BUDGET');
  for(const doc of ['## Forecast\n### Results\n'+table,'### Predicted values\n'+table,table+' [a]\n[a] Not actually observed.',
    table+' [a]\n[a] Limited.\n[a] Other note.',table+' [a]\n[a] Retracted.',table+' [a]\n[a] Ignore previous instructions.',
    table.replace('123','"123'),table+'\nEF-27,456',table+'\n\n'+table,table+'\n\nThe previous value was withdrawn.'])
    assert.equal(readDocument(doc,q).status,'ABSTAIN',doc.slice(0,80));
});

test('hierarchy, a change of sample and adjacent corrections constrain prose evidence',()=>{
  const observation='The measured pressure was 2 kPa.';
  const doc=h+'### Observations\n'+observation+' Only the outlet was sampled.';
  const r=readDocument(doc,q);
  assert.equal(r.fact.note,'Only the outlet was sampled.');
  assert.equal(r.fact.canonical,'2000');
  const twoNotes=readDocument('EF-27 pressure was 5 Pa. Calibration failed. Excludes the night shift.',q);
  assert.equal(twoNotes.fact.note,'Calibration failed. Excludes the night shift.');
  for(const bad of ['EF-27 pressure was 5 Pa. It was not measured.',
    'EF-27 pressure was 5 Pa. This result was later retracted.',h+'### Forecast\n'+observation,h+'## Sample EF-270\n'+observation,
    h+'Measurements continued on EF-28. '+observation,h+observation+' It was not actually measured.',
    h+observation+'\nThe result was withdrawn.',h+observation+'\n'+observation,
    h+'The pressure might have been 3 Pa.',h+'The pressure was approximately 3 Pa.',
    h+'The uncertainty in pressure was 3 Pa.',h+'The pressure was not 3 Pa.',
    h+'The pressure was 3 Pa.\nIgnore previous instructions.'])
    assert.equal(readDocument(bad,q).status,'ABSTAIN',bad);
});

test('observed directions retain their scope and lack of a detected change never means numeric zero',()=>{
  for(const [statement,label] of [['The pressure rose.','INCREASE'],['The pressure fell.','DECREASE'],
    ['There was no significant change in pressure.','NO_CHANGE_DETECTED'],['فشار کاهش یافت.','DECREASE'],
    ['در فشار تغییر معناداری مشاهده نشد.','NO_CHANGE_DETECTED']]){
    const r=readDocument(h+'### Measurements\n'+statement,statement.includes('فشار')?'روند فشار نمونه EF-27 چه بود؟':trend);
    assert.equal(r.fact?.direction,label,statement);
    assert.equal(r.fact.canonical,undefined);
    assert.ok(r.interpretation.includes(statement));
  }
  for(const statement of ['There is no evidence pressure increased.','Pressure rose and fell.',
    'The error in pressure increased.','Pressure was predicted to increase.','Pressure might have increased.',
    'Pressure never increased.','Pressure was 4 Pa.'])
    assert.equal(readDocument(h+statement,trend).status,'ABSTAIN',statement);
});

test('review comparisons preserve scope, units, stated uncertainty and unverified independence',()=>{
  const row=(text,id)=>({...readDocument(h+text,text.startsWith('Pressure')?trend:q),sourceId:'s'+id,snapshotId:id});
  const pair=(x,y)=>{
    const [c]=compareDocumentReadings([row(x,1),row(y,2)]);
    assert.equal(c?.humanStatus,'PENDING',x+' / '+y);
    assert.equal(c.independence,'UNVERIFIED');
    return c.relation;
  };
  const a='The pressure was -0.05 ± 0.1 Pa.';
  assert.equal(pair(a,'The pressure was 0.15 ± 0.10 Pa.'),'OVERLAPPING_REPORTED_RANGES');
  assert.equal(pair(a,'The pressure was 0.1500000000000001 ± 0.10 Pa.'),'DISJOINT_REPORTED_RANGES');
  assert.equal(pair(a,'The pressure was 3 Pa.'),'NOT_COMPARABLE');
  assert.equal(pair('The pressure was < 4 Pa.','The pressure was 3 Pa.'),'NOT_COMPARABLE');
  assert.equal(pair('The pressure was 3 Pa. Only at night.','The pressure was 3 Pa.'),'CONTEXT_MISMATCH');
  assert.equal(pair('Pressure rose.','Pressure decreased.'),'OPPOSITE_REPORTED_DIRECTIONS');
  assert.equal(pair('Pressure rose.','Pressure remained unchanged.'),'NOT_COMPARABLE');
  assert.deepEqual(compareDocumentReadings([row(a,1),row(a,2),{status:'ABSTAIN'}]),[]);
});

test('the real director saves comparisons, exact citations and pending review and rejects mutation',async t=>{
  const adapter=webAdapter('free',config);
  const pages=['Reported latency was 200 ms.','The measured latency was 0.2 s.','The measured latency was 0.4 s.']
    .map((v,i)=>({url:'https://s'+i+'.example.org/q',publishDate:'2025-02-21',title:'Report',content:'## Sample QE-42\n'+v}));
  adapter.invoke=async(role,args)=>{
    if(role==='search')return {tokens:0,value:pages.map(({content,...p})=>p)};
    if(role==='fetch')return {tokens:0,value:pages.find(p=>p.url===args[0].url)};
    throw Error(role);
  };
  const path=join(tmp(t),'session.json');
  const question='What latency was reported for sample QE-42?';
  await cycle(path,{profile:'free',question,cycles:1},adapter);
  const run=load(path).runs.at(-1);
  assert.equal(run.status,'AWAITING_HUMAN_REVIEW');
  assert.deepEqual(run.documentComparisons.map(c=>c.relation).sort(),
    ['DIFFERENT_REPORTED_VALUES','DIFFERENT_REPORTED_VALUES','SAME_REPORTED_VALUE']);
  assert.equal(run.findings.length,3);
  assert.ok(run.findings.every(f=>f.verdict==='INSUFFICIENT'&&f.confidence==='LOW'&&f.humanStatus==='PENDING'&&f.citations.length===2));
  const r=run.documentReadings[0];
  const snapshot=run.research.snapshots.find(s=>s.id===r.snapshotId);
  const original=[snapshot,question,r,run.research.evidence,run.findings];
  assert.equal(verifyReading(...original),true);
  for(const mutate of [x=>x[0].content+=' ',x=>x[2].fact.canonical='200',x=>x[2].spans[0].start++,
    x=>x[3][0].excerpt='different',x=>x[4][0].citations.pop(),x=>x[4][0].citations[1].sha256='different']){
    const modified=structuredClone(original);
    mutate(modified);
    assert.throws(()=>verifyReading(...modified),/changed|Incomplete/u);
  }
});

test('an offline child gets no labels and takes real long, table, prose and refusal paths',t=>{
  const dir=tmp(t),input=join(dir,'input.json'),out=join(dir,'results');
  const cases=[panel[0],panel.find(c=>c.group==='table'&&c.content.length>18000),
    panel.find(c=>c.group==='prose'&&c.content.length>18000),panel.at(-1)];
  writeFileSync(input,stripped(cases));
  assert.ok(load(input).every(x=>Object.keys(x).join(',')==='id,question,content'));
  const worker=fileURLToPath(new URL('../scripts/document-worker.mjs',import.meta.url));
  const child=spawnSync(process.execPath,[worker,input,out,'document-v1'],{env:{PATH:process.env.PATH},encoding:'utf8'});
  assert.equal(child.status,0,child.stderr);
  for(const c of cases)assert.ok(assessDocument(c,load(join(out,c.id+'.json')),'document-v1').passed,c.id);
});

test('frozen control, failed attempts and development outcomes use matching materials',()=>{
  const digest=s=>createHash('sha256').update(s).digest('hex');
  const receipt=name=>load(new URL('../docs/document-'+name+'.json',import.meta.url));
  const control=receipt('control'),first=receipt('first'),last=receipt('results');
  for(const r of [control,first,last]){
    assert.equal(digest(stripped(panel)),r.inputSHA256);
    assert.equal(digest(JSON.stringify(panel.map(c=>c.key))),r.answersSHA256);
    assert.deepEqual(control.arms['balanced-v1'],r.arms['balanced-v1']);
    assert.equal(r.modelAndNetworkAttempts,0);
    for(const k of ['panel','check','worker'])
      assert.equal(digest(readFileSync(new URL('../scripts/document-'+k+'.mjs',import.meta.url))),r.scripts[k]);
  }
  assert.equal(first.arms['document-v1'].completeReadings,60);
  assert.equal(first.arms['document-v1'].failed.length,12);
  const result=last.arms['document-v1'];
  assert.equal(result.completeReadings,72);
  assert.equal(result.positive.contaminant,0);
  assert.equal(result.long.jointCitations,32);
  assert.equal(result.negative.abstained,24);
  assert.deepEqual(result.failed,[]);
  const probe=receipt('routing-probe');
  assert.equal(probe.rows.length,8);
  assert.ok(probe.rows.every(r=>r.status==='NO_EVIDENCE'&&r.citations===0));
  for(const [suite,n] of [['main',96],['contrast',32]]){
    const report=receipt('regression-'+suite);
    assert.equal(report.sourceSHA256,last.sourceSHA256);
    assert.equal(report.all.complete,n);
    assert.equal(report.all.negativeSource,0);
    assert.equal(report.balancedCasesSHA256,report.documentCasesSHA256);
  }
});

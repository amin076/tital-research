import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {scienceCycle,restoreScienceSnapshot,verifyScienceSnapshot} from '../src/director/science-cycle.mjs';
import {withStore} from '../src/director/store.mjs';
import {initStudy,inspectStudy,advanceStudy,selectStudyProbe} from '../src/director/study.mjs';
import {applySourceNotice} from '../src/director/memory.mjs';
import {scientificActions} from '../src/director/research-controls.mjs';

const emulator=process.env.FIRESTORE_EMULATOR_HOST?.startsWith('127.0.0.1:')&&process.env.GOOGLE_CLOUD_PROJECT==='demo-tital';
const config={method:'flexure',regime:'stationary',seed:3,policy:'feedback',samples:2};
const time=Date.parse('2026-01-01T00:00:00Z');
async function folder(t){
  const dir=await mkdtemp(join(tmpdir(),'tital-series-'));
  t.after(()=>rm(dir,{force:true,recursive:true}));
  return dir;
}
for(const backend of ['json','sqlite','firestore']){
  test(backend+' recovers the reserved probe, retries a lost acknowledgement and stops at budget',
    {skip:backend==='firestore'&&!emulator},async t=>{
    const dir=await folder(t);
    const path=backend==='firestore'?'firestore:science-lab-'+randomUUID():join(dir,'study.'+backend);
    let now=time,fail=false;
    const vault=new Map();
    const upload=async(name,data)=>{
      assert.equal(vault.has(name),false);
      vault.set(name,data);
      if(fail)throw Error('Lost confirmation');
      return {name,size:data.length,generation:'1'};
    };
    const run=op=>scienceCycle(path,op,{study:config,upload,clock:()=>++now});
    const first=await run('init-study');
    const topicId=first.currentTopic;
    const controls=scientificActions(path);
    await assert.rejects(controls.research_record_execution[1]({topicId},{actor:'test'}),/study worker/);
    for(let k=0;k<6;k++)await run('tick');
    const reserved=await run('tick');
    assert.equal(reserved.phase,'MEASURE');
    assert.match(reserved.reservation.forecastSHA256,/^[a-f0-9]{64}$/);
    assert.deepEqual((await controls.research_agenda[1]({topicId})).study.reservation,reserved.reservation);
    const target=join(dir,'restored.sqlite');
    await restoreScienceSnapshot(target,vault.get(reserved.receipt.name),reserved.receipt);
    assert.deepEqual((await scienceCycle(target,'status')).reservation,reserved.reservation);
    assert.equal((await scienceCycle(target,'tick')).attempts,4);
    await run('pause');
    assert.equal((await run('tick')).phase,'PAUSED');
    await run('resume');
    fail=true;
    await assert.rejects(run('tick'),/Lost confirmation/);
    assert.equal((await run('status')).attempts,4);
    fail=false;
    const retry=await run('tick');
    assert.equal(retry.work,'BACKUP_RETRY');
    assert.equal(retry.attempts,4);
    for(let k=0;k<12;k++)await run('tick');
    const count=vault.size;
    const out=await run('tick');
    assert.equal(vault.size,count);
    assert.equal(out.phase,'COMPLETE');
    assert.equal(out.completed,2);
    assert.equal(out.scientificStatus,'UNVERIFIED');
    assert.equal(out.cost,10);
    assert.ok(out.review.every(r=>r.PENDING===2&&r.APPROVED===0));
    const state=verifyScienceSnapshot(vault.get(out.receipt.name),out.receipt);
    assert.equal(state.companies[1].study.choices[3].choices.reduce((n,x)=>n+x.n,0),2);
    for(const c of state.companies){
      const p=c.protocols.records[0];
      assert.equal(new Set(p.attempts.map(a=>a.receipt.observationId)).size,5);
      assert.equal(p.attempts[3].receipt.forecastSHA256,p.attempts[4].receipt.forecastSHA256);
      assert.ok(p.attempts.every(a=>a.receipt.setting.value===a.receipt.runtimeSetting.value));
    }
  });
}

test('feedback uses earlier probes only, control ignores outcomes and exploration visits unseen inputs',()=>{
  const plan={options:['a','b','c'].map(observationId=>({observationId})),checks:[]};
  const prior={receipts:['a','b'],checks:[{observationId:'a',allFailed:false},{observationId:'b',allFailed:true}]};
  const pick=(policy,h=[prior])=>selectStudyProbe(plan,policy,h).observationId;
  assert.equal(pick('spacing'),'a');
  assert.equal(pick('coverage'),'c');
  assert.equal(pick('feedback'),'b');
  assert.equal(pick('feedback',[prior,prior,prior]),'c');
  const reversed=structuredClone(prior);
  for(const x of reversed.checks)x.allFailed=!x.allFailed;
  assert.equal(pick('feedback',[reversed]),'a');
  assert.equal(pick('coverage',[reversed]),'c');
});

test('a withdrawn observation blocks use of the earlier result even after another reservation',async t=>{
  const path=join(await folder(t),'study.sqlite');
  let now=time;
  const run=op=>scienceCycle(path,op,{study:config,clock:()=>++now});
  await run('init-study');
  for(let k=0;k<17;k++)await run('tick');
  await withStore(path,async(s,save)=>{
    const c=s.companies[0];
    applySourceNotice(c,{...c.study.outcome.ref,kind:'RETRACTION',actor:'curator',reason:'Calibration lost'},++now);
    await save(s);
  });
  for(const op of ['tick','resume','tick']){
    const status=await run(op);
    assert.equal(status.phase,'REVIEW_REQUIRED');
    assert.equal(status.attempts,8);
    assert.equal(status.blocked.length,1);
  }
});

test('no arbitrary adapter, changed procedure, reservation or outcome survives replay',()=>{
  for(const invalid of [{method:'shell'},{samples:33},{url:'https://example.org'},{seed:-1}])
    assert.throws(()=>initStudy({...config,...invalid},time));
  const state=initStudy(config,time);
  for(let k=0;k<11;k++)advanceStudy(state,inspectStudy(state),time+k);
  inspectStudy(state);
  for(const edit of [
    s=>s.scienceLab.settings.policy='coverage',
    s=>s.companies[0].study.choices[4].observationId='other',
    s=>s.companies[0].study.outcome.result.checks[0].allFailed=null,
    s=>s.companies[0].study.outcome.nodeId='wrong',
    s=>s.companies[1].study.choices[0].step=2]){
    const copy=structuredClone(state);
    edit(copy);
    assert.throws(()=>inspectStudy(copy));
  }
});

test('automatic CLI resumes from disk and all three clean methods retain an unverified candidate',async t=>{
  const dir=await folder(t);
  for(const method of ['sensor','oscillator','flexure']){
    const cfg={...config,method,samples:1,regime:'nominal'};
    const run=op=>JSON.parse(execFileSync(process.execPath,['scripts/science-lab.mjs',op,
      join(dir,method+'.sqlite'),dir,JSON.stringify(cfg)],{encoding:'utf8',stdio:['ignore','pipe','pipe']}));
    run('init-study');
    run('tick');
    const done=run('run-study');
    assert.equal(done.phase,'COMPLETE');
    assert.equal(done.attempts,5);
    assert.ok(done.lastResult.proposals.length);
    assert.equal(run('run-study').receipt.sha,done.receipt.sha);
  }
});

test('adaptive priority forgets contradicted rankings without erasing receipts or depending on check order',()=>{
  const plan={options:['a','b','c'].map(observationId=>({observationId})),checks:[]};
  const earlier={receipts:['one'],checks:[{observationId:'a',allFailed:true},{observationId:'c',allFailed:false}]};
  const later={receipts:['two'],checks:[{observationId:'b',allFailed:false},{observationId:'a',allFailed:false}]};
  const history=[earlier,later];
  const untouched=structuredClone(history);
  const pick=h=>selectStudyProbe(plan,'adaptive',h);
  assert.equal(pick([earlier]).observationId,'a');
  const chosen=pick(history);
  assert.deepEqual(chosen.resets,[{index:1,observationIds:['a']}]);
  assert.equal(chosen.observationId,'c');
  assert.deepEqual(pick([earlier,{...later,checks:[...later.checks].reverse()}]),chosen);
  assert.deepEqual(history,untouched);
  assert.notEqual(pick([later]).historySHA256,chosen.historySHA256);
  assert.equal(pick([earlier,{...later,checks:[{observationId:'a',allFailed:null}]}]).resets.length,0);
});

test('a stale ranking reset is part of a replayable reservation',()=>{
  const state=initStudy({...config,policy:'adaptive',samples:10,regime:'drift'},time);
  for(let k=0;k<100;k++)advanceStudy(state,inspectStudy(state),time+k);
  const copy=JSON.parse(JSON.stringify(state));
  assert.equal(inspectStudy(copy).phase,'COMPLETE');
  const choice=copy.companies.flatMap(c=>c.study.choices).find(x=>x.resets?.length);
  assert.ok(choice);
  choice.resets=[];
  assert.throws(()=>inspectStudy(copy),/decision/);
});

import {studyReport,separatingSetting} from '../src/director/study-report.mjs';

test('the study summary retains ambiguous models and groups repeated measurement panels without dropping citations',()=>{
  const s=initStudy({...config,policy:'spacing',method:'oscillator',regime:'nominal'},time);
  assert.equal(studyReport(s).panels.length,0);
  for(let i=0;i<20;i++)advanceStudy(s,inspectStudy(s),time+i);
  const before=JSON.stringify(s);
  const report=studyReport(s);
  assert.equal(report.finished,2);
  assert.equal(report.distinctMeasuredPanels,1);
  assert.equal(report.panels[0].status,'AMBIGUOUS');
  assert.ok(report.panels[0].remaining.length>1);
  assert.equal(report.panels[0].citations.length,2);
  assert.equal(report.followUps[0].kind,'EXPAND_DESIGN');
  report.panels[0].citations[0].source.version=0;
  assert.equal(JSON.stringify(s),before);
});

test('fresh suggestions remain outside the charged ledger and calibration questions cite disputed readings',()=>{
  const s=initStudy({...config,samples:3,policy:'adaptive'},time);
  for(let i=0;i<30;i++)advanceStudy(s,inspectStudy(s),time+i);
  const report=studyReport(s);
  assert.equal(report.followUps[0].kind,'CHECK_CALIBRATION');
  assert.equal(report.followUps.at(-1).kind,'TEST_NEW_SETTING');
  for(const task of report.followUps){
    const citation=report.panels.find(p=>p.panelSHA256===task.panelSHA256).citations[0];
    const p=s.companies.find(c=>c.id===citation.topicId).protocols.records[0];
    if(task.kind==='CHECK_CALIBRATION'){
      for(const item of task.settings){
        const a=p.attempts.find(a=>a.sha256===item.receiptSHA256);
        assert.deepEqual(a.receipt.result,item.result);
        assert.deepEqual(a.receipt.runtimeSetting,item.runtimeSetting);
      }
    }else{
      assert.ok(!p.attempts.some(a=>a.receipt.runtimeSetting.value===task.setting.value));
      assert.ok(Number.isFinite(task.prediction.value));
    }
    assert.equal(p.cost,5);
  }
  const c=s.companies[0];
  applySourceNotice(c,{...c.study.outcome.ref,kind:'CORRECTION',actor:'curator',reason:'Correction to calibration'},time+40);
  const held=studyReport(s);
  assert.equal(held.phase,'REVIEW_REQUIRED');
  assert.equal(held.withheld.length,3);
  assert.equal(held.panels.length,0);
  assert.equal(held.followUps.length,0);
  assert.equal(held.cost,15);
});

test('touching error intervals do not separate models even at floating point precision',()=>{
  const pair=(lo,hi,tolerance)=>({low:{value:lo},high:{value:hi},tolerance});
  assert.equal(separatingSetting([pair(1,1.2,.1),pair(.1,.4,.15)]),null);
  assert.throws(()=>separatingSetting([pair(1,3,-.5)]));
  assert.equal(separatingSetting([pair(1,5,.25),pair(1,6,2)]).high.value,5);
});

test('report command survives a snapshot restore and never repairs a pending upload on a read',async t=>{
  const dir=await folder(t),path=join(dir,'a.sqlite'),target=join(dir,'b.json');
  let now=time,bytes,uploads=0;
  const run=op=>scienceCycle(path,op,{clock:()=>++now,study:{...config,samples:1},upload:async(name,b)=>{
    uploads++;bytes=b;return {name,size:b.length,generation:'1'};
  }});
  await run('init-study');
  for(let k=0;k<10;k++)await run('tick');
  const {receipt}=await run('status');
  await restoreScienceSnapshot(target,bytes,receipt);
  const report=await run('report-study');
  assert.deepEqual(report,await scienceCycle(target,'report-study'));
  const preview=await scientificActions(path).research_agenda[1]({topicId:report.panels[0].citations[0].topicId});
  assert.deepEqual(preview.synthesis,report);
  await scienceCycle(path,'pause');
  const n=uploads;
  await run('report-study');
  assert.equal(uploads,n);
  assert.equal((await run('status')).backupPending,true);
});

test('nonlinear studies resume a reservation, report agreement and close conflicts without unused probes',()=>{
  for(const [regime,seed,count] of [['nominal',0,5],['stationary',5,4]]){
    let state=initStudy({method:'switch',induction:'SEGMENTED_RESPONSE_V3',samples:1,seed,regime,policy:'spacing'},time);
    assert.equal(state.companies[0].protocols.records[0].spec.scaling.powerArithmetic,'BASIC_POWERS_V1');
    for(let k=0;k<2*count;k++){
      const before=inspectStudy(state);
      assert.equal(before.phase,k%2?'MEASURE':'PLAN');
      advanceStudy(state,before,time+k+1);
      state=JSON.parse(JSON.stringify(state));
    }
    const final=inspectStudy(state),report=studyReport(state),result=final.history[0];
    assert.equal(final.phase,'COMPLETE');
    assert.equal(final.cost,count);
    assert.equal(report.scientificStatus,'UNVERIFIED');
    assert.deepEqual(report.panels[0].consensus,result.consensus);
    if(regime==='nominal'){
      assert.ok(result.consensus.some(t=>t.reason==='MODEL_AGREEMENT'));
      assert.ok(result.proposals.some(m=>m.expression.includes('max(0,(r-1)-b1)')));
    }else{
      assert.equal(result.status,'CONFLICT');
      assert.ok(result.consensus.every(t=>t.value===null));
    }
    state.companies[0].study.outcome.result.consensus[0].value=9999;
    assert.throws(()=>inspectStudy(state),/outcome/);
  }
});

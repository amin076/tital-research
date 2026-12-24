// Development fixtures only. Never run the independent study in CI.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {once} from 'node:events';
import {fileURLToPath} from 'node:url';
import {webAdapter} from '../src/director/modes.mjs';
import {scientificComparison} from '../evaluation/scientific-compare.mjs';
import {evaluatorIdentity,sourceIdentity} from '../evaluation/identity.mjs';
import {blindDataset,validateDataset} from '../evaluation/schema.mjs';
import {scoreCase} from '../evaluation/metrics.mjs';
import {preflight} from '../scripts/round7-preflight.mjs';
import {inspectPilot} from '../scripts/pilot-health.mjs';
import {candidateReadiness} from '../scripts/research-ops.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const ledger=join(root,'evaluation/scientific-results/round7');
const bytes=name=>readFileSync(join(ledger,name+'.json'));
const scratch=t=>{
  const dir=mkdtempSync(join(tmpdir(),'tital-dev-check-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  return dir;
};
const question='How did the Orlin spectrometer change signal strength and which condition limits the finding?';
const support='The Orlin spectrometer increased signal strength by 18 percent during the bench trial.';
const limit='However, the Orlin spectrometer result applied only to dry chambers and excluded humid air.';
const page={id:'bench',url:'https://example.org/orlin',title:'Orlin spectrometer bench trial',
  publishDate:'2025-03-04',content:[support,'Background notes for unrelated maintenance. '.repeat(550),limit].join('\n\n')};

test('registered engineering receipts alone cannot pass scientific review',async()=>{
  const protocolBytes=bytes('round7-pre-registration'),functionalBytes=bytes('functional');
  const protocol=JSON.parse(protocolBytes),functional=JSON.parse(functionalBytes);
  const liveEvaluator=await evaluatorIdentity(join(root,'evaluation'));
  const verdict=scientificComparison({protocol,protocolBytes,functional,functionalBytes,liveEvaluator});
  for(const name of ['protocol_schema_and_supported_budgets','functional_receipt_schema',
    'protocol_and_functional_file_binding','functional_test_failures']){
    assert.equal(verdict.gates.find(g=>g.name===name)?.passed,true,name);
  }
  assert.equal(verdict.passed,false);
  const readiness=await candidateReadiness();
  assert.equal(readiness.releaseAuthorized,false);
  const same=(await sourceIdentity(root)).repositorySourceSHA256===protocol.candidateSourceSHA256;
  if(same && liveEvaluator.evaluatorBundleSHA256===protocol.evaluatorBundleSHA256 && readiness.registered){
    const registration=await preflight();
    assert.equal(registration.candidate,functional.commit);
    assert.equal(registration.sourceSHA256,functional.sourceSHA256);
  }else{
    assert.ok(readiness.blockers.includes('REGISTRATION_OR_CANDIDATE_MISMATCH'));
  }
});

test('development document through blind transport, local worker, scorer and citations',t=>{
  const dir=scratch(t),input=join(dir,'development.json');
  const data=validateDataset({schemaVersion:1,split:'development',cases:[{
    id:'smoke',family:'scope',clusterId:'development',question,sources:[page],
    gold:{answerability:'adequate',requiredSpans:[
      {sourceId:'bench',text:support,kind:'support'},{sourceId:'bench',text:limit,kind:'limitation'}]}
  }]});
  const blind=blindDataset(data);
  for(const field of ['gold','family','clusterId'])assert.ok(!Object.hasOwn(blind.cases[0],field));
  writeFileSync(input,JSON.stringify(blind),{flag:'wx'});
  execFileSync(process.execPath,['scripts/round7-worker.mjs','--repo',root,'--input',input,
    '--out',dir,'--document-v2'],{cwd:root,env:{PATH:process.env.PATH},timeout:30000});
  const raw=JSON.parse(readFileSync(join(dir,'raw/smoke.json')));
  const score=scoreCase(data.cases[0],raw);
  assert.equal(raw.evidencePolicy,'document-v2');
  assert.ok(score.longDocument&&score.completed&&score.completeRequiredEvidence);
  assert.ok(score.passageBudgetOK&&score.excerptBudgetOK);
  assert.equal(score.anchoredCitationCount,score.citationCount);
  assert.ok(score.spans.every(s=>s.finding));
  assert.equal(score.networkAttempts+score.modelCallAttempts+score.modelCalls+score.unexpectedVerdictCount,0);
});

test('pilot API limits access, refuses provider fallback and recovers the report after restart',async t=>{
  const {api}=await import('../src/director/web-api.mjs');
  const path=join(scratch(t),'state.sqlite');
  for(const [key,value] of Object.entries({K_REVISION:'tital-dev-00001-abc',TITAL_PILOT_PROFILE:'document-v2',
    TITAL_LOCAL_GENERATOR:'flan-t5-small'})){
    const previous=process.env[key];
    t.after(()=>{if(previous===undefined)delete process.env[key];else process.env[key]=previous;});
    process.env[key]=value;
  }
  const trace=[];
  function adapter(profile){
    const instance=webAdapter(profile);
    assert.equal(instance.evidencePolicy,'document-v2');
    instance.invoke=async(role,args)=>{
      trace.push(role);
      if(role==='search')return {tokens:0,value:[{title:page.title,url:page.url,publishDate:page.publishDate}]};
      assert.equal(role,'fetch');
      assert.equal(args[0].url,page.url);
      return {tokens:0,value:{url:page.url,publishDate:page.publishDate,content:page.content}};
    };
    return instance;
  }
  async function visit(fn){
    const app=api({path,adapter,authenticate:async token=>['owner','viewer'].includes(token)?
      {uid:token,key:token,admin:token==='owner'}:null,grants:{list:async()=>[],has:async()=>false}});
    app.listen(0,'127.0.0.1');
    await once(app,'listening');
    const url='http://127.0.0.1:'+app.address().port;
    async function call(route,body,token='owner',status=200){
      const response=await fetch(url+route,body===undefined?{}:{method:'POST',headers:{
        'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(body)});
      assert.equal(response.status,status,route);
      return response.json();
    }
    try{return await fn(call);}
    finally{await new Promise(resolve=>app.close(resolve));}
  }
  const report=await visit(async call=>{
    const health=await call('/health');
    const seen=inspectPilot(health,process.env.K_REVISION);
    assert.equal(seen.profileMatches,true);
    assert.equal(seen.releaseAuthorized,false);
    assert.equal(inspectPilot(health,'tital-dev-00002-xyz').profileMatches,false);
    assert.equal(health.revision,process.env.K_REVISION);
    assert.equal(health.evidencePolicy,'document-v2');
    assert.deepEqual(health.profiles,['free']);
    await call('/api/status',{},null,401);
    await call('/api/research',{question},'viewer',403);
    for(const profile of ['deep','economy'])await call('/api/research',{profile,question},'owner',503);
    assert.deepEqual(trace,[]);
    const r=await call('/api/research',{question});
    assert.equal(r.reports.length,1);
    const [record]=r.reports;
    assert.equal(record.status,'AWAITING_HUMAN_REVIEW');
    assert.equal(record.costs.cycle.calls,0);
    assert.equal(record.costs.cycle.usd,0);
    const quotes=record.findings.flatMap(f=>f.citations.map(c=>c.excerpt));
    for(const text of [support,limit])assert.ok(quotes.some(q=>q.includes(text)));
    return record;
  });
  await visit(async call=>{
    const ref={runId:report.id};
    await call('/api/run',ref,'viewer',403);
    assert.deepEqual((await call('/api/status',{},'viewer')).history,[]);
    assert.deepEqual((await call('/api/status',{})).history.map(h=>h.id),[report.id]);
    const restored=await call('/api/run',ref);
    assert.equal(restored.status,report.status);
    assert.deepEqual(restored.findings.map(f=>f.citations),report.findings.map(f=>f.citations));
  });
  assert.deepEqual(trace,['search','search','fetch']);
});

test('public version number alone does not establish that the pilot is running',()=>{
  const revision='tital-dev-00001-abc';
  const health={service:'tital',version:4,freeEngine:'local-extractive',evidencePolicy:'document-v2',
    profiles:['free'],deviceEngine:null,revision};
  for(const diff of [{service:'other'},{version:3},{revision:undefined},{profiles:['free','deep']},
      {freeEngine:'flan-t5-small'},{deviceEngine:'gemini-nano'},{evidencePolicy:'document-v1'}]){
    assert.equal(inspectPilot({...health,...diff},revision).profileMatches,false);
  }
  for(const missing of [null,undefined,{},''])assert.equal(inspectPilot(missing,revision).profileMatches,false);
  assert.equal(inspectPilot(health).profileMatches,false);
});

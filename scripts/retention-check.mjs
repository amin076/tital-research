// Synthetic development comparison. New output directory for each invocation.
// The child has no annotation input. Only this process imports the answer key.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {challenges} from './retention-challenges.mjs';
import {panel} from './retention-panel.mjs';
import {scoreCase} from '../evaluation/metrics.mjs';
import {sha256,sourceIdentity} from '../evaluation/identity.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const stress=process.argv.includes('--contrast');
const cases=stress?challenges():panel();
const bytes=JSON.stringify(cases.map(({id,question,sources})=>({id,question,sources})));
const read=p=>JSON.parse(readFileSync(p));
const pack=v=>JSON.stringify(v);
const digest=v=>sha256(pack(v));
const runner=join(root,'scripts/retention-runner.mjs');
const policies=['context-v1','coverage-v1','balanced-v1'];
export function assess(c,r,policy){
  assert.equal(r.id,c.id);
  assert.equal(r.policy,policy);
  assert.equal(r.model,'local-extractive');
  assert.equal(r.networkAttempts+r.modelAttempts+r.modelCalls+r.modelCost,0);
  assert.ok(c.sources.length<=3);
  assert.ok(r.trace.length&&r.trace.every(([k])=>['search','fetch'].includes(k)));
  assert.equal(r.trace.filter(([k])=>k==='fetch').length,c.sources.length);
  const score=scoreCase(c,r);
  assert.ok(score.passageBudgetOK&&score.excerptBudgetOK&&r.selections.length===c.sources.length,c.id);
  assert.equal(new Set(r.selections.map(s=>s.sourceId)).size,c.sources.length);
  const cites=r.findings.flatMap(f=>f.citations);
  const source=id=>c.sources.find(s=>s.id===id).content;
  for(const selection of r.selections){
    assert.ok(selection.selectedText.split('\n[passage boundary]\n').every(t=>source(selection.sourceId).includes(t)));
    assert.ok(selection.excerpts.every(t=>r.evidence.some(e=>e.sourceId===selection.sourceId&&e.excerpt===t)));
  }
  for(const e of [...r.evidence,...cites]){
    assert.ok(source(e.sourceId).includes(e.excerpt)&&e.excerpt.length<=480&&!e.excerpt.includes('[passage boundary]'));
    assert.ok(r.selections.some(s=>s.sourceId===e.sourceId&&s.excerpts.includes(e.excerpt)&&s.selectedText.includes(e.excerpt)));
  }
  for(const cite of cites){
    assert.equal(cite.sha256,sha256(source(cite.sourceId)));
    assert.ok(r.evidence.some(e=>e.sourceId===cite.sourceId&&e.excerpt===cite.excerpt));
  }
  assert.ok(r.findings.every(f=>f.verdict==='INSUFFICIENT'&&f.humanStatus==='PENDING'&&f.confidence==='LOW'));
  assert.ok(r.evidence.every(e=>e.strength==='LOW'));
  assert.equal(r.evidence.length,r.selections.flatMap(s=>s.excerpts).length);
  const hit=e=>score.spans.some(s=>e.sourceId===s.sourceId&&e.excerpt.includes(s.text));
  const A=score.spans[0],B=score.spans[1];
  const missing=s=>s.finding?null:!score.completed?'execution':!s.passage?'passage':!s.evidence?'excerpt':'citation';
  return {complete:score.completed&&A.finding&&B.finding,support:A.finding,qualification:B.finding,
    long:score.longDocument,split:c.split,opposition:c.family.endsWith('opposition'),family:c.family,
    missed:[missing(A),missing(B)],completed:score.completed,structural:score.structuralAuditPassed,
    modelCalls:r.modelCalls,modelAttempts:r.modelAttempts,networkAttempts:r.networkAttempts,providerUSD:r.modelCost,
    evidence:r.evidence.length,cited:cites.length,relevant:cites.filter(hit).length,
    negativeSource:cites.filter(e=>e.sourceId===c.gold.negative).length,
    boilerplate:cites.filter(e=>e.excerpt.includes(c.gold.boiler)).length,
    trace:digest(r.trace),selection:digest(r.selections.map(s=>s.selectedText)),
    digest:digest([r.status,r.selections,r.evidence,r.findings])};
}

function summarize(rows){
  const sum=k=>rows.reduce((n,r)=>n+Number(r[k]),0);
  const totals=Object.fromEntries(['completed','structural','complete','support','qualification','cited','relevant',
    'negativeSource','boilerplate','evidence','modelCalls','networkAttempts','modelAttempts','providerUSD'].map(k=>[k,sum(k)]));
  return {n:rows.length,...totals,precision:totals.cited?totals.relevant/totals.cited:null,
    negativeDocumentsQuoted:rows.filter(r=>r.negativeSource).length,
    misses:Object.fromEntries(['execution','passage','excerpt','citation'].map(k=>[k,rows.flatMap(r=>r.missed).filter(x=>x===k).length]))};
}
export function compare(out,arms=policies){
  assert.equal(readFileSync(join(out,'input.json'),'utf8'),bytes);
  const report={scope:'Synthetic development only. Related layouts per question. A relevant citation contains an entire required observation in its own source. Precision does not measure semantic truth. Every case has one explicitly irrelevant source.',
    inputSHA256:sha256(bytes),annotationsSHA256:digest(cases.map(c=>c.gold)),node:process.version,
    topics:new Set(cases.map(c=>c.clusterId)).size, panelSHA256:sha256(readFileSync(join(root,stress?'scripts/retention-challenges.mjs':'scripts/retention-panel.mjs'))),runnerSHA256:sha256(readFileSync(runner)),
    scorerSHA256:sha256(readFileSync(fileURLToPath(import.meta.url))),arms:{},comparison:{}};
  let reference;
  for(const arm of arms){
    const rows=cases.map(c=>assess(c,read(join(out,arm,c.id+'.json')),arm));
    const groups={long:r=>r.long,short:r=>!r.long,split:r=>r.split,sameSource:r=>!r.split,
      opposing:r=>r.opposition,persian:r=>r.family.startsWith('fa_')};
    report.arms[arm]={all:summarize(rows),groups:Object.fromEntries(Object.entries(groups).map(([name,pred])=>[name,summarize(rows.filter(pred))])),
      families:Object.fromEntries([...new Set(rows.map(r=>r.family))].map(f=>[f,summarize(rows.filter(r=>r.family===f))])),
      casesSHA256:digest(rows),failed:rows.flatMap((r,i)=>r.complete?[]:[[cases[i].id,...r.missed]]),
      negatives:rows.flatMap((r,i)=>r.negativeSource?[cases[i].id]:[])};
    if(!reference)reference=rows;
    const delta={};
    for(const k of ['support','qualification','complete'])for(const sign of ['gained','lost']){
      delta[k+'_'+sign]=rows.flatMap((r,i)=>r[k]!==reference[i][k]&&r[k]===(sign==='gained')?[cases[i].id]:[]);
    }
    delta.changedPassage=rows.filter((r,i)=>r.selection!==reference[i].selection).length;
    assert.ok(rows.every((r,i)=>r.trace===reference[i].trace));
    report.comparison[arm]=delta;
  }
  return report;
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const out=resolve(process.argv[2]);
  const before=(await sourceIdentity(root)).repositorySourceSHA256;
  mkdirSync(out);
  const input=join(out,'input.json');
  writeFileSync(input,bytes,{flag:'wx',mode:0o600});
  for(const policy of policies){
    const task=spawnSync(process.execPath,[runner,input,join(out,policy),policy],{env:{PATH:process.env.PATH},stdio:'inherit'});
    assert.equal(task.status,0,policy);
  }
  const report=compare(out);
  assert.equal((await sourceIdentity(root)).repositorySourceSHA256,before);
  writeFileSync(join(out,'report.json'),JSON.stringify({...report,sourceSHA256:before},null,2)+'\n',{flag:'wx'});
  for(const [policy,s] of Object.entries(report.arms))console.log(policy,s.all);
  const arm=report.arms['balanced-v1'], delta=report.comparison['balanced-v1'];
  // Development invariants only. The full report survives a failure.
  assert.equal(arm.all.completed,arm.all.n);
  assert.equal(arm.all.structural,arm.all.n);
  assert.equal(delta.changedPassage,0);
  assert.deepEqual(delta.support_lost,[]);
  assert.deepEqual(delta.qualification_lost,[]);
  assert.equal(arm.all.negativeSource,0);
  assert.equal(arm.all.boilerplate,0);
  assert.equal(arm.all.complete,arm.all.n);
}

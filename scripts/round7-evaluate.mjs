// Run once on a fresh output path after the independent author's data and
// the evaluation protocol have been committed by digest.
import assert from 'node:assert/strict';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {sourceIdentity,evaluatorIdentity,sha256} from '../evaluation/identity.mjs';
import {blindDataset,validateDataset} from '../evaluation/schema.mjs';
import {scoreCase,summarize} from '../evaluation/metrics.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const evaluator=join(root,'evaluation');
const ledger=join(evaluator,'scientific-results','round7');
const [baseline,author,out]=process.argv.slice(2).map(p=>resolve(p));
const {preflight}=await import('./round7-preflight.mjs');
const preparation=await preflight(baseline);
assert.ok(preparation.frozen&&preparation.committedAuthor&&!preparation.attempted,'Missing independent freeze or already attempted');
const read=p=>JSON.parse(readFileSync(p));
const put=(p,value)=>writeFileSync(p,JSON.stringify(value,null,2)+'\n',{flag:'wx',mode:0o600});
const file=p=>sha256(readFileSync(p));
const freezePath=join(ledger,'freeze.json'),freeze=read(freezePath);
const protocol=join(ledger,'round7-pre-registration.json'),functional=join(ledger,'functional.json');
const holdout=join(author,'holdout.json'),behavior=join(author,'engine-behavior-holdout.json'),numeric=join(author,'response-holdout.json');
const commitment=join(ledger,'commitment.json');
const identities=[await sourceIdentity(baseline),await sourceIdentity(root)];
const bundle=await evaluatorIdentity(evaluator);
async function verify(){
  assert.equal(freeze.round,7);
  assert.equal(freeze.candidateCommit,preparation.candidate);
  assert.equal(freeze.baseCommit,read(protocol).baseCommit);
  assert.equal(freeze.behaviorAssigned,18);
  assert.equal(freeze.behaviorExecutions,36);
  const plan=read(protocol),authorReceipt=read(commitment);
  assert.equal(plan.round,7);
  assert.deepEqual(plan.additionalScriptHashes,freeze.additionalScriptHashes);
  assert.equal(file(commitment),freeze.authorCommitmentSHA256);
  assert.equal(authorReceipt.round,7);
  assert.equal(authorReceipt.separateAuthor,true);
  assert.equal(authorReceipt.freshContext,true);
  assert.equal(authorReceipt.retrieval.sha256,freeze.retrievalDatasetSHA256);
  assert.equal(authorReceipt.behavior.sha256,freeze.behaviorDatasetSHA256);
  assert.equal(authorReceipt.numeric.sha256,freeze.responseDatasetSHA256);
  assert.equal(file(protocol),freeze.protocolSHA256);
  assert.equal(file(functional),freeze.functionalReceiptSHA256);
  assert.equal((await sourceIdentity(baseline)).repositorySourceSHA256,freeze.baselineSourceSHA256);
  assert.equal((await sourceIdentity(root)).repositorySourceSHA256,freeze.candidateSourceSHA256);
  assert.equal((await evaluatorIdentity(evaluator)).evaluatorBundleSHA256,freeze.evaluatorBundleSHA256);
  assert.equal(file(join(evaluator,'behavior.mjs')),freeze.behaviorRunnerSHA256);
  for(const [script,hash] of Object.entries(freeze.additionalScriptHashes))assert.equal(file(join(root,'scripts',script)),hash);
  for(const [path,hash] of [[holdout,freeze.retrievalDatasetSHA256],[behavior,freeze.behaviorDatasetSHA256],
      [numeric,freeze.responseDatasetSHA256]])assert.equal(file(path),hash);
}
await verify();
const dataset=validateDataset(read(holdout));
const plan=read(protocol),spec=plan.separatePredictionStudy;
assert.equal(dataset.split,'holdout');
assert.equal(dataset.cases.length,plan.newHoldout.questions);
const cases=read(numeric).cases;
assert.equal(cases.length,48);
assert.equal(new Set(cases.map(c=>c.id)).size,48);
const families=Object.groupBy(cases,c=>c.family);
assert.equal(Object.keys(families).length,12);
assert.ok(Object.values(families).every(rows=>rows.length===4));
for(const c of cases){
  assert.deepEqual(c.inputs,[.5,1,1.5,2.5,...spec.unseenInputs]);
  assert.ok(c.values.length===7&&c.values[1]===1&&c.values.every(y=>Number.isFinite(y)&&y>0&&y<1000));
}
const scenarios=read(behavior).scenarios;
assert.equal(scenarios.length,freeze.behaviorAssigned);
assert.ok(scenarios.every(s=>/^[a-zA-Z0-9_-]+$/.test(s.id)));
assert.equal(new Set(scenarios.map(s=>s.id)).size,scenarios.length);
assert.equal(new Set(scenarios.map(s=>s.clusterId)).size,plan.behaviorDimensions.clusters);
assert.deepEqual([...new Set(dataset.cases.map(c=>c.family))].sort(),
  ['causal_alternatives','memory_revision','opposing_evidence','scope','shared_provenance','wrong_problem_execution']);
assert.ok(dataset.cases.every(c=>c.gold.requiredSpans.some(s=>s.kind==='support')&&
  c.gold.requiredSpans.some(s=>s.kind!=='support')));
assert.ok(dataset.cases.filter(c=>c.sources.some(s=>s.content.length>18000)).length>=plan.newHoldout.longDocumentMinimum);
// Create before launching either arm. Preserve the marker after failure.
put(join(ledger,'attempt.json'),{freezeSHA256:file(freezePath),startedAt:new Date().toISOString()});
mkdirSync(out);
const exits={};
function launch(label,cmd,args,allowNegative=false){
  const r=spawnSync(cmd,args,{cwd:root,env:{PATH:process.env.PATH,PYTHONDONTWRITEBYTECODE:'1'},
    maxBuffer:16000000,encoding:'utf8'});
  writeFileSync(join(out,label+'.log'),r.stdout+'\n'+r.stderr,{flag:'wx',mode:0o600});
  exits[label]=r.status;
  console.log(label,r.status);
  if(r.status!==0&&!(allowNegative&&r.status===1))throw Error('Execution failed: '+label);
}
const fitting=join(out,'fit.json'),forecasts=join(out,'forecasts.json');
put(fitting,cases.map(c=>spec.fitInputs.map(x=>c.values[c.inputs.indexOf(x)])));
launch('forecast',process.execPath,['scripts/round7-forecast.mjs',fitting,forecasts]);
const predictionLock={fitSHA256:file(fitting),predictionsSHA256:file(forecasts),lockedAt:new Date().toISOString()};
put(join(out,'prediction-lock.json'),predictionLock);
const numericResult=join(out,'response-results.json');
launch('prediction-score','python3',['scripts/round5-score.py',numeric,fitting,forecasts,numericResult]);
assert.equal(read(numericResult).frozenPredictionsSHA256,predictionLock.predictionsSHA256);
const input=join(out,'blind.json');
put(input,blindDataset(dataset));
const arms=[];
for(const [index,repo] of [baseline,root].entries()){
  const label=index?'candidate':'baseline';
  const arm=join(out,label);
  const receipt={datasetSHA256:file(holdout),split:dataset.split,assigned:dataset.cases.length,
    ...identities[index],...bundle,node:process.version,runtimeUTC:new Date().toISOString(),
    fixtureInputSHA256:file(input),model:'local-extractive',policy:index?'document-v2':'original'};
  mkdirSync(arm);
  put(join(arm,'run-receipt.json'),receipt);
  launch(label,process.execPath,['scripts/round7-worker.mjs','--repo',repo,'--input',input,'--out',arm,
    ...(index?['--document-v2']:[])]);
  const worker=read(join(arm,'worker-receipt.json'));
  assert.equal(worker.networkAttempts+worker.modelCallAttempts,0);
  assert.equal(worker.receipts.length,dataset.cases.length);
  assert.equal(file(input),receipt.fixtureInputSHA256);
  const rows=dataset.cases.map(c=>scoreCase(c,read(join(arm,'raw',c.id+'.json'))));
  const scores=join(arm,'scores.json');
  put(scores,{receipt,summary:summarize(rows),rows});
  arms.push(scores);
}
const store=join(out,'behavior');
launch('behavior',process.execPath,['evaluation/behavior.mjs','--repo',root,'--dataset',behavior,'--out',store],true);
const result=join(out,'decision.json');
launch('decision',process.execPath,['evaluation/scientific-compare.mjs','--before',arms[0],'--after',arms[1],
  '--behavior',join(store,'summary.json'),'--protocol',protocol,'--functional',functional,
  '--freeze',freezePath,'--out',result],true);
const main=read(result);
assert.equal(exits.decision,main.passed?0:1);
await verify();
put(join(out,'status.json'),{exits,decisionSHA256:file(result),responseResultsSHA256:file(numericResult),
  passed:main.passed,numericPassed:read(numericResult).passed});

const audited=spawnSync('python3',['scripts/round7-audit.py',out],{encoding:'utf8',maxBuffer:16000000});
writeFileSync(join(out,'audit.stderr'),audited.stderr,{flag:'wx'});
assert.equal(audited.status,0);
const audit=JSON.parse(audited.stdout);
put(join(out,'audit.json'),audit);
assert.equal(main.gates.length,77);
assert.equal(audit.numericPassed,read(numericResult).passed);
assert.equal(audit.decisionPassed,main.passed);
if(!audit.decisionPassed||!audit.numericPassed)process.exitCode=1;

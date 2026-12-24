// Inspect registration without opening any withheld file. No worker launch.
import {readFileSync,existsSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {sourceIdentity,evaluatorIdentity,sha256} from '../evaluation/identity.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const ledger=join(root,'evaluation/scientific-results/round7');
const json=name=>JSON.parse(readFileSync(join(ledger,name)));
export async function preflight(baseline){
  const previous=json('../round6/round6-pre-registration.json');
  const plan=json('round7-pre-registration.json'),functional=json('functional.json');
  assert.equal(plan.round,7);
  assert.equal(plan.candidateProfile,'free local document-v2');
  assert.equal(plan.separatePredictionStudy.fitTolerance,1e-8);
  assert.match(plan.candidateCommit,/^[0-9a-f]{40}$/);
  assert.equal(plan.releaseBoundary,previous.releaseBoundary);
  assert.equal(functional.imageVerified,true);
  assert.ok(functional.pythonPassed>0);
  for(const key of ['workflow','job','imageWorkflow','imageJob'])assert.ok(Number.isSafeInteger(functional[key])&&functional[key]>0);
  for(const path of ['deploy/v2/Dockerfile','.dockerignore','package.json','package-lock.json','scripts/release.sh','scripts/research-ops.mjs','scripts/candidate-check.mjs'])
    assert.equal(sha256(readFileSync(join(root,path))),plan.packaging[path],path);
  for(const key of ['baseCommit','baselineSourceSHA256','thresholds','budgets','newHoldout','behaviorDimensions',
    'behaviorAcceptance','evaluatorBundleSHA256'])assert.deepEqual(plan[key],previous[key],key);
  for(const key of ['fitInputs','knownReference','unseenInputs','absoluteTolerance','additionalGate','comparator'])
    assert.deepEqual(plan.separatePredictionStudy[key],previous.separatePredictionStudy[key],key);
  assert.equal((await sourceIdentity(root)).repositorySourceSHA256,plan.candidateSourceSHA256);
  if(baseline)assert.equal((await sourceIdentity(resolve(baseline))).repositorySourceSHA256,plan.baselineSourceSHA256);
  assert.equal((await evaluatorIdentity(join(root,'evaluation'))).evaluatorBundleSHA256,plan.evaluatorBundleSHA256);
  assert.deepEqual(Object.keys(plan.additionalScriptHashes).sort(),['round7-evaluate.mjs','round7-worker.mjs','round7-forecast.mjs',
    'round5-score.py','prediction_bounds.py','round7-audit.py','round7-preflight.mjs'].sort());
  for(const [name,signature] of Object.entries(plan.additionalScriptHashes))
    assert.equal(sha256(readFileSync(join(root,'scripts',name))),signature,name);
  assert.equal(functional.commit,plan.candidateCommit);
  assert.equal(functional.sourceSHA256,plan.candidateSourceSHA256);
  assert.ok(functional.total>0&&functional.total===functional.passed&&functional.failed===0&&functional.skipped===0&&functional.exitCode===0);
  const exists=name=>existsSync(join(ledger,name));
  return {round:7,candidate:plan.candidateCommit,registered:true,baselineChecked:!!baseline,sourceSHA256:plan.candidateSourceSHA256,
    committedAuthor:exists('commitment.json'),frozen:exists('freeze.json'),attempted:exists('attempt.json'),
    scientificStatus:'UNVERIFIED',releaseAuthorized:false};
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)console.log(JSON.stringify(await preflight(process.argv[2])));

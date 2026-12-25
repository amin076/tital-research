// Inspect registration without opening any withheld file. No worker launch.
import {readFileSync,existsSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {sourceIdentity,evaluatorIdentity,sha256} from '../evaluation/identity.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const ledger=join(root,'evaluation/scientific-results/round6');
const json=name=>JSON.parse(readFileSync(join(ledger,name)));
export async function preflight(baseline){
  const previous=json('../round5/round5-pre-registration.json');
  const plan=json('round6-pre-registration.json'),functional=json('functional.json');
  assert.equal(plan.round,6);
  for(const key of ['baseCommit','baselineSourceSHA256','thresholds','budgets','newHoldout','behaviorDimensions',
    'behaviorAcceptance','evaluatorBundleSHA256'])assert.deepEqual(plan[key],previous[key],key);
  for(const key of ['fitInputs','knownReference','unseenInputs','absoluteTolerance','additionalGate','comparator'])
    assert.deepEqual(plan.separatePredictionStudy[key],previous.separatePredictionStudy[key],key);
  assert.equal((await sourceIdentity(root)).repositorySourceSHA256,plan.candidateSourceSHA256);
  if(baseline)assert.equal((await sourceIdentity(resolve(baseline))).repositorySourceSHA256,plan.baselineSourceSHA256);
  assert.equal((await evaluatorIdentity(join(root,'evaluation'))).evaluatorBundleSHA256,plan.evaluatorBundleSHA256);
  assert.deepEqual(Object.keys(plan.additionalScriptHashes).sort(),['round6-evaluate.mjs','round6-worker.mjs','round6-forecast.mjs',
    'round5-score.py','prediction_bounds.py','round6-audit.py','round6-preflight.mjs'].sort());
  for(const [name,signature] of Object.entries(plan.additionalScriptHashes))
    assert.equal(sha256(readFileSync(join(root,'scripts',name))),signature,name);
  assert.equal(functional.commit,plan.candidateCommit);
  assert.equal(functional.sourceSHA256,plan.candidateSourceSHA256);
  assert.ok(functional.total>0&&functional.total===functional.passed&&functional.failed===0&&functional.skipped===0&&functional.exitCode===0);
  const exists=name=>existsSync(join(ledger,name));
  return {candidate:plan.candidateCommit,registered:true,baselineChecked:!!baseline,sourceSHA256:plan.candidateSourceSHA256,
    committedAuthor:exists('commitment.json'),frozen:exists('freeze.json'),attempted:exists('attempt.json'),
    scientificStatus:'UNVERIFIED',releaseAuthorized:false};
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)console.log(JSON.stringify(await preflight(process.argv[2])));

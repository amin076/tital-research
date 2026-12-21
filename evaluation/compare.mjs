import {readFile, writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {pairedComparison} from './metrics.mjs';
import {requireSHA256} from './identity.mjs';
const args = process.argv.slice(2);
const arg = key => {const i = args.indexOf(key); if (i < 0 || !args[i + 1]) throw Error('Missing ' + key); return args[i + 1];};
const before = JSON.parse(await readFile(arg('--before'), 'utf8'));
const after = JSON.parse(await readFile(arg('--after'), 'utf8'));
for (const [label, result] of [['before',before],['after',after]]) {
  for (const field of ['datasetSHA256','repositorySourceSHA256','evaluatorBundleSHA256']) requireSHA256(result.receipt?.[field], label + '.' + field);
}
assert.equal(before.receipt.datasetSHA256, after.receipt.datasetSHA256, 'Paired data must be byte-identical');
assert.ok(before.receipt.evaluatorBundleSHA256, 'Missing evaluator identity');
assert.equal(before.receipt.evaluatorBundleSHA256, after.receipt.evaluatorBundleSHA256, 'Both arms must use the same evaluator bundle');
assert.deepEqual(before.rows.map(r => r.id), after.rows.map(r => r.id));
const metrics = ['qualificationRecall','supportRecall','allRequiredEvidenceRecall','allRequiredPassageRecall','citationQualificationRecall'];
const result = {scope: after.summary.scope, split: after.receipt.split,
  baselineSourceSHA256: before.receipt.repositorySourceSHA256, candidateSourceSHA256: after.receipt.repositorySourceSHA256,
  evaluatorBundleSHA256:after.receipt.evaluatorBundleSHA256,
  datasetSHA256: after.receipt.datasetSHA256, before: before.summary, after: after.summary,
  paired: Object.fromEntries(metrics.map(m => [m, pairedComparison(before.rows, after.rows, m)]))};
await writeFile(arg('--out'), JSON.stringify(result, null, 2) + '\n');
process.stdout.write(JSON.stringify({split: result.split, paired: Object.fromEntries(metrics.map(m => {
  const {pairs, ...stats} = result.paired[m]; return [m, stats];
}))}, null, 2) + '\n');

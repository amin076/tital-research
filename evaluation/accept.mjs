// A passing offline retention gate is not an approval to deploy or certify truth.
import {readFile, writeFile} from 'node:fs/promises';
import {requireSHA256} from './identity.mjs';
const args = process.argv.slice(2);
const arg = name => {const i = args.indexOf(name); if (i < 0 || !args[i+1]) throw Error('Missing ' + name); return args[i+1];};
const comparison = JSON.parse(await readFile(arg('--comparison'), 'utf8'));
const preregistration = JSON.parse(await readFile(arg('--plan'), 'utf8'));
const functional = JSON.parse(await readFile(arg('--functional'), 'utf8'));
for (const field of ['baselineSourceSHA256','candidateSourceSHA256','datasetSHA256','evaluatorBundleSHA256']) requireSHA256(comparison[field], 'comparison.' + field);
for (const field of ['repositorySourceSHA256','evaluatorBundleSHA256']) requireSHA256(functional[field], 'functional.' + field);
const limits = preregistration.advancementAndHeldoutThresholds;
const {before, after, paired} = comparison;
const check = (name, passed, observed, required) => ({name, passed, observed, required});
const checks = [
  check('qualification_recall_gain', paired.qualificationRecall.delta !== null && paired.qualificationRecall.delta >= limits.minimumQualificationRecallGain,
    paired.qualificationRecall.delta, '>=' + limits.minimumQualificationRecallGain),
  check('support_recall_noninferiority', paired.supportRecall.delta !== null && paired.supportRecall.delta >= -limits.maximumSupportRecallLoss,
    paired.supportRecall.delta, '>=' + -limits.maximumSupportRecallLoss),
  check('produced_quote_anchoring', after.sourceAnchorPrecision === limits.minimumSourceAnchorPrecision,
    after.sourceAnchorPrecision, limits.minimumSourceAnchorPrecision),
  check('final_citation_anchoring', after.anchoredCitationCount === after.citationCount,
    after.anchoredCitationCount, after.citationCount),
  check('local_verbatim_findings', after.claimsWithVerbatimSourceCount === after.claimCount,
    after.claimsWithVerbatimSourceCount, after.claimCount),
  check('budget_violations', after.budgetViolations <= limits.maximumBudgetViolations, after.budgetViolations, limits.maximumBudgetViolations),
  check('model_calls', after.modelCalls <= limits.maximumPaidModelCalls, after.modelCalls, limits.maximumPaidModelCalls),
  check('denied_model_call_attempts', after.modelCallAttempts === 0, after.modelCallAttempts, 0),
  check('network_attempts', after.networkAttempts <= limits.maximumNetworkAttempts, after.networkAttempts, limits.maximumNetworkAttempts),
  check('provider_charges', after.providerChargesUSD === 0, after.providerChargesUSD, 0),
  check('completed_structural_audits', after.completedStructuralAuditsPassed === after.completed,
    after.completedStructuralAuditsPassed, after.completed),
  check('unexpected_local_verdicts', after.unexpectedVerdictCount <= limits.maximumUnexpectedVerifiedFindingsInLocalMode,
    after.unexpectedVerdictCount, limits.maximumUnexpectedVerifiedFindingsInLocalMode),
  check('incomplete_questions_not_increased', after.failedOrIncomplete <= before.failedOrIncomplete, after.failedOrIncomplete, '<=' + before.failedOrIncomplete),
  check('functional_suite_exit', functional.exitCode === 0, functional.exitCode, 0),
  check('tested_source_identity', functional.repositorySourceSHA256 === comparison.candidateSourceSHA256,
    functional.repositorySourceSHA256, comparison.candidateSourceSHA256),
  check('tested_evaluator_identity', functional.evaluatorBundleSHA256 === comparison.evaluatorBundleSHA256,
    functional.evaluatorBundleSHA256, comparison.evaluatorBundleSHA256)
];
const result = {scope:'Offline bounded retrieval/extraction acceptance only; no deployment or scientific verification.',
  split:comparison.split, accepted:checks.every(c => c.passed), checks,
  candidateSourceSHA256:comparison.candidateSourceSHA256, datasetSHA256:comparison.datasetSHA256,
  evaluatorBundleSHA256:comparison.evaluatorBundleSHA256,
  functionalReceipt:functional, runtimeUTC:new Date().toISOString()};
await writeFile(arg('--out'), JSON.stringify(result,null,2) + '\n');
process.stdout.write(JSON.stringify({split:result.split,accepted:result.accepted,checks},null,2) + '\n');

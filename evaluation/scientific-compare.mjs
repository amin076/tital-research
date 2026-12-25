// Registered offline acceptance only. A pass does not certify scientific truth.
import {readFile, writeFile} from 'node:fs/promises';
import {dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {isDeepStrictEqual} from 'node:util';
import {pairedComparison, summarize} from './metrics.mjs';
import {evaluatorIdentity, requireSHA256, sha256} from './identity.mjs';

const SCOPE = 'Offline acceptance for the registered free/local source-retention fixture and separately supplied structural behavior and functional tests. Scientific truth, generalization to real research, model reasoning, and deployment readiness are not certified.';
const FAMILIES = ['scope', 'shared_provenance', 'opposing_evidence', 'causal_alternatives', 'memory_revision', 'wrong_problem_execution'];
const METRICS = ['qualificationRecall', 'supportRecall', 'allRequiredEvidenceRecall', 'allRequiredPassageRecall', 'citationQualificationRecall'];
const RATE_LIMITS = ['qualificationRecallMinimum', 'qualificationGainMinimum', 'longDocumentQualificationMinimum', 'opposingEvidenceQualificationMinimum', 'familyQualificationLossMaximum', 'supportRecallMinimum', 'supportRecallLossMaximum', 'sourceAnchorPrecision'];
const COUNT_LIMITS = ['incompleteCasesMaximum', 'budgetViolationsMaximum', 'modelCallsMaximum', 'deniedModelCallsMaximum', 'networkAttemptsMaximum', 'unexpectedVerifiedLocalFindingsMaximum', 'functionalTestFailuresMaximum'];
const FREEZE_HASHES = ['baselineSourceSHA256', 'candidateSourceSHA256', 'evaluatorBundleSHA256', 'retrievalDatasetSHA256', 'behaviorDatasetSHA256', 'protocolSHA256', 'behaviorRunnerSHA256', 'functionalReceiptSHA256'];
const ROW_COUNTS = ['evidenceCount', 'uniqueClaimTextCount', 'anchoredEvidenceCount', 'citationCount', 'anchoredCitationCount', 'claimsWithVerbatimSourceCount', 'claimCount', 'unexpectedVerdictCount', 'modelCalls', 'modelCallAttempts', 'networkAttempts', 'syntheticSearchCalls', 'syntheticFetchCalls', 'selectedCharacters'];
const SPAN_KINDS = new Set(['support', 'limitation', 'provenance', 'revision', 'alternative', 'scope']);
const EVENT_TYPES = new Set(['OBSERVE_SOURCE', 'RECORD_CLAIM', 'RECORD_LESSON', 'REVIEW_NODE', 'SOURCE_NOTICE', 'REVIEW_LINEAGE', 'PLAN_NEXT', 'RESTART']);
const fail = message => {throw Error(message);};
const ensure = (condition, message) => {if (!condition) fail(message);};
const object = x => x !== null && typeof x === 'object' && !Array.isArray(x);
const text = x => typeof x === 'string' && x.length > 0;
const count = x => Number.isSafeInteger(x) && x >= 0;
const finite = x => typeof x === 'number' && Number.isFinite(x);
const rate = x => finite(x) && x >= 0 && x <= 1;
const recall = xs => xs.length ? xs.filter(Boolean).length / xs.length : null;
const same = isDeepStrictEqual;
// Only floating-point representation equality is tolerated, never a substantive
// relaxation of a threshold or a baseline-ceiling exception.
const roundoff = (a, b) => Number.EPSILON * 8 * Math.max(1, Math.abs(a), Math.abs(b));
const atLeast = (value, limit) => finite(value) && finite(limit) && (value >= limit || Math.abs(value - limit) <= roundoff(value, limit));

function manifest(files, expected, label) {
  requireSHA256(expected, label + ' digest');
  ensure(Array.isArray(files) && files.length > 0, label + ' file manifest is missing');
  const paths = new Set();
  for (const f of files) {
    ensure(object(f) && same(Object.keys(f).sort(), ['path', 'sha256']), label + ' manifest entry is malformed');
    ensure(text(f.path) && !paths.has(f.path), label + ' manifest contains a missing or duplicate path');
    paths.add(f.path); requireSHA256(f.sha256, label + ':' + f.path);
  }
  ensure(sha256(JSON.stringify(files)) === expected, label + ' digest does not match its file manifest');
}

function receipt(value, label) {
  ensure(object(value), label + ' receipt is missing');
  for (const k of ['datasetSHA256', 'repositorySourceSHA256', 'evaluatorBundleSHA256']) requireSHA256(value[k], label + '.' + k);
  ensure(count(value.assigned) && value.assigned > 0, label + ' assigned count is missing or zero');
  manifest(value.sources, value.repositorySourceSHA256, label + ' sources');
  manifest(value.evaluatorFiles, value.evaluatorBundleSHA256, label + ' evaluator');
}

function validateProtocol(p) {
  ensure(object(p) && p.schemaVersion === 1, 'Unsupported preregistration schema');
  ensure(object(p.thresholds), 'Missing registered thresholds');
  ensure(same(Object.keys(p.thresholds).sort(), [...RATE_LIMITS, ...COUNT_LIMITS].sort()), 'Missing or unhandled registered threshold');
  for (const k of RATE_LIMITS) ensure(rate(p.thresholds[k]), 'Invalid rate threshold: ' + k);
  for (const k of COUNT_LIMITS) ensure(count(p.thresholds[k]), 'Invalid count threshold: ' + k);
  ensure(object(p.newHoldout), 'Missing registered holdout dimensions');
  ensure(count(p.newHoldout.questions) && p.newHoldout.questions > 0, 'Invalid registered question count');
  ensure(p.newHoldout.families === FAMILIES.length, 'Unsupported registered family count');
  ensure(count(p.newHoldout.longDocumentMinimum) && p.newHoldout.longDocumentMinimum > 0 && p.newHoldout.longDocumentMinimum <= p.newHoldout.questions, 'Invalid long-document minimum');
  const expectedBudgets = {cyclesPerQuestion:1, maxSources:3, selectedCharacters:18000, excerptsPerSource:2, charactersPerExcerpt:480, modelCalls:0, networkAttempts:0};
  ensure(same(p.budgets, expectedBudgets), 'Registered budgets differ from the supported frozen evaluator contract');
  ensure(text(p.behaviorAcceptance), 'Missing registered behavioral acceptance rule');
}

function validateScores(data, label) {
  ensure(object(data), label + ' scores are missing'); receipt(data.receipt, label);
  ensure(data.receipt.split === 'holdout', label + ' is not a held-out run');
  ensure(Array.isArray(data.rows) && data.rows.length === data.receipt.assigned, label + ' does not contain every assigned row');
  const ids = new Set(), clusterFamilies = new Map();
  for (const r of data.rows) {
    ensure(object(r) && text(r.id) && !ids.has(r.id), label + ' has a missing/duplicate question ID'); ids.add(r.id);
    ensure(FAMILIES.includes(r.family) && text(r.clusterId), label + ' has invalid family/cluster metadata');
    ensure(!clusterFamilies.has(r.clusterId) || clusterFamilies.get(r.clusterId) === r.family, label + ' reuses a cluster across different families');
    clusterFamilies.set(r.clusterId, r.family);
    ensure(['adequate', 'inadequate'].includes(r.answerability), label + ' has invalid answerability metadata');
    ensure(text(r.status), label + ' has no run status');
    for (const k of ['longDocument', 'completed', 'substantiveExtract', 'completeRequiredEvidence', 'structuralAuditPassed', 'passageBudgetOK', 'excerptBudgetOK']) ensure(typeof r[k] === 'boolean', label + ' has invalid ' + k);
    ensure(r.semanticCorrectness === null, label + ' must not claim a measured semantic-correctness score');
    for (const k of ROW_COUNTS) ensure(count(r[k]), label + ' has invalid counter ' + k);
    ensure(finite(r.elapsedMs) && r.elapsedMs >= 0, label + ' has invalid elapsed time');
    ensure(finite(r.providerChargesUSD) && r.providerChargesUSD >= 0, label + ' has invalid provider charges');
    ensure(r.anchoredEvidenceCount <= r.evidenceCount && r.anchoredCitationCount <= r.citationCount && r.claimsWithVerbatimSourceCount <= r.claimCount && r.uniqueClaimTextCount <= r.claimCount && r.unexpectedVerdictCount <= r.claimCount, label + ' has impossible quotation/claim counts');
    ensure(r.substantiveExtract === (r.completed && r.evidenceCount > 0), label + ' has inconsistent substantive-extract status');
    ensure(!r.completed || r.status === 'AWAITING_HUMAN_REVIEW', label + ' completion status is inconsistent');
    ensure(Array.isArray(r.spans) && r.spans.length > 0, label + ' has no required-span records');
    for (const s of r.spans) {
      ensure(object(s) && text(s.sourceId) && text(s.text) && SPAN_KINDS.has(s.kind), label + ' has a malformed required span');
      ensure(s.text.replace(/\s+/gu, ' ').trim().length >= 10 && s.text.length <= 480, label + ' required span violates the scorer contract');
      for (const k of ['passage', 'evidence', 'finding']) ensure(typeof s[k] === 'boolean', label + ' has a nonboolean span result');
      ensure(r.completed || (!s.evidence && !s.finding), label + ' incomplete attempt was credited evidence/citation retention');
    }
    const q = r.spans.filter(s => s.kind !== 'support'), support = r.spans.filter(s => s.kind === 'support');
    const expected = {qualificationRecall:recall(q.map(s => s.evidence)), supportRecall:recall(support.map(s => s.evidence)),
      allRequiredEvidenceRecall:recall(r.spans.map(s => s.evidence)), allRequiredPassageRecall:recall(r.spans.map(s => s.passage)),
      citationQualificationRecall:recall(q.map(s => s.finding))};
    for (const k of METRICS) {
      ensure(r[k] === null || rate(r[k]), label + ' has a nonfinite/out-of-range metric ' + k);
      ensure(r[k] === expected[k], label + ' has an inconsistent span denominator or metric ' + k);
    }
    ensure(r.completeQualificationRetention === (q.length ? q.every(s => s.evidence) : null), label + ' has inconsistent qualification completeness');
    ensure(r.completeRequiredEvidence === r.spans.every(s => s.evidence), label + ' has inconsistent evidence completeness');
  }
  const summary = summarize(data.rows);
  ensure(same(data.summary, summary), label + ' reported summary differs from its complete per-question rows');
  return summary;
}

const descriptor = row => ({id:row.id, family:row.family, clusterId:row.clusterId, answerability:row.answerability, longDocument:row.longDocument,
  spans:row.spans.map(({sourceId, text, kind}) => ({sourceId, text, kind}))});

function validateBehavior(data) {
  ensure(object(data), 'Missing behavior results'); receipt(data.receipt, 'behavior');
  ensure(same([...data.receipt.storage].sort(), ['json', 'sqlite']), 'Behavior receipt must cover JSON and SQLite persistence');
  ensure(object(data.summary) && Array.isArray(data.results), 'Missing behavior summary or execution results');
  const keys = new Set(), byID = new Map();
  let required = 0, forbidden = 0, failedRequired = 0, failedForbidden = 0, eventFailures = 0, expectedErrors = 0, nonAtomicErrors = 0;
  for (const r of data.results) {
    ensure(object(r) && text(r.id) && text(r.family) && text(r.clusterId) && ['json', 'sqlite'].includes(r.storage), 'Malformed behavior execution identity');
    const key = JSON.stringify([r.id, r.storage]); ensure(!keys.has(key), 'Duplicate behavior execution'); keys.add(key);
    ensure(typeof r.passed === 'boolean' && Array.isArray(r.events) && r.events.length > 0 && Array.isArray(r.predicates) && r.predicates.length > 0, 'Empty or malformed behavior execution');
    const eventIDs = new Set(); let eventsPass = true, predicatesPass = true;
    for (const e of r.events) {
      ensure(text(e.id) && !eventIDs.has(e.id) && EVENT_TYPES.has(e.type), 'Malformed or duplicate behavior event'); eventIDs.add(e.id);
      ensure(typeof e.expectedError === 'boolean' && typeof e.passed === 'boolean', 'Behavior event omitted expected-error/pass state');
      ensure(e.error === null || (object(e.error) && text(e.error.name) && typeof e.error.message === 'string'), 'Malformed behavior error record');
      const hasError = e.error !== null;
      ensure(e.passed === (e.expectedError ? hasError : !hasError), 'Behavior event pass flag contradicts its error record');
      ensure(hasError ? typeof e.atomicOnError === 'boolean' : e.atomicOnError === null, 'Behavior event omitted atomicity information');
      if (e.expectedError) expectedErrors++;
      if (hasError && e.atomicOnError !== true) nonAtomicErrors++;
      if (!e.passed) eventFailures++;
      eventsPass &&= e.passed && (!hasError || e.atomicOnError === true);
    }
    ensure(r.predicates.some(p => p.kind === 'required'), 'Behavior execution has no required predicates');
    for (const p of r.predicates) {
      ensure(['required', 'forbidden'].includes(p.kind) && object(p.predicate) && text(p.predicate.kind), 'Malformed behavior predicate');
      ensure(p.actual === null || typeof p.actual === 'boolean', 'Behavior predicate has no boolean/null result');
      ensure(p.error === null || typeof p.error === 'string', 'Malformed predicate error');
      const passed = p.error === null && (p.kind === 'required' ? p.actual === true : p.actual === false);
      ensure(p.passed === passed, 'Behavior predicate pass flag contradicts its observed result');
      if (p.kind === 'required') {required++; if (!passed) failedRequired++;}
      else {forbidden++; if (!passed) failedForbidden++;}
      predicatesPass &&= passed;
    }
    ensure(r.passed === (eventsPass && predicatesPass), 'Behavior execution pass flag contradicts events/predicates');
    const description = {id:r.id, family:r.family, clusterId:r.clusterId,
      events:r.events.map(({id, type, expectedError}) => ({id, type, expectedError})),
      predicates:r.predicates.map(({kind, predicate}) => ({kind, predicate}))};
    if (byID.has(r.id)) ensure(same(byID.get(r.id), description), 'Persistence arms used different behavioral events or predicates');
    else byID.set(r.id, description);
  }
  ensure(byID.size === data.receipt.assigned && data.results.length === data.receipt.assigned * 2, 'Behavior results omit assigned scenarios or persistence arms');
  for (const id of byID.keys()) for (const storage of ['json', 'sqlite']) ensure(keys.has(JSON.stringify([id, storage])), 'Behavior persistence pair is incomplete');
  const computed = {assigned:data.receipt.assigned, executions:data.results.length,
    passed:data.results.filter(r => r.passed).length, failed:data.results.filter(r => !r.passed).length,
    predicates:required + forbidden,
    failedPredicates:data.results.flatMap(r => r.predicates.filter(p => !p.passed).map(p => ({id:r.id, storage:r.storage, ...p})))};
  for (const [k, value] of Object.entries(computed)) ensure(same(data.summary[k], value), 'Behavior summary is inconsistent: ' + k);
  ensure(count(data.summary.networkAttempts) && count(data.summary.modelCalls) && count(data.receipt.modelCalls), 'Behavior summary omitted execution guard counters');
  return {...computed, requiredPredicates:required, forbiddenPredicates:forbidden, failedRequired, failedForbidden, eventFailures,
    expectedErrors, nonAtomicErrors, networkAttempts:data.summary.networkAttempts, modelCalls:data.summary.modelCalls,
    storage:['json', 'sqlite'], perStorage:Object.fromEntries(['json', 'sqlite'].map(storage => {
      const rows = data.results.filter(r => r.storage === storage);
      return [storage, {assigned:rows.length, passed:rows.filter(r => r.passed).length, failed:rows.filter(r => !r.passed).length}];
    }))};
}

function validateFunctional(f) {
  ensure(object(f), 'Missing functional receipt');
  for (const k of ['passed', 'failed', 'skipped', 'total']) ensure(count(f[k]), 'Invalid functional count: ' + k);
  ensure(f.total > 0 && f.passed > 0 && f.total === f.passed + f.failed + f.skipped, 'Functional receipt has no passing tests or inconsistent totals');
  ensure(text(f.command), 'Functional command is missing');
  for (const k of ['sourceSHA256', 'stdoutSHA256', 'stderrSHA256']) requireSHA256(f[k], 'functional.' + k);
}

/** Pure receipt comparison; CLI supplies real file bytes and the live evaluator identity. */
export function scientificComparison({before, after, behavior, functional, protocol, freeze, protocolBytes, functionalBytes, liveEvaluator, inputHashes = {}}) {
  const gates = [];
  const check = (name, passed, observed, required) => {gates.push({name, passed:passed === true, observed:observed ?? null, required}); return passed === true;};
  const validated = (name, operation) => {
    try {const value = operation(); check(name, true, 'valid', 'valid'); return {ok:true, value};}
    catch (error) {check(name, false, error.message, 'valid'); return {ok:false, value:null};}
  };
  const p = validated('protocol_schema_and_supported_budgets', () => validateProtocol(protocol));
  const f = validated('freeze_identity_fields', () => {
    ensure(object(freeze), 'Missing freeze');
    for (const k of FREEZE_HASHES) requireSHA256(freeze[k], 'freeze.' + k);
    ensure(count(freeze.behaviorAssigned) && freeze.behaviorAssigned > 0, 'Missing or invalid frozen behavior assignment count');
    ensure(count(freeze.behaviorExecutions) && freeze.behaviorExecutions === freeze.behaviorAssigned * 2, 'Frozen behavior execution count must cover both persistence arms');
  });
  const b = validated('baseline_complete_scores', () => validateScores(before, 'before'));
  const a = validated('candidate_complete_scores', () => validateScores(after, 'after'));
  const h = validated('behavior_complete_results', () => validateBehavior(behavior));
  const t = validated('functional_receipt_schema', () => validateFunctional(functional));
  const live = validated('live_evaluator_manifest', () => {ensure(object(liveEvaluator), 'Missing live evaluator identity'); manifest(liveEvaluator.evaluatorFiles, liveEvaluator.evaluatorBundleSHA256, 'live evaluator');});
  const bytes = validated('protocol_and_functional_file_binding', () => {
    ensure(protocolBytes instanceof Uint8Array && functionalBytes instanceof Uint8Array, 'Exact protocol/functional file bytes are required');
    ensure(same(JSON.parse(Buffer.from(protocolBytes).toString('utf8')), protocol), 'Protocol object differs from supplied file bytes');
    ensure(same(JSON.parse(Buffer.from(functionalBytes).toString('utf8')), functional), 'Functional object differs from supplied file bytes');
    return {protocolSHA256:sha256(protocolBytes), functionalReceiptSHA256:sha256(functionalBytes)};
  });
  if (f.ok && bytes.ok) {
    check('frozen_protocol_file_hash', bytes.value.protocolSHA256 === freeze.protocolSHA256, bytes.value.protocolSHA256, freeze.protocolSHA256);
    check('frozen_functional_receipt_hash', bytes.value.functionalReceiptSHA256 === freeze.functionalReceiptSHA256, bytes.value.functionalReceiptSHA256, freeze.functionalReceiptSHA256);
  }
  if (f.ok && live.ok) {
    check('current_evaluator_is_frozen', liveEvaluator.evaluatorBundleSHA256 === freeze.evaluatorBundleSHA256, liveEvaluator.evaluatorBundleSHA256, freeze.evaluatorBundleSHA256);
    const runner = liveEvaluator.evaluatorFiles.find(x => x.path === 'behavior.mjs');
    check('current_behavior_runner_is_frozen', runner?.sha256 === freeze.behaviorRunnerSHA256, runner?.sha256, freeze.behaviorRunnerSHA256);
  }
  if (f.ok) for (const [label, result, valid, sourceHash, datasetHash] of [
    ['baseline', before, b.ok, freeze.baselineSourceSHA256, freeze.retrievalDatasetSHA256],
    ['candidate', after, a.ok, freeze.candidateSourceSHA256, freeze.retrievalDatasetSHA256],
    ['behavior', behavior, h.ok, freeze.candidateSourceSHA256, freeze.behaviorDatasetSHA256]
  ]) if (valid) {
    check(label + '_source_matches_freeze', result.receipt.repositorySourceSHA256 === sourceHash, result.receipt.repositorySourceSHA256, sourceHash);
    check(label + '_dataset_matches_freeze', result.receipt.datasetSHA256 === datasetHash, result.receipt.datasetSHA256, datasetHash);
    check(label + '_evaluator_matches_freeze', result.receipt.evaluatorBundleSHA256 === freeze.evaluatorBundleSHA256, result.receipt.evaluatorBundleSHA256, freeze.evaluatorBundleSHA256);
    if (label === 'behavior') {
      const runner = result.receipt.evaluatorFiles.find(x => x.path === 'behavior.mjs');
      check('recorded_behavior_runner_matches_freeze', runner?.sha256 === freeze.behaviorRunnerSHA256, runner?.sha256, freeze.behaviorRunnerSHA256);
    }
  }
  if (f.ok && t.ok) check('functional_source_matches_frozen_candidate', functional.sourceSHA256 === freeze.candidateSourceSHA256, functional.sourceSHA256, freeze.candidateSourceSHA256);
  if (f.ok && h.ok) {
    check('behavior_frozen_assigned_count', behavior.receipt.assigned === freeze.behaviorAssigned, behavior.receipt.assigned, freeze.behaviorAssigned);
    check('behavior_frozen_execution_count', behavior.results.length === freeze.behaviorExecutions, behavior.results.length, freeze.behaviorExecutions);
  }

  let paired = null, subgroups = null;
  if (b.ok && a.ok) {
    const identitiesMatch = check('paired_dataset_and_evaluator_identity', before.receipt.datasetSHA256 === after.receipt.datasetSHA256 && before.receipt.evaluatorBundleSHA256 === after.receipt.evaluatorBundleSHA256,
      {baselineDataset:before.receipt.datasetSHA256, candidateDataset:after.receipt.datasetSHA256, baselineEvaluator:before.receipt.evaluatorBundleSHA256, candidateEvaluator:after.receipt.evaluatorBundleSHA256}, 'identical dataset and evaluator');
    const rowsMatch = check('paired_exact_ids_and_denominators', same(before.rows.map(descriptor), after.rows.map(descriptor)),
      {baselineIDs:before.rows.map(r => r.id), candidateIDs:after.rows.map(r => r.id)}, 'same ordered unique IDs, family/cluster/long-document metadata and source-specific required spans');
    if (identitiesMatch && rowsMatch) {
      paired = Object.fromEntries(METRICS.map(k => [k, pairedComparison(before.rows, after.rows, k)]));
      subgroups = {longDocument:pairedComparison(before.rows.filter(r => r.longDocument), after.rows.filter(r => r.longDocument), 'qualificationRecall'),
        families:Object.fromEntries(FAMILIES.map(family => [family, pairedComparison(before.rows.filter(r => r.family === family), after.rows.filter(r => r.family === family), 'qualificationRecall')]))};
    }
  }
  if (p.ok) {
    const limits = protocol.thresholds;
    for (const [label, result, valid, summary] of [['baseline', before, b.ok, b.value], ['candidate', after, a.ok, a.value]]) if (valid) {
      check(label + '_registered_question_count', result.rows.length === protocol.newHoldout.questions, result.rows.length, protocol.newHoldout.questions);
      check(label + '_registered_family_set', same([...new Set(result.rows.map(r => r.family))].sort(), [...FAMILIES].sort()), Object.keys(summary.families).sort(), [...FAMILIES].sort());
      check(label + '_long_document_count', summary.longDocumentQuestions >= protocol.newHoldout.longDocumentMinimum, summary.longDocumentQuestions, '>=' + protocol.newHoldout.longDocumentMinimum);
      check(label + '_incomplete_cases', summary.failedOrIncomplete <= limits.incompleteCasesMaximum, summary.failedOrIncomplete, '<=' + limits.incompleteCasesMaximum);
      check(label + '_budget_violations', summary.budgetViolations <= limits.budgetViolationsMaximum, summary.budgetViolations, '<=' + limits.budgetViolationsMaximum);
      check(label + '_source_fetch_budget', result.rows.every(r => r.syntheticFetchCalls <= protocol.budgets.maxSources), Math.max(...result.rows.map(r => r.syntheticFetchCalls)), '<=' + protocol.budgets.maxSources);
      check(label + '_model_calls', summary.modelCalls <= limits.modelCallsMaximum, summary.modelCalls, '<=' + limits.modelCallsMaximum);
      check(label + '_denied_model_attempts', summary.modelCallAttempts <= limits.deniedModelCallsMaximum, summary.modelCallAttempts, '<=' + limits.deniedModelCallsMaximum);
      check(label + '_network_attempts', summary.networkAttempts <= limits.networkAttemptsMaximum, summary.networkAttempts, '<=' + limits.networkAttemptsMaximum);
      check(label + '_provider_charges', summary.providerChargesUSD === 0, summary.providerChargesUSD, 0);
      check(label + '_unexpected_non_insufficient_local_findings', summary.unexpectedVerdictCount <= limits.unexpectedVerifiedLocalFindingsMaximum, summary.unexpectedVerdictCount, '<=' + limits.unexpectedVerifiedLocalFindingsMaximum);
      check(label + '_source_quotation_anchoring', finite(summary.sourceAnchorPrecision) && summary.sourceAnchorPrecision >= limits.sourceAnchorPrecision &&
        (limits.sourceAnchorPrecision !== 1 || summary.anchoredEvidenceCount === summary.evidenceCount), summary.sourceAnchorPrecision, '>=' + limits.sourceAnchorPrecision);
      check(label + '_complete_final_citation_anchoring', summary.anchoredCitationCount === summary.citationCount, summary.anchoredCitationCount, summary.citationCount);
      check(label + '_whole_finding_anchoring', summary.claimsWithVerbatimSourceCount === summary.claimCount, summary.claimsWithVerbatimSourceCount, summary.claimCount);
      check(label + '_completed_structural_audits', summary.completedStructuralAuditsPassed === summary.completed, summary.completedStructuralAuditsPassed, summary.completed);
    }
    check('qualification_recall_minimum', atLeast(a.value?.qualificationRecall.mean, limits.qualificationRecallMinimum), a.value?.qualificationRecall.mean, '>=' + limits.qualificationRecallMinimum);
    check('qualification_recall_gain', atLeast(paired?.qualificationRecall.delta, limits.qualificationGainMinimum), paired?.qualificationRecall.delta, '>=' + limits.qualificationGainMinimum);
    check('long_document_qualification_minimum', atLeast(subgroups?.longDocument.after, limits.longDocumentQualificationMinimum), subgroups?.longDocument.after, '>=' + limits.longDocumentQualificationMinimum);
    check('opposing_evidence_qualification_minimum', atLeast(subgroups?.families.opposing_evidence.after, limits.opposingEvidenceQualificationMinimum), subgroups?.families.opposing_evidence.after, '>=' + limits.opposingEvidenceQualificationMinimum);
    for (const family of FAMILIES) check('family_qualification_noninferiority:' + family,
      atLeast(subgroups?.families[family].delta, -limits.familyQualificationLossMaximum), subgroups?.families[family].delta, '>=' + -limits.familyQualificationLossMaximum);
    check('support_recall_minimum', atLeast(a.value?.supportRecall.mean, limits.supportRecallMinimum), a.value?.supportRecall.mean, '>=' + limits.supportRecallMinimum);
    check('support_recall_noninferiority', atLeast(paired?.supportRecall.delta, -limits.supportRecallLossMaximum), paired?.supportRecall.delta, '>=' + -limits.supportRecallLossMaximum);
    if (t.ok) check('functional_test_failures', functional.failed === 0 && functional.failed <= limits.functionalTestFailuresMaximum, functional.failed, 0);
    if (h.ok) {
      check('behavior_all_assigned_executions_pass', h.value.failed === 0, h.value.failed, 0);
      check('behavior_all_required_predicates_pass', h.value.requiredPredicates > 0 && h.value.failedRequired === 0, {required:h.value.requiredPredicates, failed:h.value.failedRequired}, 'nonempty; zero failures');
      check('behavior_all_forbidden_predicates_pass', h.value.failedForbidden === 0, {forbidden:h.value.forbiddenPredicates, failed:h.value.failedForbidden}, 'zero failures');
      check('behavior_all_event_expectations_pass', h.value.eventFailures === 0, h.value.eventFailures, 0);
      check('behavior_errors_are_atomic', h.value.nonAtomicErrors === 0, h.value.nonAtomicErrors, 0);
      check('behavior_network_attempts', h.value.networkAttempts <= limits.networkAttemptsMaximum, h.value.networkAttempts, '<=' + limits.networkAttemptsMaximum);
      check('behavior_model_calls', h.value.modelCalls === 0 && behavior.receipt.modelCalls === 0, {summary:h.value.modelCalls, receipt:behavior.receipt.modelCalls}, 0);
    }
  }
  return {schemaVersion:1, scope:SCOPE, split:'holdout', passed:gates.every(g => g.passed), gates,
    identities:{freeze, inputHashes, liveEvaluatorBundleSHA256:liveEvaluator?.evaluatorBundleSHA256 ?? null},
    registeredThresholds:protocol?.thresholds ?? null, before:b.value, after:a.value, paired, subgroups,
    behavior:h.value, functional:t.ok ? functional : null,
    arithmetic:'Rate boundary comparisons allow only eight machine-epsilon units of floating-point representation error. No threshold is adapted to the observed baseline.',
    uncertainty:'Paired bootstrap intervals resample declared synthetic scenario clusters; they are descriptive and not a population-validity or scientific-truth certificate. Intervals are reported, not substituted for registered gates.',
    runtimeUTC:new Date().toISOString()};
}

async function main() {
  const args = process.argv.slice(2), names = ['before', 'after', 'behavior', 'functional', 'protocol', 'freeze', 'out'];
  const paths = {};
  for (let i = 0; i < args.length; i += 2) {
    const name = args[i]?.replace(/^--/u, '');
    ensure(names.includes(name) && args[i] === '--' + name && args[i + 1] && !paths[name], 'Unknown, missing or duplicate comparator argument');
    paths[name] = resolve(args[i + 1]);
  }
  for (const name of names) ensure(paths[name], 'Missing --' + name);
  ensure(!names.filter(n => n !== 'out').some(n => paths[n] === paths.out), 'Output cannot overwrite an input');
  let result;
  try {
    const inputs = await Promise.all(names.filter(n => n !== 'out').map(async name => {
      const bytes = await readFile(paths[name]); return [name, {bytes, value:JSON.parse(bytes)}];
    }));
    const files = Object.fromEntries(inputs);
    const liveEvaluator = await evaluatorIdentity(dirname(fileURLToPath(import.meta.url)));
    result = scientificComparison({...Object.fromEntries(inputs.map(([name, input]) => [name, input.value])),
      protocolBytes:files.protocol.bytes, functionalBytes:files.functional.bytes, liveEvaluator,
      inputHashes:Object.fromEntries(inputs.map(([name, input]) => [name, sha256(input.bytes)]))});
  } catch (error) {
    result = {schemaVersion:1, scope:SCOPE, split:'holdout', passed:false,
      gates:[{name:'input_loading_and_comparison', passed:false, observed:error.message, required:'complete valid inputs'}], runtimeUTC:new Date().toISOString()};
  }
  // Preserve prior acceptance attempts instead of silently replacing one.
  await writeFile(paths.out, JSON.stringify(result, null, 2) + '\n', {flag:'wx'});
  process.stdout.write(JSON.stringify({passed:result.passed, failedGates:result.gates.filter(g => !g.passed), output:paths.out}, null, 2) + '\n');
  if (!result.passed) process.exitCode = 1;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();

// Synthetic receipt tests only: no application, source packet or holdout runs.
import test from 'node:test';
import assert from 'node:assert/strict';
import {scientificComparison} from '../evaluation/scientific-compare.mjs';
import {summarize} from '../evaluation/metrics.mjs';
import {sha256} from '../evaluation/identity.mjs';

const families = ['scope', 'shared_provenance', 'opposing_evidence', 'causal_alternatives', 'memory_revision', 'wrong_problem_execution'];
const bytes = value => Buffer.from(JSON.stringify(value));
const fileManifest = names => names.map(path => ({path, sha256:sha256('synthetic fixture content: ' + path)}));
const ratio = xs => xs.length ? xs.filter(Boolean).length / xs.length : null;

function refreshRow(row) {
  const q = row.spans.filter(s => s.kind !== 'support'), support = row.spans.filter(s => s.kind === 'support');
  Object.assign(row, {qualificationRecall:ratio(q.map(s => s.evidence)), supportRecall:ratio(support.map(s => s.evidence)),
    allRequiredEvidenceRecall:ratio(row.spans.map(s => s.evidence)), allRequiredPassageRecall:ratio(row.spans.map(s => s.passage)),
    citationQualificationRecall:ratio(q.map(s => s.finding)), completeQualificationRetention:q.length ? q.every(s => s.evidence) : null,
    completeRequiredEvidence:row.spans.every(s => s.evidence)});
  return row;
}

function row(index, retained) {
  const id = 'synthetic-question-' + index;
  return refreshRow({id, family:families[Math.floor(index / 2)], clusterId:'synthetic-cluster-' + Math.floor(index / 2),
    answerability:'adequate', longDocument:index % 2 === 0, status:'AWAITING_HUMAN_REVIEW', completed:true,
    substantiveExtract:true, semanticCorrectness:null, evidenceCount:2, uniqueClaimTextCount:2, anchoredEvidenceCount:2,
    citationCount:2, anchoredCitationCount:2, claimsWithVerbatimSourceCount:2, claimCount:2, unexpectedVerdictCount:0,
    structuralAuditPassed:true, passageBudgetOK:true, excerptBudgetOK:true, modelCalls:0, modelCallAttempts:0,
    networkAttempts:0, providerChargesUSD:0, syntheticSearchCalls:2, syntheticFetchCalls:1, selectedCharacters:1000, elapsedMs:1,
    spans:[
      {sourceId:'synthetic-source-' + index, text:'The synthetic source reports a bounded observed result.', kind:'support', passage:true, evidence:true, finding:true},
      {sourceId:'synthetic-source-' + index, text:'The synthetic result applies to the stated collection only.', kind:'scope', passage:true, evidence:retained >= 1, finding:retained >= 1},
      {sourceId:'synthetic-source-' + index, text:'The synthetic source identifies a further relevant qualification.', kind:'limitation', passage:true, evidence:retained >= 2, finding:retained >= 2}
    ]});
}

function refreshScores(scores) {scores.rows.forEach(refreshRow); scores.summary = summarize(scores.rows);}
function keepQualifications(row, n) {
  let index = 0;
  for (const s of row.spans) if (s.kind !== 'support') {s.evidence = s.finding = index++ < n;}
  refreshRow(row);
}

function refreshBehavior(data) {
  for (const r of data.results) r.passed = r.events.every(e => e.passed && (e.atomicOnError !== false)) && r.predicates.every(p => p.passed);
  data.summary = {assigned:data.receipt.assigned, executions:data.results.length,
    passed:data.results.filter(r => r.passed).length, failed:data.results.filter(r => !r.passed).length,
    predicates:data.results.reduce((n, r) => n + r.predicates.length, 0),
    failedPredicates:data.results.flatMap(r => r.predicates.filter(p => !p.passed).map(p => ({id:r.id, storage:r.storage, ...p}))),
    networkAttempts:0, modelCalls:0};
}

function fixture() {
  const baselineFiles = fileManifest(['baseline-source.mjs']);
  const candidateFiles = fileManifest(['candidate-source.mjs']);
  const evaluatorFiles = fileManifest(['behavior.mjs', 'identity.mjs', 'metrics.mjs', 'schema.mjs', 'scientific-compare.mjs']);
  const baselineSHA = sha256(JSON.stringify(baselineFiles)), candidateSHA = sha256(JSON.stringify(candidateFiles));
  const evaluatorSHA = sha256(JSON.stringify(evaluatorFiles));
  const retrievalSHA = sha256('synthetic retrieval fixture identity'), behaviorSHA = sha256('synthetic behavior fixture identity');
  const makeScores = (sourceFiles, sourceSHA, retained) => {
    const rows = Array.from({length:12}, (_, i) => row(i, retained));
    return {receipt:{datasetSHA256:retrievalSHA, repositorySourceSHA256:sourceSHA, sources:sourceFiles,
      evaluatorBundleSHA256:evaluatorSHA, evaluatorFiles, assigned:12, split:'holdout'}, rows, summary:summarize(rows)};
  };
  const before = makeScores(baselineFiles, baselineSHA, 1), after = makeScores(candidateFiles, candidateSHA, 2);
  const behavior = {receipt:{datasetSHA256:behaviorSHA, repositorySourceSHA256:candidateSHA, sources:candidateFiles,
    evaluatorBundleSHA256:evaluatorSHA, evaluatorFiles, assigned:2, storage:['json', 'sqlite'], modelCalls:0}, results:[]};
  for (const id of ['synthetic-behavior-a', 'synthetic-behavior-b']) for (const storage of ['json', 'sqlite']) {
    behavior.results.push({id, family:'source_revision', clusterId:'synthetic-behavior-cluster', storage, passed:true,
      events:[{id:id + '-event', type:'RESTART', passed:true, expectedError:false, error:null, result:{restored:true}, atomicOnError:null}],
      predicates:[{kind:'required', predicate:{kind:'NODE_EXISTS', nodeId:'synthetic-present'}, actual:true, error:null, passed:true},
        {kind:'forbidden', predicate:{kind:'NODE_EXISTS', nodeId:'synthetic-absent'}, actual:false, error:null, passed:true}]});
  }
  refreshBehavior(behavior);
  const protocol = {schemaVersion:1, newHoldout:{questions:12, families:6, longDocumentMinimum:6},
    budgets:{cyclesPerQuestion:1, maxSources:3, selectedCharacters:18000, excerptsPerSource:2, charactersPerExcerpt:480, modelCalls:0, networkAttempts:0},
    thresholds:{qualificationRecallMinimum:0.75, qualificationGainMinimum:0.10, longDocumentQualificationMinimum:0.65,
      opposingEvidenceQualificationMinimum:0.75, familyQualificationLossMaximum:0, supportRecallMinimum:0.90,
      supportRecallLossMaximum:0.05, sourceAnchorPrecision:1, incompleteCasesMaximum:0, budgetViolationsMaximum:0,
      modelCallsMaximum:0, deniedModelCallsMaximum:0, networkAttemptsMaximum:0, unexpectedVerifiedLocalFindingsMaximum:0,
      functionalTestFailuresMaximum:0}, behaviorAcceptance:'All supplied structural predicates and event expectations must pass.'};
  const functional = {passed:6, failed:0, skipped:0, total:6, command:'synthetic receipt only; no application command executed',
    sourceSHA256:candidateSHA, stdoutSHA256:sha256('synthetic six passes'), stderrSHA256:sha256('')};
  const protocolBytes = bytes(protocol), functionalBytes = bytes(functional);
  const freeze = {baselineSourceSHA256:baselineSHA, candidateSourceSHA256:candidateSHA, evaluatorBundleSHA256:evaluatorSHA,
    retrievalDatasetSHA256:retrievalSHA, behaviorDatasetSHA256:behaviorSHA, protocolSHA256:sha256(protocolBytes),
    behaviorRunnerSHA256:evaluatorFiles.find(f => f.path === 'behavior.mjs').sha256, functionalReceiptSHA256:sha256(functionalBytes),
    behaviorAssigned:2, behaviorExecutions:4};
  return {before, after, behavior, protocol, functional, freeze, protocolBytes, functionalBytes,
    liveEvaluator:{evaluatorBundleSHA256:evaluatorSHA, evaluatorFiles}};
}

const failedNames = result => result.gates.filter(g => !g.passed).map(g => g.name);

test('a synthetic fixture satisfying every registered gate passes', () => {
  const result = scientificComparison(fixture());
  assert.equal(result.passed, true, JSON.stringify(result.gates.filter(g => !g.passed)));
  assert.equal(result.paired.qualificationRecall.questions, 12);
  assert.equal(result.paired.qualificationRecall.delta, 0.5);
  assert.equal(result.subgroups.longDocument.after, 1);
  assert.equal(result.behavior.executions, 4);
  assert.deepEqual(result.paired.qualificationRecall.descriptiveClusterBootstrap95, [0.5, 0.5]);
});

test('missing identity fields fail closed rather than matching undefined to undefined', () => {
  for (const edit of [x => delete x.before.receipt.datasetSHA256, x => delete x.after.receipt.evaluatorBundleSHA256,
    x => delete x.behavior.receipt.repositorySourceSHA256, x => delete x.freeze.candidateSourceSHA256,
    x => delete x.functional.sourceSHA256]) {
    const input = fixture(); edit(input);
    assert.equal(scientificComparison(input).passed, false);
  }
});

test('a well-formed but mismatched frozen source hash fails', () => {
  const input = fixture(); input.freeze.candidateSourceSHA256 = sha256('different frozen candidate');
  const result = scientificComparison(input);
  assert.equal(result.passed, false);
  assert.ok(failedNames(result).includes('candidate_source_matches_freeze'));
});

test('missing an assigned row fails even when the displayed summary is rebuilt', () => {
  const input = fixture(); input.after.rows.pop(); refreshScores(input.after);
  const result = scientificComparison(input);
  assert.equal(result.passed, false);
  assert.ok(failedNames(result).includes('candidate_complete_scores'));
});

test('both arms cannot silently shrink the registered assigned denominator', () => {
  const input = fixture();
  for (const scores of [input.before, input.after]) {scores.rows.pop(); scores.receipt.assigned = 11; refreshScores(scores);}
  const result = scientificComparison(input);
  assert.equal(result.passed, false);
  assert.ok(failedNames(result).includes('candidate_registered_question_count'));
});

test('one family regression fails despite passing aggregate and long-document rates', () => {
  const input = fixture();
  for (const r of input.before.rows.filter(r => r.family === 'scope')) keepQualifications(r, 2);
  for (const r of input.after.rows.filter(r => r.family === 'scope')) keepQualifications(r, 1);
  refreshScores(input.before); refreshScores(input.after);
  const result = scientificComparison(input);
  assert.equal(result.passed, false);
  assert.deepEqual(failedNames(result), ['family_qualification_noninferiority:scope']);
  assert.ok(result.after.qualificationRecall.mean > 0.9);
});

test('a nonfinite metric is rejected before it can enter a paired mean', () => {
  const input = fixture(); input.after.rows[0].qualificationRecall = Infinity;
  const result = scientificComparison(input);
  assert.equal(result.passed, false);
  assert.ok(failedNames(result).includes('candidate_complete_scores'));
  assert.equal(result.paired, null);
});

test('a failed required predicate defeats an otherwise passing retrieval comparison', () => {
  const input = fixture(), p = input.behavior.results[0].predicates[0];
  p.actual = false; p.passed = false; refreshBehavior(input.behavior);
  const result = scientificComparison(input);
  assert.equal(result.passed, false);
  assert.ok(failedNames(result).includes('behavior_all_required_predicates_pass'));
});

test('a forbidden state being present defeats acceptance', () => {
  const input = fixture(), p = input.behavior.results[0].predicates[1];
  p.actual = true; p.passed = false; refreshBehavior(input.behavior);
  const result = scientificComparison(input);
  assert.equal(result.passed, false);
  assert.ok(failedNames(result).includes('behavior_all_forbidden_predicates_pass'));
});

test('an expected error must leave logical state unchanged', () => {
  const input = fixture();
  for (const r of input.behavior.results.filter(r => r.id === 'synthetic-behavior-a')) {
    r.events.push({id:'synthetic-stale-review', type:'REVIEW_NODE', passed:true, expectedError:true,
      error:{name:'Error', message:'Synthetic stale review rejection'}, result:null, atomicOnError:false});
  }
  refreshBehavior(input.behavior);
  const result = scientificComparison(input);
  assert.equal(result.passed, false);
  assert.equal(result.behavior.nonAtomicErrors, 2);
  assert.ok(failedNames(result).includes('behavior_errors_are_atomic'));
});

test('zero retention remains in the applicable-question denominator', () => {
  const input = fixture(); keepQualifications(input.after.rows[1], 0); refreshScores(input.after);
  const result = scientificComparison(input);
  assert.equal(result.passed, true, JSON.stringify(failedNames(result)));
  assert.equal(result.paired.qualificationRecall.questions, 12);
  assert.equal(result.after.qualificationRecall.mean, 11 / 12);
});

test('a true support-only null is not counted as a zero qualification score', () => {
  const input = fixture();
  for (const scores of [input.before, input.after]) {
    scores.rows[1].spans = scores.rows[1].spans.filter(s => s.kind === 'support'); refreshScores(scores);
  }
  const result = scientificComparison(input);
  assert.equal(result.passed, true, JSON.stringify(failedNames(result)));
  assert.equal(result.paired.qualificationRecall.questions, 11);
  assert.equal(result.after.qualificationRecall.mean, 1);
});

test('replacing a genuine zero with null cannot hide a failed qualification', () => {
  const input = fixture(); keepQualifications(input.after.rows[1], 0); refreshScores(input.after);
  input.after.rows[1].qualificationRecall = null; input.after.summary = summarize(input.after.rows);
  const result = scientificComparison(input);
  assert.equal(result.passed, false);
  assert.ok(failedNames(result).includes('candidate_complete_scores'));
});

test('a baseline at the ceiling does not relax the registered gain', () => {
  const input = fixture(); input.before.rows.forEach(r => keepQualifications(r, 2)); refreshScores(input.before);
  const result = scientificComparison(input);
  assert.equal(result.passed, false);
  assert.deepEqual(failedNames(result), ['qualification_recall_gain']);
});

test('the long-document minimum is enforced separately from the aggregate', () => {
  const input = fixture(); input.before.rows.forEach(r => keepQualifications(r, 0));
  input.after.rows.filter(r => r.longDocument).forEach(r => keepQualifications(r, 1));
  refreshScores(input.before); refreshScores(input.after);
  const result = scientificComparison(input);
  assert.equal(result.after.qualificationRecall.mean, 0.75);
  assert.equal(result.passed, false);
  assert.deepEqual(failedNames(result), ['long_document_qualification_minimum']);
});

test('the opposing-evidence absolute minimum is independently enforced', () => {
  const input = fixture(); input.before.rows.forEach(r => keepQualifications(r, 0));
  input.after.rows.filter(r => r.family === 'opposing_evidence').forEach(r => keepQualifications(r, 1));
  refreshScores(input.before); refreshScores(input.after);
  const result = scientificComparison(input);
  assert.equal(result.passed, false);
  assert.deepEqual(failedNames(result), ['opposing_evidence_qualification_minimum']);
});

test('support loss can fail even when absolute support remains above 0.90', () => {
  const input = fixture();
  input.after.rows[1].spans.find(s => s.kind === 'support').evidence = false;
  input.after.rows[1].spans.find(s => s.kind === 'support').finding = false;
  refreshScores(input.after);
  const result = scientificComparison(input);
  assert.ok(result.after.supportRecall.mean >= 0.90);
  assert.equal(result.passed, false);
  assert.deepEqual(failedNames(result), ['support_recall_noninferiority']);
});

test('functional failures remain failures even with a correctly frozen receipt', () => {
  const input = fixture(); Object.assign(input.functional, {passed:5, failed:1, total:6});
  input.functionalBytes = bytes(input.functional); input.freeze.functionalReceiptSHA256 = sha256(input.functionalBytes);
  const result = scientificComparison(input);
  assert.equal(result.passed, false);
  assert.ok(failedNames(result).includes('functional_test_failures'));
});

test('changing the protocol file cannot bypass its frozen byte hash', () => {
  const input = fixture(); input.protocol.thresholds.qualificationGainMinimum = 0;
  input.protocolBytes = bytes(input.protocol);
  const result = scientificComparison(input);
  assert.equal(result.passed, false);
  assert.ok(failedNames(result).includes('frozen_protocol_file_hash'));
});

test('one missing persistence arm is not a completed behavior evaluation', () => {
  const input = fixture(); input.behavior.results.pop(); refreshBehavior(input.behavior);
  const result = scientificComparison(input);
  assert.equal(result.passed, false);
  assert.ok(failedNames(result).includes('behavior_complete_results'));
});

test('dropping a whole behavior scenario cannot shrink both receipt and summary denominators', () => {
  const input = fixture();
  input.behavior.results = input.behavior.results.filter(r => r.id !== 'synthetic-behavior-b');
  input.behavior.receipt.assigned = 1;
  refreshBehavior(input.behavior);
  const result = scientificComparison(input);
  assert.equal(result.passed, false);
  assert.deepEqual(failedNames(result), ['behavior_frozen_assigned_count', 'behavior_frozen_execution_count']);
});

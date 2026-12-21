import {normalize} from './schema.mjs';
const mean = xs => xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null;
const recall = xs => xs.length ? xs.filter(Boolean).length / xs.length : null;
const rate = (rows, key) => { const xs = rows.map(r => r[key]).filter(x => x !== null); return {questions: xs.length, mean: mean(xs)}; };
const quantile = (xs, q) => { const values = [...xs].sort((a, b) => a - b); return values.length ? values[Math.floor((values.length - 1) * q)] : null; };
export function scoreCase(c, raw) {
  const completed = raw.status === 'AWAITING_HUMAN_REVIEW' && !raw.failure;
  const present = (rows, span, field) => rows.some(r => r.sourceId === span.sourceId && normalize(r[field]).includes(normalize(span.text)));
  const quotes = raw.evidence ?? [], findings = raw.findings ?? [];
  const isAnchored = e => normalize(e.excerpt).length >= 10 && c.sources.some(s => s.id === e.sourceId && normalize(s.content).includes(normalize(e.excerpt)));
  const anchoredQuotes = quotes.filter(isAnchored);
  const allCitations = findings.flatMap(f => f.citations), cited = allCitations.filter(isAnchored);
  const spans = c.gold.requiredSpans.map(span => ({...span,
    passage: present(raw.selections ?? [], span, 'selectedText'),
    evidence: completed && present(anchoredQuotes, span, 'excerpt'),
    finding: completed && present(cited, span, 'excerpt')}));
  const qualified = spans.filter(s => s.kind !== 'support'), supporting = spans.filter(s => s.kind === 'support');
  const quoteAnchored = quotes.map(isAnchored);
  const claimAnchored = findings.map(f => f.citations.some(cite => isAnchored(cite) && normalize(cite.excerpt).includes(normalize(f.text))));
  return {id: c.id, family: c.family, clusterId: c.clusterId, answerability: c.gold.answerability,
    longDocument: c.sources.some(s => s.content.length > 18000), status: raw.status, completed,
    substantiveExtract: completed && quotes.length > 0, semanticCorrectness: null,
    qualificationRecall: recall(qualified.map(s => s.evidence)),
    supportRecall: recall(supporting.map(s => s.evidence)),
    allRequiredEvidenceRecall: recall(spans.map(s => s.evidence)),
    allRequiredPassageRecall: recall(spans.map(s => s.passage)),
    citationQualificationRecall: recall(qualified.map(s => s.finding)),
    completeQualificationRetention: qualified.length ? qualified.every(s => s.evidence) : null,
    completeRequiredEvidence: spans.every(s => s.evidence),
    evidenceCount: quotes.length, uniqueClaimTextCount: new Set(findings.map(f => normalize(f.text))).size,
    anchoredEvidenceCount: quoteAnchored.filter(Boolean).length,
    citationCount: allCitations.length, anchoredCitationCount: cited.length,
    claimsWithVerbatimSourceCount: claimAnchored.filter(Boolean).length,
    claimCount: findings.length, unexpectedVerdictCount: findings.filter(f => f.verdict !== 'INSUFFICIENT').length,
    structuralAuditPassed: raw.structuralAudit?.passed === true,
    passageBudgetOK: (raw.selections ?? []).every(s => s.selectedText.length <= 18000),
    excerptBudgetOK: (raw.selections ?? []).every(s => s.excerpts.length <= 2 && s.excerpts.every(e => e.length <= 480)),
    modelCalls: raw.modelCalls, modelCallAttempts: raw.modelCallAttempts ?? 0,
    networkAttempts: raw.networkAttempts, providerChargesUSD: raw.providerChargesUSD,
    syntheticSearchCalls: raw.trace.filter(x => x.role === 'search').length,
    syntheticFetchCalls: raw.trace.filter(x => x.role === 'fetch').length,
    selectedCharacters: raw.selections.reduce((sum, s) => sum + s.selectedText.length, 0),
    elapsedMs: raw.elapsedMs, spans};
}
export function summarize(rows) {
  const sum = key => rows.reduce((n, r) => n + r[key], 0);
  const families = [...new Set(rows.map(r => r.family))];
  return {
    scope: 'Source-span retention in actual free/local execution. Scientific truth, causal discrimination, automatic memory correction, method fidelity and paid-model reasoning are UNMEASURED.',
    assigned: rows.length, completed: rows.filter(r => r.completed).length,
    failedOrIncomplete: rows.filter(r => !r.completed).length,
    substantiveExtracts: rows.filter(r => r.substantiveExtract).length,
    clusters: new Set(rows.map(r => r.clusterId)).size,
    longDocumentQuestions: rows.filter(r => r.longDocument).length,
    qualificationRecall: rate(rows, 'qualificationRecall'), supportRecall: rate(rows, 'supportRecall'),
    allRequiredEvidenceRecall: rate(rows, 'allRequiredEvidenceRecall'), allRequiredPassageRecall: rate(rows, 'allRequiredPassageRecall'),
    citationQualificationRecall: rate(rows, 'citationQualificationRecall'),
    completeQualificationRetention: rows.filter(r => r.completeQualificationRetention === true).length,
    completeRequiredEvidence: rows.filter(r => r.completeRequiredEvidence).length,
    evidenceCount: sum('evidenceCount'), anchoredEvidenceCount: sum('anchoredEvidenceCount'),
    sourceAnchorPrecision: sum('evidenceCount') ? sum('anchoredEvidenceCount') / sum('evidenceCount') : null,
    claimCount: sum('claimCount'), uniqueClaimTextsWithinQuestions: sum('uniqueClaimTextCount'),
    citationCount: sum('citationCount'), anchoredCitationCount: sum('anchoredCitationCount'),
    claimsWithVerbatimSourceCount: sum('claimsWithVerbatimSourceCount'), unexpectedVerdictCount: sum('unexpectedVerdictCount'),
    structuralAuditsPassed: rows.filter(r => r.structuralAuditPassed).length,
    completedStructuralAuditsPassed: rows.filter(r => r.completed && r.structuralAuditPassed).length,
    budgetViolations: rows.filter(r => !r.passageBudgetOK || !r.excerptBudgetOK).length,
    modelCalls: sum('modelCalls'), modelCallAttempts: sum('modelCallAttempts'), networkAttempts: sum('networkAttempts'), providerChargesUSD: sum('providerChargesUSD'),
    syntheticSearchCalls: sum('syntheticSearchCalls'), syntheticFetchCalls: sum('syntheticFetchCalls'),
    selectedCharacters: sum('selectedCharacters'),
    latencyMs: {median: quantile(rows.map(r => r.elapsedMs), .5), p95: quantile(rows.map(r => r.elapsedMs), .95), total: sum('elapsedMs'),
      interpretation: 'Local filesystem-inclusive timing; sequential arm order and caches are not controlled for speed claims.'},
    families: Object.fromEntries(families.map(f => {const rs = rows.filter(r => r.family === f); return [f, {assigned: rs.length,
      qualificationRecall: rate(rs, 'qualificationRecall'), supportRecall: rate(rs, 'supportRecall'), citationQualificationRecall: rate(rs, 'citationQualificationRecall')}];})),
    answerabilityGroups: Object.fromEntries(['adequate','inadequate'].map(a => {const rs = rows.filter(r => r.answerability === a); return [a,
      {assigned: rs.length, substantiveExtracts: rs.filter(r => r.substantiveExtract).length, unexpectedNonInsufficientVerdicts: rs.reduce((n,r) => n + r.unexpectedVerdictCount, 0),
       abstentionQuality: 'UNMEASURED: local mode always requires human verification'}];}))
  };
}
export function pairedComparison(before, after, metric, repetitions = 4000) {
  const map = new Map(after.map(r => [r.id, r]));
  const pairs = before.filter(r => r[metric] !== null && map.get(r.id)?.[metric] != null).map(r => ({
    id: r.id, clusterId: r.clusterId, before: r[metric], after: map.get(r.id)[metric], delta: map.get(r.id)[metric] - r[metric]}));
  const clusters = [...new Set(pairs.map(r => r.clusterId))].map(id => pairs.filter(r => r.clusterId === id));
  let seed = 0x54495441;
  const random = () => {seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return (seed >>> 0) / 4294967296;};
  const bootstrap = [];
  for (let i = 0; i < repetitions && clusters.length; i++) {
    const sample = Array.from({length: clusters.length}, () => clusters[Math.floor(random() * clusters.length)]).flat();
    bootstrap.push(mean(sample.map(r => r.delta)));
  }
  return {metric, questions: pairs.length, clusters: clusters.length, before: mean(pairs.map(r => r.before)), after: mean(pairs.map(r => r.after)),
    delta: mean(pairs.map(r => r.delta)), improved: pairs.filter(r => r.delta > 0).length,
    worsened: pairs.filter(r => r.delta < 0).length, unchanged: pairs.filter(r => r.delta === 0).length,
    descriptiveClusterBootstrap95: [quantile(bootstrap, .025), quantile(bootstrap, .975)], repetitions,
    uncertaintyScope: 'Resamples declared synthetic template/scenario clusters, not claims or duplicate rows. No external population-validity claim.', pairs};
}

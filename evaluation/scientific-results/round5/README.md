# Independent synthetic round 5 • 24 December 2026

**Decision: failed.** Nine of the 77 registered checks failed. The separate prediction study also failed all three requirements. Keep both outcomes and the previous negative decisions. No promotion, release, paid inference, production access or automatic retry.

## Design and chain of custody

The user explicitly authorized an isolated author and this fifth round. A separate fresh-context agent wrote synthetic data, using structural specifications and earlier synthetic material for format and overlap checks. It had no implementation or candidate results. This is separation of authorship within one system, not external replication. Repeated exercises and related cases limit independence.

1. [Plan](round5-pre-registration.json) at 6fb81f4, [candidate test receipt](functional.json), [author digests](commitment.json) and [freeze](freeze.json) at d722b1f. Source and original evaluator match their registered hashes. The original thresholds and the one-cycle, two-excerpt, 480-character-per-excerpt limits remain in effect.
2. One execution of [the orchestrator](../../../scripts/round5-evaluate.mjs) on the matched source trees, baseline 4d2c041 and candidate 2246a5d with optional context-v1. No refitting or selection on the answers. Forecast worker saw only three measurements per case plus the common reference and fixed input grid. All forecasts were locked before scoring. Retrieval workers received no gold labels. No application model calls or attempted network requests.
3. [Decision](decision-summary.json), [forecast accounting by family and case](prediction-summary.json) and [independent receipt audit](audit.json). The audit reconciled citations against source text and digests, stage failures, outcome hashes, and numerical totals. The two nonzero statuses are scientific decision and behavior failures. Neither is a missing run.

## Retrieval

| Metric | Original | Candidate | Requirement |
|---|---:|---:|---:|
| Complete required evidence, 72 questions | 42 | 41 | descriptive |
| Complete through final citations | 40 | 41 | descriptive |
| Required spans in excerpts, 160 total | 119 | 120 | descriptive |
| Qualification recall, 66 questions | 60.61% | 57.58% | ≥75%, gain ≥10 pp |
| Qualification recall, 36 long documents/questions | 51.39% | 41.67% | ≥65% |
| Support recall, 72 questions | 90.97% | 93.06% | ≥90%, loss ≤5 pp |
| Verbatim anchors | 100% | 100% | 100% |

Recall is averaged per question. Qualification gain was −3.03 percentage points, with a descriptive 95% interval of −13.64 to +8.46 points from 4,000 cluster resamples. This is insufficient evidence of improvement, with no population-level inference. Eight complete cases gained, nine lost, 33 retained, 22 incomplete in both. Noninferiority failed in scope, opposing evidence and causal alternatives. Opposing evidence met the 75% floor exactly but dropped from 91.67%.

All 160 candidate spans reached passage selection. The first loss for all 40 misses was excerpt selection. All 120 retained spans reached citations. Verbatim anchoring of 205 citations does not establish their relevance. Every claim remained insufficient and pending. Results on the earlier 288 exposed questions do not count in this decision.

## Versioned memory and control

11 of 18 scenarios passed on each of JSON and SQLite (22/36 executions, nine scenario clusters). There were 54 failed required predicates, zero failed forbidden predicates, 18 unexpected event outcomes and zero non-atomic errors. Execution on two stores is a consistency check, not twice the independent sample.

After scoring, event receipts revealed a mismatch in the interpretation of versions. In b04, b06, b11, b14, b15 and b17, nine approvals per store specified an older version than the latest record receipt. Source changes and dependent invalidations append versions before the replacement is written. The engine correctly refused stale approval. In b16 a historical rejection named version 2 after the replacement receipt returned 3, leaving current review work pending. The failures stand. Future development fixtures should explicitly distinguish binding to a particular write receipt from intentionally stale decisions. Never redirect a stale approval to the latest version.

## Predictive transfer

48 cases across 12 synthetic response families, three unseen inputs per case, absolute tolerance 0.01. Success requires at least one surviving expression and **every** survivor to be within tolerance. Parameter variants and targets share structure. Counts are descriptive.

| Input | All survivors correct | At least one correct | Linear control |
|---|---:|---:|---:|
| 0.75 | 2/48 | 25/48 | 7/48 |
| 2 | 2/48 | 27/48 | 11/48 |
| 3.25, extrapolation | 0/48 | 23/48 | 6/48 |
| Total | 4/144 | 75/144 | 24/144 |

71 mixed predictions, 48 without a surviving forecast, 21 with forecasts but no match and zero execution errors. The agreement criterion failed both 90% floors and the comparison with linear interpolation. No retrospective choice of a matching expression counts. Three measurements and the reference did not resolve the competing hypotheses. The [conditional bound and impossibility proof in Persian](../../../docs/generalization-fa.md) explain why arbitrary unseen response laws cannot be guaranteed. No external curvature bound was granted in this study.

## Preservation

[Evidence archive](round5-evidence.zip), SHA-256 `e0831dbdb8062f51e0b3a47bac44893c73055f2363e8462a6b90b7fe4671912f`. Includes the complete synthetic fixtures and authoring sources, manifest, both arms with 144 raw records, decisions, forecasts, prediction lock, behavior traces and receipts. Verify each entry against SHA256.json after extraction. Read AUTHORSHIP.md for design limitations and FORMULAS.md for the mathematical mechanisms. Use the archived results for analysis. This material is now exposed and cannot be reused as independent confirmation.

## Later development, excluded from the round 5 decision

* [Version receipt reconciliation](version-audit.json) from [the read-only audit](../../../scripts/round5-review-versions.py) shows the last write receipt for each refusal and historical review. Both stores refused all four intentionally stale attempts plus nine applications for an older version that the scenarios expected to succeed. In b16 the last write returned 3 and historical review of version 2 left the node at version 4, still requiring review.
* [Conditional transfer](../../../src/director/transfer.mjs) takes an explicit external curvature bound and measurement uncertainty at registration. It checks every pair of initial knots, retains the frozen rivals, and retracts guarantees on detected contradictions. The separately reported midpoint need not be any rival. Assumption validity remains unverified. No bound was retroactively added to this study.
* The opt-in free extractive profile `TITAL_LOCAL_EVIDENCE=coverage-v1` preserves the contextual primary and considers a second, exact sentence only for an empty slot or redundant navigation. It requires a shared anchor and two missing question terms in one unambiguous candidate. The [development tests](../../../test/contextual-evidence.test.mjs) include four synthetic wording variants × six orderings (both target spans retained in 24/24, contextual comparison 0/24 on those constructed examples), a Persian case, safety and ambiguity controls and a local research cycle. This narrow contrast does not estimate general accuracy. Lexical overlap can still select an irrelevant or misleading sentence.
* The optical, material and polynomial examples above were written during development. The fifth data were never re-scored against these changes. Use revision 624038c to inspect the untouched comparison.

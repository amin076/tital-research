# Scientific-engine development checkpoint — 22 December 2026

**Engineering controls are implemented and locally tested. Scientific retrieval acceptance remains blocked.** This intermediate draft-PR checkpoint preserves the tested governance work while a separate, isolated selection experiment is evaluated. It is not a production release or a claim that the research-quality problem is solved.

## Implemented behavior

- Exact source revisions and conservative source-origin grouping, with current-version operator review and append-only historical judgments.
- Versioned claim/hypothesis/lesson dependencies, transitive correction, current-validity recall and a bounded corrective queue.
- Explicit attributed-source review scope. A derived lesson cannot discard a restricted premise's scope or turn one origin into independent corroboration.
- Persisted manager settings, pause/admission/budget authority, retry recovery and stagnation cooldown. A paused topic cannot reactivate through manual research re-entry while automatic scheduling is disabled.
- Exact local quotations and citation aggregation. Units and identifiers retain case through document identity, excerpt novelty and final findings.
- Immutable experimental protocols and checked metadata/partition/availability/cost receipts. Execution conformance remains separate from scientific validity.
- Shared authenticated REST/HTTP-MCP controls, explicit-operator CLI actions, scoped report labels and read-only stdio validity parity.

See [the architecture and operation guide](scientific-engine.md) and [the 15-package capability matrix](scientific-capabilities.json). The existing director, stores, six-role workflow and budget machinery are reused.

## Current engineering evidence

| Check | Observed result | Boundary |
|---|---|---|
| Full local functional suite | 349 passed, zero failed, four skipped; 353 total | The four existing Firestore-emulator checks require the repository CI environment. |
| Previously exposed behavior replay | 36/36 JSON/SQLite executions; 302/302 predicates | Development repair evidence after the failed fresh attempt, not an untouched evaluation. |
| Synthetic persistence/control exercise | 60 steps, 43 runs, 61 restorations, 37 corrective runs; all checks passed | Clock advances 12 simulated hours per step. This is not elapsed 24/7 production operation. |
| Standalone stdio MCP check | Passed using actual MCP client/server processes | Read-only scientific inspection does not create approval authority. |

The persistence exercise used 548 scripted adapter calls, zero external access and zero paid model calls. Paused and budget-exhausted steps issued no provider work. An archived report remained retrievable after the hot-run window was exceeded.

Machine-readable receipts are in [the development results directory](../evaluation/scientific-results/development-20261222/). The current source identity is:

```text
ac87716b754ffd971b2e4c0ab2edbd7a0f63e01c23cadc3bafff91f0b8949b38
```

This hash covers the source inventory using the repository evaluator's identity convention. It is not a Git commit ID. Receipts separately bind tests and evaluator files. Later source changes need their own validation receipt.

## Preserved failed fresh attempts

Both attempts compare the same earlier PR5 source, commit `4d2c0412a1e49bc8c2d47312fe29840f803d0b4f`, with the candidate frozen for that attempt. Each uses a separately authored 72-question packet. Percentages are question-macro text retention, not scientific answer accuracy.

| Metric | Fresh round 2: baseline → candidate | Fresh round 3: baseline → candidate | Required candidate level |
|---|---:|---:|---:|
| Qualification retention | 42.42% → 55.30% | 53.03% → 53.79% | At least 75%, and at least 10 percentage points of gain |
| Long-document qualification retention | 26.39% → 36.11% | 34.72% → 38.89% | At least 65% |
| Opposing-evidence qualification retention | Candidate 68.18% | Candidate 63.64% | At least 75% |
| Supporting-span retention | 65.97% → 81.94% | 70.83% → 82.64% | At least 90%; no more than 5 percentage points of loss |

Every assigned retrieval question completed with exact quotation anchoring, zero model/network calls and no budget or unearned local-verification promotion. Nevertheless, both candidates failed their registered acceptance gates. The round-3 candidate also regressed in two qualification families and passed only 30/36 fresh behavior executions. The subsequent 36/36 replay repairs those known lineage/memory defects; it does not replace or relabel the original failure.

The main exposed round-3 retrieval loss is selection: 172 required spans become 167 available passage/candidate spans, then 117 selected and cited spans. Later report construction no longer loses accepted quotations.

## Rejected development experiments

Three regularized generic-feature linear pair rankers failed the predeclared corpus-out non-regression guard. A conservative depth-two residual tree scorer improved the latest corpus but lost a prior qualification; the depth-three scorer made essentially no effective corpus-out changes. Neither learned scorer was integrated.

A gold-only diagnostic showed that expanding the existing exact quote windows without deleting any quoted text could recover only nine of 92 missing spans across 216 exposed cases. It recovered no latest-corpus qualification. This upper bound did not justify adding window-expansion complexity. No oracle annotations enter the runtime.

The remaining semantic binding problem concerns what a quantity, condition, origin or revision applies to. For example, document administration can resemble an experimental condition at the word level. A fixed, isolated clause-binding proposal is being tested against exposed data; it is not part of this source checkpoint and has no claimed acceptance result.

Fresh round-4 retrieval and behavior packets are separately authored and remain unopened by the implementation team at this checkpoint. Their metadata and identities are committed in the durable research archive. They must not be consumed to tune a candidate or described as a pass before execution.

## Release and interpretation

The draft branch does not deploy. Main, production scheduling and paid-provider access are unchanged. Enabling a topic manager records intent; an existing worker or an explicit continuation action must execute it.

The recovered evidence foundation is a catalogue of 1,000 arXiv records and 186 structured source reviews, with 51 overlapping identities. Recorded reading depths and exclusions are retained. These artifacts do not establish that 1,000 papers were fully read or that 1,000 repositories or applications were executed. All 75 development-reference occurrences resolve to 64 existing ledger identities.

The implemented controls prevent specific demonstrated state, scope and identity failures. General scientific entailment, unknown upstream source discovery, calibrated false-approval rates, real financial/bridge performance and continuous cloud reliability remain unmeasured. Those requirements stay explicit in the capability matrix rather than being converted into a completion percentage.

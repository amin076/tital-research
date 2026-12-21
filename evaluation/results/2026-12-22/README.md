# First evidence-retention evaluation — 22 December 2026

**The pre-registered aggregate metric gate passed. Production promotion is on hold.** The opposing-evidence family remains weak, including one regression. These results justify continued development of the bounded extraction change, not deployment or scientific-reasoning claims.

| Heldout measure | Baseline | Candidate v2 | Denominator |
| --- | ---: | ---: | --- |
| Required qualification recall in stored evidence | 59.31% | 73.04% | 34 eligible questions |
| Supporting-span recall | 89.47% | 100% | 19 eligible questions |
| Qualification recall in final attached citations | 52.94% | 73.04% | 34 eligible questions |
| Complete question runs | 36/36 | 36/36 | 36 assigned questions |
| Exact excerpt-to-source anchoring | 109/109 | 69/69 | Produced excerpts |
| Model calls / network attempts / budget violations | 0 / 0 / 0 | 0 / 0 / 0 | Actual offline runs |

Qualification recall is the question-level mean fraction of preselected source-specific spans retained. It is not answer accuracy. Nine eligible heldout questions improved, one worsened and 24 were unchanged. The descriptive cluster-bootstrap 95% interval for the +13.73 percentage-point difference is [0, 28.43] percentage points; it reaches zero. These authored synthetic clusters do not establish population-wide generalization.

## Material weakness and decision

In the six opposing-evidence questions, qualification recall fell from 16.67% to 0%. One question regressed and five were missed by both arms. The aggregate pre-registered threshold did not include a family-specific noninferiority condition. We have not changed that threshold after looking at results; we separately record the release decision as **HOLD** in `decision.json`.

The 12-question long-document subset also remains weak: qualification recall 19.44% → 23.61%. This is a descriptive subgroup analysis, not a changed acceptance rule.

The next development round should preserve this known failure as regression evidence, register family-level criteria, and use a new unseen holdout. No implementation, scorer or threshold was tuned after this holdout run.

## Development history

The first candidate failed the unchanged development gate: qualification recall 42.78% → 44.44%, only +1.67 percentage points versus the required +10. Its evidence and acceptance record are retained in the `development-v1-*` files and the complete Library checkpoint. Candidate v2 reached 62.78% on development (+20 percentage points), with support recall 72.73% → 100%, before code and scorer freeze and the first heldout run.

The fixed data consist of 36 development and 36 heldout questions, six document-challenge families and 18 dependency clusters per split. Each heldout arm ran once. Source hashes, decompressed dataset hashes, scorer hash, criteria and post-run integrity checks are recorded here. Full raw outputs, saved application states, console logs and the failed first development candidate are in the Library file `Tital-Evaluation-Checkpoint.zip`.

## Functional and packaging checks

Baseline: 150 tests passed, none failed, four Firestore emulator tests skipped. Candidate: 181 passed, none failed, the same four skipped. The local suite ran on Node 24.24.0. The production staging allowlist and Docker source-copy allowlist include the new retrieval module. An isolated staged-import test passed. `deploy/v2/check.sh` passed using its built-in cloud-command stubs; its deployment-like messages do not describe a real deployment. No local Docker daemon build was performed.

## Scope and reproducibility

The actual application free/local profile ran with only search and document-fetch replaced by synthetic source packets. Gold labels, family labels and cluster/provenance metadata were stripped from the worker input. All proposed findings remain INSUFFICIENT. All model reasoning (including optional local-neural reasoning), scientific truth, source-independence judgment, causal discrimination, automatic durable-memory correction, correct calculation of the intended problem and live-search quality remain unmeasured.

See `../../README.md` for commands. Fixture JSON is compressed deterministically; run receipts hash the decompressed bytes. The published holdout is now a regression set, not unseen evidence for future tuning.

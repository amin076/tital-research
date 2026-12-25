# Package 3 • Versioned memory and correction of prior knowledge

24 December 2026. Synthetic development on the existing director, storage and operator controls. [Round 5](../evaluation/scientific-results/round5/README.md) remains a negative independent decision. Nothing here changes its data, score, evaluator or acceptance rules.

## Result

The [control](memory-control.json), [first repair](memory-first.json) and [final run](memory-results.json) use the same [script](../scripts/memory-versions.mjs) and the same 23 expectations. Each local store moved from 13 to 23 passes. Ten failed expectations included missing interface features and multiple checks of the same defects. The stores replay identical scenarios. These numbers are software checks, not independent scientific observations.

| Behavior checked | Before | Final |
|---|---|---|
| Old lesson action after replacement | Approved the new text | Refused |
| Actor, reason or base changed on revision retry | Accepted as a replay | Refused |
| Late derived note | Used the current claim head | Uses the original observation |
| Exact receipt recovery after a later edit | Unavailable | Original event and version returned |
| Approval of a superseded version | Refused | Refused |
| Explicit rejection of a historical version | Recorded once and quarantined its dependents | Preserved |

The same 23 checks also run against a local Firestore emulator on CI, never a production database. The first installed CI run on 421de53 passed the mocked live-adapter check which could not import the Google ADK in the minimal local environment. The [next CI run](https://github.com/amin076/tital-research/actions/runs/51390118519) passed the storage, web and MCP checks including recovery after reopening the emulator store.

## Write, review and recall

1. [Memory](../src/director/memory.mjs) returns an observation-specific `writeReceipt` containing event ID, node, immutable version and digest. The director records the observation on findings, hypotheses and lessons. Its digest includes the topic, persisted operation identity, recorded version and any revision context. A receipt identifies a write. It is neither a signature nor an authorization. The authenticated operator and existing evidence and scope checks still govern approvals.
2. An operator correction names its base version, event, source versions, parent versions, reason and replacement. The ledger binds the authenticated reviewer and base digest. A changed request under the same event fails. A matching retry can retrieve its earlier receipt after further changes. An old unannotated operation cannot establish a manual revision's original intent. Use the read path to inspect it instead of resubmitting it as a new edit.
3. A changed proposition starts pending or quarantined. Unchanged scientific content can be an additional observation. An exact repeat of superseded wording on the same evidence cannot undo an explicit revision. Prior assessments and approvals remain inspectable. Recall still requires current reviewed evidence and the appropriate scope. No correction implies that the opposite proposition is true.
4. Derived records use the actual claim observation from the originating run. An ambiguous cross-run identifier fails atomically. A revised parent puts affected descendants on hold. Reapproving the parent cannot silently rebind a lesson. An operator must propose and review the appropriate new dependency versions.
5. [Correction scheduling](../src/director/supervisor.mjs) retains old attempts without attaching their results to a newer target. Pending manually revised hypotheses cannot run. A usable, scientifically reviewed replacement starts a new assessment window. The previous plan, measurement, admission and earlier results remain historical. Rejected tasks stay rejected. Existing backoff, pause, registration and budget controls remain in force.

## Operator interface

Use the existing authenticated [scientific actions](../src/director/research-controls.mjs) via HTTP or MCP. No new write authority was added.

| Action | Input and interpretation |
|---|---|
| `research_memory` | Supply `topicId` and `lookupWrite` with a committed event ID after a lost acknowledgement. Inspect `write.version`, `currentVersion`, `observedStatus` and `eligibleNow` separately. |
| `research_memory` | Supply `inspectVersion` with `nodeId` and optionally `version` and an earlier `compareWith`. Read the original record, changes, exact current descendants, reviews and validity **now**. This does not reconstruct all knowledge as of an earlier date. |
| `research_memory_revision` | Supply the expected current version and explicit replacement. Inspect `changedFields`, `baseVersion` and `writeReceipt`. A retry never rebases a proposal. |
| `research_memory_review` | Supply the exact `expectedVersion` and optionally its `writeReceipt`. A mismatch fails. A historical rejection reports `reviewedVersion` separately from the resulting current version. A stale approval always fails. |

Version detail returns at most 20 writes and 20 reviews, plus 100 current dependents with totals and truncation flags. Full history remains available through the authorized history view. Pre-existing pending lessons without receipts can use the older lesson shortcut only for an unambiguous original first version. Guest report sharing omits write receipts.

## Additional tests and observed failures

* An older recheck initially changed a newer task to awaiting review. Its attempt now stays recorded while the superseding task stays pending.
* A pending edited hypothesis initially left its earlier experiment selectable. Both scheduler paths now hold it and keep the prior measurement out of the replacement test. A correction with an incomplete or duplicate experimental question remains held for review.
* [Node tests](../test/memory-versions.test.mjs) exercise exact and stale retries, divergent evidence, diamonds, historical declines, a different topic with the same IDs, restored corruption, correction scheduling and storage reopening. [Interface tests](../test/scientific-api.test.mjs) cover HTTP and MCP across a restart.
* [Python checks](../scripts/test_memory_cascade.py) independently calculate descendants for all 64 directed acyclic graphs on four fixed, topologically ordered nodes. Editing each node produces 256 cases. The runner checks versions, dependency impact, retry stability, eligibility and recall before or after review. This finite check does not establish correctness for arbitrary graphs.

## Reproduce

Use a new path for the report. The script saves failures before returning a nonzero exit code.

```sh
node scripts/memory-versions.mjs /tmp/tital-memory-receipts.json
node --test test/memory-versions.test.mjs test/memory.test.mjs test/review-history.test.mjs test/supervisor.test.mjs
python3 -m unittest discover -s scripts -p 'test_memory_cascade.py'
```

The emulator path is enabled only for the local demo project in the offline workflow. No production migration or deployment was run. The system does not infer that two differently worded claims refer to the same fact. Intentional replacements use an explicit node and version. Receipt checks assume an intact underlying ledger. They do not establish the scientific truth of a replacement, train a model or substitute for independent evaluation.

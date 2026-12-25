# Package 14 · round 7 · closed on 25 December 2026

**Negative independent decision. Package 15 on hold.** [77 original checks](decision-summary.json) · [additional prediction checks](prediction-summary.json) · [audit](audit.json) · [release decision](readiness-after.json) · [execution record](status.json).

The owner authorized the independent assessment. A separate fresh-context author received the task and two public contracts. Isolation relied on instructions in a shared workspace. The author was not a blinded external human reviewer. [Registration](https://github.com/amin076/tital-research/commit/c5414505feaf2d2eeec04ced2fc1d0b0b8056790), [input freeze](https://github.com/amin076/tital-research/commit/20041f0f0c6386b22b3c7f2ea3fd279ef2f4642b) and [only attempt](https://github.com/amin076/tital-research/commit/3870dc66533103a2d0cda38b436f89889a9ef2aa) are recorded in order. No replay, score selection, refit or gate change. Node 24.24.0 with the locked npm install, Python and the same original baseline. Both retrieval workers, forecasting, numerical scoring and behavior ran to completion. The decision returned 1 and the independent accounting completed. No network or model attempts, provider charges, budget violations or unexpected verified claims in either retrieval arm.

## Evidence and controls

Each of 72 questions in 18 clusters required one supporting span and one qualification. All assigned questions remain in the denominator. These synthetic cases are correlated within clusters. [Exact overlap checks](overlap.json) found no matches to the listed prior records. These checks do not exclude thematic overlap or cover every historic file.

| Measure | Original | Candidate | Requirement |
|---|---:|---:|---|
| Completed | 72/72 | 69/72 | 72/72 per arm |
| Qualification in evidence | 34/72 | 31/72 | At least 75% and +10 percentage points |
| Long-document qualification | 22/45 | 19/45 | At least 65% |
| Opposing qualification | 8/12 | 6/12 | At least 75% |
| Supporting evidence | 59/72 | 56/72 | At least 90% and loss at most 5 points |
| Both spans in evidence | 28/72 | 25/72 | Descriptive |
| Both spans in final citations | 23/72 | 25/72 | Descriptive |
| Verbatim citation anchors | 184/184 | 244/244 | 100% |

69 of 77 checks passed. Failed checks include two family losses in opposing evidence and wrong problem execution. 14 questions kept complete evidence, 11 gained it, 14 lost it and 33 had incomplete evidence in both arms. The three incomplete candidate runs, paper-124, paper-133 and paper-165, reported NO_EVIDENCE and empty extraction. The [stage audit](audit.json) counts six spans lost to incomplete runs and another 51 lost at excerpt selection. All 87 retained required spans reached citations. Accurate anchoring cannot correct missing evidence.

All 18 behavioral scenarios passed on both JSON and SQLite, including 208 required and forbidden predicate evaluations across both stores. The 36 executions share scenarios. These are structural checks, not live cloud or semantic validation.

## Additional predictions

The separate assessment used 48 profiles from 12 new mechanism families. Four settings per mechanism, three construction readings plus a reference, then three withheld values. 72/144 strict successes against a minimum of 130 and 24/48 extrapolations against a minimum of 44. The linear control achieved 13/144 and 1/48 respectively. Only the comparator gate passed. Every abstention counts as a failure. All 72 missed targets were empty sets of forecasts across six entire families. There were no mixed forecasts or runtime errors. Six families met every target. The 112/144 developer result was measured on a different population and cannot replace this assessment.

[Full synthetic archive](round7-evidence.zip) SHA-256 `036a8839dc4856b55b3bbb5f2bfa977e286f25e141b0d068da81c16f6226639d`. Includes authored files, submissions stripped of labels, original forecasts and prediction lock, both arms with all states, behavioral outputs, digest manifests and logs. Verify bytes and recompute accounting only with `python3 scripts/test_round7_record.py`. Never execute the closed attempt again. All its inputs are exposed. The [cloud and web verification notes](../../../docs/package14-candidate.md#isolated-storage-verification-and-web-checks) are separate from scientific scoring.

## Original pre-execution instructions, superseded by the permanent attempt


**Historical registration.** [Protocol](round7-pre-registration.json) · [engineering evidence](functional.json) · [offline readiness at registration](readiness.json) · [preceding negative decision](../round6/README.md).

[Candidate 45290e7](https://github.com/amin076/tital-research/commit/45290e735d2b2c2be935adcf603ee25109a4a945) uses document-v2 and the [documented construction settings](../../../docs/package14-candidate.md). It was registered before any new independent problem set. Engineering results belong to this revision. The ledger commit changes no runtime. The operations command checks the candidate in place, so its receipt says baselineChecked=false. A separate preflight including the original baseline passed.

1. Keep the earlier rounds closed. Require approval for a new separate author. Do not start the author or create a marker from this registration alone.
2. Check out the unmodified baseline from the protocol into a separate directory. In the registered branch checkout with locked dependencies run the first command below. Require baselineChecked=true, registered=true and attempted=false. Any change in the registered inputs requires investigation before authoring.
3. A fresh-context author may receive the public task and structural contracts alone. Keep scores, implementation, earlier questions and developer panels out of that context. Commit the separate author's counts and hashes and a freeze binding the three new datasets, author commitment, protocol, software receipts, baseline, candidate and evaluator before executing. Require a clean remote head and one operator. Keep answers away from the workers.
4. The evaluation command below is conditional on the preceding steps. Use an unused output path. Its exclusive attempt marker is permanent. Record it on the branch immediately. Retain exits, denominators, failures and complete synthetic evidence even after interruption. No retry, refit, case substitution or reuse of an exposed panel.
5. Verify the audit and status against the sealed evidence. Copy the exact status.json and audit.json into this ledger before the candidate check with a results directory. Record the complete independent outcome and a new dated operations receipt separately from the registration snapshot. A positive offline decision cannot authorize release or represent a live provider test.

```sh
node scripts/round7-preflight.mjs "$BASELINE"
# Only after approval and committed independent freeze
node scripts/round7-evaluate.mjs "$BASELINE" "$AUTHOR" "$NEW_OUTPUT"
node scripts/research-ops.mjs candidate "$NEW_OUTPUT"
```

The operational check is read-only and returns 2 on HOLD. [Package 15 boundaries](../../../docs/package14-candidate.md#release-evidence).

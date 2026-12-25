# Choosing a measurement when explanations compete

24 December 2026 · Priority 3 · Synthetic development only

The [protocol](../src/director/protocol.mjs) now exposes a local, opt-in decision rule through registration, next observation and the research agenda. The [designer](../src/director/rivals.mjs) identifies disputes in predictions for held targets. The existing symbolic grammar supplies candidate laws. This work changes experiment selection and falsification. It does not add a universal law generator or confer scientific approval.

## What happened in development

For each of 72 synthetic profiles, three measured values and a known reference generated a frozen set of positive-response laws. The worker verified that the original three-reading V3 procedure, with no probe settings, produced the same expressions, coefficients and target predictions. The first process wrote all forecasts and choices before the meter answered any requests. A second process reopened the ledger and applied at most one requested observation. Python computed the three target answers per profile only after both outputs were locked. No model calls, cloud data, production jobs or closed evaluations were used.

| Outcome | Three readings | Separate arm with up to one probe |
|---|---:|---:|
| All remaining predictions within absolute error 0.01 | 39/216 | 86/216 |
| Mixed right and wrong predictions | 155 | 77 |
| Nonempty set with no correct prediction | 22 | 20 |
| No remaining prediction | 0 | 33 |
| All correct at the extrapolation target | 1/72 | 4/72 |
| All three targets correct for the profile | 1/72 | 4/72 |
| Measurement cost in synthetic units | 216 | 357 |

Only the first row is a target success. The second arm added 71 measurements costing 141 units in total. The known reference was common to both arms. One profile had no relevant disagreement. The designer requested p6 in 60 profiles, p4 in six and p7 in five. There were 49 gains from mixed to all-correct and two losses from all-correct to empty. Both losses occurred at the first target in shoulder variants 2 and 3. Ten mixed targets became complete misses. Failures remain in the [all-case report](rival-study.json).

The extra observations left 56 profiles with competing predictions, five without a material target disagreement and 11 without a surviving law. All six turn profiles lost their entire candidate set. An empty set warrants checking the measurement, reference, tolerances and missing mechanisms. Agreement can also hide a missing law. The system cannot diagnose a wrong consensus from measurements it has never made.

The profiles share twelve developer-written generating families. These results compare two different measurement budgets. They cannot isolate the advantage of this selector over a different equally funded strategy. The fourth observation never contributes to the three-reading score. The [round 6 decision](../evaluation/scientific-results/round6/README.md) and the release hold remain unchanged. No independent generalization claim is supported.

## Using the rule

Use the existing scaling interface with RATIO_SCALE_V3, measured runtime settings and a fixed reference. The induction field is illustrated below. See the [complete synthetic registration](../scripts/rival-study.mjs). Three explicit fit IDs and at least two distinct probe IDs are required. Every other declared setting is a held prediction target. Reserve the cost and attempts for two post-fit checks even when evaluating only one. Existing transfer and fixed diagnostic protocols retain their own rules.

```json
{
  "kind": "SEGMENTED_RESPONSE_V3",
  "fitIds": ["f0", "f1", "f2"],
  "discrimination": {
    "kind": "TARGETED_RIVALS_V1",
    "probes": ["p0", "p1", "p2", "p3", "p4", "p5", "p6", "p7"]
  }
}
```

1. Freeze all fit-compatible laws. Proposed settings must not supply knots, constrain the fit domain or discard a rival. Skip a probe if any surviving law is undefined there.
2. Group identical prediction vectors over targets and remaining usable settings. Preserve every law ID. Two patterns compete if they differ by more than one registered target tolerance somewhere. A disagreement identifies sensitivity to the choice of model. It does not imply only one model can be right.
3. For each affordable probe, count competing pairs with disjoint closed measurement intervals. Touching intervals overlap. Ignore probes separating no target-relevant pair. For every possible reading, bound how many conflict pairs could survive together. Rank by guaranteed conflict eliminations per cost, then separated pairs per cost, then lower cost and stable ID. These are counts under the frozen assumptions, not probabilities.
4. Return the planned setting, conditions, measurement units, cost, falsification rule and a witness pair in the induction rivalry plan. Record its experimentSHA256 alongside forecastSHA256. The digest binds the receipt prefix, plan and forecast. On restart, reconstruct the choice using only prior receipts. An unplanned or stale reading goes to review and cannot remove a rival. Identical retries charge once.
5. Exclude every law whose absolute residual exceeds tolerance. Preserve prior forecasts, target IDs, competing law IDs, cost and rejected readings. An empty fit and rejection by a later observation have different diagnoses. An exhausted budget or overlapping intervals can leave a dispute unresolved. No extra observation or new protocol is initiated automatically in production.

## Reproducibility and negative results

The [compressed trace](rival-study.jsonl.xz) contains five JSON lines in order, carrying fit triples, frozen protocol ledgers and predictions, requested measurements, updated receipts and diagnoses, then held answers. The [Python audit](../scripts/rival_audit.py) independently enumerates interval outcomes, compares costed choices, verifies survivor identities and recomputes the scores. It reads only this development trace. For a fresh development run use a new directory.

```sh
python3 scripts/rival_audit.py
python3 scripts/test_rival_audit.py
node --test test/rival-design.test.mjs
python3 scripts/rival_panel.py output/new-rival-development
```

- An early distant-probe test reduced 114 baseline laws to 111 without any new observation. The domain fix preserves all 114 and leaves that probe unused.
- The initial test harness shared a mutable probe list between configurations. Two tests failed after a malformed registration. Fresh copies now isolate each registration.
- A presumed second measurement was unaffordable. The seven-unit control retains 31 laws and 212 conflicts, then stops. A separately registered eight-unit test exercises the second receipt and stale-plan rejection. No study arm received this increase.
- The first integration commit [92a83cc](https://github.com/amin076/tital-research/commit/92a83cc7b8f19b0da6263dcc90127fa7986223b6) missed the new runtime module in the build context, stage list and image recipe. [Two packaging failures](https://github.com/amin076/tital-research/actions/runs/51516780484) and the [failed image build](https://github.com/amin076/tital-research/actions/runs/51516780515) are preserved. The follow-up includes only the new runtime module in those lists. The local reduced dependency set lacks the Firestore client, so use the full workflow for isolated image imports.

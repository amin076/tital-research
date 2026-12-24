# R09 · Error detection and probability of strict success

Development protocol, 24 December 2026. Related to delivery 5, 8, 10 and 14 in the [scope map](delivery-status.md). This is an internal synthetic comparison. It cannot certify a scientific claim, replace independent validation, reopen an evaluation or enable release.

## Fixed before scoring

* Use one TREND run per specimen. Each six-specimen series has three full searches. All reporting policies see the identical frozen forecast, eight construction readings and up to two challenges. Reserve and charge both challenge slots. When fitting stops early the meter takes the remaining readings at unused probes in ascending index order and archives them separately. Those readings are not training features, challenges for an empty model or new evidence for a claim. Account for them separately. Every specimen costs ten synthetic readings. Four hidden noiseless targets are evaluation labels only.
* Use 80 new series, each with a separate trajectory and grid. Series 0–39 are calibration only. Freeze the fitted model before collecting the outcomes of series 40–79. Test the first 32 evaluation series on the same eight disturbance categories with new parameters, the last eight on new response or measurement departures. Never split a series between calibration and scoring. Labels are generated only after the corresponding worker exits. No new independent round.
* Keep strict success unchanged. Every remaining prediction must be within 0.01 of the target, with at least one survivor. Model the chance of this event **only** for conditional agreements. Keep disagreements and empty sets in the full coverage denominator. Use a separate outcome audit after scoring. No online fitting on evaluation labels.
* Compare all agreements, the existing PROVISIONAL heuristic, and a veto on that heuristic at estimated success below 0.95. Retain all older cautions. Estimate probabilities with a fixed ridge logistic model on observable diagnostics including near-rejected alternatives. Compare Brier loss to the constant calibration-set agreement success frequency. Report equal-width 10-bin calibration error, coverage, incorrect retained, correct withheld and errors caught. Use series resampling for uncertainty. Small groups and correlated targets limit conclusions.
* Treat the veto as promising only if it has a lower observed error fraction among reported values than the existing caution, retains at least half of its correct values and improves Brier loss against the constant on all evaluation agreements. No reports or an undefined comparison cannot pass. This decision is descriptive development evidence only. Preserve the first result even if the screen fails. No change to the acceptance gates or default policies.

## Calibration freeze

The first 40 series include 240 specimens. Of 960 targets, 569 were conditional agreements and 499 of those met the strict rule. The calibration-only rate is 499/569. The 418 challenges and 62 reserved-only readings cost 480 in addition to construction. No calibration result is a claim of transfer.

The [advisory](../src/director/response-confidence.mjs) uses an intercept, extrapolation flag, worst challenge residual, spread, nearest reading and nearest challenge distances, disagreement from alternatives rejected within 1.5 tolerance units, departure from local linear interpolation, best maximum residual, survivor count, revision caution, weak signal and distance from the reference. Continuous features are scaled and bounded. Near misses are excluded from all scientific predictions. A 1.5 ridge penalty on slopes only is fixed. The fit uses Newton steps and stores weights rounded to ten decimals. Fit evidence is in [0](r09-0.jsonl.xz), [1](r09-1.jsonl.xz), [2](r09-2.jsonl.xz) and [3](r09-3.jsonl.xz).

Only the specific synthetic meter and grid envelope are in scope. A valid reporting context requires the TREND policy, ratio reference, ten unit costs, matching method and two successful challenges. An agreement probability estimates a bounded event under a synthetic distribution. It has no interpretation for a general textual claim, a causal mechanism or an unseen instrument. No agreement means no probability. Earlier cautions are never lifted. A delayed reference must match the report lock and target. The audit checks both extremes of the frozen range without changing it. Digest binding cannot authenticate the reference. No automatic promotion or memory rewrite.

Reproduce the calibration with python3 scripts/confidence_audit.py. The fitted model is frozen before test collection. The evaluation phase uses the exact same fit, threshold and feature definitions.

## First comparison · failed

[Full scorecard](confidence-results.json) and locked traces [4](r09-4.jsonl.xz), [5](r09-5.jsonl.xz), [6](r09-6.jsonl.xz), [7](r09-7.jsonl.xz). The model and data plan were frozen at 60b43e0. Both code workflows passed there with 696 Node and 66 Python tests. The comparison used 240 further specimens, with 1,920 construction readings, 409 executed challenges and 71 separately logged unused-slot readings. All reporting rules used the same 120 full searches. The worker strictly succeeded on 446/960 targets. There were 308 empty outcomes. Reporting did not improve these forecasts.

| Output rule | Shown | Wrong | Correct | Share of all targets |
| --- | ---: | ---: | ---: | ---: |
| Any conditional agreement | 484 | 83 | 401 | 50.42% |
| Prior caution | 195 | 27 | 168 | 20.31% |
| R09 probability screen | 35 | 0 | 35 | 3.65% |

The screen identified all 27 errors in prior provisional answers but flagged another 133 correct answers. Only 16.88% of its new warnings corresponded to an actual mistake. Retaining 35 of 168 correct provisional answers failed the required minimum of 84. Observing zero errors among just 35 outputs gives no guarantee. All 27 errors remain in the scorecard.

Brier loss on agreements was 0.12747 versus 0.14443 for the constant, with ten-bin expected calibration error 0.04361 versus 0.04846. The paired 2,000-resample series bootstrap produced descriptive 95% intervals for the Brier difference of −0.03035 to −0.00556 and for the screened minus prior error fraction of −0.2194 to −0.0728. Resampling does not generate unseen errors when the original screened count is zero. On new departure types the model's calibration error was 0.16274 versus 0.15788 for the constant. The improvement did not transfer consistently. Gain errors alone account for eight prior mistaken provisional answers.

## Bounded follow-up plan

The model estimated agreement success on a broader set than the provisional subset it ultimately filtered. For one further comparison, recalibrate logits only within prior provisional answers, with out-of-fold scores from the original 40 calibration series. Leave the four test archives above out of fitting. Leave all other probabilities and earlier cautions alone. Use five folds of eight whole series, a single logistic intercept and nonnegative slope with unit penalty towards slope one. No change to 0.95, 0.01, the prior caution, the ten readings or the three fixed decision conditions. Compare the original and adjusted models on the same 40 fresh series with new grids, alternating disturbance orders and the same 32/8 split. Report calibration within the affected subset as well as overall. Stop after scoring, regardless of the result. No promotion, release or independent acceptance.

## Final comparison and stop decision

**Both advisory rules failed the coverage condition.** Keep the existing decisions unchanged. This bounded work item ends here. An optional diagnostic is available with each closed TREND preview. Neither score is a verified probability, a gate for reviewed facts or a release decision.

[Follow-up scorecard](confidence-followup.json) and traces [8](r09-8.jsonl.xz), [9](r09-9.jsonl.xz), [10](r09-10.jsonl.xz), [11](r09-11.jsonl.xz). The plan was committed in c7ca4cd. The original calibration series generated 220 provisional out-of-fold scores, 194 correct. The logit adjustment had intercept −0.6101213732 and slope 1.2102670898. The test phase used another 240 specimens, with 1,920 construction measurements, 414 challenge readings and 66 separately recorded reservations. Worker performance was 549 strict successes out of 960 targets with 220 empty outcomes. All rules saw identical readings, forecasts and 120 full searches. The earlier test set was excluded from fitting. The two test panels differ, so do not compare their raw counts as a treatment effect.

| Output rule | Shown | Wrong | Correct | Share of all targets |
| --- | ---: | ---: | ---: | ---: |
| Any agreement | 579 | 67 | 512 | 60.31% |
| Prior caution | 267 | 20 | 247 | 27.81% |
| First model | 72 | 0 | 72 | 7.50% |
| Group recalibration | 74 | 0 | 74 | 7.71% |

Both screens flagged the 20 mistakes among the 267 provisional answers. Of 193 additional warnings from group recalibration, only 20 were justified by an actual error. The other 173 suppressed correct answers. Retaining 74 of 247 (29.96%) missed the minimum of 124. On the 192 targets with novel departures the adjusted screen kept only four answers. Correct and incorrect predictions, abstentions and dropped predictions are preserved. This is a poor basis for automating acceptance.

| Calibration measure | Constant | First model | Group recalibration |
| --- | ---: | ---: | ---: |
| Brier loss, 579 agreements | 0.10238 | 0.09057 | 0.09316 |
| Ten-bin calibration error, agreements | 0.00731 | 0.04755 | 0.05544 |
| Brier loss, 267 prior provisional answers | — | 0.06345 | 0.06907 |
| Ten-bin calibration error, prior provisional answers | — | 0.04330 | 0.05985 |

The grouped rule gained two correct responses while worsening both probability metrics within its target subset. Its paired bootstrap interval for the Brier difference against the constant was −0.02254 to +0.00432. Assigning different scores can reduce mean squared error while making the bin-level agreement between stated confidence and observed frequency worse. Neither is a certificate of calibration. Grouping is by series. The new disturbances still use synthetic generators from the same developer. Independent reference grading remains open.

A regression test with a reversed ranking exposed overflow in the calibration solver. The constrained boundary check, bounded steps and stable sigmoid restored the intended behavior. Refitting produced byte-identical frozen coefficients. The prediction runtime, data generator, weights, test readings, thresholds and comparison rules did not change during scoring.

### Recheck locally without gathering more data

Run from the repository root with the project's Node and Python environments. The audits verify raw observations, unused reservations, survivor bounds, response history, report and reference bindings, folds, scores and series-level resampling. The delayed check requires an independently supplied reference in actual use. Synthetic references here do not establish external validity.

```sh
python3 scripts/confidence_audit.py --evaluate
python3 scripts/confidence_followup.py
python3 scripts/test_confidence_audit.py
node --test test/response-confidence.test.mjs test/response-change.test.mjs
```

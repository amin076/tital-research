# Round 6 scientific evaluation · 24 December 2026

**Failed.** The run is complete and closed. Eight of 77 [registered checks](decision-summary.json) and all three [additional prediction requirements](prediction-summary.json) failed. [Readiness](readiness.json) remains on hold. No trial was repeated, removed or rescored with different rules. Round 5 remains a separate negative decision. Generalization to new scientific problems has not been established.

## Registration and independent authorship

* The [protocol](round6-pre-registration.json) was registered in [38ab858](https://github.com/amin076/tital-research/commit/38ab8582d04daddcb8d1de0679ee50db5aa34348). The user specifically authorized independent round 6. A separate agent in a fresh context created fictional English questions, events, gold annotations and response functions using the assignment and structural contracts. The author had no implementation or scores. This provides separation within the same system. It does not provide external replication.
* The [author commitment](commitment.json) and [freeze](freeze.json) were [committed before scoring](https://github.com/amin076/tital-research/commit/43839967f5892e73483e071193e72e46cfaafb38). Only counts and hashes were supplied to the implementer before the freeze. [Exact matching](overlap.json) subsequently found zero repeated questions or documents against 360 earlier development and evaluation questions, zero repeated event payload sequences against 72 and zero repeated seven-point vectors against 48. Semantic novelty is not established by this test.
* [One attempt](attempt.json) with the [registered runner](../../../scripts/round6-evaluate.mjs). Its marker was [published while the run was active](https://github.com/amin076/tital-research/commit/36da5458f43f9105e2f1abc9d6cff4c7fbf8319e). The original 4d2c041 and candidate b8e8649 with document-v1 used byte-identical blinded inputs, a single cycle, at most three sources and per-source limits of 18,000 selected characters and two excerpts of up to 480 characters each. The source, evaluator and script identities matched before and after execution.
* The [functional receipt](functional.json) belongs to the registered candidate. [608 Node and 28 Python tests](https://github.com/amin076/tital-research/actions/runs/51421294889) and [infrastructure checks](https://github.com/amin076/tital-research/actions/runs/51421294922) passed. Locally the experiment used Node 24.24.0, Python 3.12.16 and the official Zod 4.4.3 source transformed by Node. The independent known-answer smoke and 40 local harness and control tests were excluded from scoring.
* Both retrieval arms and the forecast and scoring processes finished with exit code 0. Behavior and the main decision returned 1. The [record audit](audit.json) reconciled all outcomes and preserved every failure. The [exit record](status.json) binds both decisions to their original file bytes. No measured network attempts, model calls, provider charges or excerpt budget violations occurred in either arm. All findings remained insufficient and pending review.

## Evidence retrieval

Each of 72 questions required one supporting statement and one qualification. All 72 remain in the denominator of each arm. Values are paired on the same questions.

| Measure | Original | Candidate | Requirement |
|---|---:|---:|---|
| Completed | 71/72 | 71/72 | 72/72 in each arm |
| Both spans in excerpts and final citations | 45/72 | 52/72 | descriptive |
| Qualifying evidence | 49/72 (68.06%) | 53/72 (73.61%) | ≥75% and gain ≥10 percentage points |
| Qualifying evidence in long cases | 21/36 (58.33%) | 22/36 (61.11%) | ≥65% |
| Qualifying evidence in opposing cases | 10/12 | 10/12 | ≥75% |
| Supporting evidence | 62/72 (86.11%) | 66/72 (91.67%) | ≥90%, loss ≤5 points |
| Required spans selected into passages | 141/144 | 141/144 | descriptive |
| Required spans in final citations | 111/144 | 119/144 | descriptive |
| Verbatim citation anchors | 154/154 | 187/187 | 100% |

The **5.56 percentage point** increase for qualifications fell short. Five improved and one worsened. The registered 4,000 resamples of 18 declared clusters give a descriptive interval of 0 to 11.11 points. Each long volume recurs across several clusters. The 36 long cases use only six long documents, so the interval may understate uncertainty. No family lost qualifying evidence on average.

| Family | Original | Candidate |
|---|---:|---:|
| scope | 6/12 | 7/12 |
| shared provenance | 11/12 | 11/12 |
| opposing evidence | 10/12 | 10/12 |
| causal alternatives | 5/12 | 7/12 |
| memory revision | 9/12 | 9/12 |
| wrong problem execution | 8/12 | 9/12 |

Eight previously incomplete cases became complete, 44 stayed complete, 19 stayed incomplete and one regressed. In the regression, `9fb7c1cae248629c131f`, the candidate retained the outward travel time and lost the warning that the return journey had never been timed. Exact quotation does not establish that the answer covers the question.

Of 25 missing candidate spans, 20 first failed at excerpt selection (16 qualifications and four support spans), three at passage selection and two at execution. Both arms had the same incomplete opposing-evidence case, `3e25ac7278f8b9b012b6`. Both fetched the two sources, selected their text and returned zero excerpts with NO_EVIDENCE. The question asked for village-wide accuracy from conflicting volunteer samples. Insufficient grounds for a conclusion do not remove the obligation to retain the competing observations. All 119 retained spans made it into citations.

## Memory and correction scheduling

Ten of 18 scenarios passed on each of JSON and SQLite. The same eight failed on both stores. The 36 executions represent 18 scenarios in nine clusters. All 203 event expectations per store were met, including 18 expected errors per store, with zero non-atomic errors. There were 32 failed required checks out of 366 and 16 failed forbidden checks out of 160 across both stores.

The 48 failures were all queue predicates. Each failed execution expected a corrective target with a particular reason and exactly one task for that target. Its active queue was empty. Both stores agreed on every predicate. All eight failing scenarios tested the queue without a PLAN_NEXT event. Both scenarios that explicitly requested a correction target and invoked PLAN_NEXT passed. The [event harness](../../behavior.mjs) calls low-level mutation functions and restores state directly. The [supervisor](../../../src/director/supervisor.mjs) synchronizes corrections on scheduling and preparation. [Application controls](../../../src/director/research-controls.mjs) can also synchronize during mutations. These observations locate a timing mismatch. They do not prove permanent memory loss or what a later tick would do. No event was inserted or reinterpreted. The event vocabulary does not directly manipulate operator pause or budget exhaustion, so this run alone cannot establish those controls.

## Blind numerical prediction

The forecasting process received three values at 0.5, 1.5 and 2.5 and a fixed reference of 1 at 1. It had no family identifiers or test answers. Predictions were locked before the withheld values were scored, without a fourth reading or refit. All surviving expressions had to agree with the answer within 0.01 absolute error. An empty set counts as failure. Parameter variants and targets within a profile are dependent.

| Withheld input | All correct | At least one correct | Linear control |
|---|---:|---:|---:|
| 0.75 | 4/48 | 28/48 | 14/48 |
| 2 | 4/48 | 30/48 | 8/48 |
| 3.25, extrapolation | 2/48 | 24/48 | 2/48 |
| Total | 10/144 | 82/144 | 24/144 |

The minimum counts were 130 overall, 44 extrapolations and at least as many overall as the control. All three requirements failed. Of 134 missed targets, 72 had a mixture of right and wrong predictions, 27 had no survivors and 35 had predictions with no match. There were zero forecast execution errors. Selecting an explanation after seeing the answer is inadmissible. Only two of 48 profiles met tolerance at every target.

| Family, 12 targets each | All correct | Mixed | No forecast | Linear |
|---|---:|---:|---:|---:|
| arm separation | 0 | 6 | 3 | 5 |
| finite inventory | 0 | 7 | 0 | 1 |
| forced displacement | 7 | 5 | 0 | 2 |
| fringe visibility scan | 0 | 0 | 3 | 0 |
| parallel filters | 2 | 10 | 0 | 1 |
| planar subtense | 0 | 12 | 0 | 3 |
| radial annulus | 0 | 0 | 9 | 0 |
| remote diffusion | 0 | 5 | 3 | 1 |
| shell resistance | 0 | 12 | 0 | 3 |
| slit scan | 1 | 1 | 3 | 0 |
| spectral window | 0 | 2 | 6 | 1 |
| tilting probe | 0 | 12 | 0 | 7 |

[Per-case results and all missed inputs](prediction-summary.json) accompany the full record. These synthetic responses provide evidence against relying on the current three-reading procedure for this range of mechanisms. No universal inference about scientific research follows.

## Preservation and verification

[Evidence archive](round6-evidence.zip) · SHA-256 `11af1330259295440eb33ef64ce2e66f090a20d41295c409b0ef983756c67b49`. Contains the authored fixtures, generators, AUTHORSHIP.md, the blind packet, 144 raw retrieval outputs, saved states, behavior records, model alternatives, prediction lock, both complete decisions and audit trail. All material is now exposed. Do not run a new independent test on it. Run `python3 scripts/test_round6_record.py` from the repository root to verify the stored bytes, test assignments and numerical arithmetic without launching any experiment. The readiness monitor accepts a directory containing the extracted decision, response results, audit and status. Its exit 2 is the expected release hold.

Future development should specify when a correction task must be observable, preserve qualifications when the answer is uncertain and evaluate whether a separately budgeted discriminating measurement resolves conflicting numerical hypotheses. Use new development data. Keep both negative rounds unchanged. No merge, deployment or paid inference is authorized.

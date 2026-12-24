# Learning from failed response hypotheses

24 December 2026 · Synthetic development · No release decision

[Solver](../src/director/mechanisms.mjs) · [Test cases](../test/mechanism-search.test.mjs) · [Full scorecard](shape-results.json) · [Audit](../scripts/shape_audit.py) · [Initial trial](shape-trial.jsonl.xz) · [Corrected comparison](shape-final.jsonl.xz) · [Stress comparison](shape-transfer.jsonl.xz)

## How to use the development path

The [registration example](../scripts/shape-worker.mjs) calls the same protocol functions as the scientific controls. In research_propose_scaling choose RATIO_SCALE_V3, SEGMENTED_RESPONSE_V3, explicit fitIds, actual settings and a fixed reference. Set induction.mechanism to SHAPE_SEARCH_V1 with series, epoch, policy and a pool of unmeasured probes. Supply distinct registered targets outside both fit and probe sets. Use research_register_protocol. Each research_next_observation returns the next construction ID or a locked challenge. Submit only its requested measurement with research_record_execution, including the forecast and experiment digests after construction. Inspect induction.ranges and status. No new network service or automatic sampling is enabled.

The solver normalizes by the reference, profiles the linear coefficients by orthogonalization, searches nonlinear parameters on bounded grids and refines separated minima. It keeps compatible alternatives for frequency, damping, local peak, smooth or abrupt transition, slope break, cubic and saturation. A jump can occupy a gap between observations. The candidate edges show ambiguity, not a confidence interval. A response indistinguishable from a straight line does not justify estimating a frequency. Each surviving expression retains its parameters, all predictions and fit error. Predictions are frozen before challenges. A new challenge can eliminate a law but cannot train it. Invalid runs are retained for review.

The planner counts conflicts that affect at least one target. It rewards separating more such pairs beyond two tolerance radii, sampling near uncovered targets and covering new settings per unit of cost. Repeated exact predictions count once in the design score. Further options use up to six earlier compatible completed profiles with no shared declared artifacts, clusters or ancestors. A change of series context, grid, conditions, instrument or epoch prevents reuse. The ledger reconstructs lessons at registration time, before current outcomes. A missed check or a refuted class can increase the priority of a probe. A failure to construct any candidate can justify a wider grammar on another specimen. Lessons contain no target labels and never discard a current model. These are changes in procedure, not neural weight updates.

## Results

Each profile has eight construction readings and up to two challenges under a ceiling of ten units. Four unseen settings include one extrapolation. The same developer authored the generators and solver. The worker receives no generator name or target answers. Each plan is written before its measurement and the answer file is emitted after exit. The simulation uses no external service. These are different budgets from the earlier three-reading experiments. Direct historical score comparisons would be misleading.

A strict success requires a nonempty set of survivors and every prediction within 0.01 of the target. Mixed predictions, complete misses and empty sets remain separate. A profile can have good targets and still miss other targets. Empty sets score zero. In the JSON, each string covers t0 to t3, with A for strict success, M for mixed, N for all wrong and E for empty. V3_subset is the pre-existing law subset filtered on FIXED readings, not a separately executed arm.

| Panel | Policy | Strict | Mixed | All wrong | Empty | Extra readings |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Initial 72 | Fixed extremes | 183 | 25 | 8 | 72 | 112 |
| Initial 72 | Designed or memory, each | 175 | 14 | 7 | 92 | 107 |
| Corrected 72 | Fixed extremes | 183 | 27 | 6 | 72 | 112 |
| Corrected 72 | Designed or memory, each | 187 | 15 | 6 | 80 | 110 |
| Corrected 72 | Recovery | 227 | 15 | 6 | 40 | 130 |
| Stress 48 | Fixed extremes | 36 | 2 | 6 | 148 | 28 |
| Stress 48 | Designed | 34 | 0 | 6 | 152 | 26 |
| Stress 48 | Memory | 28 | 0 | 4 | 160 | 24 |
| Stress 48 | Recovery | 68 | 0 | 4 | 120 | 50 |
| Stress 48 | Broad | 78 | 0 | 6 | 108 | 60 |

The initial trial missed a narrow pulse and proposed unnecessary oscillations on a line in separate unit checks. The corrected version adds observed centres to the grid, stops complex fits on linear input, tracks failures to construct any explanation, and attributes each later refutation to classes still active at that point. The corrected 72 reuse the initial fixtures and are not additional independent observations. The [implementation checkpoint](https://github.com/amin076/tital-research/commit/cf0528970a85d69d0b873c2bebd74b87f88834ea) passed both workflows with 663 Node and 45 Python tests.

On the corrected panel, design gained 11 targets and lost seven against FIXED. LEARNED changed three probe sequences with no net score change. RECOVERY added 40 strict successes on shifted frequency and saturation plus oscillation with 20 more readings. The first failure in a series has no precedent. BROAD can try those same extra expressions whenever the basic fit is empty, even without prior failures.

The [additional fixtures](../scripts/shape_transfer.py) exposed a cold-start loss of four targets on profile 0. Two other profiles (38 and 39) lost three strict targets each because memory selected measurements that rejected every remaining candidate. Keeping this negative evidence is important even when it lowers a score. Recovery used fewer readings than BROAD, but no advantage in generalization is established. Both missed amplitude changes, soft clipping and beating. Neither high agreement nor rejection identifies a causal mechanism. Unobserved narrow events and extrapolation remain particularly uncertain.

## Composition after a failed series

[New development profiles](../scripts/shape_composition.py) · [Complete traces](shape-composition.jsonl.xz)

A later development comparison uses 42 additional profiles, seven groups of six with the same grid and budget. The two composing policies require eight fitting readings. Both start from the complete BROAD roster and use the same challenge ranking as BROAD. They keep alternatives under the original tolerance. The search generates two-component expressions from sine, cosine, hyperbolic tangent and hinge terms, including repeated components. It also explores two abrupt changes and a changing amplitude on a varying phase. A new component must be numerically resolved on the construction readings. Families, centres and frequencies are bounded. The solver cannot discover arbitrary new physics.

PAIR runs this search on every profile. REVISE uses the ledger to open it only after exhaustion in a compatible earlier specimen. The current roster must be empty or include a class refuted in that earlier failure. An earlier failure never removes a law. This isolates the decision to spend more computation from the previous policy's probe-risk bonus. The earlier search and its negative results remain available. None of these policies is activated by default.

| Policy | Strict / 168 | Mixed | All wrong | Empty | Whole profiles / 42 | Extrapolation / 42 | Checks | Pair searches |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Fixed | 42 | 1 | 5 | 120 | 9 | 10 | 28 | 0 |
| Broad | 53 | 1 | 6 | 108 | 10 | 10 | 38 | 0 |
| Revise | 113 | 1 | 6 | 48 | 25 | 25 | 70 | 21 |
| Pair | 139 | 4 | 1 | 24 | 31 | 32 | 75 | 42 |

Each policy additionally spent 336 construction readings. REVISE used 841,536 candidate projections compared with 1,177,879 under PAIR. These count numerical trials, not wall time, money or model consumption. REVISE recovered 60 strict targets relative to BROAD at 32 more readings. Always composing added another 26 targets for five further readings and 21 additional searches. Both missed every target on overlapping peaks. PAIR made 24/24 strict predictions on drifting amplitudes, 24/24 on two-tone responses and 23/24 on double changes. Neither target counts nor exact recovery on a synthetic family proves mechanism identification.

### Allocation diagnostic

The auditor verifies that for each profile the REVISE decision selects an identical forecast roster, measurements and survivors to its corresponding BROAD or PAIR branch. It then uses dynamic programming to count all 538,257,874,440 ways of assigning 21 PAIR searches to 42 profiles using the two locked memory-free branches. The uniform mean is 96 strict targets. Among the 3,432,198 allocations also using exactly 70 follow-up readings, the mean is 117.23 with a range of 113 to 135. REVISE obtained 113. Always pairing when BROAD has no fit would give 117 at 22 searches and 73 readings. This arithmetic is exploratory. Realized cost depends on observed results. Matching it after opening the answers is not a prospective policy or a significance test.

Use PAIR as the accuracy comparator, and retain the history policy as experimental. Compare adaptive scheduling to simple budgeted policies on disjoint future fixtures including close peaks, prior regime changes, noise and irregular sampling. Report complete rejection and wrong agreement separately. Keep every current failure and the original release hold.

## Verification

The compressed files contain chronological worker messages followed by the target matrix. The audit rechecks hashes using the originating serializer, the meter, prior lessons, search triggers, prefix identity, costs, every survivor and envelope, and recomputes the strict results without running a solver. It reads development records only. No selection of a favorable law after seeing answers is permitted.

```sh
python3 scripts/shape_audit.py
python3 scripts/test_shape_audit.py
node --test test/mechanism-search.test.mjs test/rival-design.test.mjs test/expansion.test.mjs
python3 scripts/test_round6_record.py
```

The [independent failure](../evaluation/scientific-results/round6/README.md) is closed. The [operations gate](remaining-packages.md) remains on hold. No independent rerun, production validation, deployment, paid inference or merge.

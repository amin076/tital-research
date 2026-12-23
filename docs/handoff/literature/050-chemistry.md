# Benchmark design, confidence and scientific computing

These records cover extracted main text with specific result checks. They do not certify reproduction or inspection of every illustration and supplement. Each second paragraph proposes synthetic tests for Tital.

## 735 · [Nop et al. v3](https://arxiv.org/pdf/2407.18388v3)

Sections 3–4 and Tables 1–3 compare four representations. On advanced topology classification the crystal graph network reports 80% versus a reconstructed boosted tree’s 76% and majority prediction’s 49%. For space groups even the best network scores 79% where geometry supplies the answer. The paper collapses agreeing near duplicates, excludes disputed ones, and describes training to maximize test accuracy. This weakens transfer claims. Its v3 title changed.

Group aliases before splitting and quarantine disputes for separate scoring. Fit fallback predictions solely on training data, count inputs too large to encode, and compare exact checks with learned estimates on the same cases. Freeze model selection before touching test outcomes.

## 743 · [Pernot v9](https://arxiv.org/pdf/2204.13477v9)

Sections V–VI and Figure 6 compare two nominal 95% uncertainty methods. Both cover 99.5% of observations and rank cases identically. Local interval widths are excessive by factors reaching eight and two respectively. Figure 4d also shows correct pooled coverage coexisting with local failure after uniform recalibration. Subgroup counts limit power. Figure 3 estimates roughly 200 observations to distinguish 90% from 95% at 80% power under its procedure. This is a design-specific estimate.

In Tital distinguish uncertainty for query ordering from uncertainty eligible to qualify a claim. Scale all widths by a constant as a control for identical rankings. Test both pooled and predeclared subgroup coverage and width, preserving counts and inconclusive strata. For standard deviations without distribution assumptions check paired standardized errors and bias. Avoid converting them into nominal 95% intervals by default.

## 720 · [Vinod et al. v1](https://arxiv.org/pdf/2312.05661v1)

Sections 2.1–3.2 and Figures 3–7 combine nested regressors using least squares on validation predictions. With 128 target-level training cases the QM7b mean absolute error falls from 2.73 to 1.4 kcal/mol against fixed coefficients. Removing a low-weight level changes another comparison from 1.421 to 1.431. Gains are small on two molecular dynamics series. Optimization uses 367 additional expensive validation labels. The description fits atomic offsets using all molecules, which raises a leakage concern despite separate final testing.

Compare learned and fixed source weights under equal total labeling cost. Fit offsets only on training groups. Hold out an entire family where the cheap proxy is biased. Confirm usefulness by removing each source before paying for it again.

## 505 · [Ruan et al. v4](https://arxiv.org/pdf/2407.04405v4)

Figures 1–6 reuse common expression subtrees and retain candidates balancing fit and complexity. On R-3, widening the sampled range raises NGGP recovery from 7% to 95%, while PSE stays at 100% (Tables S.12–13). Finding the answer somewhere on a frontier is easier than selecting it blindly. The EMPS experiment uses test rewards for selection. A separate arithmetic discrepancy remains unresolved. Table S.23, PDF page 54, reports 160/400 versus zero for both comparators. My calculation from its 20 equally weighted printed rows gives 221/400 (55.25%). Neither aggregate can be certified from these conflicting figures.

Cache typed subexpressions by data split and domain. Preserve operand order where it matters. Select one finalist on validation data before testing on wider ranges. Recompute aggregate counts and quarantine mismatches with both reported and inferred values retained.

## 748 · [Vinod and Zaspel v2](https://arxiv.org/pdf/2508.15577v2)

Equation 9 ranks candidates by absolute residuals of a separate cheap model on cheap labels. In Figure 2's right panel the authors estimate about 700 acquisitions to reach 5 kcal/mol error versus 1,800 for random choice. Neither variance strategy reaches this in 2,000 acquisitions. Every cheap pool label and repeated prediction still cost resources. Figure 6 tracks normalized quantities against mean error over iterations. That trend cannot establish interval coverage for individual cases.

Test residual ranking, variance and random choice under identical total budgets including repeated scoring. Reverse the cheap model’s reliability in a hidden subgroup. Reserve exploration samples and check for missed exceptions before enabling selective reuse.

## 750 · [Hu et al. v3](https://arxiv.org/pdf/2103.09430v3)

Section 2.2 and Table 5 find that sorting provided candidate tails by training frequency alone reaches 0.75 validation reciprocal rank. ComplEx with combined features scores 0.8637 on the original test. With candidates withheld, Appendix C generates 20,000 candidates per relation and Table 11 gives 0.1761 on the revised development test. Section 3 gives a preliminary 0.1833. Dates, relation balancing, text features and splits also change, preventing attribution of the entire difference to harder negatives.

On a frozen synthetic evidence snapshot run identical queries against sampled distractors, matched distractors and all available records. Add popularity-only and text-only baselines. Report candidate recall ahead of conditional ranking, plus an end-to-end score counting missing candidates as misses.

## 717 · [Yu et al. v4](https://arxiv.org/pdf/2306.09549v4)

Sections 3.2–4 and Tables 1–4 show how test composition can reverse a comparison. Matrix errors for ordinary versus size-extrapolation training are 76.31 versus 72.11 microhartree on different stable test sets. Larger structures contain more near-zero entries. On the common 923 unseen structures the errors become 57.53 versus 72.78. In the smaller dynamic benchmark, withholding molecules instead of geometries raises orbital energy error from 834.47 to 9,719.58 microhartree. Acceleration is reported in solver steps on 50 samples, leaving total cost uncertain.

Keep a common untouched panel for paired comparisons. Split underlying phenomena before generating variants. Evaluate informative components separately from near-zero padding and check the derived scientific quantity, alongside wall time and failed solver calls.

## 707 · [Fu et al. v2](https://arxiv.org/pdf/2506.23008v2)

Tables 1, 3 and 5, §6 and Appendix A.1 expose the gap between step accuracy and final convergence. On the small benchmark, Equiformer leads force prediction at 35.11 meV/Å RMSE. Its reported 70.15% mean progress conditions on accepted energy reductions. Only 19.85% meet the force criterion and 5.26% diverge. The paper separates trajectories across splits, but filters out failed source calculations. Its summary claims over 300 million snapshots while Table 1 counts 298,751,667.

For synthetic research runs report step quality, conditional progress, endpoint success and divergence with each denominator explicit. Preserve failures before filtering. Keep evidence from different measurement procedures separate until their comparability has been tested.

## 741 · [Lu et al. v1](https://arxiv.org/pdf/1906.11081v1)

Equations 3–9 preserve representations from several depths of message passing. Table 1 gives 0.0144 eV mean absolute error on U versus 0.03683 for a blended control described near Figure 3. Some baselines come from prior work. Figure 4's section calls 20.7% of about 134,000 examples large and describes sampling 50,000 large ones. My estimate is only about 27,700 above that cutoff. Another cutoff or repeated sampling could reconcile this. Distance ranges use the whole dataset.

Validate group availability and record replacement before running transfer tests. Derive preprocessing only on training data. Compare direct reuse, adaptation and fresh training at matched target-label counts. Separate evidence at each reasoning depth and test whether combining all depths actually improves unseen-family results.

## 726 · [Chen et al. v1](https://arxiv.org/pdf/1906.09427v1)

Sections 4–5 compare overlapping calculations and benchmark 12 outcomes. Tables 4–5 give stratified versus size-shifted normalized mean errors of 0.0451 versus 0.0655 for distance-aware message passing and 0.1355 versus 0.1808 without distances. All models degrade. Training still includes 5,840 larger cases and targets use whole-sample normalization. Section 4.2 discusses both a systematic method shift and alternative local minima, whereas the conclusion attributes every discrepancy to geometry.

Before combining observations from separate sources, test parser agreement, identifier ordering and measurement protocol on overlapping cases. Keep alternative explanations when evidence cannot isolate the cause. Use training-only normalization and report degrees of prior exposure for each transfer claim.

## 712 · [Monterrubio-Chanca and von Rudorff v1](https://arxiv.org/pdf/2508.20609v1)

Sections II–IV sample by estimated group size before sampling within each group. Figure 2 reports correct order of magnitude in 73% of count estimates. Table III shows distribution distances of 0.260 for ANI-1, 0.485 for QM9 and 0.436 for GDB-13 against separately defined spaces. Exactness ends outside the enumerated regime. Persistent errors for individual groups and differences in feasibility filters limit comparisons. A formally allowed graph need not correspond to a stable system.

Define a target population before interpreting memory coverage. Compare a small enumerable universe against the sampler, separately reporting omissions, rejected cases and frequencies per family. Distinguish fresh tests of generalization from reruns on a benchmark repeatedly used for development.

## 736 · [Westermayr et al. v2](https://arxiv.org/pdf/1811.09112v2)

Sections 2.2 and 4.1, Figures 3–4 and Tables S4–5 use disagreement between two networks to request reference calculations. Population error over 100 fs is 0.057 against the training reference, versus 0.099 between two reference methods. Beyond 10 ps only two trajectories continue to 1 ns. The short comparison cannot validate that full horizon. Both networks share training support. Errors on 770 test cases vary by state, and the reference itself has a suspected discontinuity.

Store validated horizon and independent trajectory count for each prediction. Audit a random subset of agreements and target underrepresented states. Preserve conflicting measurements pending independent checks before replacing a prior with a smoother estimate.

## 739 · [Bartmann et al. v1](https://arxiv.org/pdf/2601.15279v1)

Sections 3–6 pair counting with identifying the exact elements in a graph and vary equivalent encodings, complexity and simultaneous constraints. Over 5,111 questions built from 849 held-out structures, GPT-OSS 120B High achieves 86.1% type validity versus 47.5% correctness (Tables C13 and 1). Table C12 shows eight of ten specialist comparisons below the base score by my count. These tasks test two-dimensional structure alone. Shared inputs make question-level errors dependent. The final appendix examples were clipped after the complete main text and cited tables.

For each synthetic evidence graph ask how many independent observations support a claim, then require the exact IDs. Permute IDs and phrasing while preserving relations. Track valid output, correct count, exact set and joint constraint success separately, grouping uncertainty estimates by graph.

## 747 · [Yang et al. v1](https://arxiv.org/pdf/2602.18479v1)

Figure 3 and §§4–5 use a human-seeded evolving schema, section-level candidate collection, contextual resolution, review and targeted retries before graph insertion. AgentCAT uses Gemini 2.5 Pro for extraction and Doubao Seed 1.8 for graph tasks. Figure 5 reports 82% internal passes across 4,398 sections from 733 papers. Three experts reviewed only 20 papers. Table 2 reports every query executed, yet returned sets were incomplete on 10% of easy and 20% of hard trials across 12 queries repeated five times. Repeats do not expand question diversity.

Require each numerical claim to retain source coordinates, original and normalized units, time, subject and controlled comparison. In synthetic reports separate a control from its outcome across sections, insert a nearby distractor and check for the complete linked record. Permit bounded field-specific repair and log unresolved mismatches.

## 749 · [Abdullah et al. v3](https://arxiv.org/pdf/2411.10254v3)

Sections III–V compare classical and transformed features on synthetic data. Table II shows neural interval coverage of 187/300 versus 185/300. Changing the configuration changes uncertainty estimates without demonstrated predictive gains. Feature count changes with qubit count. Figure 3 and accompanying prose conflict on error scale. For a target bounded in [0,1], conventional R²≈0.79 implies RMSE at most about 0.23 on identical unscaled samples by the variance bound. The prose states about 0.78. The scale or transcription needs checking.

Test metric compatibility before saving a performance claim, recording transform, evaluation population and aggregation. Alter a single factor per comparison. Supply known synthetic outlier labels so changing the count flagged cannot be treated as detection improvement.

## 725 · [Wang et al. v2](https://arxiv.org/pdf/2310.03152v2)

Sections 4–6 and Tables 3–5 separate structure, conditions and mechanism shifts. On RMG Family under covariate shift, baseline RMSE rises from 29.13 to 118.44. GroupDRO still reaches 114.56. The ten-seed summaries use validation-based selection. Comparisons across databases confound shift type with target scale and dataset. Another complication in §4.1 is that sharing any scaffold need not be transitive.

Separate synthetic changes of wording, context and mechanism and score each against its own frozen baseline on identical targets. For data leakage tests include a bridge example sharing different features with two otherwise unrelated cases. Split connected groups, check the remaining overlap and abstain from transfer claims when a single group absorbs the test set.

## 745 · [Ramakrishnan and von Lilienfeld v3](https://arxiv.org/pdf/1510.07512v3)

This review’s Representation section constructs two four-point geometries with identical distance bags and different connectivity. Figure 3 shows good average performance for that descriptor, yet none of thirteen targets reaches the relative error criterion at 40,000 examples. Table I and the surrounding discussion report MAEs of 13.5 for direct regression, 7.2 for PM7 and 4.8 kcal/mol for residual learning with 1,000 examples. All three are comparisons to a computed reference. The results do not establish experimental accuracy.

Give Tital identical bags of evidence terms with opposite assignments of measurements to conditions. Compare a similarity-only ranker, a typed relation check and a correction learned from training errors. Measure collisions and error by unseen relation. Track the baseline evaluation cost and invalidate learned corrections if the baseline changes.

## 738 · [Xu and Zhang v4](https://arxiv.org/pdf/2510.07731v4)

Sections 3–5 distinguish parseability from weighted, order-aligned step accuracy. Footnote 3 reports human corrections for 189 of 196 initial extractions. Tables 19–20 show Qwen-3’s strict weighted score gaining 0.7 points with random demonstrations and another 20.7 with similarity retrieval. With retrieval, adding rationale training to supervised tuning raises the aggregate from 27.4 to 29.2 but reduces out-of-domain scores from 8.1 to 7.8. Shared templates and inconsistent one-shot versus zero-shot labels limit interpretation. This score cannot estimate the proportion of entirely valid chains.

Compare Tital’s retrieval to equal-budget random controls. Keep separate diagnostics for skipped, extra, misordered and unsupported links. Require a verified dependency path and test both an alternate valid path and a memorized conclusion with a missing premise. Hide complete template families.

## 744 · [Xiang et al. v1](https://arxiv.org/pdf/2209.00514v1)

Sections II-A and III-A through III-D select candidates using a fixed similarity kernel before observing labels. With 313 of 251,728 points, density RMSE was 6.2 versus simulated and 19.3 kg/m³ versus experimental values. Expanding to 1,679 improved simulation fit with little external improvement. Different test populations complicate attribution. Figure 4 swaps evaluation members for its random baseline. The printed 0.667% in III-C conflicts with 313/251,728 ≈ 0.124%. The initial rendering had incomplete equations 2 and 5. Follow-up in [v1 §II](https://arxiv.org/html/2209.00514v1) restores both. In Eq. 2 the second product runs over j but the primed factors use i. Verify this index before computational reuse. Eq. 5 scales the normalized similarity by a self-similarity difference factor. The printed percentage in §III-C matches 1,679/251,728 to three decimals, consistent with a possible numerator mix-up. This does not establish its cause.

Compare random and diversity selection at equal label budgets on a fixed synthetic external panel. Vary simulator bias separately from training size. When only internal fit improves, redirect effort to testing assumptions. Record rejected simulations and cap retries.

## 713 · [Liu et al. v1](https://arxiv.org/pdf/2610.13330v1)

Sections 4–6, Table 2 and Figure 3 compare tool agents. The preference-tuned model covers 79.8% of expected tool names on chains of six or seven steps but solves only 44.9% by the language-model judge, versus 43.0% for supervised tuning. Appendix B equation 16 ignores argument correctness, call order and extra calls. Table 1’s ChemCrow/DeepSeek aggregate 72.4 exceeds every listed task score, limiting confidence in the summary.

Use Appendix A’s bounded search for shortcuts on small synthetic graphs. Keep proposed arguments apart from observed outputs, then verify each dependency against timestamped inputs and results. Compare equal-cost plans with all correct names but swapped arguments, delayed observations or an independently valid shorter path. On resume recheck availability before accepting a downstream claim.


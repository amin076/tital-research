# Evidence conflicts and external validity in physical systems

These notes cover the cited revisions’ extracted main text and available tables. Numerical comparisons come from the authors unless explicitly marked as inferences. The second paragraph of each entry proposes a synthetic development test for Tital.

## 506 · [Jiang et al. v3](https://arxiv.org/pdf/2305.08342v3)

Algorithms 1–2 decouple tree search from fitting continuous derivative mixtures, then refine a shortlist. For Burgers with a varying coefficient, Table 8 reports five-run mean MSE of 1.338 × 10⁻⁶ against 9.044 × 10⁻⁴ for genetic programming. Yet Table 7 gives a negative advection coefficient where §3.2 and Table 16 give a positive one. The Hopf rotations in §3.3 and Table 9 also differ in sign. The apparent fit cannot resolve which reference convention was used.

Store equations at the level of a section or table. Inject a sign reversal into one source location. Require an explicit variable transformation or a trajectory test to reconcile the competing laws before merging them. Compare the shortlist with a single winner under the same fitting budget.

## 527 · [Camps-Valls et al. v1](https://arxiv.org/pdf/2010.09031v1)

Sections 3.1–3.4 and 3.6 distinguish blending, acquisition and filling gaps. When observations skew toward low leaf area index, fitting the simulator’s weight to observational likelihood yields RMSE 1.60 versus 1.70 for pooling and 1.72 for observations alone (Table 1). Figure 5’s adaptive sampling comparison varies just two inputs across 4,900 combinations. It does not establish an advantage at high dimension. Figure 7 reconstructs a sensor’s pre-launch interval from other instruments.

Keep measured, simulated and reconstructed values distinct. Reject any claim of independent corroboration by a channel imputed from the same evidence. Vary simulator bias and the number of inputs, then compare learned weighting to pooling on a withheld observation regime at equal sampling cost.

## 545 · [Gao et al. v1](https://arxiv.org/pdf/2501.13329v1)

Section 3 aligns recurrent states with sparse dynamics during training. On one pendulum recording, Table 1 reverses rankings by horizon. ConvLSTM beats SINDy-SHRED for frames 0–100 (MSE 0.00924 versus 0.0170), then loses for frames 200–275 (0.0199 versus 0.00531). Appendix B.4 gives 20 frames of history to baselines and 60 to SINDy-SHRED, with different spatial inputs. Appendix C reports failure at higher Reynolds numbers. Stability past available frames in Figure 23 cannot verify prediction accuracy.

Match observation budgets across methods, withhold entire trajectories and record accuracy by horizon, sensor coverage and regime. Require measured targets for accuracy claims and log numerical stability separately. Keep the coordinate map attached to any latent equation.

## 530 · [Liu et al. v1](https://arxiv.org/pdf/2512.04204v1)

Sections 2.1, 3.1 and 4.3–4.5. The authors search 10,000 symbolic fits after constructing dimensionless features. In the repeater-only second catalogue their selected equation recovers 101 of 119 sub-bursts against 87 for the power law (Figure 10). The comparison of recall across catalogues changes denominators. From Figure 8 I get 86/94 ≈ 0.915 for repeater recall and 0.872 after averaging with non-repeater recall. The first catalogue’s 94 positive observations come from just 18 sources. Bimodality after supervised fitting leaves the physical cause unresolved.

Store denominators, class coverage, averaging rules and parent source IDs. Challenge the evaluator with a positive-only follow-up, repeated sources and delayed label revisions. Reject deductions about specificity, a stable macro score or distinct physical origins from that follow-up.

## 508 · [Jia et al. v3](https://arxiv.org/pdf/2001.11086v3)

Equation 9 limits the energy penalty to ice-free days with a tolerance derived from a simulator. At 0.2% of observations, pretraining cuts RMSE from 4.107 to 2.056 °C (Table 3). At 2%, pretraining on the mismatched martini geometry yields 2.216 versus 2.149 without pretraining (Table 5). The split in §4.1 brackets the test interval with training years and §4.4 uses simulated data spanning it. This is limited evidence for future forecasts.

Vary prior mismatch independently of data scarcity. Record the source of a constraint’s tolerance and its validity window. Compare with and without pretraining on future-only periods with drivers held out too. Preserve any negative transfer by subgroup and report conservation errors separately.

## 549 · [Tripura et al. v1](https://arxiv.org/pdf/2402.17122v1)

Algorithms 1–2 fit an energy model from the first moment and infer noise magnitude from the second moment of the residual. Table 2 reports 0.1441% relative vector error for the pendulum, yet the noise coefficient goes from 0.10 to 0.11, a 10% component error using the displayed values. The wave case has 2.9069% aggregate error. Section 4.3 sets the Duffing cubic coefficient to 5,000 while Table 2 labels 2,500 as truth. That mismatch needs resolution before trusting the recovery score.

Score noise scale and drift independently across fresh simulated paths with matched and mismatched disturbance laws. Derive the equation from the stored energy expression and flag coefficient disagreements with the benchmark. Derived tables sharing a fit should count as one evidence family.

## 535 · [Tripura and Chakraborty v1](https://arxiv.org/pdf/2302.04400v1)

Equations 13–18 use a kinetic basis as reference to exclude a zero solution. Table 5 reports failure to recover the exact basis at 4% noise in the three-atom example and 5% for the three-degree oscillator. Relative errors are shown only after exact recovery. Figure 7 follows the string for 100 s after 1 s of observations. Its caption gives 1,000 Hz where §4.10 gives 10,000 Hz. Neither duration establishes the claimed indefinite accuracy.

Retain failures in the recovery denominator and mark coefficient error as conditional. Test whether a learned local interaction survives a longer synthetic chain with changed couplings. Report the longest horizon actually tested and flag inconsistent sampling rates before reuse.

## 611 · [Cronin et al. v1](https://arxiv.org/pdf/2211.01363v1)

Table 1 pools many mobile recordings around estimated frequencies. Figure 3 reports agreement of at least 0.94 for identified shapes against fixed sensors, yet two modes in one application were unreliable. Figure 4 finds speed associated with quality on one dataset (F = 80.15, p < 0.0001), with no significant association on another. Resampling the same observations 100,000 times per size cannot supply new sites. Real comparisons address signal shape. The downstream detection example described in Discussion uses simulations.

Log the number of attempted and recovered signals. Test a quality filter learned on one synthetic source against a second where the association reverses. Keep recovery, agreement conditional on recovery and downstream performance as separate claims.

## 539 · [Tripura et al. v1](https://arxiv.org/pdf/2212.09240v1)

Section 4 subtracts an existing model’s predictions and fits sparse corrections. For a cubic perturbation of 100,000, Table 2 reports a posterior mean of 100,000 and SD 0.5587 with the input available, versus 100,074 and SD 124.48 with outputs alone. Different simulation methods complicate attribution to missing inputs. Section 3 specifies posterior inclusion above 0.7 while Figure 5 cites 0.5, so the actual selection rule needs clarification.

Test a local amendment to an existing hypothesis against full refitting and leaving it unchanged. Mask inputs on identical trajectories. Keep the old version, uncertainty and frozen selection rule. Measure false amendments when only measurement noise changes.

## 575 · [Zang and Koutsourelakis v1](https://arxiv.org/pdf/2509.08749v1)

Sections 3.1 and 4.2 separate simulated labels from virtual constraints. PoreFlow achieves lower horizontal conductivity RMSE on familiar inputs (0.0190 versus 0.0273 in Figure 3), yet meets the authors’ extrapolation target on 44% of 50 designs against 96% for Design-GenNO (Figure 5). Figure 6’s reconstruction score of 0.951 concerns a different task without a PoreFlow comparison. The simulated two-phase domain limits external validity.

Evaluate forward accuracy and inverse proposal success independently. Check the target region against training support, log soft penalties separately from observed labels, and verify every discrete proposal with a separate forward solver before accepting it. Require a comparator per task.

## 514 · [Tenachi et al. v2](https://arxiv.org/pdf/2303.03192v2)

Algorithm 1 propagates dimension requirements through incomplete expression trees, leaving unresolved units free. Table 5’s six noiseless examples average 100% recovery with both constraints and local unit information, 63% with the constrained generator alone and 23% for random search over five trials. Section 5.3 required additive decomposition after ten million unsuccessful guesses on the unsplit problem. Section 4.1 excludes four of 120 tasks and accepts equivalence up to a constant difference or factor. Section 6 says learning restarts per task.

Test unit-aware generation against filtering completed expressions, with explicit unknown units and the same total candidate budget. Keep assisted decompositions distinct from direct successes. Require separate numerical and symbolic checks for scale and offset before accepting a physical identity.

## 595 · [Torzoni et al. v2](https://arxiv.org/pdf/2308.01445v2)

Algorithms 1–2 separate offline calibration from sequential updates and distinguish an action distribution from what actually happened. The synthetic bridge study reports 91.39% offline classification accuracy but up to two steps of delay against simulated truth. Figure 14’s forecast is too optimistic. In the four-action beam simulation, decisions at steps 43 and 50 differ from the reference. Updating the transition model itself remains future work.

Persist proposed actions, execution receipts, prior beliefs and observations separately. Interrupt a synthetic research plan before execution and verify that resume does not assume an outcome. Perturb the transition rate and measure forecast bias and time to correction versus a policy using only the latest observation.

## 647 · [Liu et al. v1](https://arxiv.org/pdf/2601.10535v1)

Sections 3.2–4.4 compare chaining local matches with splitting inconsistent groups and recovering missed links. Shanghai clustering completeness rises from 0.825 to 0.975 and identification precision from 0.456 to 0.860 (Table 7). Transfer across cities concerns the matcher. Each city supplies detection training data. Table 5 conditions localization error on successful identifications and Figure 8 gives qualitative examples of semantic interpretation. Neither measures the accuracy of the language model’s explanations.

Construct chains of plausible matches with incompatible endpoints across reports. Compare transitive merging with a reversible group consistency check. Measure false merges, fragmented references and final claim accuracy separately, both with known evidence spans and with automatically extracted spans.

## 517 · [Du et al. v2](https://arxiv.org/pdf/2210.02181v2)

Methods separate expression generation, sparse coefficient estimation and reward for residual and simplicity. Adding a Laplacian to the grammar shortens the reported Cahn–Hilliard search from 903 to 194 iterations (Figure 5). In Table 2, DISCOVER beats fast SGA on time for the fractional example, 1,259.53 versus 1,466.51 seconds, but loses to SGA on residual MSE, 7.64 × 10⁻⁴ versus 1.78 × 10⁻⁴. The reaction signs for Chafee–Infante also differ between Tables 1 and 3. A high reward cannot validate the reference.

Test reusable operators on unseen synthetic families under equal budgets. Log which operators were supplied and ablate them. Verify candidates with trajectories under new initial conditions and track diversity across seeds, including runs with no acceptable law.

## 624 · [Siemensma et al. v1](https://arxiv.org/pdf/2507.07724v1)

The full text is an unversioned rendering. The arXiv submission history lists only v1. Sections IV–VI separate uncertainty in coverage from response sensitivity. A small search radius reduces local variance faster at first, then misses broader coverage (Figure 4). Across 100 simulations per case in ten cases, Table II gives 97% accuracy, 45% precision and 73% recall on spatial elements. The conclusion applies 73% to instances, but 15 of 22 instances is about 68% by my calculation. Repeated draws from the same simulated field provide limited independent evidence.

Attach the unit of analysis and denominator to each result. Simulate a weak and a strong effect within one dataset. Check whether global normalization masks the weaker one. Require recovery rates at both the observation and event levels before interpreting falling sampling variance as a reason to stop.

## 607 · [Liu et al. v1](https://arxiv.org/pdf/2107.11435v1)

Sections 3–6 share features across tasks, add capacity for the difficult task and emphasize tasks with larger estimated distribution shift. The training loop uses unlabeled target inputs and reverse validation. Table 3 shows average quantification accuracy 0.48 against 0.35 with flat multitask adaptation. The abstract’s 72% is a best run. Average detection F1 of 0.95 trails the equally weighted hierarchical variant’s 0.96. Six transfers reuse two laboratory structures and three vehicles with mass changes as proxies.

Record transfer direction, access to target inputs and the level of aggregation. Compare separate and shared estimators for relevance, effect direction and effect size on shifted synthetic corpora. Include a third completely unseen corpus. Refuse to infer quantitative accuracy from success on detection.

## 623 · [Schaller et al. v1](https://arxiv.org/pdf/2407.00140v1)

Sections 4–8 test a modal filter against graph convolutions. Table 5 reports 2 hours per epoch for ModeConvFast versus 19 for ChebConv, with F1 of 0.949 versus 0.950. This contradicts the text’s F1 ranking at printed precision. For the simulated dataset using L1, Tables 7 and 12 give 0.626 and 93.9% for ModeConvFast. Table 12’s values also resemble the other dataset’s Mahalanobis results in Table 6. The cause of that discrepancy is unclear. Precomputation changes how much work each epoch includes.

Key observations by dataset, split, preprocessing, threshold and metric. Inject a duplicated result row under a different protocol and require a conflict review. Keep both original values. Time cold preparation, cached epochs and inference separately.

## 637 · [Dubey and Mukhopadhyay v1](https://arxiv.org/pdf/2612.18381v1)

Sections 2.2–2.6 align only baseline samples and separate estimated observation noise from disagreement among five model initializations. In §3.2 the simulated target has 17 localization errors among 300 tests. A missed event can give zero mean and zero variance for severity even when the reference is 0.06 or 0.05 (Figure 9 discussion). That description conflicts with universal interval coverage. The laboratory comparison in §4.2 relies on visible changes and cannot certify every severity estimate.

Represent a failed detection as missing conditional evidence. Couple the probability that an effect exists with the conditional magnitude distribution. Compare joint interval coverage and coverage on detected cases when synthetic observations become less informative. Require that detection failures never emit certainty of zero.

## 602 · [Tomassini et al. v1](https://arxiv.org/pdf/2509.18106v1)

Sections 4.2.3–4.2.5 freeze shared layers trained with 1,024 simulations, then adapt output branches with 256 target simulations. Frequency R² exceeds 0.99 against the target simulator. The four changes in 168 field records are synthetic injections. Comparing Figures 19–20, adding mode shapes reduces ambiguity, but prior and likelihood widths also change. Algorithm 1 appears to save the proposed sample even on rejection, which warrants checking against the implementation before reusing the sampler.

Compare a transferred estimator against fresh training with identical target budgets. Cross evidence type and prior width independently. Use pairs of symmetric synthetic explanations and retain both until new evidence separates them. Test that rejected proposals leave the chain state unchanged.

## 528 · [Nghiem et al. v1](https://arxiv.org/pdf/2306.13867v1)

The arXiv history lists one version for this unversioned rendering. Some equations in §II-C3 render incompletely, so I rely on its prose for the example. This tutorial distinguishes constraints encoded in a model, penalties for violating them and separate verification. Its converter example compares a worst-case approximation error of 0.073 with a tolerance of 0.1 on a bounded region. The 5,000 training samples alone do not prove the bound. Sections II-D and III highlight simulator mismatch and scaling costs.

Mark each constraint as assumed, imposed, penalized, empirically checked or proved over a specified domain. Give a synthetic estimator excellent average accuracy but an isolated violation. Require that the claim retain its scope and fail a universal check on one verified counterexample.


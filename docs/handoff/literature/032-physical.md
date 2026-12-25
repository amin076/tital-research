# Testing transfer and uncertainty in physical models

These cards refer to the extracted main texts and their available tables. Proposed synthetic tests are separate from the source results. Version inferences are identified where applicable.
## 586 · [Kadeethum et al. v1](https://arxiv.org/pdf/2005.09638v1)

Sections 4–10, Tables 2–3. In a manufactured inverse problem, 10,000 epochs cost 133,253 seconds for batch 8 and 26,269 for batch 32. The conclusion suggests errors under 25% at 10% noise for both, yet Table 3 reports 34.62% for parameter 2 at batch 8 versus 24.87% at 32. Six initializations on a single synthetic family leave sampling bias unresolved.

Validate every parameter and noise slice of a universal error claim. Compare estimators at matched time and update budgets and retain any violation alongside the aggregate score.
## 578 · [Grubišić et al. v2](https://arxiv.org/pdf/1909.11608v2)

Theorems 1–2 and Figures 3–4, 8–9. Sparse collocation approximates an isolated eigenspace across internal eigenvalue crossings. The square example uses a reduced one-dimensional comparator. Estimated error exponents are −3 and −1.5 for coefficient decay exponents 6 and 3 respectively. The slower-decay example falls outside the convergence theorem. Spatial discretization error is excluded.

Record the actual scope of mathematical guarantees. In a synthetic crossing, test invariance to swapping basis vectors and distinguish identifying a subspace from tracking its individual modes. Withdraw the guarantee when separation from the remaining spectrum fails.
## 601 · [Kashyap et al. v1](https://arxiv.org/pdf/2310.05154v1)

Section III, Tables II–VI. Sixteen features feed a 9,696-parameter reconstruction model. Experimental accuracy for two altered conditions reaches 95%, with F1 of 86% and 83%. At the smallest simulated changes both F1 scores fall to 35%. The FPGA uses 98% of block RAM. Fifty noisy versions per recording add perturbations but cannot provide fifty independent experiments.

Vary synthetic effect sizes and show the smallest reliably distinguishable change per noise regime. Split by original record before augmentation. Log complete preprocessing latency and peak memory alongside inference time.
## 605 · [Verma et al. v1](https://arxiv.org/pdf/2008.06724v1)

Sections 3–5, Figures 13–14 and Table 5. Seven local statistics define a Gaussian reference. The lab test has 4 normal and 96 altered windows. Node accuracies are 85% and 96%, with normal-class F1 of 0.34 and 0.66. Always predicting the majority class would yield 96% accuracy by arithmetic. The field comparison also gives supervised methods a different test distribution.

Include a prevalence-only comparator and state positive-class semantics. On synthetic 4/96 and balanced fixtures, compare confusion counts and per-class recall on the same observations before ranking models.
## 632 · [Ritto and Rochinha v3](https://arxiv.org/pdf/2005.14360v3)

Sections 4–5, Tables 1 and 4 and Figure 11. A simulated 40-element reference substitutes for a physical asset. Quadratic discriminant analysis scores 93.3% versus quadratic SVM at 93.1%, with reported run times of 0.06 and 11.97 seconds. At the lower test frequency the reference classifier scores 77.5% against 83% for matched training. Table 3 gives 60 correct of 100 for class d3 despite 80% in the prose.

Compare cheap classifiers against flexible alternatives over a train-by-test matrix of synthetic conditions. Label simulator agreement separately from field validity and recompute class metrics from raw counts.
## 606 · [Kaewnuratchadasorn et al. v2](https://arxiv.org/pdf/2305.07889v2)

Sections 3–6, Figures 8–10. A neural operator learns from 1,000 simulations, then adapts its last two layers on a laboratory baseline. For one held-out change the maximum discrepancy falls from about 1.1 mm with the numerical model to 0.5 mm. The inverse estimate degrades for combined changes with noisier observations. One apparatus limits extrapolation. The PDF clips some equation and prose endings at page breaks. Follow-up on [v2 §4.1 and §5.1](https://arxiv.org/html/2305.07889v2) confirms the compared hardware, node count and maximum discrepancies. Serially repeating 34 ms 1,028 times would yield a ratio of about 1.89 against 66 seconds. The stated 19-fold figure needs batching or other timing information. Serial work is a sensitivity case, not a measured parallel runtime.

Test forward prediction and inverse identification separately. Reserve compound perturbations for transfer tests. The reported 66 seconds for 1,028 outputs and 34 ms for a single response use different hardware and output counts. Require a matched workload before accepting speed claims.

## 603 · [Li et al. v2](https://arxiv.org/pdf/2402.15492v2)

Sections I–III, Figures 3–6 and Equations 3–6. Adding a pairwise penalty to the same autoencoder architecture improved reported localization by about 35% for medium changes across 37 simulations. In the beam test the smallest change was detected but poorly located. The temperature study used 10°C and 13°C against training at 5°C intervals from 5 to 30°C. Only 13°C is new and both are within range. Temperature-specific tuning also changes the weights.

Independently evaluate anomaly detection, attribution and magnitude. Tag new points inside a known range as interpolation. Reserve a separate shifted range and freeze preprocessing before testing it. Preserve original class frequencies during scoring.

## 640 · [Qiu et al. v1](https://arxiv.org/pdf/2408.03002v1)

Sections 6–8 and Tables 7–9. Across six held-out speeds, the recurrent detector exceeds 98% accuracy. A separate nearest-neighbor severity classifier drops to 95.15% at one speed. Localization scored 100% on the designated failure samples. All 1,188 altered records are simulated, whereas the 236 baseline samples include measurements. A classifier might distinguish generators. Localization on selected cases excludes upstream errors.

Cross each synthetic condition with each generator, evaluate the full cascade from the original denominator and compare with a source-only classifier. Preserve separate estimates for adjacent labels at artificial bin boundaries.

## 638 · [Bull et al. v1](https://arxiv.org/pdf/2103.01676v1)

Case studies, Figures 11, 13, 15 and 20 and Table 2. Bayesian queries distinguish ambiguity among known classes from observations unlikely under all of them. Semi-supervision gained up to 0.0405 macro F1 at 2.94% labeled data but could hurt below 1.26%. Shared learning beat separate relevance vector machines in five of six domains and regressed in domain four. The sole experimental test domain contains four observations. Several examples revisit earlier work.

Budget separate probes for disagreement and novelty against equal-cost random sampling. Track weak labels separately, retain a domain-specific fallback on negative transfer and avoid counting reviewed experiments again as independent confirmations.

## 629 · [Moallemi et al. v2](https://arxiv.org/pdf/2203.02380v2)

Sections V–VII and Tables II–V. At one hour of averaging, raw-input PCA scores 98.8% against 68.75% and 50.6% for two autoencoders. Four hours yields 100% but delays a decision. A single before/after maintenance event serves as a proxy. Sensitivity declines below 75% of the initial spectral separation. The stated 780 kB/h to 10 B/h corresponds to 78,000× using decimal units, about a tenth of the conclusion’s ratio.

Benchmark simple local statistics before neural inference. Require end-to-end latency, matched windows, and unit-checked transmission ratios. Keep retrievable raw evidence for audits when transmitting summaries.

## 610 · [Jian et al. v1](https://arxiv.org/pdf/2604.19658v1)

Sections 2–5 and Tables 6, 11–12. Combined spectral and invariance objectives yield mean balanced accuracy of 0.560 versus 0.513 for manual features on openLAB and 0.816 versus 0.544 on MCC5. The latter splits overlapping windows randomly and uses known healthy labels to define the baseline. Table 11 subgroup true positives sum to 1,159, against 1,134 in the total row. Anomaly magnitude also misorders some faults.

Require separate tests for rank agreement and detection. Group by recording before windowing, declare labels used for baseline selection, and flag any mismatch between group and pooled counts for reconciliation before comparing methods.

## 650 · [Faghih Niresi et al. v1](https://arxiv.org/pdf/2512.19309v1)

Sections 3–5, Tables 1–2 and Appendices D–F. Grouping signals and choosing one representative per cluster yielded simulated F1 of 0.886 versus random selection at 0.813 with two of ten inputs. The empirical reconstruction test covers only one selected hour. At eight inputs, localization beats the proposed method on RMSE, 0.6153 versus 0.6299, despite the main text’s universal claim. Appendix D acknowledges the reversal.

Compare provenance-diverse retrieval against random selection and score-only ranking over several budgets. Include rare contrary evidence as a separate target and preserve reversals in the comparison record.

## 583 · [Kočková and Kučerová v1](https://arxiv.org/pdf/2602.14684v1)

Sections 4–7 and Tables 2, 4 and 7. For 16 simulated curves, hierarchical Bayes predicts means more accurately than a change of variables (MAE 0.0045 versus 0.0080) but estimates standard deviations worse (0.0039 versus 0.0008). On unpaired experiments, estimated parameter correlations are −0.431 and −0.400 versus −0.011 in the synthetic sample. One insensitive input still shows posterior concentration, attributed to surrogate and sampling effects.

Keep identity links for paired data. Test a deliberately inactive input whose posterior should stay at its prior. Evaluate mean, dispersion, and dependence separately. Flag inferred correlations and require sensitivity to perturbations beyond rank correlation alone.

## 593 · [Tan et al. v2](https://arxiv.org/pdf/2107.12182v2)

Sections 3.4–5, Equation 41 and Figures 12–13. Relative to 3D, simplifying to 2D produces reported average discrepancies of 0.7% in solid stress and 23% in fluid pressure. Splitting mechanical noise into three multipliers barely changes the reported aggregate error (0.541 to 0.550). Only one thermal specimen per porosity was measured. The signed CDF integral on page 13 allows opposing errors to cancel.

Test identical means with distinct spreads. Require a distribution-sensitive distance and calibration by output, with explicit discrepancy estimates for each model approximation. Treat component predictions without observations as extrapolations.

## 555 · [Ren et al. v3](https://arxiv.org/pdf/2210.14044v3)

Sections 3.4–5 and Figures 10–15. Against finite-element simulations a two-window solver misses weaker reflections at 0.30 s despite good agreement on selected slices. Training locations were −5, 0 and 5 m. Figure 14 labels 0 and 5 as interpolation although both are training locations. The 10 and 15 m tests cover a homogeneous medium and a shorter time span.

Classify support by exact membership before checking range. Require unseen interior points for interpolation and test extrapolation across material conditions separately. For resumed computations check boundary continuity and small localized residuals alongside cumulative error.

## 569 · [Shin et al. v2](https://arxiv.org/pdf/2108.04809v2)

Figures 3–6 and Supplementary Table S1. Forty random designs initialize Bayesian optimization. The featured run peaked at iteration 136 of 200. Four initializations converge on similar vibration behavior with simulated quality factors of 1.56–1.75 billion. The selected design yielded about 1.8 billion at 133.6 kHz versus 1.75 billion at 134.9 kHz predicted. Human choices restricted the search geometry. The initial random sample is a shorter comparison budget.

Log the human constraints, every proposed trial, measured cost and incumbent at each step. Compare against repeated random search at equal expense. Test a mechanistic explanation using separately predicted observables, beyond the optimized score.

## 561 · [Xu et al. v3](https://arxiv.org/pdf/2205.07731v3)

Sections 3–5, Tables 4–6. Reusing both parameters and loss weights reduced one reported adaptation time from 50 min 43 s to 8 min 22 s, versus 17 min 12 s when resetting loss weights. On another synthetic case the largest reported component error with full transfer reaches 3.923%. The plate example states target 15 yet Table 4 gives estimates around 20, making its convergence threshold hard to audit.

Benchmark fresh training, partial reuse and full reuse including initial training amortization. Record unit transformations, target constants and each component’s error. Require a fresh fit fallback if transfer worsens the worst component.

## 636 · [Kamariotis et al. v2](https://arxiv.org/pdf/2202.01859v2)

Equations 6–9 and Sections 5–7. Paired simulations compare continuous evidence plus conditional inspections with intermittent inspections. Across 1,000 draws the estimated gross benefit changes from €111,000 for observed shocks to €142,000 for hidden shocks and €1.34 million under high delay costs. The calculation assumes uninterrupted monitoring, omits its own cost and reuses the generating model during inference.

Evaluate a proposed experiment against the actual existing research policy. Pair synthetic histories, vary delay and missingness, impose model mismatch, and subtract collection and analysis costs. Report when new information changes the decision and when no improvement remains.

## 626 · [Farhadi et al. v1](https://arxiv.org/html/2510.16889v1)

Sections 5.4–7, Tables 4–5. STFTSynth improves structural similarity over WGAN-GP from 0.367 to 0.488 for one event at window 128, costing 15.5 versus 1.1 seconds per epoch. Its claimed consistent PSNR lead fails for Trimmer at 128 (13.422 versus 13.424). Counting the lowest FID across eight event and window combinations gives only three wins. Downstream classification remains untested.

Audit categorical claims such as “always” and “majority” against the full comparison matrix under an explicit tie tolerance. Require independent task performance before accepting generated examples as beneficial training data.
## 620 · [Köhncke et al. v1](https://arxiv.org/html/2412.15713v1)

Sections 3–5, Tables 5–6 and Figures 10–11. Six strain sensors supplied scores suggesting detection of roughly 700 kg against a reference with thermal variation. Damping showed little change and inclination remained indistinguishable from noise. The quarter-point mass periods overlap on April 11–12 and both PP3 entries share timestamps. These reporting discrepancies leave the number of separable observations uncertain.

Check synthetic experiment logs for mutually exclusive labels sharing time intervals, repeated timestamps and seasonal gaps. Preserve unresolved conflicts and measure false alarms in the reference period before inferring a detection threshold.

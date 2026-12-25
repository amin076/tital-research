# Distinguishing equations from observationally similar alternatives

The observations below concern each cited revision's extracted main text and available tables. Suggested evaluation designs are proposals for synthetic development tests.

## 544 · [Rudy et al. v1](https://arxiv.org/pdf/1609.06401v1)

Algorithm 1, Figure 3 and Table I. Thresholded ridge regression can favor linear advection for a single soliton because it fits as well as the nonlinear law with fewer terms. Two amplitudes expose the distinction. Correct term recovery still permits large errors. For Kuramoto–Sivashinsky the reported parameter error goes from 1.3 ± 1.3% to 70 ± 27% under 1% noise.

Keep observationally equivalent alternatives in memory. Generate an initial condition that separates their predictions, then score term recovery, coefficient error and forecast accuracy individually. A complexity penalty cannot establish uniqueness.

## 519 · [Fang et al. v2](https://arxiv.org/pdf/2504.01538v2)

Figures 1–3 and equations 1–4. AI-Newton stores operational definitions alongside specific and general laws. When kinetic energy stops being conserved, the system seeks additional terms and reuses the resulting concepts. Across 46 predefined simulations it reports about 90 concepts and 50 general laws on average, using a 1,200-trial cap and about 48 hours per run. Shared generators and a typed object language constrain claims about prior knowledge and external validity. The paper does not isolate the contribution of its recommender.

Store a concept’s measurement procedure and originating experiments. Test incremental revisions against refitting from scratch at equal cost. Replay earlier contexts, reserve a new family for transfer, and retain failures of both versions.

## 512 · [Javadi et al. v1](https://arxiv.org/pdf/2509.09784v1)

Algorithm 1, Sections IV–V and Table I. ARGOSc includes measured inputs in sparse regression with smoothing, information-criterion selection and 2,000 bootstrap samples. On the Van der Pol oscillator at 14 dB, first-state MSE is 0.018 versus SINDYc’s 0.134. Both methods struggle to separate state-dependent feedback from intrinsic dynamics. A later window of the same simulation preserves that ambiguity.

Record which inputs were manipulated independently. In an oscillator fixture compare prediction on the next interval with prediction after changing the feedback rule. Withhold mechanism attribution when the candidate columns are dependent.

## 523 · [Shah et al. v1](https://arxiv.org/pdf/2511.09979v1)

Preprocessing and Tables 1–4. For 14 lunar cycles neither the general search nor a trigonometric restriction on mean anomaly produced the intended law. Providing sine features yielded the first harmonic, with reported eccentricity error 0.235% for candidate 3a. The target itself uses Keplerian calculations. Higher orders failed and automatic reference-frame selection was only proposed.

Track target construction and feature ancestry. Compare raw, transformed and expert-supplied synthetic inputs with withheld cycles. Label solutions as conditional on embedded assumptions when the target depends on the proposed theory.

## 550 · [Tam et al. v2](https://arxiv.org/pdf/2504.07905v2)

Sections 2–4, Table 1 and Figure 3. Mean-error feature selection with random folds and direct targets yields validation RMSE 5.16 but test RMSE 7.42. Grouped folds with transformed targets yield 5.90 and 6.08 respectively, against a test climatology baseline of 6.23. Only seven storms were withheld. Geography was clustered using gusts from all 63 storms, making independence of target definition uncertain.

Fit all data-derived partitions within development data. Compare random and regime-separated validation rankings, quantify errors by group after inverting target transforms, and flag a ranking reversal before adopting a predictor.

## 502 · [Li and Carvalho v2](https://arxiv.org/pdf/2404.16444v2)

Sections 2.3–4 and Table 1. Recurrent adaptive lasso retains the pruning history and selects by AIC. In 100 white-noise trials with the smallest library and unit noise deviation, dense outputs occupy 100% of ARGOS-RAL’s row versus 19% for STRidge. At deviation 0.1 the figures fall to 39% and 9%. Parenthetical significance counts are ambiguous since the outer entries already sum to 100. Dense outputs alone give no evidence of correct abstention.

Run identical null data at rescaled amplitudes and vary whether the true term is available. Count explicit false discoveries separately from dense fits, abstentions and failures.

## 520 · [Ravi Kumar U and Sumitra S v1](https://arxiv.org/pdf/2609.01102v1)

Sections III, V–VII, Tables III–V and Figure 2. Tuned NSR takes 42.7 seconds versus 1.2 for SINDy and reduces Nguyen-3 RMSE from 0.0433 to 0.0122. However, the specified LASSO objective uses the original response. It leaves the neural smoothing contribution unclear. The listed library only supplies single-variable powers through three and interactions across distinct variables, yet Figure 2 includes powers four and five of one variable.

Verify every reported expression can be built from the declared grammar. Preserve the exact extractor inputs, test bypassing the neural stage, and isolate evaluation points strictly outside the fitting interval.

## 537 · [Rudy et al. v1](https://arxiv.org/pdf/1806.00732v1)

Sections 2.3–4 and Figures 4, 6, 8 and 10. Grouped thresholding shares active terms while permitting coefficient drift. It beats group LASSO on the varying Burgers example, yet both recover the terms in two other examples. On the fourth-order system, identification fails at 1% noise. Even at 0.01% the recovered coefficients show substantial error. Validation samples 20% within each time slice.

Compare fixed coefficients, shared structure with drift and a change of mechanism. Test on entirely held-out intervals. Trigger a model revision only after checking whether varying parameters already explain the discrepancy.

## 509 · [Li et al. v1](https://arxiv.org/pdf/2602.19516v1)

Sections 4–5 and Table 1. A planner uses variable extraction, equation search and simulation reports to decide which step to revisit. For the glider task the 1,000-step R² is 0.9995 versus 0.9129 for Coord-Equ, yet Pixel2Phys misses true terms and adds three false positives. All six short real videos are evaluated by replaying training sequences. Appendix references for ablations are unresolved in this revision.

Log whether failure comes from observation quality, candidate structure or numerical integration. Compare targeted retries to a fixed pipeline on unseen trajectories, distinguishing reconstruction from forecast and prediction from mechanism recovery.

## 521 · [Li et al. v2](https://arxiv.org/pdf/2505.11940v2)

Experience management and Tables 1, 2 and 4. VER replays recent libraries, coefficients and fitness, and stops on repetition. Over ten seeds the cubic example yields 1,000-step R² of 0.62 ± 0.28 versus 0.32 ± 0.26 with the fixed SINDy replacement. It still averages 1.41 false terms. Adaptive regularization raises the reported mean to 0.723. Visual prompting, smoothing and search all change performance, so memory alone has no isolated effect estimate.

Test recent-only replay against diverse successes and failures with fixed preprocessing and proposal budgets. Treat repetitions as a search stopping event. Require separate predictive and structural evidence for acceptance.

## 534 · [Pengze Li et al. v1](https://arxiv.org/pdf/2604.08863v1)

Sections 3–5 and Tables 1–3. Across 30 steady-state scenario families, 1,500 curated training examples and 150 evaluation instances, local coefficient fitting raises ViSA-R2’s numerical score from 0.385 to 0.780 while structure slips from 0.860 to 0.842. DeepSeek-R1’s 0.915 aggregate covers only 10% successful outputs and cannot establish superiority. Ground truth informed training rationale synthesis, and the paper reports unreliable attempts to scale it.

Separate structural proposals from inexpensive coefficient fitting. Keep target access auditable, score on untouched points and novel families, and report both conditional quality and full-denominator scores with invalid attempts retained.

## 522 · [Yang et al. v2](https://arxiv.org/pdf/2602.12259v2)

Sections 3.2–4.5 and Tables 1–2. KeplerAgent records tool arguments and results, using observed symmetries to constrain symbolic search. On 111 transformed equations symbolic accuracy is 35.14% for one attempt versus PySR’s 37.84%. Best of three reaches 42.34%, but the paper explicitly uses test error for selecting attempts and stopping. A model judges symbolic equivalence. Clean final-time error also favors PySR, 1.56 versus 1.65.

Cache structure checks with input fingerprints and provenance. Validate proposed constraints against a less restricted search. Use development splits for stopping and compare single and multiple attempts at fixed budgets, with an untouched evaluation split.

## 507 · [Chari et al. v1](https://arxiv.org/pdf/1911.11893v1)

Sections 3–7 and Figures 5–8. A three-variable bottleneck followed by symbolic search recovers two velocity-related coordinates up to affine transforms. For the 411 real tosses, both real- and simulation-trained variants miss gravity by about 7%. Added position noise is tolerated at 32 pixels standard deviation but fails at 128 in simulation. Reference velocities in the real videos come from fitting assumed kinematics.

Retain the calibration mapping for any learned quantity. Test unit conversions, changed camera scale and independently sampled latent truth before assigning physical meaning. Track agreement with a fitted proxy separately from external measurement.

## 510 · [Udrescu and Tegmark v2](https://arxiv.org/pdf/2005.11212v2)

Sections III.A–E, Figures 5–7 and equation 17. Direct two-dimensional coding yielded folded trajectories. Training in five dimensions and projecting captured over 90% of variance in two components. The original prediction loss could fall through latent collapse, requiring a scale correction. Across five synthetic dynamics, simplifying in a shared frame recovered equivalent laws with gravity rescaled from 5 to 1.

Test that coordinate compression or unit rescaling alone cannot improve an evaluation score. Align candidate representations across experiments and compare predictions in the original observation units, including stationary inputs where normalization might divide by zero.

## 524 · [Manti and Lucantonio v2](https://arxiv.org/pdf/2310.06609v2)

Sections 2–4, Tables 3–5 and equations 17–22. Typed symbolic search recovers the Poisson energy in 66% of 50 runs with regularization versus 60% without. The reported 100% subsequently reuses earlier successful candidates. In elasticity all four leading expressions attain test MSE below 10⁻¹⁵. Three still imply inadmissible area dependence outside the assumed unit domain.

Record seeded restarts separately from independent trials. Associate symbolic equivalence with its assumptions and vary domain size or homogeneity to falsify a putative equivalence before merging hypotheses.

## 540 · [Cranmer et al. v2](https://arxiv.org/pdf/2006.11287v2)

Sections 2 and 4, Tables 1–2. Distilling separate graph functions and refitting constants yields an overdensity expression with training MAE 0.0811 versus 0.0634 for its neural teacher, but 0.0892 versus 0.142 on the high-density tail. The tail comes from one simulation. On two-dimensional charged particles, force alignment R² is 0.004 under L1 versus 0.947 with a bottleneck, contrary to a blanket interpretation of sparsity.

Compare each distilled component with its teacher and the combined system with an analytic baseline. Hold out both a parameter tail and an independent generator. Preserve transfer gains even if in-sample performance worsens.

## 526 · [Rodrigues v1](https://arxiv.org/pdf/2310.10368v1)

Pages 2–6, Figure 1. This tutorial distinguishes supervised prediction, unsupervised grouping and reward-based policy updates, illustrating an 80/20 split and citing a separate 100-equation benchmark. These are examples, with no original comparative trial. Its identification of predictive R² with squared Pearson correlation fails for general held-out predictions.

Bind each evaluation to its metric formula. In a synthetic calibration check, predict [10, 11, 12] against [0, 1, 2]. Squared correlation is 1 but the residual-based R² is −149. A retrieval or prediction scorer should preserve that disagreement.

## 548 · [More et al. v1](https://arxiv.org/pdf/2306.04894v1)

Algorithm 1, Tables 1–2 and Appendix C. Spike-and-slab selection keeps terms above posterior inclusion probability 0.5. For KdV at 5% noise the reported false-positive rate is zero versus 0.5510 for SINDy. Burgers diffusion is listed as 1 in Table 1’s target versus 0.1 in Figure 1. The loop condition in Algorithm 1 uses Appendix C’s stopping inequality as a continuation test.

Store inclusion probabilities separately from selection and test calibration on independent noisy trials. Check reported target coefficients across figures and tables. Validate convergence with plateau, divergence and maximum-iteration cases before implementing an algorithm from prose.

## 546 · [Ashhab v2](https://arxiv.org/pdf/2306.02528v2)

Sections II–III and Figures 3, 6 and 8. AI Feynman recovers a known transition law yet another visually plausible fit deviates by 0.045 near a single input, over 1,000 times numerical error. A separate candidate assigns a limiting probability of 1.839. In the three-level example even generally close fits miss a peak–dip pair. The suggested active sampling procedure was not benchmarked.

Maintain separate statuses for approximation, numerical consistency and analytic verification. Test boundaries and points of maximal disagreement under increased solver precision. Preserve the smallest disqualifying observation even when mean error is negligible.

## 525 · [Bishnoi et al. v1](https://arxiv.org/pdf/2307.05299v1)

Figure 3, Table 1 and Methods. Separate five-component models are reused in a ten-particle spring and pendulum hybrid using prescribed Hamiltonian addition. In a different simulated interaction, symbolic regression favors inverse powers 9 and 8 with teacher MSE 0.0000347 over the structurally correct 12 and 6 at 0.000109. Both the composition rule and the two-body restriction limit the transfer claim.

Report transfer to larger systems, supplied compositions and novel interaction structures separately. Keep a lower-ranked structural alternative and sample near disagreements with the leading fit using a generator independent of the learned teacher.


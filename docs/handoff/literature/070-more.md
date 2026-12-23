# Interpreting and evaluating scientific machine learning

These readings separate reported evidence, survey claims and synthetic tests proposed for Tital.

## 594 · [Lin et al. — AI for power-converter-rich electrical systems v1](https://arxiv.org/html/2606.15948v1)

Section I-A sorts a scoped corpus by the primary task validated. Section III-F quotes an improvement from 15% to 91% on 269 problems, also reported in the [cited study's abstract](https://arxiv.org/abs/2507.10639v2). Simulation feedback and reasoning changed together. Parameter tuning remained easier than changing structure. A separate attribution problem appears in Section V-B2 and Table III, which cite different papers, 115 and 142, for the same roughly 31% reduction. The survey cannot establish a pooled effect.

**Decision.** Track primary-study identifiers across prose and tables, flag inconsistent attributions and avoid counting derivative sources twice. Cross feedback and candidate-generation strategy on synthetic parameter and structure tasks under matched budgets.

## 598 · [de Payrebrune et al. — AI in the design of dynamical systems v1](https://arxiv.org/html/2412.12230v1)

Sections 2 and 3.3 map requirement verification, validation for intended use and residual learning onto an engineering design process. Among eight project examples, Section 4.8 and Figure 9 report preliminary generalization as forcing changes in a simulated nonlinear oscillator. Unlike linearization, a recurrent reservoir with regression readout retains history across transitions. Structural changes remain future work. There is no comparative estimate across projects or guarantee that a learned correction respects conservation laws.

**Decision.** Create neighboring synthetic runs on opposite sides of a regime change. Compare memory transfer by parameter distance with transfer conditional on regime, retain the original rule alongside any fitted correction and score invariant violations separately from prediction error.

## 588 · [Watson et al. — Prior knowledge in physical prediction v2](https://arxiv.org/pdf/2408.09840v2)

Table 1 distinguishes solving a particular system from identifying its dynamics and generalizing across systems. Sections 4.1–4.3 distinguish shared parameters, learning to adapt and conditioning on measurements. Section 3.3 cites Grossmann et al. finding finite elements roughly ten times faster and a hundred times more accurate than physics-informed networks on selected problems. Prediction after training can be fast. Those tests do not settle amortized cost for repeated use or higher dimensions.

**Decision.** On synthetic tasks vary reuse count and initial conditions. Compare fresh deterministic solutions, retrieval alone and retrieved candidates refined by the same solver. Include memory construction and rejected candidates in total cost, and verify each solution against its current boundary conditions.

## 597 · [Faroughi et al. — Scientific machine learning with Kolmogorov–Arnold networks v2](https://arxiv.org/html/2507.22959v2)

The authors review learnable edge transformations and add their own convergence analyses. The apparent architecture advantage changes with conditions. In Table 7 on two-dimensional Darcy flow, DeepOKAN has higher relative error than DeepONet on clean inputs (2.18% versus 1.62%), then lower error at 10% noise (2.30% versus 3.47%). Parameter counts differ almost fourfold. Table 5 also shows that optimizer choice can dominate the result. Section 7 notes high training cost and sensitivity to tuning.

**Decision.** Test whether synthesis detects a reversal in a synthetic comparison table despite a uniformly favorable abstract. Preserve metric direction, noise level, training budget and comparator per row, and withhold a global ranking when conditions conflict.

## 501 · [Wetzel et al. — Interpretable machine learning in physics v1](https://arxiv.org/html/2503.23616v1)

Sections II–III separate explaining model behavior from discovering physical principles. Section XII.1 cites symbolic recovery of 100 textbook equations against 71 by earlier software. Supplying relevant variables narrows the problem considerably. Figure 7 instead separates observation, compression, challenge and measurement. Section X.1 gives a warning from lens classification, where sensitivity to simulated imaging conditions coexists with insensitivity to a physically salient radius. The review’s five-point interpretability ratings are judgments, with autoencoder scores differing between Figure 4 and IV.5.

**Decision.** Score recovery with provided variables and with distractors separately. To test a proposed explanation, vary a spurious acquisition feature and vary the causal variable independently. Check predictions against withheld synthetic measurements.

## 599 · [Braun et al. — Physics-informed learning for equipment prognostics v1](https://arxiv.org/html/2608.10047v1)

The [published review](https://doi.org/10.1007/s10845-026-02930-3) used active learning for screening. Section 3.5 and Table 4 identify 1,528 screened, 384 relevant, 212 examined in full and 83 excluded after reading. The synthesis therefore covers 129, comprising 11 reviews and 118 other studies. Sections 5.1.5 and 5.2.7 caution that five multi-method studies fail to isolate every contribution. Fitting a physical prior before splitting also lets test observations inform a supposedly independent comparison. The screening stopping rule leaves recall uncertain.

**Decision.** Reconcile stage counts by unique identifier with recorded exclusion reasons. In synthetic evaluation, trace the training ancestry of every prior. Reject independence claims when a held-out observation contributed indirectly through calibration.

## 511 · [Camps-Valls et al. — Discovering causal relations and equations from data v1](https://arxiv.org/html/2305.13341v1)

Sections 1.2.3 and 2.1 explain how a causal chain, its reversal and a common cause can imply identical conditional independences. Figure 2.2 shows why resolving every arrow with VAR-LiNGAM requires additional assumptions about linearity and independent non-Gaussian disturbances. In Section 3.1.2 a sparse fit reaches correlation 0.9999 at 40 dB while estimating a coefficient of 1.5 as 1.3822. Figure 4.10 illustrates another distinction. Changing rotation exposes failures of a neural approximation that improved the original simulation. The symbolic alternative transfers better but needs high-order derivatives.

**Decision.** Keep all three compatible graphs in memory. Require a proposed synthetic intervention to predict distinct outcomes across them, then separately assess orientation, coefficient error and performance in a changed regime.

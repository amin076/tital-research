# Research methods and evaluation under distribution shifts

These notes concern public research and proposed synthetic tests. They contain no Tital validation claims.

## 408 · [Han et al. — II-KEA v2](https://arxiv.org/pdf/2505.16288v2)

Sections 2–3 use three GPT-4o mini roles for retrieval, proposing a graph with feedback from observational fit, and prediction. Table 1 reports MIMIC-IV recall at 20 of 51.73 versus 50.67 for GT-BEHRT. Weighted F1 is 29.87 versus 30.17, contradicting the improvement claimed in §3.5. Section 3.1 also gives splits totaling 8,900 against a stated MIMIC-III pool of 7,493. Both require clarification. Section 2.1 counts same-visit co-occurrences as successors, limiting any inference about the direction of an effect.

**Decision.** Reconcile sample totals and recompute the sign of each metric change before admitting a comparative claim. In synthetic event logs with tied times, test whether predictive improvement incorrectly promotes a proposed edge into accepted causal memory.

## 490 · [Huan, Jagalur & Marzouk — Optimal experimental design v2](https://arxiv.org/pdf/2407.16212v2)

Title recovered from the catalogue’s identifier. Equations 2.31–2.38 distinguish learning a prediction from discriminating among models. The latter assumes the true model is a candidate. Figure 3.1 illustrates how design-dependent Monte Carlo bias can move the estimated optimum. In §5.4.2, Figure 5.6 reports mean simulated rewards of 3.435 for a learned adaptive policy, 3.057 for greedy selection and 2.856 for batch selection. In Figure 5.3 the linear Gaussian setting gives no advantage to feedback. These are illustrative results adapted from prior work. Sections 6.1 and 6.3 explain why simulator checks cannot establish external validity.

**Decision.** Compare fixed and adaptive policies with equal budgets, a common evaluator and a control where adaptation should confer no gain. Omit the generating family in another synthetic run. Count confident incorrect selections and reopen model generation when every candidate predicts held-out observations poorly.

## 849 · [Jiang & Zheng — Deep learning for cervical cytology screening v2](https://arxiv.org/pdf/2611.01730v2)

Sections 3 and 4 organize 125 records by evaluation unit, task and supervision. A single reviewer screened them. Table 13 cites Smart-CCS AUCs of .965 internally and .950 externally. Comparisons across different scoring thresholds remain unreliable (§12.5). Table 7 lists 996 patches and 4,049 cells for SIPaKMeD, conflicting with §13’s claim that each named benchmark has fewer than 1,000 cells. Mixing nested units obscures both dataset size and potential leakage across random splits.

**Decision.** Attach the unit of observation and independent source identifier to each count. Split synthetic corpora by source before generating paraphrases. Test that Tital flags incompatible denominators, rejects pooled scores under mismatched thresholds and reports per-source performance.

## 179 · [Pang et al. — Large language model sourcing v2](https://arxiv.org/pdf/2510.10161v2)

The survey separates authorship, internal model components, training examples and external evidence. Sections 6.1–6.3 and Figure 6 compare a post-hoc match from 100 retrieved passages, reranking by entailment, and selecting spans before drafting. A set of citations may jointly cover a claim while some individual references provide little support. Section 7 warns of bias and poor transfer in automatic judges. Table 6 inventories benchmarks across languages and domains without establishing a winning method under shared conditions.

**Decision.** Log which versioned spans Tital actually supplied to generation and track any subsequent corroboration separately. Test a composite claim with two complementary spans, an irrelevant near-duplicate and a missing clause. Report joint coverage, per-citation precision and unsupported clauses after revision.

## 824 · [Shahzad et al. — A meta-analysis of model validation in live-birth prediction v1](https://arxiv.org/abs/2611.07124v1)

Version inferred from the complete main-text transcription and [mirrored submission history](https://arxiv.cnoctave.top/abs/2611.07124) matching to the second on 4 November 2026. Equation 2 is incomplete in the transcription. This appraisal uses the reported results.

Sections 2.3, 4.5 and 5 pool discrimination on a logit scale and distinguish decision timing from model family. In 48 studies, internal validation averaged 0.814 versus 0.756 externally. The contrast changed from p = 0.11 to 0.02 under an alternative estimator. Only one study had low overall bias risk. Single-person screening, heterogeneous denominators and an unregistered protocol restrict inference.

**Decision.** Freeze retrieval cutoffs and entity groups before scoring synthetic predictions. Retain both estimators, flag significance changes and prevent a claim of transfer when its confidence depends on that choice.

## 572 · [Razdan et al. — Variational physics and neural residuals v1](https://arxiv.org/html/2601.01262v1)

Section III uses discretized variational objectives for conservative examples and neural residual minimization for dissipative ones. Table 5 estimates pendulum damping at 1.0071 against 1.0000. These demonstrations have no cross-seed test. An independent symbolic check exposes a stronger issue in §III.2.2. Equation 43 gives y″ = y³ + y, the Euler–Lagrange condition of Equation 44 gives y″ = −y³ − y, and the curve in Figure 12 satisfies y″ = y³ − y. Its residual under Equation 43 is −2y. The reported visual agreement cannot settle the signs.

**Decision.** Preserve all three source locations separately. Before accepting a symbolic hypothesis, substitute its proposed solution, check boundary conditions, and compare the governing equation with the one derived independently from its objective.

## 568 · [Finkelstein et al. — Self-supervised quantitative MRI v2](https://arxiv.org/pdf/2411.06447v2)

Figure 1 couples a predictor to a differentiable simulator and learns from reconstruction error on a single scan. Across four healthy subjects, the first full fit took 18.3 ± 8.3 minutes. Reuse took 1.0 ± 0.2 seconds, but normalized errors against individual fits reached 18% for one parameter (Figure 5). On the narrower common task in Table 1b, accelerated supervised and self-supervised inference both take one second. Agreement with a second fit leaves ground truth uncertain, and 50 slices do not give 50 independent subjects.

**Decision.** Cache a fitted synthetic oscillator estimator with explicit input ranges. Compare setup, reuse, forward reconstruction and coefficient recovery separately. Force a fresh fit on shifted damping ranges and test how often apparent reconstruction conceals parameter error.

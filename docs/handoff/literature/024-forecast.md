# Forecast evaluation and calibration

These notes cover each linked preprint’s main text and selected supporting material. Figures are author-reported unless explicitly identified as checks. Suggested experiments concern synthetic development data only. They confer no independent acceptance.

## 946 · [Wang et al. v2](https://arxiv.org/pdf/2606.18367v2)

Sections 2–4, Figure 1 and Tables 1–2 examine three pretrained models across two traffic datasets with three draws of 30 congestion-prone sensors apiece. At one hour on PEMS-BAY, Chronos-Bolt has overall MAE 3.04 mph and transition MAE 11.11. Its nominal 90% intervals cover 54.9% of transitions, reaching 73.6% with historical mixture plus adaptive conformal correction. Historical sampling alone reaches 81.7%. Selection favors difficult sensors, mixture tuning uses ten windows and width increases roughly 50–80%.

For Tital, stratify errors, width, coverage and sample counts by stable and changing regimes. Test a baseline using only previously observed transitions. Keep realized regime labels strictly on the scoring side and fail the leakage test if future labels alter any forecast.


## 909 · [Manokhin v1](https://arxiv.org/pdf/2605.03789v1)

Algorithm 1 mixes same-phase history with signed residuals around a seasonal forecast. Six datasets yield 380 paired rolling windows. Tables 1, 5 and 6 report a better mean CRPS rank than DeepNPTS (3.028 vs 3.595), but the comparison with SeasonalNPTS gives p = 0.1702. Despite the text near Figure 3, a pooled coverage of 0.888 cannot imply every contributing dataset reached 0.95. Mean quantile loss in Table 5 also favors DeepNPTS (0.388 vs 0.405) despite better CSP ranks. Independent horizon draws cannot support path-level guarantees (§7).

For Tital, compare against both seasonal sampling and residual-only baselines. Test a simulated phase change, retain means alongside ranks, cluster uncertainty by series and reject inconsistent aggregate versus subgroup claims.


## 922 · [Qin and Andriushchenko v1](https://arxiv.org/pdf/2604.15859v1)

QuantSightBench separates an earlier news archive from later resolutions, comparing direct, contextual and iterative retrieval prompting (§3, Figure 10). Among eleven models the best reported agentic coverage is 79.1% at a 90% target. Table 3 shows that specifying the level helps both models tested. Extra retrieval correlates with difficulty and lacks randomized assignment. Figure 7 bin counts sum to 832 against 1,000 questions in Table 4, so the magnitude analysis needs a missing-case audit. Equation 3 requires strictly positive values.

For Tital, seal a dated evidence snapshot, require units and ordered quantiles, and track failures in the denominator. Compare fixed retrieval budgets on identical cases across magnitudes. For zeros or negative outcomes test an ordinary interval score on a prespecified scale.


## 904 · [Shchur et al. v1](https://arxiv.org/pdf/2308.05566v1)

AutoGluon–TimeSeries 0.8.2 uses chronological validation, local statistical and global tabular/neural models and 100 greedy steps to combine forecasts (§3.2, Appendix A.3). Tables 3–5 report 19 of 29 wins for each separately optimized objective. Without ensembling, point-forecast wins fall to seven. One hour matches the four-hour win count. Average ranks exclude datasets where any comparator failed. Sections 6 and 8 leave calibration unresolved and caution against inferring effects of interventions.

For Tital, evaluate a fixed, diverse portfolio against its best validation member and an unweighted median. Test constrained budgets and an injected timeout. Preserve failed jobs, evaluate all fallback choices on identical held-out windows and avoid treating accuracy as causal evidence.


## 941 · [Wang v1](https://arxiv.org/pdf/2603.22219v1)

Sections 2–3 sweep Gaussian observation noise on known dynamical systems. Fern learns a joint Gaussian forecast through a spectral covariance representation. Table 3 shows Double Well base coverage of nominal 90% intervals dropping from 90.6% to 33.8% as injected noise rises from 0.25 to 2.0 while normality pass rates rise from 66.0% to 94.3%. The titration appendix reports unequal realizations across models. Appendix B places a shock halfway through training, limiting claims about unseen shifts. Normality alone cannot establish calibration.

For Tital, run paired synthetic interventions varying measurement noise independently of mechanism changes. Compare calibration and error before and after previously unseen shocks, including a deliberately mis-scaled Gaussian forecast that passes shape checks.


## 913 · [Achour et al. v1](https://arxiv.org/pdf/2507.08858v1)

Sections 3–4 compare local absolute-error quantiles after rolling zero-shot forecasts and split training of statistical or boosted models on four datasets. On short-horizon ERCOT, Chronos-Bolt reaches 91.3% coverage with 2,232 historical points and only 86.3% with 8,760, against a 90% target (Appendix C, Table 5). The history windows and data allocation differ, so length alone cannot explain the result. Section 6 acknowledges temporal dependence and an unresolved context/calibration trade-off. Equation 8 scales using aggregate test naïve error.

For Tital, hold forecast origins fixed while varying context and calibration independently. Record how many usable residuals survive lag construction, compare pooled and local quantiles, and flag insufficient samples for the requested level.


## 914 · [Simeone v1](https://arxiv.org/pdf/2602.10848v1)

The single-grid, CPU-only design crosses seven models, eight contexts, two horizons, three periods and seven windows (§3). For 512 hours of history and a 24-hour forecast, Table 2 reports 95.1% coverage for Chronos-2 versus 71.0% for Moirai-2 at a 90% target. TinyTimeMixer’s 100% uses a synthetic noise wrapper. The comparisons combine several ways of reconstructing distributions. Equation 1 needs more than 168 observations for scaling, leaving the shortest context results unclear if only that context was used. Failure to reject differences in §4.1 cannot establish equivalence.

For Tital, log the source of uncertainty, separate fit and inference durations, and test constant scales and inadequate history explicitly. Compare raw quantiles with reconstructed distributions under matched synthetic outages and drift.


## 937 · [Moradi et al. v2](https://arxiv.org/pdf/2510.15780v2)

Sections III–V reweight historical interval errors by forecast-time covariates using neighbors, kernels or clusters, with daily retuning. Among 1,149 solar sites in three systems, ERCOT’s system-level kernel adjustment takes coverage from 77.50% to 90.13% and normalized width from 0.1933 to 0.2174 (Table I). Site-level KNN gets 89.56% coverage against 47.90% raw, with more than twice the width (Table II). Only daylight in 2019 was scored. The asymptotic argument assumes identifiable regimes with locally comparable errors.

For Tital, compare similarity-weighted retrieval of past errors against recency alone. Swap irrelevant contextual features, remove one regime from calibration and track effective sample size, interval width and conditional coverage separately.


## 924 · [Ansari et al. v3](https://arxiv.org/pdf/2403.07815v3)

Chronos quantizes mean-absolute-scaled values and trains T5 architectures on numeric tokens. Its 28 training datasets, mixed-series augmentation and synthetic Gaussian processes support evaluation on 15 familiar and 27 withheld datasets (§§3–5). Figures 6, 9 and 10 distinguish three effects. Small-model zero-shot relative weighted quantile loss drops from 0.735 without augmentation to 0.667 with mixed and synthetic data, then to 0.597 after task fine-tuning. Text initialization gives little benefit. Figure 16 exposes sparse-spike clipping. Section 5.4 substitutes baseline scores on failure, potentially hiding outages.

For Tital, record training exposure by family and date. Test synthetic-only mixtures with unseen trend combinations and rare spikes. Report clipping, failures and fallback results separately from model scores. Keep task adaptation separate from zero-shot claims.


## 938 · [Murphy v5](https://arxiv.org/pdf/2604.18576v5)

Algorithm 1 and Appendix C pair a probability with evidence on both sides and open questions. Updates use a model judgment. Across 400 binary question-date instances (399 for Flash), Table 3 finds overall Brier Index changes of +3.00 for Pro, +1.99 for Flash and −0.42 for GPT, whose interval includes zero. Figure 2’s compressed-memory comparison retains 92 complete pairs and remains inconclusive. Appendix B flags possible leakage on 14 of 76 search questions via a second model. Table 6 implies 1,375 retained results versus 1,377 in prose.

For Tital, replay identical timestamped evidence into full-history and compact states with equal timeout handling. Cluster paired scores by question, track contradictory evidence lost during compression and inject a revision published after the cutoff to test historical retrieval.


## 915 · [Tan et al. v1](https://arxiv.org/abs/2610.04109v1)

SEER freezes model weights. After outcomes arrive, it separately updates query expansion, selection advice and proposed mechanisms. It freezes these memories for evaluation (§3, Figure 2). Tables 4 and 6 show average relative gain over event retrieval of 11.4% for Gemini Flash with both mechanisms (95% cluster bootstrap 7.3–15.4%), versus −1.5% without distilled knowledge (−6.8 to 3.2%). Individual tasks regress. Added guided search changes the evidence budget. Forecast improvement and judge preference cannot identify causality.

For Tital, tag failed retrieval, failed filtering and failed inference separately. Freeze the historical index and test all combinations of advice and candidate mechanisms at equal retrieval budgets. Only admit resolved learning outcomes before the cutoff and challenge inferred mechanisms by intervention.


## 906 · [Manokhin v1](https://arxiv.org/abs/2611.21267v1)

Conformal Expert Pools builds distributions from past errors of fixed simple predictors (§3). Tables 1–5 separate 24,502 windows across 232 datasets from an extra 36 files. Against seasonal pools, CRPS wins fall from 86% on development to 76% on unseen families. Fresh-file coverage rises from 87.7% to 90.4%, below nominal 95%. This enlarged benchmark differs from #909 v1. The method description omits precise adaptation rules, and Table 8 mixes truncated and full histories across comparators.

For Tital, evaluate a fully specified local ensemble on unseen generator families, matching history and time budget. Bootstrap families and track complete-window misses, impossible outputs, bias and cold-start time alongside mean score.


## 923 · [Li, Koa and Huang v1](https://arxiv.org/abs/2608.17333v1)

SPACE takes covariance from current predictive samples and estimates an ellipsoid radius from recent historical errors. Section 3 tests both each backward extension and the combined window against a recent probe. Across seven datasets and eight forecaster types, Table 2 reports mean absolute joint coverage gaps of 0.003 versus 0.032 for MultiDimSPCI, with volume evaluated only on qualifying pairs. Table 3 shows a reversal for ETTm1 rolling gaps. Theorem 1 depends on detectability and within-regime exchangeability. Section 7 flags biased samples and gradual drift.

For Tital, compare fixed and adaptive histories after simulated covariance rotation. Report regional volume, worst rolling gaps and failures under rank-deficient samples. Test for unconstrained directions when covariance eigenvalues are discarded.


## 921 · [Damato, Azzimonti and Corani v5](https://arxiv.org/pdf/2502.19086v5)

A variational Gaussian process propagates latent uncertainty into negative binomial or Tweedie observations, preserving zeros and a long positive tail (§3). Across five datasets, gains depend on sparsity and quantile. On M5 the full Tweedie model lowers scaled 99th-percentile loss to 1.16 from 1.38 with the approximate likelihood (Table 4). On Auto the negative binomial obtains 2.43 versus Tweedie’s 2.63 (Table 2). Figure 6 illustrates overcoverage from large zero mass. Only local models were compared.

For Tital, generate runs with varying inactivity and independent burst size. Score occurrence, upper quantiles and means against empirical baselines. Exercise all-zero histories where positive-median scaling and error ratios are undefined.


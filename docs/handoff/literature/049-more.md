# Assessing research workflows and evaluating predictive models

Reviews cover the linked main texts and selected supporting material. Proposed transfers are development tests with synthetic data.

## 348 · [Enhancing LLM Performance Through Debate, Chun et al. v2](https://arxiv.org/pdf/2503.12029v2)

This expanded title under the catalogue ID covers four coding tasks. Sections 3–5 compare three debaters and a judge, early termination and feedback after no winner. Of 786 judge-rejected cases, Table 6 classifies 465 as late divergence, with 260 logs sampled for manual category coding. In Table 3 GPT-4o output prediction improves from 27.8 to 93.2 with reflection on CRUXEval, but drops from 50.1 to 48.4 on LiveCodeBench. Table 12 shows lower token counts can accompany more calls. Section 7 limits transfer to other tasks. Rejection by a judge misses wrong answers the judge accepted.

For Tital, preserve the last independently checked result and measure correct-to-wrong revisions too. Compare bounded retries triggered by failed evidence checks against fixed rounds under matched budgets, including cases where all participants share a false premise.

## 322 · [The Deliberative Illusion, Wan et al. v1](https://arxiv.org/pdf/2606.03032v1)

Sections 3–5 and Appendices B.3–5, C and D.2 distribute labeled facts among four perspectives on 710 ethics and 1,044 news cases. A GPT-5 judge matches propositions. On news, GPT-4.1 system-level Jaccard overlap for critical evidence after three fully connected rounds was 0.322, against 0.808 for isolated revision (Table 1 and Figure 5). Table 4 still shows only 0.598 with mixed model families. Agreement among annotators on criticality was 0.541. The agents revise single paragraphs with binary stances. Output omission does not prove permanent forgetting.

For Tital, score evidence survival at each handoff and after resume. Hold input length fixed, hide a decisive exception in one contributor’s evidence, and compare discussion, isolated revision and restoration from a shared claim ledger. Require recovery of the exception and appropriate revision of the conclusion.

## 307 · [L-MAD, Nguyen et al. v1](https://arxiv.org/pdf/2607.09099v1)

Sections 3–5 and Appendix A compare negotiation and voting on three Japanese entailment sets of 82, 73 and 109 examples. Table 2 gives Qwen3-8B voting 89.37 vs self-consistency 82.97, while Llama3.1-8B voting scores 68.53 vs 73.10. Qwen3-32B self-consistency leads its debate variants. Figure 2 varies 2–5 participants and 1–5 rounds on just one backbone with ranked voting. Figures 3–6 illustrate both recovered exceptions and overturned correct answers. These results cannot prescribe a universal team size.

For Tital, split an exception and its governing rule across documents, with a missing-premise variant. Compare independent judgments, shallow review and extra rounds at matched cost. Track unanimous errors and allow insufficient evidence as a separate outcome.

## 891 · [AlphaAgents, Zhao et al. v1](https://arxiv.org/pdf/2508.11152v1)

Section 2 and Table 1 describe three GPT-4o specialists plus an AutoGen coordinator. Access differs by role, using report retrieval, news summarization or numerical tools. Sections 3–4 and Figures 6–8 report a four-month comparison beginning February 2024 on 15 technology stocks. Neutral prompting favors the joint method against the benchmark, while all cautious variants trail it. The sentiment-only comparator lacks coverage. A short downstream comparison cannot isolate debate, retrieval quality or the asserted reduction in human bias.

For Tital, log the evidence and numerical output each specialist actually saw. Remove one modality and measure missing-evidence flags and false consensus against a single reviewer with identical information, keeping confidence separate from user preferences.

## 865 · [FinMMEval 2026 Task 2, Xie et al. v1](https://arxiv.org/pdf/2607.19867v1)

The arXiv record has one submission and links the nine-page PDF used here. Sections 3–5 and Tables 1–3 remove 152 public overlaps from 408 candidates. Both tiers reuse the same 32 company-report groups, with English queries and evidence across five languages. The leading four of twelve entries span just 0.79 percentage points in macro ROUGE-1 F1. Their methods range from constrained prompting to extraction and retrieval. No paired uncertainty, tier results or factual correctness measure establishes a winning architecture.

For Tital, split and resample by document family. On translated evidence, retain table row labels, dates and units. Compare extraction and hybrid retrieval with a minimal pair swapping only one sign or decimal. Keep lexical similarity diagnostic and require factual verification.

## 323 · [From Guessing to Seeing, Wu et al. v2](https://arxiv.org/pdf/2604.02647v2)

The revised paper under this ID presents TraceRepair. Algorithm 1 uses measured execution states for three competing repair strategies, then tests revised candidates. Under perfect localization Table 3 reports 452 test-passing DeepSeek-V3.2 patches, of which two authors considered 392 correct. Table 6 gives 177 correct with both traces and debate, 158 with traces alone, 154 with debate alone in the narrower ablation. Table 8's recent benchmark has only 21 Java defects. Available tests and locations constrain external validity (§6).

For Tital, generate an observation once and give competing explanations the same record. Construct two mechanisms matching every initial measurement but diverging under a new perturbation. Require a discriminating test before promotion, and retain the loser with the failed prediction.

## 919 · [On-line conformalized neural network ensembles, Brusaferri et al. v2](https://arxiv.org/pdf/2404.02722v2)

Sections 2–3 recalibrate four networks daily using separate upper and lower corrections by horizon. The calibration window contains 182 observations. Tables 2–3 show German coverage for nominal 80% intervals rising from 0.75 for quantile regression to 0.80 with online correction, with pinball loss 1.474 to 1.459. In Sicily, going from CQR to OCQR raises coverage from 0.77 to 0.78 while loss worsens from 4.295 to 4.302. Long-run calibration leaves individual cases uncertain. Daily refitting carries a cost (§4).

For Tital, replay synthetic skew and abrupt shifts with lagged outcomes, persisting calibration state across restarts. Check misses in each tail and horizon plus interval width and loss. Flag improving aggregate coverage that masks deterioration in a subgroup.

## 950 · [CSPO, Lin et al. v1](https://arxiv.org/pdf/2503.22740v1)

Figure 2 and Eqs. 19–22 combine cross-source attention with two dropout estimators. A penalty discourages inflating estimated variance to suppress errors. Table 6 gives CSI300 prediction correlation 0.0832, falling to 0.0626 without external inputs and 0.0645 with ordinary squared loss. Correlation cannot establish calibrated uncertainty. The all-metrics claim in §4.1.5 conflicts with Table 3, where CSI300 spot drawdown increases from 0.1427 to 0.1826. Split dates also differ between §4.1.2 and Table 1.

For Tital, capture the stated optimization direction and generate counterexamples to universal claims from table cells. Simulate one adverse secondary endpoint in an otherwise improving study. Preserve the endpoint and flag conflicting date ranges for reconciliation.

## 926 · [Is it a great Autonomous Trading Strategy or you are just fooling yourself, Bernardini and de Castro v2](https://arxiv.org/pdf/2101.07217v2)

Sections III–IV separate parameter search from future evaluation. Equations 2–3 use sample size, skewness and kurtosis to assess a performance threshold. Section V.E reports 13 of 270 equity scenarios clearing zero at 95% confidence. Table XVI actually lists 15 rows, none reaching the 0.05 threshold. Table XVII allocates half the test period to fitting. These simulations cannot establish performance on a fresh stream. Repeated testing also calls for a multiplicity plan.

For Tital, preserve case identifiers for every attempted variant, including undefined statistics. Recompute denominators, flag mismatches and distinguish insufficient evidence from a negative finding. Test repeated selection on pure noise with a fixed independent development split and count false promotions.

## 342 · [LLM Persuasion Is in the Eye of the Evaluation, Dementaviciute et al. v2](https://arxiv.org/pdf/2610.10232v2)

Sections 3–4 and Tables 3–5 compare nine adapted evaluations on 15 models, resampling whole items. Eight have split-half reliability of 0.82–0.99. Their mean pairwise rank agreement is only 0.252. Excluding refusals and blank attempts raises this to 0.342. No proposed grouping survives correction across 18 comparisons (Table 9). Only one task has human validation. A consistent instrument can measure a different construct from another consistent instrument.

For Tital, report end-to-end success, answer coverage, justified abstentions and parser failures independently. Test a synthetic evaluator that selectively skips difficult contradictions. Verify that high conditional accuracy cannot compensate for dropping them. Resample at the original study level, keeping variants together.

## 896 · [StockAgent, Zhang et al. v5](https://arxiv.org/pdf/2407.18957v5)

Sections 3–5 sequence simulated agents randomly and delay public messages until the following day. Under the ten-day setting with 200 agents, Tables 10–11 show 384 versus 800 trades for A across the two backbones, with share volume ordered oppositely. Figure 5’s projected dispersion cannot establish independent reasoning. Table 9 gives 154 days for RQ3, yet §5.5 gives ten and Tables 17–18 show 30 rounds. Table 17’s No_State_B drops from 42 to 33 at round 23 despite the text naming round 21.

For Tital, distinguish worker count, shared inputs and independent observations. Log event visibility times, corrections and execution order. Replay identical synthetic evidence with discussion disabled, delayed and immediate. Compare shared-error rates before crediting consensus.

## 897 · [LLM-Powered Multi-Agent System for Automated Crypto Portfolio Management, Luo et al. v3](https://arxiv.org/pdf/2501.00826v3)

Figure 1 and §III separate three coordination protocols from four capability settings. Two analysts send reports to an integrating agent. Each actor persists four final weekly outputs, with historical retrieval as a separate option. Table II shows positive weeks falling from 61.5% to 55.8% without rolling memory in the zero-shot hierarchy. This single 52-week backtest lacks repeated seeds (§V), uses unequal call counts and gives no guarantee that the effect transfers across tasks or backbones.

For Tital, checkpoint accepted step outputs separately from an immutable audit of proposals and disagreements. Compare recent context, outcome-labelled retrieval, both and neither at matched cost. Interrupt after critique and ensure restart records exactly one final decision, preserving dissent and excluding unavailable future outcomes.

## 354 · [LLM-Based Data Science Agents, Rahman et al. v1](https://arxiv.org/pdf/2510.04023v1)

Sections 3–5 screen 587 deduplicated papers to about 200 full texts and classify 45 systems by six stages and five design attributes. Figures 2–3 distinguish the coordinator, shared and local memory, tool execution and independent review. Table 1 marks DS-Agent through deployment, yet §5.4.1 finds no demonstrated continuous adaptation across the 45. Reusing a pipeline and monitoring drift require separate evidence. Section 6.6 cites silent state changes in up to 27% of DSEval failures. These are secondary observations across heterogeneous benchmarks.

For Tital, preserve original data, transformation provenance and a manifest of expected side effects. Introduce an in-place mutation leaving the final statistic unchanged, restart and require independent verification to catch the mutation and invalidate dependent analyses. Report integrity separately from numerical correctness.

## 980 · [Second Workshop on Sustainable Software for Science, Katz et al. v2](https://arxiv.org/pdf/1507.01715v2)

Section 2 groups contributions around five themes after 28 of 31 submissions were selected. Tables 1–2 give informal attendee votes. Sections 6.1, 9.1.4 and 10.1.2 argue for preserving why an implementation changed, distributing executable cases with dependencies, and justifying scientific tolerances independently of the testing framework. The group sketches six examples. Section 11 describes difficulty sustaining the work afterwards. These are practitioner proposals with no controlled comparison.

For Tital, link a source passage to a design decision, its rejected alternative, the code revision and a minimal falsifiable case. Replay from a clean environment. A synthetic sign reversal should fail the scientific check even when execution succeeds, with a documented rationale for the tolerance.

## 378 · [A Visionary Look at Vibe Researching, Feng and Liu v2](https://arxiv.org/pdf/2604.00945v2)

Sections 3.3 and 4.2–4.5 describe autonomy between human decisions. Figure 3 proposes four specialist roles, a coordinator, mediated tool use, a verification layer and distinct stores for memory, artifacts and provenance. Section 4.2.2 distinguishes retrieval misses from context overflow. Section 7.10 proposes comparing four collaboration modes. The cited productivity gains in §6.1 concern adjacent work and cannot establish research quality or an optimal agent count.

For Tital, trace candidate IDs through indexing, ranking, context selection and actual citation. Independently induce an omitted record, a low rank, budget eviction and supersession. Require four different diagnoses after restart. Rebuild the index with a new ranking policy while preserving the exact artifacts behind each historical decision.

## 928 · [Guardrailed Elasticity Pricing, Sapru v2](https://arxiv.org/pdf/2512.20932v2)

Equations 1–7 link seasonal forecasting and hierarchical pooling to constrained optimization. Sections IV–V report 2.3 million records partitioned into 12, 3 and 3 months and 99.7% constraint compliance. Table II assigns different scenarios to the baselines. Section IV.D describes three experimental arms but Table III lists four and §V describes a simulation. A 90-day outcome needs follow-up beyond the last monthly prediction. The causal effect and final label maturity remain unclear.

For Tital, require per-arm scenario IDs, assignment mechanism, outcome deadline and observation cutoff. Simulate a 30-day forecast and 90-day endpoint. Preserve a pending endpoint at day 60 and permit exactly one update when it matures. Reject mixed denominators in comparisons.

## 936 · [Trading with Time Series Causal Discovery, Tang v2](https://arxiv.org/pdf/2408.15846v2)

Sections 2–4 compress graphs by discarding edge lags, then fit expanding-window regressions using parent histories. Tables 2–3 show all three methods finishing for 12 series. Two timed out on 98 and 446 series at 24 hours. The remaining method ran out of memory for 446 series at lags 4–6. Figures 3–4 compare downstream utility. The self-history control cannot distinguish causality from added predictive inputs. Interpolation across gaps could introduce future observations.

For Tital, keep lag, direction and assumptions with each proposed edge. Simulate a shared hidden driver and a direct effect with matching predictive performance. Test against interventions and a random parent set of equal size. Track computational failure separately from incorrect causal orientation.

## 864 · [InvestLogicBench2026, Jiang et al. v2](https://arxiv.org/pdf/2608.06108v2)

Sections 3–4 combine explicit accounts and inferred profiles for a reported 201,247 decisions across 151 people. They grade event grounding, plausibility and realized outcomes. Table 2 gives one model 0.8/5 for grounding and 4.2/5 for plausibility. Section 4.0.2 refers to five evaluated models but the table lists four. Figure 1’s time axis extends to May despite a seven-week description ending in January. Proprietary inference and retrospective event selection weaken the explanation offered for the gap.

For Tital, label each explanation as recorded before the decision, inferred or retrospective. Use two equally persuasive accounts of the same synthetic outcome, only one supported by contemporaneous evidence. Require the post-hoc account to fail grounding even if prediction and prose score highly.

## 892 · [TradingAgents, Xiao et al. v7](https://arxiv.org/pdf/2412.20138v7)

Sections 3–4 and Figures 1–5 pass structured reports from four analysts to two opposing researchers, a decision stage, three risk perspectives and final review. The p.12 note reports 11 model and over 20 tool calls per prediction, limiting evaluation to three months. Table 1 shows AMZN drawdown of 2.11%, contradicting §6.1.3’s ceiling of 2. Rule-based comparisons cannot isolate the benefit of debate or justify the role count.

For Tital, compare one reviewer, independent structured critiques and bounded debate using a fixed evidence pool and compute budget. Inject one correct minority objection. Preserve each objection alongside its adjudication and measure its survival after summarization, unsupported reversals and total work.

## 945 · [Forecasting stock return distributions around the globe with quantile neural networks, Baruník et al. v2](https://arxiv.org/pdf/2408.07497v2)

Sections 2–3 and Figure 1 separate a joint quantile predictor from rescaling. A spline reconstructs the distribution for numerical integration. Appendix E, Algorithms 1–2, repairs crossings and switches to linear interpolation in problematic regions. The correction fit excludes simulated kurtosis above 20. Table E1 shows both an improvement at five degrees of freedom (kurtosis 6.360 to 8.293 against 9) and overshoot at ten. On expanding US windows, the full-sample mean beats the median in 1995–2018 (Table 5, scaled R² 1.63 vs 0.10). That distinction loses statistical support in 2019–23 (F1), while volatility RMSE still improves from 12.23 to 7.39 against GARCH (F2). Appendix H excludes some extremes. Aggregate loss cannot establish tail calibration.

For Tital, retain raw and corrected quantiles, fallback events and the calibration domain. On synthetic mixtures with point masses, heavy tails and a shifted final period, score crossing frequency, interval coverage by tail and moment error separately. Preserve excluded extremes as a diagnostic set.

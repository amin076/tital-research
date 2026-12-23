# Retrieval, numerical reasoning and evidence validation

Reviews cover the linked main texts and selected supporting material. Proposed transfers are synthetic development tests. Financial benchmarks are examined for evaluation methodology.

## 862 · [FinanceBench, Islam et al. v1](https://arxiv.org/html/2311.11944v1)

Sections 3–5 and Appendix B compare 16 configurations on 150 questions sampled equally from three strata of a 10,231-item bank. Human scoring separates refusal from error and rejects answers supported by contradictory arithmetic. In Table 2 GPT-4 Turbo gets 29/150 correct with a shared index, 75 with a known document index, 118 with long context and 128 when given the evidence pages. Llama 2 ties the first score with 104 errors versus 20. Section 6 limits inference to single-turn, single-company public documents, with some ambiguous gold answers. The closed-book row counts sum to 145 despite a stated 150. Section 3 and Appendix C give different filing totals.

For Tital, replay the same synthetic questions with the full memory, the correct study and the exact supporting pages. Test unit swaps, contradictory derivations with a coincidentally right answer, and genuinely missing operands. Record wrong answers, refusals and retrieval misses separately, and validate denominators before aggregating.

## 881 · [HiREC, Choe et al. v1](https://arxiv.org/html/2505.20368v1)

Sections 3–5 and Algorithm 1 retrieve document identities, rerank passages, filter, test answerability and query the missing part up to a budget. On 1,389 questions against 145,897 reports, Tables 2–3 give mean answer accuracy of 42.36% versus dense retrieval at 29.22% and gold pages at 65.90%. Dropping the filter increases recall from 45.35 to 50.19 but cuts precision from 21.79 to 8.43. Expanded results in Appendix A use a different sample and averaging by source changes the result. Appendix E shows worse recall on ContractNLI. Public benchmark overlap and model judging limit inference. Table 7's ostensibly successful example warrants review. Using the displayed 903,095 and 1,493,602 yields about 65.4% growth against the reported 46%.

For Tital, test near-identical studies with different dates, verify each required comparison operand and rerun arithmetic even when the answer matches the key. Compare document-first against flat search and abstain on exhaustion with any evidence still missing.

## 872 · [Deep FinResearch Bench, Haque et al. v1](https://arxiv.org/pdf/2604.21006v1)

Sections 4–5 compare commercial research reports against 100 professional reports covering 25 firms and two quarters. A human calibration subset yields 80% pairwise agreement for the selected qualitative judge (Table 2). Gemini ranks highest among agents for overall qualitative score at 2.31/4 on Firm A's template, yet only 69.6% of its extracted claims have citation support versus 86.0% for OpenAI (Tables 3 and 7). On Firm B's template Gemini has 43.3% unverifiable claims (Table 14). The evidence check depends on citation access and model judgment. Appendix A.1 limits scope to a narrow task and provider set, and A.7.3 illustrates how a true statement can still have a faulty citation.

For Tital, test reports with equal prose and different provenance. Keep inaccessible links, contradictory passages, absent support and independently corroborated statements distinct. Score forecast error separately from readability, assumption disclosure and citation support.

## 854 · [TradingGPT, Li et al. v1](https://arxiv.org/html/2309.03736v1)

Sections 3–4, equations 1–4 and Figure 2 describe three memory strata with exponential decay constants of 3, 90 and 365, vector relevance and layer-specific importance. Significant outcomes can promote entries. Agents store immediate and longer reflections separately and share selected records during debate. The training workflow supplies external guidance that is absent at test time. Section 5 places ablations in future work. The paper gives no measured gain from layering or debate and leaves score scaling for its thresholds underspecified.

For Tital, retain an immutable source log and test per-layer retrieval budgets against a flat index at identical context size. Repeat a single misleading observation across agents while aging an independent refutation. Compare recall of the refutation and check that repeated discussion never creates another independent observation.

## 860 · [Bridging Language Models and Financial Analysis, Lopez-Lira et al. v1](https://arxiv.org/html/2503.22693v1)

Sections 2–3 map four language tasks onto six applications, including simulation and research agents. Sections 4–5 distinguish demonstrated tools from proposals for model blending, retrieval and multimodal reasoning. Table 1 illustrates sensitivity to demonstrations. Table 2 contrasts an invented reference with a mathematical error. Its displayed arithmetic gives 0.0343 when evaluated literally, although it reports 0.0625. These are illustrative cases in a narrative survey, with no common effect estimate across tasks. Model updates and dependence on human grading complicate continuous evaluation.

For Tital, test the distinction between predictive and causal claims using a common-cause simulation with predictive correlations and zero intervention effect. Separately verify citations, formula selection and calculation. Rephrase equivalent inputs in two languages and report any change in the inferred mechanism.

## 866 · [FinLLMs survey, Lee et al. v1](https://arxiv.org/pdf/2402.02315v1)

Section 3 and Table 1 compare continued, domain-only and mixed pretraining with prompting and instruction tuning. Among the six tasks in section 4, FLANG-ELECTRA reaches 82% entity F1 and five-shot GPT-4 reaches 83% on data from eight agreements. The QA comparison estimates 69–76% exact match for zero-shot GPT-4 and 90% for experts. These figures originate from different studies with different conditions. The survey focuses on English, describes availability as of December 2023 and flags reuse of benchmark datasets. Sections 5–6 add eight harder task types, including recognition of document structure.

For Tital, use separate baselines for extraction, structure recovery and multi-step answers. Give a small extractor and the existing pipeline the same unseen synthetic templates. Record entity F1, cross-cell linkage, exact calculations and runtime by stage. Distinguish in-context examples and retrieved facts from changes to trained weights.

## 883 · [StockBench, Chen et al. v1](https://arxiv.org/pdf/2510.02209v1)

Sections 2–4 test repeated sequential choices for 20 targets over 82 days, with three seeds, a passive baseline, time-limited inputs and explicit validation. Eight of the 13 model rows in Table 2 exceed the baseline on final return, despite the introduction's contrary impression. Table 3 shows nonmonotone changes with target count. Section 4.4 reports rank reversals under different windows. Figure 4's labels indicate 2024 while its caption states 2025. Appendix C relies on a recent period to reduce exposure risk, which leaves actual model contamination uncertain.

For Tital, freeze each synthetic time window and enforce evidence availability at the decision timestamp. Compare a static policy and an adapting one across regime reversals, multiple task counts and seeds. Keep numerical errors, malformed actions, resource-budget violations and outcome quality separate. Check that ranking cannot reward a larger negative excursion through a sign error.

## 852 · [CN-Buzz2Portfolio, Chen et al. v1](https://arxiv.org/pdf/2603.22305v1)

Sections 3–6 compare nine models using a shared three-stage workflow for distilling daily headlines, interpreting relevance and choosing actions, with deterministic calculation. Table 2's ratio of between-model to within-model variance falls from 3.98 to 1.09 for Task A between periods. A variance ratio alone cannot establish a reasoning advantage. Table 3 includes cases where no news beats ten items. Appendix D probes memory on 100 dates for two entities, insufficient to certify unseen inputs. Section 8 limits outcomes to daily observations and simplified execution.

For Tital, repeat identical synthetic decisions with zero, five, ten and twenty candidate passages. Randomize irrelevant duplicates and vary the signal independently of outcome noise. Track retained evidence and valid hypothesis derivations separately from outcome success. Estimate variation across seeds and across retrieval policies.

## 871 · [Agent Trading Arena, Ma et al. v1](https://arxiv.org/html/2502.17967v1)

Sections 3–4 and Appendix A.1.3–4 distinguish daily action histories from accumulated strategies. Reflection compares five high and five low performers, preserving discarded strategies. Table 3 reports simulated GPT-4o returns of 13.04% for text alone without reflection, 33.65% with reflection and 47.69% with reflection plus charts. Table 4 reports a smaller gap on a short external window. Agents influence the environment and input modes are tied to agent positions. These outcomes cannot isolate general geometric versus algebraic ability, particularly with limited visual-capable models and uncertain seed variation.

For Tital, replay identical synthetic trajectories as numbers, plots and paired inputs with randomized assignments. Compare failure-aware reflection against success-only and no reflection. Require exact point and trend checks plus stability on new trajectories before retaining any revised rule.

## 879 · [P1GPT, Lu et al. v1](https://arxiv.org/pdf/2510.23032v1)

Sections 3–4 and Figure 1 organize five layers around an input parser, dependency planner, specialists, report integration and action selection. Alignment by entity and time precedes conflict resolution. Section 5.2 omits numerical confidence in the final experimental output despite the design description. Table 2 compares three targets in one window with five conventional baselines. On GOOGL the moving-average baseline has a higher Sharpe ratio (2.90 versus 2.71). The simulations omit costs and lack a matched single-agent ablation. Figures 6–7 illustrate changing explanations without establishing which inputs caused a revision.

For Tital, make every specialist return evidence identifiers, scope, assumptions and uncertainties. Replay with one evidence item removed and check whether the dependent conclusion reopens. Compare structured integration with direct synthesis at fixed input, compute and source coverage.

## 899 · [FinRobot, Yang et al. v1](https://arxiv.org/pdf/2405.14767v1)

Sections 3–4 and Figures 1–3 separate agent workflows, algorithms, model/data operations and interchangeable foundation models. The scheduler ranks registered agents using normalized weighted task scores on reference examples and stores later self-assessments. Section 5 describes two demos, including a Llama-2-7B forecaster adapted with LoRA. The document demo and appended sample report illustrate output format. They provide no controlled estimate of scheduler improvement or calibration. Self-assessment alone offers weak evidence for future routing.

For Tital, keep capability registration, observed validation results and provisional reflection in separate records. Evaluate a deterministic router against fixed routing on withheld synthetic task families. Introduce an unavailable worker and a confidently wrong self-rating. Require reproducible fallback, an unchanged budget and no promotion solely from a worker's own assessment.

## 900 · [FinMem, Yu et al. v2](https://arxiv.org/pdf/2311.13743v2)

Sections 3.2–3.3 and equations 1–6 combine recency, similarity and importance, with 14/90/365-day decay constants and promotion of influential records. Guided reflection uses known outcomes during training and prior outcomes at test time. This changes memory contents without demonstrating weight updates. Table 5's single-target ablation reaches 79.44% simulated cumulative return with ten entries per layer versus 54.70% for five, yet five gives lower maximum drawdown (12.57% versus 17.14%). Section 5.1 selects the best profile by test performance. Five repeats do not correct that selection bias.

For Tital, tune memory limits only on development data. Freeze settings, replay different evidence arrival rates and score retained counterexamples, stale recalls and scientific error. Keep source dates intact after promotion and prevent future labels entering either a summary or its parent memory at prediction time.

## 858 · [FinCon, Yu et al. v1](https://arxiv.org/html/2407.06567v1)

Sections 3–4 and Algorithms 1–2 distinguish immediate alerts from cross-episode revisions to the manager's prompts. Feedback goes to relevant specialists. Appendix A.6 combines semantic similarity and decaying importance. Section 5.3.2 reports over 80% overlap in actions by the last pair of four training episodes, which measures stability only. Table 5 reports 121.018% simulated portfolio return with belief updates and 20.677% without. Section 5.2.2 flags invented memory IDs. Section 5.1 describes a median run while Appendix A.7 mentions a best test setting and refers to FinMem, leaving selection unclear.

For Tital, handle immediate evidence warnings separately from proposed reusable rules. Require resolvable memory IDs, route proposed revisions only to affected workers, then freeze and test against untouched cases. Record both decision stability and correctness. Reject a stable rule that repeats a known error.

## 893 · [AlphaRLM, Huang et al. v3](https://arxiv.org/pdf/2610.14959v3)

Sections 3–4 train Qwen3 policies to turn titles and abstracts into expressions over allowed observables. They check executability and invariance of earlier outputs when adding future data, then score separation across quantile groups. The text split has 1,720 training, 430 validation and 2,293 generation prompts. In Table 2 the 8B model's simulated annual excess return on CSI 300 falls from 12.14% to 2.13% after switching domains for prompts with training. Table 7's 99.5–99.9% exact uniqueness drops to 80.7–95.9% after normalizing parameters. Historical feedback and abstract conditioning cannot establish scientific mechanism or full-text support.

For Tital, generate testable hypotheses over declared synthetic observables. Require invariance to future rows, canonicalize equivalent operator trees and group parameter variants before splitting. Evaluate novelty, predictive transfer and independent evidence support separately. Include null simulations to estimate spurious separation from searching many groups.

## 876 · [FinAgent-RAG, Shu et al. v1](https://arxiv.org/pdf/2605.05409v1)

Sections 3–5 and Appendix B bind table cells to headers, split queries into retrieval and computation, mine near-misses by time, metric, entity and aggregation level, then re-query after verification failures. Table 13 gives recall@5 of 82.34% versus 72.63% without hard negatives. Table 8 shows arithmetic errors dropping from 208 to 25 while multi-table errors rise from 76 to 77. Table 11's 82.3% at five passages after three iterations falls below the naive 83.5% at twenty despite the prose. Section 5.7's second case recalculates to 6.25% when rounded, against 6.24% reported. Router transfer beyond FinQA remains untested.

For Tital, generate one-field near-misses and demand all operands match population, measure, unit, level and date. Use deterministic operations. Make verification mandatory even at high confidence and abstain on unresolved contradictions at the iteration cap. Compare against widening candidate count for equal total work.

## 929 · [LLM-based Agents for Forecasting and Prediction, Xu et al. v1](https://arxiv.org/pdf/2608.23058v1)

Sections 2–5 and Tables 1–4 classify direct, tool-assisted and hybrid forecasting by information available at issue time, state transitions, learned components and scoring. The review distinguishes future covariate leakage from prior exposure in training and summarizes conflicting results when the language component is removed. Section 2.2 cites a 12-paper pilot audit with no inference-cost reporting among eight agent papers. Heterogeneous protocols and model exposures preclude a common ranking. Sections 6–7 emphasize correlated errors, poor calibration under shift and ambiguity of credit for delayed outcomes.

For Tital, use a fixed numerical baseline with matched informative text, shuffled text and empty context. Check exact input reconstruction before scoring. Freeze predictions and supporting evidence at issue time. Score resolved outcomes with Brier or quantile loss, tracking per-horizon error, recovery after drift and incremental compute. Keep unresolved outcomes out of learning.

## 932 · [DSLOB, Cao et al. v1](https://arxiv.org/pdf/2211.11513v1)

Sections 2–3 and Appendix C.1 simulate 365 days in ABIDES, altering observed values and arrival rates at random shock times. Inputs contain 100 snapshots with 40 features. Table 1 reports DeepLOB RMSE of 0.66 under ordinary conditions and 2.25 under large shocks. AdaRNN moves from 1.02 to 0.99. Figure 2 separates before and after. Multiple generator parameters change together, and the assumed stable conditional distribution needs independent checking. Synthetic results leave real-world transfer open.

For Tital, vary the timing, magnitude and frequency of synthetic evidence changes independently. Hide shift labels from the learner, preserve them for evaluation, and report pre-shift error, peak degradation, recovery time and persistent false updates against a fixed policy.

## 949 · [Benchmarking Robustness of Deep Reinforcement Learning, Velay et al. v1](https://arxiv.org/pdf/2306.10950v1)

Sections III–V combine four algorithms, four input representations and four reward definitions with five seeds apiece. Table V reports validation-to-backtest retention of 0.76 ± 0.29 for its leading configuration and 0.49 ± 0.04 for the next, with negative time trends for both. Some policies keep making the same choices despite input changes. The manually chosen 20-item test set uses hindsight, and the table shows only 12 of the 64 combinations. This limits generalization.

For Tital, shuffle source identity while holding content fixed, then reverse supporting evidence while keeping identity constant. Check the retrieval policy responds to the latter. Publish all configurations, per-seed uncertainty and time-block performance, using absolute deterioration when the baseline approaches zero.

## 918 · [ADD, Tang et al. v1](https://arxiv.org/pdf/2012.06289v1)

Sections 2–4 separate shared from item-specific information via paired adversarial predictors, reconstruct mixed samples and distill teacher features with variable weights. Table 2 reports rank correlation 0.1480 overall, 0.1409 without distillation and 0.1460 without augmentation. Table 4 shows validation gains peaking at a million generated examples. Section 4.9 defines difficulty using baseline test outcomes, which can favor apparent improvement on the worst group. Equation 3 decreases the sample weight as error rises despite the preceding description. Section 4.1 split counts total 7,254,276 against 7,836,559 stated.

For Tital, vary surface form independently from evidence quality. Test nuisance predictability from saved features and use predeclared difficulty strata. Validate weight direction and tied extrema before trusting any replay rule. Preserve synthetic lineage and never promote recombinations as independent support.

## 944 · [Adaptive Conformal Anomaly Detection, Martinez Gil et al. v1](https://arxiv.org/html/2604.20122v1)

Sections 3–6 adapt weights on past forecast errors by minimizing the distance of estimated tail probabilities from uniformity, then take a median across 15 horizons. Across seven univariate datasets, Table 1 gives Chronos calibration error of 0.025 versus 0.038 with offline conformal calibration. Appendix C.2.2 selects thresholds with test labels. Proposition 3.1 includes a shift penalty. Appendix B's Equation 16 conflicts with the inequality in its prose, and the horizon median needs separate calibration. Figure 4 warns that sustained anomalies can become the new normal.

For Tital, retain a frozen reference alongside any adaptive alert threshold. Compare both at precommitted thresholds on gradual drift, temporary glitches and sustained failures. Measure false alarms, detection delay, missed sustained errors and minimum attainable probability with sparse feedback. Test ties, extremal ranks and inequality direction explicitly.

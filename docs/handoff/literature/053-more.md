# Evaluation protocols and scientific reasoning

Reviews cover the linked main texts and selected supporting material. Proposed transfers are development tests with synthetic data.

## 14 · [LLM4SR, Luo et al. v1](https://arxiv.org/html/2501.04306v1)

Figures 1–2 and Tables 1–5 organize discovery, experiment, writing and review. Section 2 distinguishes retrieval by semantic similarity, co-occurrence and citation path, then describes iteratively filling gaps in a proposal. Its eight discovery components include independent novelty, clarity and validity feedback. The reported DiscoveryBench inventory contains 264 manually extracted and 903 synthetic tasks. Section 2.5 observes that a pairwise preference can leave absolute quality unknown. Sections 3.5, 4.6 and 5.5 identify plan failures, misattribution and loss of consistency across long documents. Benchmarks differ by stage and the authors acknowledge possible omissions outside computer science venues. This survey provides design hypotheses without a common comparative trial.

For Tital, log which unresolved premise caused each search and distinguish inspiration from corroboration. Seed two synthetic literatures with overlapping terms, a useful bridge and incompatible contexts. Compare semantic retrieval alone with graph expansion at equal budget. Measure missing-premise recall and unsupported inference after stripping the bridge. Require a separate test of the predicted relationship.

## 905 · [Towards Unified Multimodal Financial Forecasting, Khanna et al. v1](https://arxiv.org/pdf/2508.13327v1)

Figure 1 and Sections III–V combine text and numeric features by concatenation or attention with a logistic head. Five forward splits are preferable here to random partitioning, but Equation 1 defines the outcome using the current opening value and previous close. Both appear available among predictors as described, creating a possible direct path to the label. In Table IV fine-tuned MiniLM improves F1 from .72 to .75. The attention DeBERTa row falls from .73 to .70 despite the prose claiming .75. Table V shows MCC rising from .32 to .33, which cannot resolve that F1 discrepancy. No unambiguous forward gain follows.

For Tital, tag the constituents of every synthetic target and forbid inputs unavailable at prediction time. Include an apparently chronological fixture that leaks its target via a derived feature. Require a conflict record when a metric in the discussion disagrees with its table, even when a second metric improves.

## 940 · [A multi-factor market-neutral investment strategy for New York Stock Exchange equities, Gkolemis et al. v1](https://arxiv.org/pdf/2412.12350v1)

Sections 2.1–2.6 split 2000–10, 2011–15 and 2016–24 into training, selection and test. Ranking uses a rolling Lasso with a 21-day label gap and 11 of 162 screened features. The selected variant's Sharpe falls from .89 to .81 across Tables 2–3. Its maximum drawdown increases in magnitude from 8.82% to 16.87%, with sustained losses in 2016–19 and later coefficient sign changes (Section 4, Figure 6). A sign filter based on prior beliefs, correlated predictors and selection among three variants complicate attribution. Figure 6 alone cannot identify why signs flipped.

For Tital, log screened-out alternatives with reasons. Compare a synthetic regime reversal to correlated duplicates under the same rolling fit. Track coefficient changes alongside held-out error and longest failing window. Trigger a new diagnostic before retiring prior knowledge on sign changes alone.

## 956 · [Benchmarking AI Scientist Capabilities, Bolton and Torr v1](https://arxiv.org/pdf/2608.03569v1)

Sections 3–5 separate three roles, setting objectives, mapping constraints and generating candidates from a fixed corpus. Six models' 881 proposals collectively recover 19 of 40 later engineering references, including partial matches (Figures 1 and 7, Table 5). Supplementary Results report similar cosine means among 55 matched and 464 unmatched shortlisted pairs (.628 and .621, p=.22). A single non-specialist adjudicator saw the judge's rationale. A second domain finds weaker new-item recovery with construction tools across six models (paired p=.031), despite gains on some format constraints. Section 6 acknowledges the retrospective evaluation and incomplete expert references. Best-over-many overlap also needs a random baseline over the same number of comparisons.

For Tital, freeze a synthetic corpus, then score proposals against concealed constraints and later observations. Separate shortlist recall, mechanistic match, formal validity and unique matches per 100 proposals. Inject synonyms with incompatible mechanisms and combinations with weak individual signals. Compare exploratory and constrained generation under identical budgets.

## 350 · [MEC3O, Hahn et al. v1](https://arxiv.org/pdf/2510.09049v1)

The catalogue title is blank. The identifier matches the PDF. Sections 4–5 and Figure 2 use a stratified expertise set disjoint from testing, assign seven complexity classes to specialists, exchange assessments and weight votes by role and confidence. Table 4 reuses several backbones across roles. Logit weighting in the expert pair raises Java macro-F1 from 54.12 to 61.16 and Python from 52.20 to 53.51 over majority (Table 2). The broad improvement claim needs qualification. Average accuracy in Table 1 is 59.29 versus CMD's 55.92, about 6% relative. Table 8 records 2,300,898 generated tokens versus 239,452 for chain of thought. Appendix F treats correlated metrics on the same predictions as separate sign-test wins.

For Tital, estimate reliability by evidence type on separate examples, cap contributions from repeated backbones and retain dissent. Compare against single-review and equal-vote baselines with synthetic minority-correct and confidently wrong experts. Resample by problem family and report cost per corrected finding.

## 873 · [FinArena, Xu et al. v1](https://arxiv.org/pdf/2503.02692v1)

Figures 1–2 and Section 5.1 describe three analysis roles (TimeGPT on histories, DeepSeek-v2 on text and statements) and a GPT-4o-mini aggregator with user input. A judgment step requests extra evidence when needed. Appendix A selects representative articles within days. Across five US companies FinArena.D averages .5833 accuracy versus .5745 for TimeGPT, yet F1 falls from .5723 to .5540. Across five A-share firms its .5072 accuracy trails LSTM's .5106 (Tables 2–3). Section 6 flags repeated queries and potentially biased clustering. Short selected histories, missingness and uncertain retrieval cutoffs limit the claimed benefits.

For Tital, separate preference-dependent prioritization from the factual evidence assessment. Compare automatic, always-on and disabled retrieval on synthetic multilingual feeds. Include duplicated reports and one rare contradictory observation. Measure contradiction retention, repeated calls and confidence calibration. Vary user priorities and verify that the evidence verdict remains invariant.

## 948 · [Convolutionally Low-Rank Models with Modified Quantile Regression, Zhu et al. v1](https://arxiv.org/pdf/2604.15791v1)

Equations 7–15 replace an exact median update by a heuristic mean. The median of three reals is continuous despite the paper's motivation. The lower endpoint mirrors the upper around a point estimate. Algorithm 1 expands both using residuals from the latest horizon. On M4 the modified update plus pooled center and boundary residuals yields scaled interval score 16.369 and absolute coverage discrepancy .18 percentage points at 95%, versus 16.563 and 3.56 points using the center alone (Table 5). On Traffic, DeepAR scores 9.992 against 12.200 (Table 3). A pooled historical result does not guarantee future per-horizon coverage. The cited technical appendix is absent from this PDF.

For Tital, compare mirrored intervals with independent endpoints under skew, sudden shifts and sparse calibration data. Report missed lower and upper outcomes, width and scaled score by horizon. Keep zero seasonal scale explicitly undefined.

## 934 · [Foundation models for electricity price forecasting and battery arbitrage, Lipiecki and Weron v1](https://arxiv.org/pdf/2609.00089v1)

Sections 3–6 compare nine zero-shot variants against rolling regression plus conformal calibration and an annually tuned distributional network. They align predictor availability, group hourly loss differences by day and explicitly double the mean pinball score when approximating CRPS (Equations 7–9). In Tables 3–5 TabPFN-3 reduces CRPS from 10.70 to 9.15, 10.96 to 9.61 and 9.30 to 8.15 across three regions in 2021–25. The downstream winner changes with decision constraints. Figure 4 distinguishes participation frequency from outcomes conditional on acting. Inputs vary by architecture. One device specification and possible pretraining overlap for mixed-data models limit generality.

For Tital, store scoring conventions and aggregation units alongside metric names. Reject raw comparisons of CRPS and unscaled mean pinball loss. Simulate two review policies with identical scores but unequal abstention rates. Report unconditional utility, coverage and error on acted cases separately.

## 931 · [EngressionTS, Tomar et al. v1](https://arxiv.org/pdf/2611.35695v1)

Sections 2–4 and Appendices A–B perturb historical inputs, keeping future and static covariates fixed. The energy loss rewards proximity to observations and spread among trajectories. Eleven architectures use two draws in training, 100 at inference, seven 24-hour test windows per dataset and ten inference seeds. Figure 2 ranks on CRPS and interval width. Table A.5 shows why ranking these alone can mislead. On Traffic, TSMixer with engression improves CRPS from .118 to .072 versus Gaussian likelihood and reduces mean width from .082 to .030, yet coverage drops from .963 to .771 against a .95 goal. Varying inference seeds omits training variability.

For Tital, store the trajectory sampler alongside the interval quantiles and distinguish fit seeds from sampling seeds. In synthetic correlated series, perturb history only and compare against a calibrated baseline. Flag a failed coverage threshold even when the score improves. Check multivariate dependence separately.

## 933 · [Bitcoin Price Prediction, Baquero v1](https://arxiv.org/pdf/2606.00071v1)

Sections 2–5 and Appendix A describe roughly 120 screenings, about 40 full texts obtained and 23 papers discussed. Table 1 distinguishes five tasks and their comparators. A finding at one frequency cannot validate the same method at another. The monthly multi-regime result relies on a single preprint. Table 3 labels several out-of-sample splits as top tier despite Section 2's narrower rolling evaluation criterion. Search was targeted, and the social sample illustrative. These counts cannot estimate failure prevalence in all published studies. Section 7 usefully recommends including zero adjustment in tuning.

For Tital, maintain separate counts of indexed, acquired, read and independently tested work. Store the actual split and baseline behind every quality label. On synthetic drift and regime reversals, include an unchanged prior and record all attempted corrections. Reject a daily-to-monthly extrapolation absent a matching test.

## 927 · [An Efficient Deep Learning Model to Predict Stock Price Movement Based on Limit Order Book, Yang et al. v1](https://arxiv.org/pdf/2505.22678v1)

Sections 3–4, Equation 19 and Appendix A apply the same encoder to paired streams, then predict from their difference. The rolling evaluation covers 14 series and 149 test sets at three horizons. On transformed inputs, Siamese LSTM with attention has mean reciprocal rank .615 at 10 ticks, ahead of Siamese LSTM's .506. At 50 ticks the order reverses (.485 vs .614, Table 1). The target is capped, the R² reference uses the realized test mean (Equation 9), and Table 3's paired win counts can sum below 149. Those details constrain claims about forecasting extremes, practical baselines and significance.

For Tital, apply a common scoring rubric to paired evidence for and against a claim. Reverse the input order and test whether the signed comparison reverses while abstention remains stable. Report ties, missing pairs and asymmetric source quality separately on synthetic cases.

## 955 · [The Age of AI Agents Demands A New Scientific Paradigm To Sustain Trustworthy Science, Mo v1](https://arxiv.org/pdf/2607.26064v1)

Table 1 and Sections 2–3 distinguish generating an idea from establishing why it should be believed. The four failures cited in Section 2.1 concern benchmark choice, leakage, metric misuse and retrospective selection. Sections 4.1–4.4 propose links between evidence, experiments and conclusions captured as work happens, with three review depths spanning automated checks, targeted and random sampling, and full scrutiny. This is a position paper. Its five-year extrapolation assumes continued growth and fixed review capacity. The proposed checks have no measured detection rates, and Section 4.5 acknowledges privacy, storage and access burdens.

For Tital, record external inputs, configuration, version, outcomes and contribution roles with the affected claim. Avoid sensitive logs. After changing one synthetic source and restarting, require exactly its dependent conclusions to reopen. Test staged review on planted selection errors and measure missed errors as well as reviewer load.

## 393 · [Adaptation of Agentic AI, Jiang et al. v3](https://arxiv.org/pdf/2512.16301v3)

Figure 3 and §§4–5 distinguish updating an agent against individual tool outcomes or final results from updating an independent tool or one supervised by a fixed agent. Table 4 separates cases, generalized lessons and reusable procedures. Section 5.2 describes rewarding the change in correctness relative to ordinary retrieval, which discounts easy questions. Table 6 reports s3 at 58.9% average accuracy with 2,400 examples. The roughly 170,000 examples for Search-R1 come from another setup. Section 6.4 acknowledges that model composition, training target and architecture all change, undermining a causal reading of §7.3's efficiency claim. Even a component swap can perturb the agent’s behavior (§7.5.2).

For Tital, preserve successful and failed continuations from the same state. Hold the reasoner and cost cap fixed while comparing no memory, fixed retrieval and learned case selection. Measure verified conclusions alongside recall, abstention, regressions on retained tasks and recovery after progressively degrading evidence. Repeat with a second fixed reasoner and unfamiliar hypotheses before claiming transfer.

## 372 · [ICLR 2021 Challenge for Computational Geometry & Topology, Miolane et al. v2](https://arxiv.org/pdf/2108.09810v2)

Sections 1–3 separate repeating one's computation from reproducing a finding independently. The challenge required notebooks to pass automation and reference public inputs, welcomed negative results and reproductions, and asked for limits and benchmarks. Section 5 reports both genuine defects such as an empty output for a single persistence pair and misunderstandings caused by documentation. In §7 the 16 teams could each cast one ranked ballot alongside eight external reviewers. The Condorcet result measures perceived contribution. Secret ballots and publication of ranks alone constrain auditability and say little about scientific replication.

For Tital, record execution, external replication and reviewer preference independently. Test with a synthetic notebook that runs and returns a plausible empty result on a singleton. Preserve that failure, attach the triggering input and withhold scientific approval even when all reviewers like the presentation.

## 037 · [PiFlow, Pu et al. v1](https://arxiv.org/pdf/2505.15047v1)

Figure 2 connects a planner, hypothesis proposer and experiment agent through a history of principles and measured scores. In §§4–5 three seeds and surrogate evaluators support a trajectory comparison. Table 1's nanohelix area score is 63.51 ± 11.18 versus 43.99 ± 2.79 for MPO. Table 3 shows the model with best peak had a much lower area score. Figure 4's fitted decay and simulated maxima cannot establish a physical discovery or the theorem for the implemented heuristic (§6, Appendix C.1). I find a gap in Appendix B's assumed second-moment bound. A deterministic suboptimal choice can have zero information about the unknown function while still incurring positive regret.

For Tital, label simulator evidence, observed results and theoretical claims separately. Test a synthetic constant-choice policy against two possible response curves with a shared inferior action. Require the record to reject a convergence claim based solely on declining information or a high fitted R².

## 050 · [MC-NEST, Rabby et al. v1](https://arxiv.org/pdf/2503.19309v1)

This is a reporting audit. Section 2 compares tree-based self-refinement with prompting. Adding the same uniform probability to every sibling leaves greedy ordering unchanged, so I would question attribution to equilibrium reasoning. Section 3.3 says three blind experts reviewed 100 hypotheses. Tables 2–3 give social-science GPT-4o averages of 2.46 for chain-of-thought and up to 2.81 for greedy refinement, while Table 8's human comparison favors the former 2.62 to 2.12. The 1–3 scale in the abstract differs from the 0–3 rubric in Appendix A.2. Table 3 also contradicts the general claim about longer runs, with a 7B greedy average dropping from 2.75 to 2.66.

For Tital, test ingestion with synthetic conflicting tables and prose. Preserve scale, assessor, comparison population and budget with each result. Require a conflict flag and bar automatic promotion when human and automatic judgments reverse.

## 962 · [HeurekaBench, Panigrahi et al. v2](https://arxiv.org/pdf/2601.01678v2)

Figure 1 and §3 ground questions in reproduced findings. Of ten candidates per study across 22 papers, 41 insights from 13 papers remained, supporting 50 open and 50 multiple-choice questions. The resulting distribution favors available code and recoverable findings. Appendix A.4 filters questions easy for two models. Appendix B grades individual assertions and contradictions. Table 3's three-run averages for a final critic rose from 2.08 to 2.40 with GPT-OSS but fell from 1.85 to 1.73 with Qwen. The larger 2.04 to 2.49 improvement is one run. Human alignment covers 25 responses from one model (§4.3.1). Final text alone leaves the analysis unverified (§5).

For Tital, use synthetic measurements with identical questions but reversed trends, missing values and contradictory reports. Check every quantity against the execution record. Report unavailable references separately from refuted claims, and record critic-induced regressions alongside repairs.

## 973 · [HypER, Vasu et al. v2](https://arxiv.org/pdf/2506.12937v2)

Sections 2–4 train small models to distinguish inspiration from dependence, validate entire citation paths and locate broken links. Some negatives retain coherent later segments. Section 5 finds near-identical mean semantic similarity on valid and invalid chains (0.988 and 0.987). Tables 2 and 5 show how a whole-chain contextual F1 of 0.86 for tuned Phi-3 coexists with 0.30 for invalid-node identification and 0.22 for classifying inspiration. The teacher's labels have moderate human agreement (Appendix D). Section 8 acknowledges reliance on abstracts and only 15 examples for judge correlations. Table 7 gives feasibility rank correlation −0.082. These results caution against accepting fluent explanations as verified provenance.

For Tital, build date-matched synthetic citations whose middle link changes the population while the ending remains internally coherent. Check source-level grouping before splitting, score exact break localization separately, and block downstream support only along affected paths.

## 366 · [OpenAI4S, Zhang et al. v1](https://arxiv.org/pdf/2609.15096v1)

This review assesses reproducibility and reporting. Sections 3.3, 4.2 and Supplement S4 distinguish a retained result, successful restoration and a claim supported by the restored evidence. The repository score combines accuracy, procedure coverage and reproducibility at 40/35/25 percent. Figure 7 includes a numerical run penalized for missing deliverables. Table 3 gives 7.83 versus 6.36 for the highest baseline. Figure 5 labels show 8.20 and 36 scenarios, conflicting with Table 3 and the 31 paired scenarios in the caption and §4.4. Section 5 acknowledges unmatched models, resources and evaluation incentives. These figures cannot isolate the value of persistent state.

For Tital, interrupt a synthetic computation after producing a report but before checkpoint confirmation. Verify that the file remains inspectable, restoration remains incomplete, and neither fact certifies the conclusion. Flag inconsistent denominators across tables and plots.

## 020 · [The Use of AI-Robotic Systems for Scientific Discovery, Gower et al. v1](https://arxiv.org/html/2406.17835v1)

Sections 2–3 separate deduction from generalizing observations and proposing explanations. They distinguish learning a predictive model from selecting observations. The latter can follow a fixed rule even when the former changes. The authors argue that the six criteria for theory choice include judgments ill suited to one cheap, immediate reward. This is a conceptual position. Section 5's thousandfold efficiency figure is an aim, §5.1 reports F1 of 0.266 on one task, and §6 places full integration in future work. The chapter therefore provides no measured end-to-end acceleration of that size.

For Tital, classify a statement as goal, measured outcome or conjectured explanation before storing it. Test whether a synthetic roadmap promising a hundredfold gain and a later modest measured result remain distinct even after compression and retrieval.

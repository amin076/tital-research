# Forecasting and evidence evaluation

Reviews cover the linked main texts and selected supporting material. Proposed transfers are development tests with synthetic data.

## 884 · [HC-RAG, Chen et al. v1](https://arxiv.org/pdf/2608.12335v1)

Sections 3–6 rank documents, sections and units hierarchically, cache table alignment and weight text versus tables by predicted intent. Table 5 reports F1 of 60.2 versus 49.1 without hierarchical indexing. Table 4 gives strong table localization (89.64% hit@5) alongside just 22.49% evidence recall@5. Appendix A shows F1 falling from 61.3 with two documents to 48.7 with three or more. Comparison entities may cross splits, and regular section headers simplify parsing.

For Tital, keep stable paths to paragraph or cell with headers, units, date and document revision. Compare a bounded hierarchy, flat search and their union at equal evidence budget. Score all required operands and disconfirming passages separately on unseen layouts, missing headers and misleading section names.

## 930 · [Look-Ahead Bias and Point-in-Time Modeling, Wu and Yang v1](https://arxiv.org/pdf/2612.13003v1)

Sections 3–6 distinguish prior exposure, use in a prediction and impact on performance. The survey reports one intervention reducing identification from 85.7% to 24.1% with accuracy moving only from 64.4% to 63.7%. Other studies find masking can destroy useful information. Date prompts, filtered retrieval and adapter tuning alone cannot establish the base model's historical knowledge boundary. This is qualitative synthesis across differing tasks and checkpoints.

For Tital, stamp first availability, revision, training cutoff, feature fitting and decision time separately. Create original and revised observations with the same event time. Verify retrospective replay only sees the original, including after restart and reindexing. Report unknown model exposure separately from leaked retrieval and paired output changes.

## 943 · [CSMD and LightQuant, Liu et al. v1](https://arxiv.org/pdf/2511.01318v1)

Sections 3–5 align one Chinese news source with numerical series. Five experts and automatic methods evaluate language quality separately from downstream models. Table 3 on CSMD 300 gives StockNet 55.47% accuracy and 0.0916 Matthews correlation versus DTML's 54.13% and 0.1478, reversing the ranking. The comparison corpus covers different dates and sources. Table 2 reports categorical readability judgments without agreement estimates. These comparisons cannot isolate the contribution of extraction quality.

For Tital, preserve raw passages alongside extracted claims, with transformation version and exact source offsets. On identical examples, compare original text, compressed claims and both. Measure omitted qualifications, invented details, agreement between evaluators and downstream decision errors separately.

## 910 · [TEMPER, Vercellino v1](https://arxiv.org/pdf/2609.23701v1)

Sections 3–8 and Appendices A–C evaluate a masked neural forest at eight origins on three fixed-seed synthetic series. Table 1 gives persistence better mean normalized CRPS (2.763% versus 2.824%) despite TEMPER's smaller median absolute error. In Tables 2–3 relaxing the mask improves mean CRPS by 0.472 points yet wins only 39.6% of the 48 matched cells. Table 4's 91.7% coverage with doubled intervals rests on 24 cells. Origins are 35 days apart, so the last calibration origin's 60-day outcome would arrive after the first evaluation origin.

For Tital, pair variants by case, origin and horizon. Prevent delayed outcomes from entering calibration early. Report win fraction, mean change, coverage, interval width, interval score and runtime alongside simple persistence.

## 917 · [OpenMarket, Young v1](https://arxiv.org/pdf/2607.26245v1)

Sections 5–10 distinguish source and collector timestamps and deduplicate overlapping checkpoints, removing roughly 21% of the raw union. A 16 ms median offset is smaller than the unresolved ±99 ms clock ambiguity. Table 2 records a full-timeline AUC advantage of 0.0014 for the fitted model. On the same walk-forward evaluation rows as its prior, it loses 0.8377 to 0.8405. Section 13 notes feature coverage of only 2,251 of 4,450 source groups.

For Tital, keep source and receipt times, tie ordering, coverage exclusions and versioned manifests. Test replay after merging overlapping checkpoints in both orders. Require equal evidence counts and decisions, retaining unresolved event order when timestamp uncertainty overlaps. Archive exploratory scores apart from clean comparisons.

## 912 · [Zhang and Zhang on LLM forecasting v1](https://arxiv.org/pdf/2605.05211v1)

Sections II–IV review extraction, graph relations, number tokenization and specialist workflows. Section III identifies three leakage paths through later reports on one event, explicit labels inside prose and delayed references to related entities. Examples include datasets spanning about one or two years and digit spacing that helps one tokenizer while hurting another. The review supplies methodological warnings, with no shared experiment isolating an advantage of a specific agent arrangement.

For Tital, cluster paraphrases, corrections and indirect mentions by originating event before splitting. Freeze formatting choices on development data. Test invariant numbers in alternative scripts and separators, distinguish neutral from irrelevant evidence and leave whole event families out for transfer tests.

## 920 · [ElliottAgents, Chudziak and Wawer v1](https://arxiv.org/pdf/2507.03435v1)

Sections 3–5 assign six roles for data preparation, pattern detection, historical testing, interpretation, synthesis and reporting. The backtester can reuse stored runs. Section 4.2 mentions 1,000 observations but Table 1 gives only 8–28 detected patterns per cell. In one nine-pattern cell both variants score 77.78%. Illustration three concerns Nvidia while the third table row names Intel. Unreported fold boundaries, sparse events and the absence of a dialogue ablation limit causal attribution to collaboration.

For Tital, save every candidate, test horizon, detection opportunity and outcome, including abstentions. Compare deterministic execution with and without recalled tests and with and without dialogue. Treat overlapping windows as dependent. Audit that example entities and evaluation entities match.

## 901 · [Integrating Traditional Technical Analysis with AI, Wawer and Chudziak v1](https://arxiv.org/pdf/2506.16813v1)

Sections 4–6 describe seven agents including a coordinator, GPT-4o-mini, a graph-backed historical test lookup and on-demand computation on a miss. Table 1 expands to six entities. All six daily/hourly rows in #920 reappear verbatim numerically. The complete-pattern criterion is also worded differently. Treat the shared findings as one evidence family. The experiment does not isolate benefits of graph reuse from those of historical fitting or orchestration.

For Tital, detect reused result rows across reports even if titles or author order change. Cache tests under input, criterion, data cutoff, tool and code revisions. Confirm repeated requests reuse once while a changed criterion invalidates the result. Preserve both reports and count shared trials once.

## 916 · [Hybrid LSTM-GNN, Sonani et al. v1](https://arxiv.org/pdf/2502.15813v1)

Sections 3–5 join sequential embeddings with graph messages built from absolute correlation above 0.7 or association rules using a lift threshold of 1.7. The expanding window evaluates 50 days. Section 4.5 and Figure 5 report MSE of 0.00144 versus 0.00161 for the standalone recurrent network. Section 4.4 describes validation-based early stopping while Section 5.2 says there is no separate validation set. Per-window isolation of graph construction and scaling is unclear.

For Tital, date each inferred link, retain its sign and distinguish associations from evidence of causation. Fit links and scalers within each training prefix, then compare genuine, shuffled and absent links under relation reversals. Recheck historical predictions after appending future rows.

## 867 · [InvestorBench, Li et al. v1](https://arxiv.org/pdf/2412.18174v1)

Sections 2–4 evaluate 13 backbones through one memory-enabled agent across three tasks. Appendix A combines similarity, importance and exponential recency with scales of 14, 90 and 365 days. Repeated successful use may promote an item. Five runs collapse to a selected trajectory. In Table 2 the passive baseline's reported mean of 34.099 equals the last three entries' mean. Recalculation across all seven gives 28.767. Appendix C also illustrates tangential memories. Backbone comparisons cannot establish the effect of memory.

For Tital, test per-layer quotas against uniform retrieval. Prevent repeated access from increasing evidence weight. Keep durable negative evidence available after ranking decay, record every seed and recompute aggregates from stored denominators.

## 868 · [Toward Expert Investment Teams, Miyazaki et al. v1](https://arxiv.org/pdf/2602.23330v1)

Sections 3–7 compare seven agents across 27 months. Two roles get detailed tasks with precalculated features or raw inputs. Table 1 reports gains in four of five configurations, yet Table 2 shows that omitting four different roles individually improves the detailed configuration at every size. Fifty trials repeat the same period. Vocabulary overlap (Appendix D) and embedding similarity cannot establish correct information use. Changes to preprocessing confound prompt effects. Appendix B's prompt bodies were unavailable in the text rendering.

For Tital, vary deterministic preprocessing and role instructions independently. Remove one role at a time at matched cost and verify transmission of source identifiers, uncertainty and contradictory values. Test whether a downstream decision changes when the underlying evidence alone changes.

## 878 · [FinBoardBench, Hu et al. v1](https://arxiv.org/pdf/2605.27896v1)

Sections 2–4 distinguish external events and chosen actions in a bounded, stateful evaluation. Across 108 matches and 15,602 active turns, agents show recurring resource shortfalls despite locally plausible decisions. Table 2 compares reasoning modes with just four matches per cell. Appendix E records forced fallbacks after limited retries separately from autonomous decisions. Adapted rules, stochastic events and model-based judgments limit broader conclusions.

For Tital, differentiate autonomous completion, verified recovery, forced fallback, external interruption and operator intervention. Inject malformed outputs and timeouts mid-workflow. Preserve the attempt count across restarts, verify effects before retrying, and score final scientific success separately from reaching a terminal state.

## 895 · [FCLAgent, Hashimoto et al. v1](https://arxiv.org/pdf/2510.12189v1)

Sections 3–6 and the prompt appendix separate model-generated direction from numerical rules. In 1,000-agent simulations only 0–5 agents use a language model. These agents also receive larger orders and different initial ranges. Table 3 passes broad sign checks while the simulated correlation of 0.07–0.08 is well below the observed 0.46. Table 4 varies a prior reference point across 100 trials per setting, with different model reactions. Aggregate similarity cannot identify a psychological mechanism.

For Tital, constrain model proposals to explicit scientific choices and recompute numerical consequences deterministically. Replay identical current evidence after different histories and separate legitimate dependence on prior observations from anchoring to a superseded conclusion.

## 869 · [3S-Trader v1](https://arxiv.org/pdf/2510.17393v1)

Sections 3–4 and equations 6–9 use six GPT-4o roles. Three input summaries feed six scores, then selection. The revision step uses a ten-week history plus realized outcomes for all candidates, including rejected ones. This changes instructions without updating model weights. In the May 2022–May 2024 backtest, Table 1 ranks the pipeline first on cumulative return in only one of four pools. In healthcare the simpler reflective baseline has the higher Sharpe ratio (0.18 vs 0.17). Baselines differ in input access and decision constraints, so the table alone cannot identify the effect of memory. Section 6 leaves live validation open. Prompt illustrations were available as captions.

For Tital, test a fixed scoring rubric against one revised from delayed feedback. In a synthetic setting with known outcomes, compare learning from all proposals versus selected proposals only, and withhold any result unavailable at revision time.

## 851 · [Integrating LLMs in Financial Investments and Market Analysis v1](https://arxiv.org/pdf/2507.01990v1)

Sections 2–3 and Tables 1–4 distinguish retrieval, in-context examples, trainable adapters, hybrid numerical methods and agent coordination. The survey describes one comparison on 30 companies where the preferred agent configuration depends on the task. Its account of StockTime is instructive. Only the embedding and projection layers were trained. Section 4 calls GPT-InvestAR fine-tuned, yet §3.1 describes GPT features feeding a regression fitted on 2002–2017. The distinction needs primary evidence. Heterogeneous metrics and missing systematic inclusion criteria make this a map of design choices.

For Tital, record which parameters changed, which policy revision was saved, and which evidence entered the prompt. Run an ablation with fixed weights and identical inputs except for the restored memory. Repeat with irrelevant memories to measure spurious carryover.

## 882 · [VAIA Finance Readiness Benchmark v1](https://arxiv.org/pdf/2612.15526v1)

Sections III–V describe 1,194 cases, seven categories, ten models and separate deterministic and semantic scoring. Table VI reports 96.3 for enterprise knowledge and 42.0 for content generation. The ten Table VII generation scores average 44.08 by direct recalculation. More importantly, §VII reports that one blinded expert agreed with the model judge on 18/40 verdicts with a mean absolute gap of 37.7 points and correlation 0.28. The judge also appears among the candidates. The paper reserves autonomous execution for future work. The continuous-learning category measures responses to prompts.

For Tital, calculate aggregates from keyed case records, disclose weights, and retain disagreements. Feed an evaluator a polished but unsupported conclusion and a terse correct one. Require source matching and arithmetic checks independently before using any quality rating to revise memory.

## 902 · [Probabilistic forecasting via post-processing prediction errors v1](https://arxiv.org/pdf/2608.10620v1)

Sections 2–4 evaluate 99 quantiles over 12 monthly horizons on 14,407 long M4 series, preserving a future test window with both calibration schemes. Table 2 shows higher skill for calibration on fitted residuals in 11/12 pairs. Quantile regression on ETS reverses the result (0.52% vs 2.30% improvement). Rank comparisons (§4.2 and Appendix A captions) separate consistency from magnitude. Section 5 notes that rolling calibration has 72 fewer pairs and both variants inherit horizon scaling. Table 3's large time penalty applies when past forecasts must be reconstructed. Equation 2 as displayed reverses tail behavior for absolute errors. Verify monotonicity before reuse.

For Tital, archive forecasts with their origins and separately timestamp outcomes. Equalize calibration counts and compare held-out distribution scores, coverage and rank by horizon. Reject crossed quantiles and future-dated calibration points.

## 908 · [Integrating Stock Features and Global Information via LLMs v1](https://arxiv.org/pdf/2310.05627v1)

Section 2 compares local prediction, pooled numerical context, text projection and text-guided feature selection. Figure 1 adds PPO with a reference model and periodic corpus updates. In §3, Llama 7B had further training on 15 GB of Chinese text. Table 1 gives rank correlations of 0.132 local, 0.142 numerical, 0.144 text and 0.152 combined. This single 2022 test period may overlap original pretraining. The design also changes optimization with feature selection and §3.1 gives 342 features but a 324-input network.

For Tital, test whether contextual evidence helps by masking candidate features with correctly dated, shuffled and duplicate documents. Keep the scorer fixed and log ranking gains by topic alongside provenance failures.

## 979 · [Traxia, Dogah v1](https://arxiv.org/pdf/2606.08256v1)

Table 1 places schema and scoring at prototype stage. Review and contradiction detection are in development. Autonomous research is proposed and §9 requires explicit human approval for each proposal. Section 2 mentions Elicit as related work only. Sections 3, 6–7 and 11 connect attributed claims, failed replications, contested findings and versioning. No empirical validation is reported. A direct check refutes the §3 ranking stability claim. Component triples (0.9, 0.1, 1) and (0.1, 0.9, 1) score 0.645 and 0.605 at default weights, then 0.565 and 0.685 at allowed weights (0.3, 0.45, 0.25). Equation 4 can also yield negative staleness after one successful replication.

For Tital, persist observable evidence, computations and challenges, keeping replication status separate. Test that revoking one upstream result queues dependent claims once across restart and preserves all prior verdicts. Reject promotion based solely on an uncalibrated composite.

## 942 · [DNN-ForwardTesting, Letteri et al. v1](https://arxiv.org/pdf/2210.11532v1)

Sections 3–5 cluster volatility measures for ten assets, select two and use neural forecasts to select rules over a 30-day period. Tables 5–7 report close-price RMSE of 1.32/1.55 for neural models and 5.05/7.50 for ARIMA. The paper does not clearly establish equivalent information access for five-lag inputs throughout the horizon. Table 8 has only three trades per asset. Table 9 repeats the same figures under both labels. The correlation of 0.28 and time-warping distance in §3.3 cannot establish absence of causal influence.

For Tital, mark every simulated outcome explicitly. Rank hypotheses on simulated data and require evaluation on a separate unseen synthetic process. Test failure when a forecast silently incorporates a future observation or the same result is copied to a second entity.

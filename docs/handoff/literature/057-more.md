# Scientific reporting and generalization checks

Reviews cover the linked main texts and selected supporting material. Proposed transfers are synthetic development checks. Study assessments concern the strength and limits of published evidence.

## 15 · [Autonomous Agents for Scientific Discovery, Zhou et al. v2](https://arxiv.org/pdf/2510.09901v2)

Figures 1 and 7 divide research into three phases and describe five autonomy levels across hypothesis discovery, design, use and creation of tools, and analysis. Level 4 still depends on human participation in tool creation and final analysis. Table 2's entropy labels are qualitative. The survey gives no measured entropy distribution or calibrated threshold for autonomy. Figure 10 differentiates self-correction, external evaluation and human feedback. Section 7 acknowledges that sparse, delayed evidence and ambiguous scientific rewards limit extrapolation from short tasks.

For Tital, report an autonomy profile with the responsible party and verification source at each phase. In a synthetic experiment, vary whether the hypothesis, test, tool and interpretation were supplied. A fully automated run of a human-specified test should retain that attribution on replay. Track unexplained observations independently of the final answer.

## 334 · [BLUEmed, You et al. v2](https://arxiv.org/pdf/2604.10389v2)

Figure 1 and §III assign two reviewers separate source collections after weighted rank fusion. Agreement on the verdict and the disputed terms can skip one round. The final judge sees arguments and cross-source evidence, with a separate rule cascade. In Table II, few-shot GPT-4o accuracy rises from debate alone at 55.89% to 69.13%, while recall falls from 80.20% to 63.87%. Table III shows a different pattern for Gemini, whose accuracy falls from 69.18% to 53.94% with examples. A single 597-item split with injected errors, two runs and bundled changes limit attribution to any one component (§§II, IV, VII).

For Tital, compare identical and source-separated evidence pools with a fixed reviewer and budget. Include copied sources, unrelated passages sharing the first 200 characters, and conflicting corrections with the same verdict. Track false negatives and abstentions separately. A shared prefix alone should never erase distinct evidence.

## 39 · [BioVerge, Yang et al. v1](https://arxiv.org/pdf/2511.08866v1)

Figures 2 and 4 compare shared and separate memories for proposal and critique using historical evidence and 177 relations from 135 papers in 2024. The journal-ranked sample covers a single subject. Tables 4–6 show shared memory at threshold 50 reaching 100% historical relation novelty and 38.42% later alignment, above generation alone at 33.89% yet below ordinary article retrieval at 43.37%. Separate memory at this threshold yields 25.98% alignment despite more calls. Section 4.3.1 reports 4.18–7.87 outer iterations despite a stated cap of three (§4.1). The denominator needs clarification.

For Tital, distinguish absence from a dated index, later publication and actual empirical support. With synthetic data, compare shared and isolated critics at equal cost against plain retrieval, include unpublished counterexamples, and reject any run report with an impossible iteration count.

## 44 · [Large Language Models as Biomedical Hypothesis Generators, Qi et al. v2](https://arxiv.org/pdf/2407.08940v2)

Section 2 and Figure 2 use 2,500 training pairs, 200 earlier evaluation pairs and 200 from August 2023. Publication time reduces one leakage route. Unknown instruction corpora in Table 4 limit certainty about exposure. Section 3.4's three expert reviewers saw selected systems, so the reported judge correlations need broader replication. In Appendix D Table 6, the mean model rating is 1.92 for the baseline, 1.56 and 1.49 with tools alone, 2.09 with multiple roles and 2.07 with both. The last setting improves rated novelty (1.35 to 1.52), while the mean slightly declines. Matching published wording or eliciting diverse paraphrases cannot establish empirical validity.

For Tital, compare role and retrieval effects in a matched four-cell synthetic test. Keep semantic novelty, actual testability and later evidence distinct. Log each source’s first availability and mark unknown model exposure explicitly.

## 17 · [HypoEvolve, Liu et al. v1](https://arxiv.org/pdf/2609.15938v1)

The paper distinguishes internal comparative rankings from retrospective external scores. Sections 4.1–4.2 commit one output per run before external scoring, average within task, and exclude four development and three interim-inspected categories from the held-out comparison. Figure 4 shows internal fitness rising in all 94 runs, yet one external residual peaks early (Table 1). The lead over Tree of Thoughts on the second external endpoint is unresolved (paired p = 0.126, Appendix C.1 Table 3). Table 2 reports 206 model calls versus 31 for that baseline, excludes retrieval and uses estimates for several competitors. Evidence on a proxy and within-domain holdout remains insufficient for prospective claims.

For Tital, freeze the chosen answer and inspected-case ledger before scoring. Verify on synthetic cases that inspected examples cannot reenter a blind split and an oracle-selected best answer cannot silently replace the committed one.

## 381 · [MRFoundry, Wang et al. v1](https://arxiv.org/pdf/2611.13289v1)

Sections 2.2–2.3 and Figure 2 separate working preferences, runs including failures, evidence-backed local lessons and reviewed shared instructions. A local observation keeps its supporting inputs and conditions for reevaluation. Figure 5's paired comparison measures the whole package including helpers. Core completion changed from 162/240 to 188/240, with 39 gains and 13 losses. Hard changed from 49/134 to 60/134, with a task/model bootstrap interval spanning −3.9 to +19.7 percentage points (Supplement B). Hard records are private and §4.3 explicitly leaves the benefit of reusing lessons unmeasured.

For Tital, change units and denominator between synthetic sessions. Compare no record, replay of an old number and retrieval of its scoped method. Require revalidation before reuse. Test that a local formatting preference cannot become shared scientific guidance. Score regressions and gains within matched pairs.

## 8 · [Scientific Hypothesis Generation and Validation, Kulkarni et al. v1](https://arxiv.org/pdf/2505.04651v1)

Figures 3–5 distinguish proposal, evaluation and future auditing. Table 5 spans nine ways to propose hypotheses. §§5.1–5.10 range from replication to hybrid validation, with §5.8 computing confidence as a mean of agent scores. That statistic can remain high under a shared error. §2.1 separates an additive ranking rule (5) and hard conditions (6). These are proposals, with no comparative trial establishing calibration. Several attributions merit primary verification, including the citation to the SciBERT paper for randomized trials in §5.1.

For Tital, test Eq. 1 against one exact prior hypothesis and 99 orthogonal distractors. My counterexample scores 0.99 novelty despite the duplicate. Check nearest matches and logical equivalence against a dated corpus before ranking, keeping replications eligible as replications. Test that unanimity across agents quoting the same passage cannot turn this duplicate into a new discovery.

## 306 · [Catfish Agent and premature agreement, Wang et al. v1](https://arxiv.org/html/2505.21503v1)

§§3–5 and Figure 2 describe a zero-shot critic whose independence varies with the moderator’s difficulty rating. In Table 5 the MedQA accuracy rises from 36% without the critic to 50% with the full design. Silence falls from 21/34 to 6/35 among intermediate cases. Membership changes across ablations, token budgets are unconstrained and Figure 9 documents an ignored challenge. These scores concern benchmark answers and cannot establish real-world efficacy or identify the causal contribution of tone.

For Tital, freeze cases and difficulty before comparing a critic with a second independent retrieval pass at equal cost. Record dissent, supporting passages and the final disposition. Seed one missed objection and one persuasive false objection. Count both unrepaired errors and corrections that damage a previously sound result.

## 40 · [WITHDRAWN · Measuring the Creativity of Frontier LLMs in Automated Research, Zhao et al. v1](https://arxiv.org/pdf/2609.14057v1)

**Historical review only. Exclude from evidentiary support.** The [v3 withdrawal notice](https://arxiv.org/abs/2609.14057v3) dated 7 October 2026 requests substantial revision. The original five-author v1 PDF evaluates six models, each using 100 dependent proposals on one task. §§3–4 distinguish new values from new combinations of variables. Figure 1 tracks best validation performance. Table 2 reports a model-level correlation of 0.788 with p = 0.063. The relevant unit here is six trajectories. Historical novelty is inferred from explicit attribution, unavailable for two models and inadequate to identify prior work.

For Tital, test withdrawal propagation through version aliases. Retain the earlier review and past decisions, remove this work from active support, flag dependent conclusions for re-evaluation and ensure restarting the index cannot restore that support.

## 10 · [SGI-Bench, Shanghai Artificial Intelligence Laboratory v1](https://arxiv.org/html/2512.16969v1)

The HTML prose and tables are the basis here. §2.2 omits some metric displays, so only definitions explicit in the results text are used. §§2–4 divide inquiry into literature synthesis, design, action and interpretation. Filtering removes questions solved by a majority of six models, so estimated difficulty is conditional. Tables 5–7 give Gemini-3-Pro 18.48% exact match in deep research and 98.85% smooth code execution against 36.64% passing all five checks. Figure 18 illustrates numerical integration error. Appendix Tables 10–11 warn of unequal category counts. §5.1 reports novelty increasing from 49.36 to 62.06 with a retrieval-based reward. §6.4 limits the scope to component tests with little coverage of induction.

For Tital, persist per-stage denominators, numeric reference answers and the final joint verdict. Inject correct retrieval with one unit conversion error. Require final failure while conserving partial credit. Test Eqs. 3–5 with four retrieved papers including one exact match and three unrelated results. The reward can still fire, so it cannot establish novelty.

## 811 · [AI-driven clinical decision support systems, Alkan et al. v2](https://arxiv.org/pdf/2501.09628v2)

This teaching chapter separates discrimination, calibration and decision utility (§§1.3–1.6, Figures 4–6). Its cited example reports AUC 0.74 in ten-fold evaluation and 0.73 externally. Equation 3 compares true positives against false positives weighted by threshold odds. §§2–4 discuss informative observation, inequitable proxies, the fidelity of explanations and privacy trade-offs. Similar AUC can conceal shifted absolute probabilities. The chapter’s broad performance-loss ranges lack a shared comparison protocol.

For Tital, keep ranked retrieval scores distinct from probabilities of claim support. In synthetic corpora with identical ranking but different support rates, report calibration curves by source type and net benefit against reviewing all or none at preset thresholds. Preserve missing observations as unknown and check how results change under selective missingness.

## 837 · [Computational pathology and translational readiness, Da et al. v2](https://arxiv.org/pdf/2603.05884v2)

This expert perspective contrasts narrow models with general representations, then describes a supervisor whose searchers return coordinates (§2.4.3, Figure 1). Figures 2–3 and Appendix B.4–B.6 explain why site artifacts, rare subgroups and temporal drift confound transfer. PANDA agreement of 0.86–0.87 with experts across two regions is secondary evidence for agreement in that task. The authors distinguish retrospective, external, prospective and randomized evidence. A trace of visited coordinates alone cannot show that the search considered alternatives.

For Tital, store exact locations for supporting and opposing passages. Randomize publisher templates independently of the truth and reverse the template association on a held-out synthetic source family. Require stable verdicts, inspect rare failures and track whether a targeted search finds the counterexample before stopping.

## 850 · [SAGE-Health, Chen et al. v1](https://arxiv.org/pdf/2510.24551v1)

§§4–5 and Figures 3–4 separate raw records, derived indexes, model adaptation, task coordination and application feedback. The authors illustrate retrieval with three neighbors in Figures 6–7 and re-indexing a corrected case in Figure 8. In Figure 7’s first example the retrieved report still reverses the relative sizes across sides compared with the supplied reference. The examples show how context changes outputs. They provide no population estimate, nor an independent test of generalization from a correction.

For Tital, use a correction to invalidate derived claims and enqueue similar cases for review. Require separate provenance before changing a neighbor. Test two highly similar synthetic reports with reversed group magnitudes. After a correction and restart, verify the exact case, unaffected neighbor, updated index and replayable old decision.

## 818 · [Deep learning for semen analysis, Guan et al. v1](https://arxiv.org/pdf/2607.05311v1)

§2 defines a semi-structured narrative review. Figure 2 describes 120 references, whereas the bibliography ends at [132], leaving the included subset unclear. §5 reports three-expert Fleiss κ of 0.36 for SCIAN. In Table 5 another dataset comprises 3,000 crops from just 17 subjects. Accuracy against a noisy consensus cannot resolve the underlying outcome. Table 8 distinguishes direct evidence, possible transfer and future proposals, and places retrieval in the last category. §12 discusses several independent forms of distribution shift.

For Tital, require annotation provenance, independent-unit counts and the measured endpoint. Split synthetic data by parent source before creating passages, vary label disagreement and verify that multiplying extracts cannot increase the independent evidence count. Check that a proposed transfer remains a proposal after retrieval and synthesis.

## 925 · [Hybrid GARCH-LSTMs for covariance forecasting, Boulet v1](https://arxiv.org/html/2109.01044v1)

§§3–6 and Appendix A combine shared recurrent predictions with a separate correlation estimator (Eqs. 16–17) and vary identity indicators and statistical features. Of 700 series, 400 with full coverage remain. Table 1 reports a standard deviation of 12.04 versus 13.74 for the comparator over 132 test months. Complete-history selection, unequal retraining schedules and a one-step proxy for a monthly target limit inference. My check of the first row under Eq. 49 gives 8.13 / 19.16 ≈ 0.424, inconsistent with the printed 0.48.

For Tital, compare derived metrics with their displayed inputs allowing for stated rounding. Preserve both versions when inconsistent. In a synthetic time split, let a useful series disappear late and verify that earlier eligibility does not depend on its disappearance.

## 907 · [Probabilistic electricity price forecasting, O’Connor et al. v1](https://arxiv.org/pdf/2511.05523v1)

Figure 6 separates exchangeability-based interval calibration from ensemble and sequential time-series variants. Tables 1–3 inventory method use by setting. The authors count conformal prediction in 16 of 21 studies in Table 3, which extends beyond the focal application. Sections 4.2–5 acknowledge much thinner intraday evidence. Frequency of use supplies no common estimate of effectiveness under drift.

For Tital, check equations against their declared populations before translating a review into executable logic. Section 3.4.1 defines N as training plus calibration yet ranks only calibration residuals using N in the text above Eq. 15. With 80 training and 20 calibration cases and α = .1 this implies rank 90.9 among 20. Reject that specification, distinguish total from per-tail error, and measure coverage and width separately on either side of a synthetic regime change.

## 939 · [Big data and supply chain forecasting, Jahin et al. v6](https://arxiv.org/pdf/2307.12971v6)

The review reports 152 papers spanning 1969–2023. Sections 2–3 describe an initially designed cycle informed by selected studies. Figures 2–4 connect inputs, decisions and measured outcomes. Section 6.3 shows why recorded availability can disagree with actual availability. Table 2 leaves many performance metrics unspecified and §§7–9 acknowledge heterogeneous benchmarks and publication bias. The cycle itself lacks a common prospective comparison.

For Tital, reconcile indexed sources with retrievable evidence before diagnosing a ranking failure. Test a stale index and restore the missing document without counting it twice. Separately flag a formula conflict in §6.2.6. Equations 16–17 as printed divide summed absolute errors by their mean, returning the sample count whenever nonzero. Opposite signed biases therefore yield the same signal despite its stated use for bias monitoring.

## 947 · [Symphony in the Latent Space, Wu et al. v1](https://arxiv.org/pdf/2212.00852v1)

Figures 1–2 decouple kernel estimation across entities from learning a nonlinear response. Propositions 4.1–4.2 depend on sampling, kernel and regularity assumptions, with at least as many observations as entities. Appendix A discusses correlated inputs. The social sample selects the 2,000 most interacted-with accounts. Tables 2 and 6 repeat test correlations of .712 for LIN-PVEL and .684 for its univariate counterpart. Section 5 describes a one-day target while Appendix G describes five days. The shared figures leave the horizon ambiguous.

For Tital, attach the target horizon and lookback separately to a result. Inject repeated tables with equal numbers, identical cohorts and incompatible horizon descriptions. Preserve both locations, flag the discrepancy and withhold independent replication credit. Test transfer to a separate sample with low interaction counts.

## 911 · [Stockformer, Ma et al. v2](https://arxiv.org/pdf/2401.06139v2)

Figure 1 separates slow and fast components before graph attention and a joint classification/regression objective. Tables 5–6 average 14 rolling datasets. Direction accuracy reaches 57.46% against Localformer’s 54.87% and 51.83% without graph embeddings. Section 6.2.2 scores a dedicated classifier against signs of regression outputs. Table 2’s first two test ranges overlap from 24 September to 29 October 2020. Figure 4 explores hyperparameters on test outcomes. Section 7.2 identifies a static population limitation.

For Tital, measure the incremental contribution of each memory channel with matched decision heads. Deduplicate evaluation events across overlapping windows, distinguish the intervals used for each metric, freeze routing thresholds on development data and hold out future entrants. A retrospective choice between outputs in Table 7 needs a separate prospective test.

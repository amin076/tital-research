# Evaluating autonomy and reliability

These notes cover published main text, with focus on reporting validity. Proposed checks use synthetic non-biological examples and do not constitute operational guidance or tested outcomes.

## 686 · [Coley et al. v1](https://arxiv.org/pdf/2003.13755v1)

Section 2 and Table 1 separate human framing, experiment selection, execution, interpretation and generalization in 14 selected cases. The OLED example starts with 40,000 random choices. Section 3.2.2 cites 400,000 evaluations among 1.6 million options and about 13 million core-hours. The fourfold reduction against enumeration says little about a matched random search reaching the same outcome. Sections 3.2.3, 3.4 and 4 identify a further attribution problem when a proxy improves and people supply the general explanation afterward.

For Tital record who framed the hypothesis, reduced the search space and interpreted each result. Compare against random search with identical initialization costs. Score new falsifiable predictions on a different synthetic family independently of proxy optimization and retrospective replay.

## 699 · [Liang and Liu v1](https://arxiv.org/pdf/2609.27883v1)

Figures 1–4 and Table S1 show why valid measurement histograms cannot certify that measurements belong to the right objects. In a materials replay with 250 selections, the mean response was 2.4180 under systematic misassociation versus 2.6976 for matched random errors. The difference implies 69.9 cumulative response units, matching the table. In the CAMEO archive replay, Tables S9 and S11 give 96.02% and 83.7% prevented at different thresholds. These denominators can include repeated proposals. Using the maximum on calibration controls cannot establish zero prospective false alarms. Real-world incidence remains unknown.

Verify document, version, observation, units and condition as one linked record. In synthetic ledgers compare independent join reconciliation with range checks, track distinct affected conclusions separately from repeated warnings, and reserve new clean campaigns for testing false alarms.

## 714 · [Nigam et al. v1](https://arxiv.org/pdf/2102.11439v1)

Section II and Table I cite a 23,000-example benchmark where dropping one side of a purported interaction preserved predictive performance. Such an ablation questions whether the model needed the interaction. It cannot establish why predictions agreed. Table I assigns ref. 11 both to AqSolDB and an olfaction challenge, yet its bibliography describes olfactory perception. Sections III–VIII separate uncertain inputs, measurement noise, incomplete knowledge, simulation and generation errors. The nominal 90% coverage illustration in III needs exchangeability and does not guarantee coverage for a chosen subgroup.

Verify that each citation matches its particular table row. Compare full evidence against removal of a necessary premise and a matched irrelevant premise. Report per-family coverage and width on new synthetic measurements with independently varied noise and feature ambiguity.

## 708 · [Li et al. v2](https://arxiv.org/pdf/2608.23104v2)

Figure 3 counts 58 papers but 96 assignments to capabilities. None establishes agenda-level autonomy under this survey’s rubric, which requires prior physical autonomy (Eqs. 1–4). This definition cannot rank an exclusively computational research agenda independently. Table 2 and Figure 5 show why tool count and success require separate assessment. SciAgentBench’s chemistry slice drops from 28.6% to 21.0% under OtherTools. SciCode subproblem Pass@1 spans 21.2–28.5% versus 1.5–7.7% on full problems. These are different endpoints, with no common aggregate.

Use §§4 and 6 to design paired replays with fixed plans, no memory, verified history and irrelevant history. Record which observation changed a later hypothesis, test, stopping decision or future question. Score correctness, beneficial change, intervention rates and runs completed under budget separately, retaining failed episodes in denominators.

## 677 · [Ansari et al. v1](https://arxiv.org/html/2410.03963v1)

Tables 1–2 provide a useful retrieval ablation. Across 100 generated options per condition in task 3, adding literature changes the Claude objective success rate from 98% to 98%, constraint compliance from 97% to 95%, and average best-run improvement from 28% to 108%. Section 2.3’s initial and accepted predictions (0.885 and 1.978) imply 123.5% relative improvement by direct calculation. Figure 5 cites 85% without reconciling the denominator. These are surrogate outputs. Algorithm 1 shows rejected iterations bypassing the history update, though the prose describes complete history.

Test both run-level and attempt-level retrieval effects on synthetic tasks. Require joint feasible improvement, record every rejection before retry, and ensure a restart never revives the highest-scoring rejected option.

## 700 · [Bran and Schwaller v1](https://arxiv.org/pdf/2310.06083v1)

Sections 2.2.2–2.2.3 report clustering by data source as well as class, and cite 45% accuracy on structural prediction with simulated spectra and the formula supplied. That figure cannot establish accuracy using measurements alone. Section 3 contrasts examples in context, fine-tuning and tool integration. Fourteen published use cases in §3.3.1 show breadth without providing a common control or a cross-task estimate of error reduction.

Hold the underlying synthetic fact constant while changing source style, remove extra input hints and withhold entire publishers. Compare replayed retrieval, tool-assisted and unaided answers on identical questions. Store the model version separately from its retrieved examples so changing context cannot be reported as weight training.

## 659 · [Mei et al. v1](https://arxiv.org/pdf/2605.21083v1)

Sections 5.1–5.3 separate accepted, incomplete and restricted evidence and preserve links to raw artifacts. Tables 4 and 11 propose 90% field completeness and 30–50% fewer experiments against a fixed baseline. Section 14 explicitly reports no prototype or benchmark. Equation 11 averages over fields, so ten records each missing one of ten required fields pass at 90% with zero complete records. Equation 12 also needs a policy when the target stays unmet.

In Tital test that counterexample, check required identifiers per record and route incomplete entries to curation. Tag targets separately from observations. Report capped failures and time to success under the same budget alongside the number of complete, usable records.

## 697 · [Averly et al. v3](https://arxiv.org/html/2502.13959v3)

Sections 4–5.3 and Table 2 distinguish case-level success from mean percentages per case. The best two endpoints are 22/30 and 7/30. In a component row, 29/30 implies 96.7% rather than the printed 97.7%. Two backends each clear 73% overall but have different component profiles. Even identical totals of 22 can share as few as 14 successes by inclusion–exclusion. Section 8 notes selection and budget limits, with exclusively computational evidence.

Require a per-case paired matrix for robustness claims. On 30 synthetic search tasks force identical totals with 16 discordant outcomes and verify that summaries flag the disagreement. Check component fractions, denominators and fixed costs before treating results as comparable.

## 730 · [Li et al. v1](https://arxiv.org/pdf/2605.28862v1)

Sections 3 and 6–7 use different populations for reported success, mean similarity and relative gain. Table 1’s fifth task gives 89.11% success for Retrieve versus 74.82% Online, but the classical comparator has 89.79% success with 5.47% mean similarity against a stated 50% requirement. Reporting the average does not certify compliance per item. Appendix B.3 estimates 24× compute for Parallel. Section 10 restricts validation to predictive evaluators.

Test Tital’s reporting with two synthetic cases scoring 0.3 and 0.9 against a 0.5 constraint. Both improving and a mean of 0.6 should yield only one joint pass. Keep separately the denominator for conditional gains, zero baselines, retry costs and the cost of building historical memory.

## 734 · [Le and Le v1](https://arxiv.org/pdf/2603.11061v1)

Section V.A correctly identifies Table I’s lower test RMSE, 0.886 versus 1.288 for boosting. Its claim of minimum worst error fails against 6.384 versus 6.356. Section V.B describes the third case as an overprediction, yet Table II gives 6.479 against 6.7. Using all three printed errors gives RMSE around 0.172 versus the claimed 0.20. Sections III–IV use common transformed features across regressors, so the comparison cannot isolate the benefit of that transformation.

Build synthetic tables with opposing mean and worst-case rankings. Check the sign of each residual before taking absolute values. Reconcile prose and computed results with rounding tolerances and retain both versions on disagreement. Require a separate ablation to attribute gains to a shared component.

## 727 · [Xiao et al. v1](https://arxiv.org/pdf/2403.13830v1)

Sections 3–5 separate alignment, fine-tuning and demonstrations. By my count 14 of 30 model rows in Table 1 name PubChem, including both common and separate encoders. Shared source names warrant a dependence audit but reveal neither item overlap nor relative accuracy. Section 5 describes generated descriptions and examples. Sections 7.1–7.3 question retrieval authenticity, evaluation comparability and copying of example values.

Attach parent observation identifiers to generated examples. In synthetic table questions hold facts fixed but swap an irrelevant demonstration value, then change the relevant table cell while keeping the example fixed. Measure copied values and correct revisions separately. Check whether agreement survives removing all descendants of a common record.

## 724 · [Schapin et al. v1](https://arxiv.org/pdf/2308.12354v1)

Sections 3–4 and Table 1 distinguish measured, predicted and assumed labels. Table 4 reverses the ranking of PerSpectML and Boyles across benchmark editions, from 0.836 against 0.736 in 2007 to 0.793 against 0.840 in 2013. Asterisks denote altered sample counts elsewhere. This secondary comparison has unequal benchmark coverage. Section 4.6 explains why random and disjoint cluster tests can be optimistic and pessimistic respectively relative to intended use. Agreement between replicated predictions cannot independently validate imputed labels.

In Tital compare synthetic random, chronological and family-held-out results side by side. Verify denominators and label provenance before estimating a pooled effect, retain individual ranking reversals and measure recovery of rare positives under a fixed review budget.

## 711 · [AI+MPS workshop community v3](https://arxiv.org/pdf/2509.02661v3)

This five-domain position paper draws on pre-workshop surveys and March 2025 discussions. Section 3.5.2 cites a 50 ns collider application, a latency example. Section 3.1.4 explicitly questions discovery attributable to AI in astronomy. Sections 1.2.1, 2.3.3 and 2.8.2 distinguish agency, learning, reproducibility, retrieval relevance and answer faithfulness. Section 2.6.1 suggests extracting causal language to seed hypotheses. A causal phrase alone cannot identify an effect. No controlled gain for scientific discovery is estimated.

For synthetic time series inject an instrument shift that mimics a physical event. Compare automated retrieval with a fixed statistical detector and log speed, source relevance, faithful reporting, independent corroboration and uncertainty calibration separately. Require a discriminating observation before advancing an apparent anomaly into a causal result.

## 706 · [Keith et al. v1](https://arxiv.org/html/2102.06321v1)

Section 2.1.3 illustrates two methods agreeing within 1 kJ/mol while each misses experiment by 20 against a 4 kJ/mol reference tolerance. Section 3.1.2 cites near-preserved predictive performance with noise features. Figure 10’s 0.94 R² compares predictions to another calculation. The reported device efficiency above 22% concerns selected cases in the same OLED study discussed in #686. These reviews cannot supply independent replications. The HTML extraction clips the bibliography after item 659 and garbles Table 4’s efficiency legend.

Use synthetic paired estimators with a common bias and a hidden independent reference. Require the scientific gate to reject precise agreement when both estimates miss the reference. Repeat with random but stable record identifiers to test whether identity masquerades as transferable explanation.


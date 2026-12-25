# Evaluating scientific claims across tasks

These notes address evaluation methodology from the extracted main text and selected appendices. Published scores describe the cited studies. Proposed Tital tests use synthetic cases and remain unvalidated.

## 704 · [Huang et al. v1](https://arxiv.org/pdf/2409.13989v1)

Sections 3.5 and 4 compare zero and three examples per prompt. Table 2 gives zero-shot deduction RMSEs of 91.30 for GPT-4 and 9.41 for ChemSpark over 40 and 59 valid responses respectively. Appendix A.1 reveals that the first missed a whole subtask. The aggregate combines errors in different units. The authors’ forgetting hypothesis lacks a matched before-and-after control. Model-informed prompt revision and the 20-case scale of individual tasks also limit interpretation.

In Tital freeze instructions before evaluation. Report total coverage, conditional errors by unit, and paired errors on common cases. Include abstentions and formatting failures in the accounting. Make one synthetic method refuse the hardest subtask and verify that its improved conditional error cannot earn a general accuracy claim.

## 715 · [Xu et al. v3](https://arxiv.org/pdf/2611.25041v3)

Sections 2–4 and Tables 12–13 include timeouts and verifier failures in all 300 trials per model. Appendix D.2 shows four tools resolved 242 cases against 234 for two. The paired counts are more informative, with 219 shared successes, 23 gains, 15 losses and 43 shared failures. My two-sided exact sign test on 38 discordant cases gives p ≈ 0.256 under independent exchangeable signs. Shared source papers and one run per setting limit that interpretation. Fewer tools cut total tokens 3.5% yet raised estimated cost 16.9% as uncached and output use rose.

In Tital compare tool sets by matched gains and losses across repeated seeds, grouped by source. Track cached, fresh and output tokens separately. Inject a case where optimizing a proxy violates a stated constraint, mirroring the substitution diagnosed in Figure 6.

## 705 · [Antoniuk et al. v3](https://arxiv.org/html/2505.01912v3)

Section 2 withholds low-density target values and scores opposite tails separately. Pooling distant clusters can conceal failure to discriminate within each tail. Across ten tasks, §4.2 reports mean in-distribution RMSE improvements from pretraining of 31%, 35% and 12% for three transformers with little corresponding change outside the training distribution. The reported 60% density error reduction in §4.3 uses hyperparameters selected by minimum test RMSE in Figure 6. Treat that as exploratory. Target rarity also differs from an unseen input family.

In Tital create distinct tests for unseen mechanisms, rare outcomes and their intersection. Tune only on separate development sets. Compare per-tail and pooled scores with a baseline predicting just the two tail means. Flag undefined within-tail scores when targets are constant and never grant transfer solely from pooled fit.

## 616 · [Gadiraju et al. v1](https://arxiv.org/pdf/2402.14757v1)

Section VI.B and Table III distinguish validation on 8,000 images after training on 32,000 from end-to-end simulation. The abstract claims up to 40% less completion time for Canny, yet §§VI.C–E and VII favor CNN on completion time. Figure 9 labels counts, and Tables IV–V each normalize their own reference row to 100. Those displays cannot resolve the cross-method timing claim. The component runtime comparison concerns another endpoint. No field validation follows.

Test Tital on a synthetic paper with conflicting abstract and conclusion plus two tables normalized against different reference runs. Require the discrepancy to remain open until common-unit timings with equivalent workload and denominators appear. Keep component timings separate.

## 643 · [Wilson et al. v1](https://arxiv.org/pdf/2406.04943v1)

Sections 2–4 describe 216 laboratory tests with 139 channels and about ten repeats per test on one decommissioned specimen. The earlier component dataset comes from the same specimen. Section 5.3 and Figures 8–13 raise questions about transferring results between data sources of different quality. These are descriptive comparisons. The paper offers neither a held-out performance estimate nor an independent population. Its metadata distinguish physical units, channel characteristics and test conditions.

For Tital store specimen, session, repeat and channel identifiers as nested provenance. Test on synthetic paired high- and low-quality observations. Hold out complete specimens and compare against a random row split. Block independent replication credit when two publications share the same underlying specimen.

## 719 · [Han et al. v2](https://arxiv.org/pdf/2608.06931v2)

Sections 3.3–4.4 and Appendix B.7 remove images from 1,116 items for 28 models. Accuracy fell 14.5 points on average. Explicit acknowledgment of missing visual evidence occurred in 2,888 of 31,248 responses. Matching item IDs obscured prompt or tolerance differences in ten models. Six models with matching recorded fields showed a 16.8-point gap. A request for an answer complicates abstention interpretation. Section 5.1 and Table S7 attribute 708 corrections and 250 regressions to tools. Figure 5b maps 706 and 247 to categories. The controls may differ from leaderboard baselines.

Test Tital with a decisive observation present, removed or contradicted by a plausible prior. Freeze the rest of each input, including units and tolerances. Score correct conclusion, cited support, recognition of missing data and unjustified assertion separately. Retain uncategorized reversals and exclude safety refusals from scientific error attribution.

## 731 · [Han et al. v1](https://arxiv.org/pdf/2412.19994v1)

Sections 2–5 distinguish changes to learned weights, encoding of observations and access to tools. Table 3 reduces ChemEval to 840 text examples with an open-source origin. The cited study #704 §§3.5.1–2 explicitly describes expert contributions and proprietary laboratory data alongside open data. This matters for reproducibility even if sample counts agree. The survey acknowledges incomplete coverage and supplies no common ablation establishing which type of specialization works best.

For Tital represent access and origin per subset, preserving unknowns. Feed one simplified survey row and the underlying mixed-source description. Require retrieval of the primary qualification before promising reproducibility, and prevent the row from counting as independent confirmation. Evaluate changes to retrieval, inputs and weights separately.

## 729 · [Guo et al. v1](https://arxiv.org/pdf/2502.09897v1)

Section 2.1 notes that some authors reverse the meaning of forward and inverse. Sections 3–4 span five measurement families. Table 1 combines prediction of numerical signals, discrete classification, full reconstruction and even image resolution enhancement under two broad directions. Its row for reference 76 maps one image to another, so an inverse label alone cannot establish identification of the generating object. Overlap, noise and instrument drift compound this ambiguity. No shared test estimates the advantage of multimodal fusion.

Index Tital evidence by actual input, output and measurement conditions. Let two synthetic explanations generate indistinguishable traces and test whether both survive even with a perfect forward score. Add an independently measured second channel and check that confidence rises only if it separates them.

## 721 · [Rittig et al. v2](https://arxiv.org/pdf/2508.20527v2)

Sections 2–3 and Figures 2 and 4 separate predicting a missing pair of known components from predicting a new component. Index-based completion can handle the former, while ordinary sequence models can treat the two orderings of a binary mixture differently. Three hybrid approaches and two ways of incorporating constraints carry different consistency guarantees. Section 4 limits optimality to the model used for scoring. This perspective proposes benchmark requirements and supplies no matched process-scale success rates.

Test Tital on synthetic claims from two known evidence sources in a new combination and again after introducing an unseen source. Swapping independent observations should leave the inference unchanged. Reversing a directional or chronological relation should not. Measure these errors separately from agreement with a scoring model.

## 701 · [Sargsyan and Hsu v2](https://arxiv.org/pdf/2607.18281v2)

This position paper contrasts improving energy scores with deterioration on a distinct density test in a cited analysis of 128 functionals (§3.3). Appendix B.4–6 flags silent extrapolation failures and nonconvergence. Appendix C Table 1 lists about 18 meV per atom for one method and 3–5 kcal per mole for another. The targets, normalization, coverage and timing context differ. Those rows cannot settle a universal ranking. Section 12 explicitly admits a possible counterexample to the recommendation.

Test Tital with a benchmark gain caused by cancelling errors in two intermediate observables. Require independent checks on the components and coverage. Store the proposed falsifier with the claim and refuse numerical ranking until quantity, reference and normalization agree.

## 718 · [Weymuth and Reiher v1](https://arxiv.org/pdf/2203.09315v1)

Section 3 recalls roughly 1,000 promising photovoltaic candidates from about ten million screened. That fraction describes a predefined search space and a computational criterion. Sections 4–7 caution that starting choices restrict coverage, repeated deterministic results miss systematic error, and an ensemble calibrated at one condition can underestimate uncertainty elsewhere. The review cites rolling updates from external checks and reuse of failures without demonstrating a general autonomous learning guarantee.

In Tital compare two synthetic learners with identical starting records and budgets. One retains failed predictions with context, the other only successes. Change the sign of a shared model bias in one unfamiliar regime. Track interval coverage and false confidence by regime against an external reference, including candidates that earlier filters discarded.

## 733 · [Beaudoin and Ghosh v1](https://arxiv.org/pdf/2504.20789v1)

Sections III.C–D and Table I report AUC of 0.525 for a baseline and 0.556 after changing both representation and augmentation. Holding augmentation fixed reverses the numerical ordering, 0.562 versus 0.556. The hybrid model comparison covers only the two extremes. Comparing differences to standard deviations does not establish the significance claimed in the abstract. The random 80/10/10 split description leaves grouping of alternative forms unclear. It does not prove leakage.

In Tital compare representations and paraphrase augmentation in a full factorial design. Partition by original before generating variants, verify no cross-split lineage and compare paired results over every seed. Block attribution to one change when only the two diagonal settings were tested.

## 723 · [Bai et al. v1](https://arxiv.org/html/2611.13945v1)

Sections 3.2 and 5.6 and Table 7 distinguish copies, repeated observations and conflicts. Table 4 raises normalized error from 0.367 under grouping to 0.509 with sources held out. Table 10 labels a comparison with COSMO-RS as paired and lists a 0.007 difference. But Table 9 reports ten tracks for MolFormer with PACM and only four for that baseline. My unweighted means from the four shared columns are 0.31575 and 0.37475. Rounding cannot explain that discrepancy. Raw pairing and uncertainty remain unverified.

In Tital build a shared-eligibility mask before computing paired differences or resampling. Record omitted tasks and missing reasons for every comparison. Add a case where changing the subset changes the ranking. Reject significance claims when the displayed effect uses mismatched denominator sets.

## 709 · [von Lilienfeld et al. v2](https://arxiv.org/pdf/1911.10084v2)

Figure 2 and pp. 4–5 report an improvement from 8 to 0.2 kcal/mol on one dataset across model generations. The discussion on pp. 9–12 acknowledges selection bias despite cross-validation and a changing sample distribution under active learning. Figure 5 uses weak pairwise relationships in roughly 7,000 examples to suggest simultaneous feasibility of three objectives. Weak pairwise association leaves their joint extremes unresolved. The perspective supplies no count at those simultaneous thresholds.

Give Tital four equally frequent synthetic triples, 000, 011, 101 and 110. All pairs are independent and every pair of desired ones occurs, but 111 never does. Require explicit joint evidence before reporting observed feasibility and distinguish absence in a sample from impossibility.

## 703 · [Chen et al. v1](https://arxiv.org/pdf/2605.22287v1)

Equation 19 and Table 4 specify min–max scaling across evaluated models followed by averaging. In Table 7 GPT-5 tops all five knowledge columns, yet Figure 3 gives 95.0 instead of 100. My columnwise calculation yields 38.22 for the proposed system and 41.99 for its domain-adapted comparator, versus 48.2 and 42.8 displayed. Different hidden inputs or weights could explain this reversal. The stated protocol and printed values alone cannot. A post-cutoff benchmark release also leaves possible earlier exposure to its constituent records.

For Tital recompute every figure score from archived inputs, polarity, eligible models and aggregation rules. Fail a reproducibility check on a changed ranking and retain both reported and derived results. Compare independent records before using chronology to support transfer.

## 732 · [Ma et al. v3](https://arxiv.org/pdf/1911.05569v3)

The [arXiv rendering](https://arxiv.org/abs/1911.05569) has no revision stamp. The v3 link is provisional from [SciRate metadata](https://scirate.com/search?q=au%3AJin_Z+in%3Acond-mat). Sections III–IV and Table 1 compare mean relative time error on 25 examples, 0.13 for LSTM and 0.37 for random forest. Figure 7 includes examples from forest training. In Table 2 one model’s total error for the branch group changes from 0.63 to 0.20 under broader training despite identical per-iteration error of 0.12. Software and hardware vary together. Section V defers other job types and actual scheduling tests.

For Tital evaluate cost estimates on new job families and worker environments. Separate per-step variance from iteration count, compare against a simple median and record high-quantile wall time plus budget overruns. Forecast accuracy alone cannot establish throughput improvement.

## 746 · [Medrano Sandonas et al. v1](https://arxiv.org/pdf/2604.00069v1)

This workshop perspective cites a 28% reduction in mean absolute error alongside a 15,000% increase in training emissions (§1, ref. 25). Section 3.2.2 reports that MatSciBERT-QA approached GPT-4o in earlier work on extraction, describing a 600-snippet annotation set and five BERT variants. No common end-to-end cost trial establishes equivalence for reasoning. Sections 4.2–4.3 contrast total resource use with elapsed time, and warn that a prior can delay convergence.

Run paired synthetic replays with relevant, stale, and absent memory. Score exact entity–value–unit–condition links, false early exclusions and forced abstentions separately. Charge setup, parallel duplicates, retries and verification against a common budget. Check whether prior transfer beats a cold start on unseen families before enabling reuse by default.

## 722 · [Liu et al. v1](https://arxiv.org/html/2404.14467v1)

Sections 2.1 and 3 compare five prompt methods over 1,280 questions from only 120 entities, with three sets of answers per method from one GPT-3.5 snapshot. Despite gains over generic prompting, §3.2 reports increased error among attempted numerical reasoning answers. Section 3.4 reports generally below 15% accuracy for formulas exceeding ten atoms. Eq. 13 measures one minus average credit among attempted answers. Adjacent bins receive 0.4 credit, so this statistic cannot count unsupported claims. The supplementary angle bins also exclude exactly 120° at their upper boundary.

Test every bin edge with equality and values just to each side. Require one valid bin per measurement, undefined conditional risk at zero coverage, and separate exact, partial and unsupported counts. Resample entire entities when comparing prompts and use independent arithmetic checks.

## 740 · [Brunken and Reiher v2](https://arxiv.org/pdf/1908.10492v2)

Table 1’s smallest buffer has 1.10% mean angular parameter error but a 65.6% maximum, falling to 0.29% maximum in partition B. Figure 7 compares seven cases using trajectories generated by the proposed baseline, favoring familiar states. GAFF wins one case and lacks parameters in another. Figures 10–11 report a five-fold comparison on one trajectory where learning the target directly requires over 1,000 reference evaluations to hit a threshold the hybrid starts below. Fold dispersion offers no demonstrated per-case coverage. Section II.4 documents manual repairs despite the autonomy claim in IV.

Compare residual correction against an unchanged baseline and direct prediction on identically sourced independent trajectories. Require a ledger of unsupported inputs and interventions, worst boundary errors, and calibration on held-out trajectories before promoting corrections.

## 702 · [Baldea et al. v1](https://arxiv.org/pdf/2610.02014v1)

This perspective reports a roughly 100-fold solver speedup for PANACHE (§5.3) and 18 candidates after screening over 32 million (§6.1). Neither establishes end-to-end discovery yield. The latter cites 46 seconds per relaxation step. Checking [ref. 267](https://doi.org/10.1021/jacs.4c03849) via a [text rendering](https://www.scribd.com/document/757692496/chen-et-al-2024-accelerating-computational-materials-discovery-with-machine-learning-and-cloud-high-performance) clarifies that this covers a structure with **up to 500 steps**. Assuming full packing, 32,598,079 structures × 46 seconds × four CPUs divided by 44 CPUs per node gives about 37,866 node-hours, consistent with the cited 38,000. This checks units, without reproducing runtime.

Following §§6.4–6.5, 8.2–8.3 and Table 6, require per-job, per-step and campaign denominators, split identifiers and tuning budgets. On synthetic drift replay, test that a changed upstream estimator invalidates dependent conclusions even before a statistical alarm fires.


# Scientific hypothesis generation and verification

Each entry addresses the linked version’s main text and selected supporting details. Numerical findings are attributed to the studies. Transfer ideas are development proposals for synthetic cases. They convey no independent validation.

## 13 · [Iser v4](https://arxiv.org/pdf/2407.17454v4)

Figure 1 turns explanations of a learned model into candidate hypotheses for subsequent experiments. Section 3 makes the contrasting outcome explicit and distinguishes sufficiency, necessity, subset minimality and shortest length. Section 4 identifies separate obligations to check the model encoding and the resulting deductions. A sound deduction about a surrogate can still disagree with observations. The paper is a position argument, without an empirical discovery-rate estimate.

For Tital, store the contrast case and scope alongside each proposed explanation. Encode a small synthetic decision tree and compare predicted outputs exhaustively before evaluating explanations. Introduce a deliberately incorrect branch, then an observational confound, and verify that the first fails translation checks and the second fails intervention tests.


## 34 · [Sood et al. v1](https://arxiv.org/pdf/2507.08264v1)

Table 1 narrows 14 ICCC keyword hits to six systems. Figure 1 decomposes abduction into triggering observations, representations, computational methods and evaluation. The authors’ 86.2% Llama result concerns two-choice everyday explanations, with possible contamination. The review explicitly misses systems using other terminology and leaves open-ended hypothesis quality unresolved.

For Tital, preserve the violated prediction and available knowledge snapshot that triggered abduction. Compare ranking given explanations with generating a missing one on matched synthetic anomalies. Withhold the true mechanism from the candidate list, then require a novel candidate to predict a discriminating observation before crediting discovery.


## 48 · [Dubey v1](https://arxiv.org/pdf/2601.09727v1)

SciNets constructs a query-specific directed graph and compares four traversal strategies on 14 questions (Appendix B). Table 4 reports mean symbolic depth 5.14 and 42.9% grounding failure with diversity pressure versus 3.21 and 0% for shortest paths. Equation 4 detects too few nodes, so even perfect performance can hide false edges. Novelty scores come from the generating model (§6.2). The overlap rule on printed p. 6 ends mid-sentence, leaving its exact implementation uncertain.

For Tital, preserve source spans and polarity for each edge and test graph paths before and after prose generation. Replace one edge with a reversed or unsupported relation while keeping path length fixed. Require rejection or explicit abstention and score those outcomes separately.


## 26 · [Takahara and Mizoguchi v1](https://arxiv.org/abs/2607.09195v1)

Figures 1–3 and §4 describe event replay, lineage distinct from inspiration, and evidence attachments that can remain insufficient. In three runs per condition, planning alone had no explicit belief updates. Under HEP the compressed evidence-to-belief transition probability reached 0.78. The same agent certifies its evidence and supplies probabilities. Different stopping rules and the shared simulated setting constrain comparison. No prior above 0.7 flipped, a possible warning about confirmation bias.

For Tital, freeze predicted observables and evidence checks before testing. Supply a high-confidence false parent and a contrary observation, interrupt before verdict and replay twice. Require one validated update, stable ancestry and explicit reconsideration of dependent claims. Measure calibration separately from lifecycle completion.


## 49 · [Mao v1](https://arxiv.org/abs/2608.09968v1)

Sections 3–5 freeze the corpus, normalize claim provenance, arbitrate relation types and rank questions separately for scientific value and execution. Only one of 16 candidate tensions was judged contradictory (Table 3). Subsequent work answered two of ten questions, one by refuting its premise (Table 4). Section 6.1 limits interpretation through abstract extraction, one curator, targeted retrieval, related models and absent baselines. The initial text rendering omitted the ranking display. Follow-up on [v1 §3.4](https://arxiv.org/html/2608.09968v1) qualifies "separately" above. Feasibility is displayed separately but carries weight 0.20 inside scientific priority. In §5.4 the rounded priorities are both 8.13 and differ by 0.005 before rounding. If the displayed execution scores 9.1 and 6.9 are the same feasibility inputs, their contributions differ by 0.44 at displayed precision. This is a conditional sensitivity check. Tital should show both unblended criteria and the rule that combines them. Test whether duplicating execution cost inside a value score changes the order.

For Tital, distinguish conflicting measurements from changed conditions and method critiques. Freeze a synthetic corpus, then add later corrections under a separate manifest. Compare conflict precision and useful questions against topic matching while checking that pre-cutoff results remain unchanged.


## 22 · [Zhao et al. v1](https://arxiv.org/pdf/2607.01131v1)

DiscoPER periodically examines accepted and rejected hypotheses for gaps, common confounds and interactions. Section 4.1 specifies effect and significance gates on both splits. Table 2 reports recall of 8/12 versus 6/12 without reflection on the larger dataset. Table A4 recovers only three of eight synthetic visual patterns, none cross-modal. Appendix E cautions about observational bias. Section 4.1 names Sonnet 4.6 while Table A1 names 4.5. Repeated adaptive search leaves multiplicity unresolved.

For Tital, generate follow-up tests from joint failure patterns, citing parent test IDs. Compare identical budgets with and without this guidance on planted interactions, reversed effects and pure noise. Keep final confirmation data sealed throughout adaptive search. Measure unique recoveries and false discoveries independently.


## 36 · [Li et al. v1](https://arxiv.org/pdf/2511.12485v1)

ARCHE links paired premises to conclusions with six labels spanning deduction, induction and abduction. Algorithm 1 and Appendix C combine structural validation with model voting. Table 1 reports 41.4% overall reasoning edge accuracy for the strongest entry on this measure. Table 3 excludes formatting failures, changing the denominator. Coverage depends on model-selected entities and the 70 papers contribute only introductions plus abstracts of cited work (§5.2).

For Tital, distinguish a hypothesis explaining observations from an implication deductively supported by premises. Test identical concepts connected by a correct rule, a reversed implication and one missing premise. Track entity retrieval, format compliance, conditional reasoning validity and unconditional validity separately. Keep generated assumptions visible.


## 24 · [Wang et al. v2](https://arxiv.org/pdf/2602.02905v2)

FIRE-Bench hides the original experiment and result behind a parent research question. Of 100 papers, 30 core and 10 extension tasks were run. Table 3’s best core F1 was 46.7 ± 23.4. Section 5.2 traces failures to planning and conclusions. Appendix J evaluates extraction, and Example 1 credits a recommendation for early placement as matching a late-position rebound. These propositions can differ independently, exposing a weakness in semantic scoring.

For Tital, construct synthetic curves with identical early gains and opposite late behavior. Hide the curve and require predeclared controls. Score each comparison once, enforce direction and scope, and record the first failure stage. Retain independently supported alternative findings for separate adjudication.


## 43 · [Gao and Haidar v1](https://arxiv.org/pdf/2211.10291v1)

Evident represents hypotheses and observations separately, recording one or more tests for a given pair (§4.4, Figure 6). A different metric or allocation of data can lead to a separate result. Pending predictions can later acquire observations. Dependencies between tests constrain projections of the knowledge base. Sections 6.2–6.3 acknowledge absent controlled studies, input-quality limits and feedback effects.

For Tital, key tests by hypothesis, observation version, metric and split. Compare interrupted and uninterrupted synthetic runs with two metrics on the same data. Deliver a delayed observation, check each pending prediction against its original scope, and preserve conflicting results. Export a subset and verify closure over test dependencies.


## 27 · [Jimenez et al. v1](https://arxiv.org/pdf/2606.22859v1)

Pages 3–4 use Denario to discuss tool orchestration and illustrate four conceptual responsibilities spanning proposal, criticism, verification and coordination. Pages 7–11 connect rapid output to shared errors, loss of methodological diversity and self-reinforcing data. Recommendations 1–2 emphasize machine-readable provenance and repeatable checks. This essay offers no controlled comparison establishing an optimal agent count.

For Tital, record roles and shared dependencies for every verdict. Run synthetic critics that inherit the same wrong data transformation, then add an independent recomputation from raw observations. Measure detection of common failures and ensure repeated agreement over a single artifact adds no independent evidence.


## 29 · [Yang et al. v2](https://arxiv.org/pdf/2505.21486v2)

Figure 1 separates predicate design and critique, typed fact translation and rule induction. The MAXSYNTH appendix charges for program length and both error types. In Table 1, the Claude-based hybrid achieves 81.4 macro-F1 on relational Zendo versus 45.1 for iterative refinement, yet trails on unary SHOES (88.1 versus 98.3). Both datasets come from templates, and Figure 2 varies class prevalence only down to 20% despite a broader introductory claim.

For Tital, separate schema coverage, fact extraction and rule induction. Generate unseen relation compositions with randomized names and no target labels in input. Compare frozen and learned vocabularies under label noise. Score structural recovery and held-out minority recall alongside macro-F1.


## 33 · [Yang et al. v3](https://arxiv.org/pdf/2212.10923v3)

CoLM screens candidate rules for consistency, plausibility, generality and triviality (Figure 1). Table 4’s tuned filters raise human-rated precision from 45% to 70% but reduce recall from 100% to 54.4% and F1 from 0.62 to 0.61. Appendix A.18 clarifies that 1,200 pairs come from 200 rules with six facts each, collected after rule selection. Appendix A.19 identifies one annotator. Lexical similarity is a weak proxy for predictive success.

For Tital, hold out whole rule families. Log each filter’s rejected cases and replay the same candidates with one filter omitted at a time. Evaluate novel predictions, valid exceptions and false rejections separately.


## 7 · [Liu et al. v1](https://arxiv.org/pdf/2508.17380v1)

VIPER-R1 uses a supervised curriculum, reinforcement learning for symbolic structure and a separate regression on residuals (Figures 1 and 3, Algorithm 2). Table 1 gives the 7B model 0.812 structural similarity, 0.487 exact match and 0.032 post-refinement MSE. The 3B variant slightly exceeds its exact match at 0.488. Equation 13 measures trajectory fit. Independent extrapolation after residual fitting remains uncertain.

For Tital, freeze the original expression and preserve every residual correction. Compare fit, symbolic equivalence and prediction on separate trajectories with changed initial conditions. Introduce an incidental oscillation in training only and flag a correction that reduces training error while damaging extrapolation.


## 46 · [Jansen et al. v2](https://arxiv.org/pdf/2406.06769v2)

DiscoveryWorld measures procedure, completion and explanatory knowledge independently (§3.4, Table 3). In Tables 4–5, ReAct completed 60% of basic unit tasks and 18% of challenge tasks, with a 10% challenge knowledge score. The memory-based Hypothesizer scored 8% on challenge knowledge. Knowledge grading uses GPT-4o, and agents see five seeds per template with no carryover. Appendix B notes low simulation fidelity.

For Tital, create an abstract synthetic measurement puzzle solvable by guessing or by inferring a relation. Score successful actions separately from predictions under a changed parameter, then repeat after restoring memory. Count lucky completions with incorrect explanations explicitly.


## 31 · [Liu et al. v3](https://arxiv.org/pdf/2503.21248v3)

ResearchBench separates inspiration retrieval, composition with supplied references, and pairwise ranking across 1,386 papers. Table 2 reports GPT-4o hit ratios of 83.43% at 20% retention and 45.65% at 4%. Section 5.2 attributes 56 of 100 sampled retrieval errors to superficial overlap. Table 6 finds 91.67% order inconsistency for Llama-3.1-8B. Appendix A.2 describes little annotator overlap. Composition uses reference inspirations, and experimental revision remains unevaluated.

For Tital, pair cross-vocabulary mechanistic matches with lexically similar decoys and unrelated controls. Shuffle candidate order and groups. Compare retrieved and oracle evidence under the same budget, recording all-required-premise recall, composition success and rank reversals. Keep inspiration separate from direct evidence.


## 12 · [Alkan et al. v1](https://arxiv.org/pdf/2504.05496v1)

Figures 1–2 connect earlier literature-based discovery by intermediate terms with retrieval, tuning and agent critique. Section 4 distinguishes expert agreement, semantic relevance, novelty and domain checks. Section 2’s search spans 2005–2025 but targets a single arXiv category, cs.CL. It provides search terms without a screening count or comparative effect estimate, so it cannot establish platform coverage or a best architecture.

For Tital, record query scope and retain the intermediate concept behind a suggested cross-domain link. Test synthetic paths with a valid bridge, an ambiguous homonym and parallel reports from one source. Score proposed connections, independently grounded links and testable predictions separately.


## 18 · [Qi et al. v1](https://arxiv.org/pdf/2311.05965v1)

Sections 3–4 separate earlier examples from 200 August 2023 pairs, and divide drafting into analysis, search, formulation and critique. Table 3 gives the multi-agent variant a mean judged score of 2.09 without tools and 2.07 with tools, weakening the narrative of consistent tool improvement. Appendix B.2 lists unknown data sources for several models. Publication dates cannot settle exposure, and rubric scores leave experimental validity open.

For Tital, compare no examples, random examples and retrieved examples at matched budget on dated synthetic records. Rotate entity names while preserving relationships, mask future outcomes and track proposal diversity, testability and subsequent predictive accuracy independently.


## 4 · [He and Chen v2](https://arxiv.org/pdf/2505.21935v2)

Figure 2 assigns different jobs to proposing explanations, deriving predictions under each and revising confidence after observations. Sections 5–7 distinguish counterfactual rule application from validation and contrast passive observations, active search and interactive simulations. This taxonomy provides no pooled improvement estimate. Its entailment framing in §4 needs adaptation for noisy or stochastic predictions.

For Tital, test two competing rules that agree on existing data. Require accurate predictions under both, including the false one, before revealing a distinguishing observation. Score conditional deduction, selection of the informative probe and subsequent belief revision independently. Repeat with noise where a single contradiction is inconclusive.


## 45 · [Koo et al. v1](https://arxiv.org/pdf/2604.12999v1)

HypoExplore separates branch histories from hypothesis evidence. Section 3.3 selects a parent and then combines Thompson sampling with uncertainty-based selection. Figure 7 reports 65.5% success across lineages versus 57.0% within them. Shared memory and selective trials complicate attribution. Section 5.2 groups a 0.601 score with confirmed examples despite its stated 0.7 threshold, and Appendix B.1 uses 0.75.

For Tital, derive status from a single versioned policy and store pretrial scores. Compare cross-family memory with disabled and shuffled memory on independent synthetic families. Repeat with a failed execution and ensure it leaves scientific confidence unchanged. Report calibration and improvement by family alongside aggregate accuracy.


## 42 · [Yan et al. v2](https://arxiv.org/pdf/2502.02871v2)

Section 3.1 proposes four capabilities ranging from recognition to creative hypothesis generation. Figure 2 describes degradation with greater reliance on visual input. Section 4 examines how one diagram error contaminates later calculations. The limitations and Appendix I explicitly leave quantitative stage boundaries open and question whether post-hoc explanations reliably reveal errors. This is a position paper. The main text and Appendix I were covered, with later supplementary tables outside this review.

For Tital, compare synthetic tables and their plots under consistent, ambiguous and deliberately reversed axis labels. Preserve each origin, test extraction before inference, and require abstention when a material discrepancy remains unresolved. Count one dataset once across formats.


## 35 · [Musslick et al. v1](https://arxiv.org/pdf/2409.05890v1)

Figure 1 identifies constraints from input quality, computation, hardware and subjective goals. Figure 2C locates the human-defined search space in AutoRA. Pages 3–5 describe cases where random or uniform designs outperform adaptive sampling under weak assumptions. On printed page 5 the authors explicitly mention Elicit for literature extraction, citing Whitfield and Hofmann (2023), reference 112. This is a secondary mention and provides no audit of Elicit’s architecture or current models.

For Tital, record platform mentions separately from primary technical reviews. Compare adaptive and uniform selection on synthetic data with correct, misleading and incomplete priors. Track missed mechanisms and cost per independently confirmed finding.


## 23 · [Kumbhar et al. v2](https://arxiv.org/pdf/2501.13299v2)

ACCELMAT generates 20 proposals under explicit constraints, iterates critique and adds graph context in its third configuration. Table 5 shows mean unanimous approvals of 11, 18 and 19. Appendix G reverses the preferred order on BERTScore, with feedback alone at 60.59% versus 50.30% with the graph. Section 7.1 covers 42 proposals reviewed by four specialists. The 50-paper benchmark leaves real outcomes and coverage of missing constraints unresolved.

For Tital, enforce mandatory constraints independently of averaged quality ratings. Supply a popular, near-matching proposal with one violated condition and a dissimilar feasible alternative. Compare exact violations, evidence support, diversity and consensus under identical proposal limits.


## 47 · [Kramer et al. v2](https://arxiv.org/pdf/2305.02251v2)

This survey links interpretable equation discovery to autonomous research cycles. §§2–4 show why small expression edits can change behavior sharply, and why inventing an experiment demands more than choosing a parameter on a fixed menu. Table 2 lists six levels (0–5) despite the prose saying five. Level 3 closes a loop inside a restricted domain. Table 3 compares 12 benchmarks by supervision, modality, scope and openness, with narrower openness ratings for some tasks than §6.1 suggests. The taxonomy provides no empirical proof of performance at a given level.

For Tital record which decisions were free, scripted or supplied. Replay a synthetic task with the experiment menu removed and score valid design, execution, law recovery and explanation independently. A perfect fit alone leaves autonomy unmeasured.

## 30 · [DeBardeleben v1](https://arxiv.org/abs/2610.10241v1)

The thought experiment assumes inexpensive reasoning and traces the resulting constraints through selection, access, validation and authority (§§5–9). Figure 1 reports 192 documented replacements over 80 of 126 graph record cells through October 7, 2026. Its incomplete historical log cannot establish causality. The 10,000 to 40 to 6 to 2 candidate funnel in §11 is illustrative. Its useful lesson is that each handoff should explain what uncertainty a decision will resolve and how each outcome changes the next action.

For Tital track separate budgets for generating proposals and reviewing evidence. Compare a synthetic queue of near duplicates with a policy reserving capacity for tests of shared assumptions. Measure time to detect a false premise and count verified conclusions per review slot. Preserve rejected proposals and their conditions.


## 16 · [Tie et al. v5](https://arxiv.org/pdf/2510.23045v5)

Figure 1 crosses four abstraction layers with six stages, treating experimental preparation, execution, writing and final assembly as separate tasks. Figure 4 adds a concrete sequence from layout-aware extraction through retrieval to comparable, provenance-linked table cells. The survey describes over 50 systems, while Table 1 displays 23 selected works including benchmarks. Its coverage marks do not establish successful operation, generalization, or a required agent count. Section 5 identifies uncertainty, reproducibility, transfer and accountability as open.

For Tital bind each table cell to a source revision, metric definition and experimental condition. Test a synthetic change of units and an upstream correction after a checkpoint. Require the affected comparison and draft claim to be recalculated or withdrawn, leaving unrelated claims untouched.


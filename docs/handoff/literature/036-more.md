# Review and evaluation methods for autonomous research

Reviews cover the linked main texts and selected supporting material. Proposed transfers are development tests with synthetic data.

## 998 · [Morgan et al. v1](https://arxiv.org/abs/2612.04648v1)

Section 3 and Table 1 describe 17 US scientists interviewed across disciplines. The two lead researchers coded one another’s interviews and used 120 concept codes to derive themes. Sections 4.2–5.2 and Appendix A show disagreement on ideation and writing, alongside interest in seeing what sources a tool missed, where claims came from and which files were accessed. Convenience recruitment and self-report preclude prevalence estimates or efficacy claims (§6).

For Tital, expose omissions, source dates, rejected matches and evidence limits with each synthesis. Give one synthetic question a neutral framing and a false presupposition. Compare retrieval of disagreeing evidence, attribution and correction of the premise under an unchanged access policy.

## 304 · [Hou et al. v1](https://arxiv.org/pdf/2507.15015v1)

The catalogue title matches this earlier version. Figure 2 and §3 separate initial exploration, checking whether a question can be answered, structured critique, and reconciliation including unique contributions. Tables 3–4 report TruthfulQA at 89.35% for the cited multi-expert baseline, 27.66% with unrestricted critique and 93.15% with the validity module. Imported baselines weaken causal inference. In the 42-person writing study, 41.7% preferred the full system for critical thinking with κ 0.293 (Table 6). Preference cannot demonstrate improved research skill.

For Tital, isolate answerability before revising hypotheses. Compare unrestricted criticism, a premise check and an evidence-bound challenge on matched answerable and underdetermined cases. Count valid claims lost alongside invalid ones corrected.

## 999 · [Zhang et al. v2](https://arxiv.org/pdf/2605.19156v2)

ResearchArena used three agents, 13 CS topics and three trials each. The authors inspected 117 manuscripts, their artifacts and reviews (§3). Figure 7 shows mean Claude Code scores falling from 5.45 for manuscript-only review to 4.60 with artifact-aware reviewers. Table 4 flags limited experimental coverage in 49.6% overall and plan divergence in 23.9%. Their coverage judgment includes small pilots, distinct from a formal power calculation. Reviewer identity changes too, with mean scores from 2.89 to 5.69 (Appendix G), so the score drop cannot be attributed solely to artifact access.

For Tital, reconcile every planned comparison with its executed configuration, raw metric and failure status. Under fixed reviewers, inject missing baselines and altered values into synthetic reports. Measure detection and false alarms separately for honest negative results.

## 991 · [Kumbhar et al. v2](https://arxiv.org/pdf/2608.30109v2)

Figures 1–2 and §§3–4 describe supervised initialization on 4,990 examples followed by group-relative optimization of interleaved justifications and proposed actions. Table 2’s four matched 3B model/domain contrasts average about +4.12 quality points over standard GRPO, evaluated on 50 AI and 50 materials problems. Table 6 shows losses on some general tasks despite improved averages. Appendices G, K and P document unequal training steps, paid rewards and an alternate rubric. Teacher-generated justifications and judge ratings provide no experimental validation.

For Tital, first test retrieval of observable constraint, action and outcome records locally. Compare aligned, shuffled and absent records on new synthetic mechanisms, scoring executable constraint failures and regression on unrelated tasks before considering training.

## 332 · [Rodrigues v2](https://arxiv.org/pdf/2606.21666v2)

The correction withdraws v1’s interpretation of error propagation. Those original outputs were unavailable. Three judges instead reclassified six facts in each of 1,832 outputs of a subsequent study (§§3–6). Table 2 and Figure 1 separate a broadcast effect of +0.1996 for mentioning wrong values from −0.0208 for adopting them (Welch 95% interval −0.0458 to +0.0041). New trials in Table 4 change sign depending on the judge rule. Human validation was pending, and equivalence margins were chosen post hoc.

For Tital, retain source, speaker, stance and the value actually used for a decision. Compare quoting a disputed estimate, explicitly rejecting it and computing with it despite a disclaimer. Count adopted errors, reported conflicts and unresolved cases separately. Preserve outputs for later rescoring.

## 964 · [Xu et al. v6](https://arxiv.org/html/2606.07591v6)

ResearchClawBench hides target studies, supplies data and references, and grades outputs by weighted, expert-defined evidence criteria. Table 5’s highest single-agent mean is 21.5 across 40 tasks against a reference anchor of 50. We checked an apparent discrepancy using Appendix C Table 8(a). Averaging per-task maxima across all eight configuration columns gives 25.8445 (§4.2’s 25.8). Omitting EvoScientist v0.1.1 gives 24.563 (§1’s 24.6). This suggests a version mix. On Physics_002 the newer column scores 47.4, above the 27.45 called best in §4.6. Final-report judging limits conclusions about process and novelty (§6).

For Tital, bind each aggregate and comparison claim to the exact set of versions. Add a synthetic winning configuration and verify that the frontier, named winner and narrative change together.

## 319 · [Hahn et al. v2](https://arxiv.org/html/2609.39076v2)

Algorithm 1 and Figure 1 use an EXP3 sampler with an exploration floor, selecting problems by difficulty and how informative a pairwise comparison appears. Peers judge each pair and the models train over eight iterations of 64 duels. Table 1’s first pool rises from Sparta’s 0.524 macro-average to 0.563 with adaptive GRPO. The objective and opponent schedule also change. Appendices B.3–4 and I disclose unequal ablation lengths, overlapping four- and six-model intervals on MATH and concurrent memory demands.

For Tital, test adaptive scheduling on synthetic development failures with an independent verifier and fixed budget. Keep minimum representation for rare mechanisms and replay saved sampling state. Compare validated corrections per unit cost to a uniform schedule without changing acceptance cases.

## 28 · [Yang et al. v1](https://arxiv.org/pdf/2610.11289v1)

Equations 3–10 separate contradiction, unresolved claims and claims covering all surviving states. Only after that check do background compatibility and specificity rank eligible claims. A maximin allocation targets the least-separated rival states. In Appendix H.1, four initial candidates exclude the truth, three of 44 reachable claims contain it and experiments span 73 actions. Across eight seeds and 16 starting sets, Figure 9 reports no false certifications. Precision omits abstentions. The state and action spaces and background remain fixed. Appendix F.4 does not guarantee termination, and the two natural-language case studies lack the formal validity guarantee.

For Tital, start with four wrong mechanisms, allow a new candidate, and compare experiment selection against uniform sampling with the same generator. Test empty surviving sets, persistent counterexamples and exhausted budgets. Report decision coverage, false certification and recovery time separately.

## 333 · [Xing v1](https://arxiv.org/html/2401.05799v1)

Figure 3 and §3 assign five prompts to known text-classification errors such as conditional statements, mixed targets and speaker attribution. An aggregator consumes their outputs. On SEntFiN, Table 3 reports GPT-3.5 macro-F1 rising from 63.21 to 76.93, while BLOOMZ declines from 41.87 to 40.69. Removing the dependency prompt improved average accuracy by 1.17 points on three selected datasets (Table 4), rejecting the hypothesis that every specialist helps. Unequal compute and possible exposure to older datasets limit transfer.

For Tital, derive optional checks from recorded errors such as source attribution, temporal mismatch and hypothetical claims. Remove each in turn and compare held-out synthetic evidence accuracy and latency, including neutral or unresolved cases.

## 376 · [Vu v2](https://arxiv.org/pdf/2512.17795v2)

Sections 2.2–2.5 and Figures 12–15 describe how to keep raw bits, parsed structure, mapped concepts and rule-derived statements connected while preserving the transformations. A shared ontology joins table and prose references to the same entity. The archival path captures software, dependencies and parameters alongside the data and links technical change events to research context. Section 4 explicitly leaves prototype construction and benchmarking to future work. Logical consistency cannot establish the truth of extracted premises.

For Tital, version the vocabulary, rules and transformations behind each inferred claim. Replay a synthetic table under an altered unit mapping, then remove the original schema. A successful replay must recover the original result from pinned inputs or declare the missing dependency before reusing that claim.

## 969 · [Nguyen and Ahmadi v1](https://arxiv.org/pdf/2606.25057v1)

Sections 2–4 and Tables 1–4 distinguish writing a critique from predicting scores. The comparison of prompting, tuning, retrieval and feedback links each to a different source of error. Supervised reviewers can inherit venue preferences, retrieval can conceal uncited predecessors and preference training can reward politeness. Table 3 lists 92,000 reviews for ReviewMT drawn from one conference. That scale leaves cross-discipline reliability open. Sections 5–9 discuss governance and label uncertainty. This is a survey without a pooled estimate of defect detection.

For Tital, score whether a critic locates a seeded methodological defect and cites the affected passage. Independently vary prose polish, evidence coverage and numerical reviewer opinion. Record unsupported objections, abstention and score changes on otherwise identical synthetic manuscripts.

## 981 · [Li et al. v1](https://arxiv.org/pdf/2609.08196v1)

Qiushi v0.8 records evidence, unresolved work and the next action across exploration, execution and reporting. An external language model scores joint support in reports, code and files (§§2–4). Recomputing Table 10’s forty fractions yields task mean 0.81594, standard error 0.018745, and 416/507 items. Only four tasks meet every criterion. Section 8.2 includes idea_20 among perfect cases despite Table 10’s 16/17. Sixteen tasks miss statistical support or repeats (§6.2). Missing process records appear as zeros in Table 12. These observational results leave the effect of repair effort and scientific originality unresolved.

For Tital, reserve repeats and ablations before repair begins. On interrupted synthetic runs, distinguish process termination from evidence coverage. Recompute aggregate and per-case labels from one ledger and require actual artifacts for each met item.

## 374 · [Hu et al. v2](https://arxiv.org/pdf/2604.00835v2)

Sections 3–5 separate frozen-model plans, learned demonstrations and sequential policy optimization. A plan can dispatch independent executable steps in parallel, with replanning when observations invalidate a dependency. Equation 1 scores a candidate call through reduced token loss. That proxy can miss the scientific value of discovering a contradiction. Tables 2–4 separately classify valid invocations, completed tasks and reliable state changes. The survey mentions over 16,000 APIs in ToolBench but offers no common-budget intervention isolating the best architecture.

For Tital, compare a fixed dependency graph and event-triggered replanning under equal budgets. Change one synthetic tool's return schema mid-run. Count valid calls, correct final units, unnecessary repeats and whether stale dependent results survive a restart.

## 329 · [Kota v1](https://arxiv.org/pdf/2605.30802v1)

Three models share cached, date-filtered evidence for 1,189 retrospective binary questions. Tables 3–5 report 83.43% weighted independent accuracy and 76.11% after deliberation. The weighted and majority votes differ on eight items (p = .070). Section 3 names GPT-5 nano where Table 3 lists GPT-4o. Table 5 labels 117 one-sided successes as weighted, matching Table 4’s majority row. Appendix A’s first-round templates differ and §4.4 reports just 45 harmful and 43 corrective revisions. Attributing the entire gap to persuasion is unsafe.

For Tital, freeze the same independent votes before any second round. Log source overlap, answer flips, unresolved cases and exact paired IDs. Give every reviewer forecasts without observations and require explicit missing evidence even under unanimity.

## 331 · [Petrovic et al. v1](https://arxiv.org/html/2507.15025v1)

Sections III–VII pair a manually curated review of roughly sixty sources with NotebookLM-assisted tabulation. Table II links narrative scenarios, parameter ranges and concrete simulations. Tables III and VI compare intermediate models with direct code generation and diagram extraction. The visual hallucinations heading in VIII-B has no accompanying analysis. Section XII’s partner survey reports nine respondents, just one using these tools for requirements. It cannot establish that privacy caused this adoption gap or that formal intermediates improve outcomes.

For Tital, bind each executable experiment to a structured specification and an original evidence location. Change a range endpoint only in a synthetic figure, then measure whether a conflicting text value blocks execution and preserves both versions for inspection.

## 325 · [Zou et al. v1](https://arxiv.org/pdf/2608.06865v1)

Figures 3–4 and Tables 2–5 show four independent observers and a judge with optional access to the original video. Joint supervised training followed by reward optimization on the judge gives reported F1 53.28 with frames and 51.01 without on twenty unseen generators. Labels helped construct training explanations. Appendix B’s explanation scores fall under reward optimization on the video condition. Metric convention matters. With Table 6’s 1,920 positives among 7,636 cases and recall 81.82%, treating 69.87% as ordinary accuracy implies F1 around 57.7%. Balanced accuracy approximately reconciles the reported numbers, an inference requiring confirmation.

For Tital, test the judge with and without raw source passages, hiding labels from observers. Retain confusion counts, specify averaging, and score evidence fidelity separately from verdicts on unseen families.

## 301 · [Huang et al. v1](https://arxiv.org/pdf/2609.29701v1)

Sections 2–5 describe immutable proposals, evidence IDs, falsifiers, critiques and revisions with a four-part automated reasoning rubric. Across 210 simulated runs, the rubric’s correlation with total return was .0265. For 105 paired changes it was .0114 (Appendix B.1). Table 16 reports stronger evidential scores but weaker logical validity under structured prompting. Several configurations include only two or three scenarios. Table 11’s intervention labels for A8 and A10 conflict with its caption and §3.4. Historical overlap and shared prompt and judge criteria constrain inference.

For Tital, record the initial conclusion and evidence IDs before discussion. On synthetic cases with known mechanisms, score unsupported causal upgrades, retained dissent and held-out prediction separately. Reject a controller promoted solely by gains on its own rubric.

## 379 · [Chen et al. v2](https://arxiv.org/pdf/2508.02744v2)

Sections 3–4 and Figure 14 connect role design, routing, knowledge sources and reflection to six stages from input processing through visualization. Section 3.4 distinguishes local retries from historical rollback and metric-driven adaptation. Table 5 lists 540 DSBench and 102 ScienceAgentBench tasks. Section 5 warns that isolated operations and regular templates can hide errors propagating across stages. The proposed data diagnostics and dependency graph in §6 remain research directions without comparative performance estimates.

For Tital, deliberately introduce a many-to-many merge upstream of a correct statistic. Test whether the system detects changed row multiplicity, rolls back to the causal stage and invalidates all dependent results while preserving successful unrelated work and the failed attempt.

## 351 · [Sun et al. v2](https://arxiv.org/pdf/2412.14222v2)

Table 1 distinguishes interaction mode, planning, correction and extension. Sections 3.6 and 4 show LAMBDA retrieving documented routines and executing code with parameters adjusted for a request. Figure 7 demonstrates residual testing and bootstrap intervals. The case studies illustrate workflows with partial transcripts. A reproducibility issue appears between §4.1 and Table 2’s 4,898 × 11 description and Figure 5’s actual 6,497 × 13 input. Section 9.3 filters 1,599 red observations from the combined file. Replaying an identical seed on the wrong population would answer a different question.

For Tital, persist observed schema, cohort definition, selection counts, parameters and seed. Replay a synthetic resampling run where two files share a name and differ by one subgroup. Block silent substitution before a cached interval can be reused.

## 390 · [Matter v1](https://arxiv.org/pdf/2612.11415v1)

Sections 3–5 and Appendices E.7, F and I separate structured tool selection from validated local computation. The 0.7.1 numerical suite reports 1,632 passing validation tests alongside 82 recorded deviations among 475 reference-linked entries. Monte Carlo checks pass 95/98 scenarios, retaining two coverage misses and a conservative test. The 0.7.2 interface gets 230/240 rubric points across eight conversations with one model. In §4.3 a different example reports a valid test on the wrong regression’s residuals. Tool correctness alone leaves target selection and causal interpretation open.

For Tital, require diagnostics to name a specific fitted model, dataset version, residual vector and optional settings. Test a swapped residual vector and a silent covariance default. Evaluate numerical agreement, simulated coverage, tool selection and interpretation independently.

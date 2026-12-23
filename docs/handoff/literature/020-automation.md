# Automated research and execution

These reviews cover the main text of each linked version. Evidence locations highlight selected findings and supplemental checks. The Tital experiments proposed here are synthetic development tests. They confer no independent scientific acceptance.

## 55 · [Zhu et al. v2](https://arxiv.org/pdf/2506.01372v2)

Sections 2–7, Figures 2–4, Tables 1–3 and Appendices A–B. This position paper compares distinct benchmark measures and applies DeepReviewer-14B to 28 public reports from five systems. The judge flags experimental weaknesses in all 28 and reproducibility problems in 20. The sample is potentially curated and the study does not rerun all 28 experiments. The 1.8% PaperBench example concerns an execution subtask for one model. Figure 4’s 46,900 seconds assumes a 12-hour experiment and hypothetical model throughput.

For Tital store a planned falsifier, executable artifact, run outcome and independent result check separately. Exercise a plausible proposal with missing code, executable code producing the wrong result and a valid negative result. Only the last should update the scientific record as evidence. Preserve the first two as implementation failures.

## 54 · [Liu et al. v2](https://arxiv.org/pdf/2605.20025v2)

AutoResearchClaw, Sections 3–5, Figures 1–2, Tables 2–6 and 11, Appendices A and D–J. A 23-stage pipeline checkpoints typed outputs. Three roles and a synthesizer critique hypotheses and results. Repairs generate persistent lessons ranked by severity and age. A read-only registry checks reported numbers per condition. On 25 topics the strict scores are 0.648 assisted, 0.596 autonomous and 0.419 for AI Scientist v2. Intervention scripts stand in for people. Table 3's 87.5% is seven accepted out of eight valid attempts from ten. In a separate best-of-three comparison, removing verification raises apparent acceptance from three to five, three of which contain unrecorded numbers.

For Tital require two distinct checks. Reconstruct each quantitative claim from its run, condition, seed and metric. Then assess whether the experiment could discriminate the hypotheses. In T10, 51 logged keys masked identical outputs. Test copied conditions and a genuine null with working positive controls. Preserve both. Transfer only the diagnosed implementation fault as a scoped repair lesson and verify that future retrieval of that lesson never changes the acceptance threshold.

## 69 · [Moukpe, Aryal and Kenney v1](https://arxiv.org/pdf/2608.19653v1)

DeltaML-Bench, Sections 3–6, Figures 1–3, Tables 1–8 and Appendix B.3–B.5. Agents try to improve published baselines in 48 existing repositories. The ARG scaffold searches branches, reflects on failures and manages context. Moving GPT-5 ARG from four six-hour runs to two twelve-hour runs raises per-attempt success from 33.9% to 49.0% while task coverage drops from 62.5% to 56.2%. Both allocation dimensions change. Six of eight configurations have a zero median normalized score. This score floors regressions at zero. Integrity audit sensitivity is unknown.

For Tital keep signed differences, completed runs, invalid submissions and per-topic reach distinct. Compare branching and retry policies under equal actual compute on fixed synthetic tasks. Inject a stale metric artifact and a clean regression. Verify the former is rejected and the latter retained. Resample whole tasks to avoid counting retries as independent experiments.

## 72 · [Bai et al. v1](https://arxiv.org/pdf/2602.18458v1)

MechEvalAgent, Sections 2–6, Figures 1 and 6–7, Table 1 and Appendices A–B. Across 30 interpretability projects a fresh session attempts replication without seeing the report, followed by a separate comparison. The evaluator identifies 67 of 87 human findings and raises 51 other issues. These extras still need adjudication. Agreement above 80% by dimension masks just 30% agreement on method transfer for replication tasks. One expert per repository judges the first run. The authors observed prohibited code edits by the evaluator.

For Tital replay immutable inputs in an isolated copy, block access to reported outcomes and compare source digests before accepting outputs. In the acronyms example the first 20 examples gave 0.66 versus 0.72 on all cases. Test a hidden prefix filter and require a sample-scope mismatch even when the rerun improves. Preserve human-only issues as unresolved until checked.

## 80 · [Gandhi et al. v2](https://arxiv.org/pdf/2504.20117v2)

ResearchCodeAgent, Figure 1, Tables 1–4, RQ1–3 and Listings 7–8. Three recent steps and a condensed log guide adaptive edits to supplied starter code. The controller blocks repeated actions and empty diffs. Across four settings spanning three methods, 46.88% of attempts run without errors and 25% improve performance. The separate top quality bin also contains 46.88%. The claimed 57.86% time saving comes from edited and repaired line counts. Table 4 reports 31.93% for prescribed plans, conflicting with 51.93% in RQ3. Listing 8 mentions FLAG inside a YONA task.

For Tital check method identity across the plan and input descriptions before editing. Replay conflicting instructions, unchanged files, unexecuted changed branches and an executed null. Require distinct diagnostics, measure elapsed cost directly and bound repeated actions by whether the underlying evidence changed.

## 94 · [Feng, Ye and Fan v1](https://arxiv.org/pdf/2512.04716v1)

AI Fluid Scientist, Sections 2–5, Figures 1–3, Table 1 and the appended manuscript §2.1.1. Human selection precedes automated planning, hardware, analysis, judgment and writing. In the assisted study a missing passive control motivates a revised grid. The empirical fit on 148 configurations gives R² 0.7958 without establishing extrapolation. In §3.4 the five listed campaign sizes add to 314, including a repeated sweep, despite the reported total of 222. The generated manuscript gives a 3 m test length versus 1 m in §2.1. The authors acknowledge optimistic judgments.

For Tital simulate a response surface with a narrow sign reversal. Require a passive baseline and a reserved range before endorsing a fitted relationship. Validate the generated report against the instrument specification and reconcile attempted runs, repeats and unique settings before closing the hypothesis.

## 99 · [Gandhi et al. v2](https://arxiv.org/pdf/2411.07464v2)

BudgetMLAgent, Sections 2–6, Figure 1 and Tables 1–2. A planner calls specialized workers and uses a common five-call limit for escalations and expert requests. On 11 selected MLAgentBench tasks its expert configuration averages 32.95% success with recent context, 26.14% with log retrieval. Retrieval helps CIFAR-10 (37.5% to 75%) but hurts vectorization (75% to zero). The baseline token costs are estimated, the largest datasets excluded and the quoted discount depends on historical free access.

For Tital compare recent-only, full-log and scope-filtered memory under identical action limits. Record conflicting and irrelevant recalled entries for each task family. In a synthetic replay enforce one shared allowance across retries, resumed jobs and expert requests. Keep paid routes disabled even on repeated format failures.

## 71 · [Abdelmoneum, Beneventano and Poggio v1](https://arxiv.org/pdf/2604.20622v1)

pAI/MSc, Sections 2–7, Figure 1, Tables 1–3 and Appendix D. The graph distinguishes 23 specialist roles from 30 nodes. A user supplies the hypothesis. Prior-art checks can send it back for reformulation. Theory and experiment share a decomposition and meet at defined checkpoints. Review caps scores at four for any of five blockers. SQLite supports stage restarts without assuring identical effects. Ten interventions is a design target. Table 7 leaves scientific benchmarking, citation accuracy and experimental isolation unresolved.

For Tital isolate initial predictions from the experimental track until both artifacts are frozen. Test a known equivalent under a different name, a disagreement at merge and a crash after evidence commit. Require explicit disagreement and no duplicated run, citation or cost on restart. Report operational success and claim validity independently.

## 97 · [Liu et al. v2](https://arxiv.org/pdf/2610.04074v2)

IdeaScientist, Sections 3–6, Figures 1–4, Table 1 and Appendices D–E, G–H. One role identifies a local gap, another retrieves mechanisms from other fields, a third writes falsifiable proposals. Each has its own GRPO-trained adapter. Of 14,977 post-cutoff targets, only 277 are test examples. On Qwen the judge gives 60.6 to DeepScientist, 73.5 to the structured base and 74.6 after training. The trained versus base human preference difference is inconclusive. Retrieval dates cannot remove model memory. No downstream experiment verifies the predicted gains.

For Tital begin with a structured memory of gap, mechanism, assumptions, counterexample and prediction. Compare domain-only search with cross-domain mechanism search before considering training. Include a familiar mechanism under alien vocabulary and a tempting analogy whose necessary condition fails. Score correct transfer and correct rejection separately from proposed novelty.

## 95 · [Yamada et al. v1](https://arxiv.org/pdf/2504.08066v1)

AI Scientist v2, Sections 3–7, Figures 1–3, Appendices A and C.1.2. An experiment manager passes selected checkpoints through prototype, tuning, research and ablation. Replication uses new seeds and aggregation reuses results. Humans picked three ideas from about forty and the best complete output per idea. One selected negative-result manuscript cleared workshop review and was withdrawn by arrangement. A ten-generation audit found about 57% test overlap in a synthetic setting. An attention model's 100% accuracy fell to 56% with a changed operand range.

For Tital record all branches, who chose them and the source runs of aggregates. Generate disjoint structural families and harder parameter ranges, separately auditing exact collisions and transfer. Verify that figure captions match recorded signs and that a selected run cannot stand for the average of all attempts.

## 56 · [Yang et al. v2](https://arxiv.org/pdf/2505.14738v2)

R&D-Agent, §§2–6, Algorithm 1, Figures 2–3, Tables 2–4, Appendices A and C.2. A research agent diagnoses bottlenecks, proposes independent branches and then samples shared ideas. A development agent debugs on subsets before rescoring finalists on a common split. External retrieval from 85 other competitions changes medal rate from 35.1% to 32.0% overall and from 22.2% to 26.7% on hard tasks. The separate component ablations use selected competitions and single comparison runs. Their effects need replication.

For Tital track internal branch memory and external precedent independently. On synthetic tasks with varying novelty, test all four combinations at fixed cost. Verify with a rare counterexample absent from the debug subset that passing a small run cannot unlock a scientific conclusion.

## 58 · [Seo et al. v5](https://arxiv.org/pdf/2504.17192v5)

PaperCoder, Sections 3–5, Figures 2 and 5, Tables 6, 8, 15 and 18, Appendix C. Planning produces dependency order and configuration, then per-file analysis precedes generation. On selected ICML papers the reference-based score drops from 3.40 to 3.13 with architecture alone and rises to 3.60 after ordering. The full rubric score is 28.46% on ten PaperBench papers. One runnable implementation uses a suspect loss. The five printed repair percentages average 0.966% by arithmetic mean, differing from the claimed 0.81%. Inputs are text only.

For Tital trace each required operation to its source and configuration. Test a runnable implementation with a wrong objective, an absent preprocessing step and a figure-only parameter. Recompute printed aggregates from component rows and flag uncertainty before silently filling any missing detail.

## 73 · [Chin v1](https://arxiv.org/pdf/2605.10224v1)

InfoMiner, §§3–8, Equations 3–5, Figures 1–3, Algorithm 4 and Tables 3–6. Hypotheses organize search. An entity filter checks documents and facts. Missing observations and missing logical links trigger bounded follow-up. Section 6.1.5 explicitly identifies simulated performance estimates. The 0.75 to 0.86 completeness change cannot establish an observed benefit. A 7.8% stage share and a 30.8% runtime increase have different denominators. The author describes confidence as heuristic and reports no automatic refresh.

For Tital store evidence origin, observation time and applicable period. Test two entities with identical names, syndicated copies, and a later source reporting an earlier state. Count independent provenance once and preserve unresolved links. Require separate labels for simulated, observed and inferred values before any derived claim can be reused.

## 52 · [Zheng et al. v3](https://arxiv.org/pdf/2505.13259v3)

From Automation to Autonomy, §§2–6, Figures 1–2, Tables 1 and A3 and Limitations. The survey maps six scientific activities onto three levels of delegated responsibility. Its six highest-level entries span human redirection, automated internal critique and tree search. The authors still identify choosing subsequent research directions and sustained learning across studies as open problems. Their selection emphasizes autonomy and supplies no controlled evidence that a particular agent count improves accuracy.

For Tital record who set the goal, chose a test, authorized execution, interpreted results and initiated follow-up. Compare a fixed script, an adaptive plan and a human-directed change on identical synthetic surprises. Require traceable reason and evidence for each replan. Report delegation separately from successful hypothesis correction.

## 91 · [Tang et al. v1](https://arxiv.org/pdf/2505.18705v1)

AI-Researcher, Sections 2–7, Figures 2–5 and 10, Tables 1–5. Analysts link formulae to code. A coder and advisor iterate before manuscript synthesis. Claude-series implementation completeness reaches 93.8% while judged correctness averages 2.65/5. In Table 2 comparable rates range from 13.64% to 81.82% across judges using a threshold that permits a score of −1. Table 1 lists six open tasks, the prose five. Section 6 describes loss of requirements across summaries and missing diffusion components in a runnable transformer.

For Tital keep each obligation in durable storage with a source span, implementation location and behavioral assertion. Drop one requirement from a synthetic summary, resume work, and ensure an otherwise runnable result remains incomplete until the missing behavior has been tested.

## 61 · [Takagi v1](https://arxiv.org/pdf/2312.03497v1)

Speculative Exploration, §§2–6, especially 3.1.2, 4.1.4 and 5.1.3. This conceptual paper treats research as revising justified beliefs. It distinguishes a system's own unknowns from gaps in public knowledge. Question formation, hypothesis generation and verification recur inside larger investigations. A negative result can implicate the hypothesis, auxiliary assumptions, measurement or their combination. No implemented system or empirical gains are reported.

For Tital attach each prediction to assumptions, observations and a verification method. Simulate identical residuals from two causes, a broken sensor and a wrong prediction. Require a discriminating check before updating the parent claim. Ensure a local retrieval miss creates a search obligation without a novelty claim.

## 60 · [Luo v2](https://arxiv.org/html/2607.12301v2)

XScientist, Sections 3–7, Figures 1–3, Tables 2–5 and Appendices A–D. Each correction links to its predecessor. Parent checkpoints define ordering and evidence requirements differ between traceability, replay readiness and verification. On 20 intact runs with six paired fault types, the combined checks reject 120/120 changed packages and accept all controls. Git and complete hashes match detection. The useful addition is a typed location and reason. The study tests neither long-run recovery nor scientific validity. The matched tasks have mixed results.

For Tital retain failed attempts and opposing findings on merge. Test a cycle, a missing parent, an edited script with identical output, a valid representation change and a changed claim bound to an unchanged result. Require distinct diagnostics and an actual replay receipt before asserting reproduction.

## 63 · [Cui et al. v1](https://arxiv.org/abs/2608.12788v1)

ARAC-Bench, Sections 3–5, Figures 1–2, Tables 3–6 and the theme breakdown in Appendix A. Review-derived criteria score proposal, implementation and synthesis separately, supplying reference inputs from earlier stages. The top total is 67.9/100. Correlation with ten doctoral candidates' aggregate rankings is weakest for experiments (0.6606). Removing a hint reduces the reported mean idea score from 14.02 to 11.14. These isolated stages cannot measure downstream propagation of an initial retrieval error. Original citations can omit valid alternatives.

For Tital compare an uninterrupted synthetic workflow with runs supplied verified intermediate artifacts at one boundary at a time. Include an uncited but sufficient alternative and hide solution hints. Locate the first failing stage and measure residual downstream error without treating reference agreement as a scientific verdict.

## 89 · [Moss v1](https://arxiv.org/abs/2504.03424v1)

AI Cosmologist, Sections 3–6, Equations 8–12 and Figures 2–4. Six roles plan, code, execute, analyze, synthesize and retrieve literature. Twenty initial ideas and five rounds of three refinements plus three alternatives yield 50 attempts per dataset. The Galaxy Zoo public leaderboard RMSE reached 0.07235 after repeated public feedback. The private comparison is described separately. Two well-specified tasks give limited evidence for independent question formation or transfer. The two separate generated manuscripts are outside this main-text assessment.

For Tital divide a fixed synthetic search budget between improving leaders and probing untested mechanisms. Compare with refinement alone on a shifted test distribution. Record branch coverage and feedback exposure and prevent the final holdout scores from entering the next planning cycle.

## 87 · [Roth et al. v1](https://arxiv.org/abs/2607.01366v1)

Auto-FL-Research, Sections III–VII, Algorithm 1, Tables I–VI and Figure 5. Each profile fixes the scoring route, permitted edits and budget. Literature consultations during stalls are logged separately. Five-seed checks support improvements on nine of eleven task profiles. The selected CelebA candidate falls below baseline on repeat. A fixed-architecture control outperforms the literature-enabled Camelyon16 configuration. Of two validation-selected tests only FEMNIST keeps an advantage on withheld cases. Post-selection intervals are descriptive.

For Tital compare a literature-inspired mechanism to same-budget tuning on synthetic tasks. Lock evaluation outside editable code. Store selection, paired repeats and withheld outcomes separately. If a simpler control explains the gain, preserve the observation, revise the attribution and invalidate downstream explanations that relied on it.

## 85 · [Zheng, Pan and Lan v1](https://arxiv.org/abs/2610.22948v1)

The 9A framework describes three dimensions each for organization, coordination and evaluation. Table 1 separates the actors doing work from those authorizing consequential decisions in three existing systems. Figure 2 retains objections and deferred decisions alongside evidence. Section 2.1 explicitly mentions Elicit for search and extraction, without testing its architecture. Sections 5–6 and Table 2 propose measuring scientific value, compute and human effort jointly. This is a conceptual proposal with an example implementation and no controlled estimate of benefit.

For Tital, persist the authorization scope, remaining objections and rationale with each transition. Compare an independent critic against extra direct analysis under matching compute, tracking missed contradictions and repair time. Verify that resumption preserves a deferred decision without silently promoting it.


# Planning and evidence checks

The following cards refer to the indicated preprint revisions. Reported outcomes belong to the original studies. Each decision proposes a development test for Tital.

## 201 · [Choi et al. — ReAcTree v1](https://arxiv.org/html/2511.02424v1)

Sections 4–5 use local subgoal traces as examples and share current observations across a tree. On WAH-NL with Qwen 2.5 72B, Tables 1 and 4 report 61% goal completion with both memories against 31% for ReAct with working memory. Sequence plus fallback also achieved 61%, versus 46% for sequence alone. On unseen ALFRED scenes the full method’s advantage narrowed to 39.83% versus 39.10%. Timing used only 19 common successes. Wrong decompositions remained hard to revise.

**Decision.** Save the current subgoal and alternative evidence sources separately from retrieved examples. Simulate a failure of the primary source after restart. Compare a fallback to full replanning in completed evidence requirements and compute, retaining failed branches. Require all mandatory tests even when most branches succeed.

## 202 · [Zhu et al. — SYMPHONY v1](https://arxiv.org/pdf/2601.22623v1)

Sections 3–4 schedule heterogeneous agents by past utility and exploration, discount uncertain node scores and share a bounded buffer of failure reflections. Table 5 reports HotpotQA exact match of 0.59 with the small-model pool, 0.45 without sharing and 0.51 without scheduling. In Figure 2 the three-model pool produces four distinct branches more often than single models. Distinct text can still express a single unsupported assumption. Section 4.2 uses immediate oracle feedback and Appendix J acknowledges tuning and feedback dependence. These comparisons do not identify an optimal agent count for scientific work.

**Decision.** Compare one retrieval strategy with a budget-matched mix of lexical, structural and counterevidence searches. Collapse branches using their cited inputs and testable predictions. Measure unique verified evidence gained per query and whether shared failure notes amplify a false premise.

## 203 · [Shi et al. — MC-DML v1](https://arxiv.org/pdf/2504.16855v1)

Algorithm 1 adjusts tree-search priorities using the last transition plus up to three failure reflections associated with the same root. In Table 4, removing cross-trial reflections reduces the mean score from 48.66 to 38.33 on Zork1 across three runs. On Ztuu, removing adaptive depth has the larger effect, reducing 23.67 to 7.8. The nine-game study assumes admissible actions and replayable state, with the ablation limited to four games. Section 6 notes that distant clues can fall outside the observation window.

**Decision.** In synthetic planning, retain unsuccessful attempts under a checkpoint and identify missing prerequisites. Compare fixed depth, adaptive depth and failure reminders separately. Include a delayed control observation and a second scenario where the earlier failure condition has been resolved. Measure missed prerequisites and stale exclusions.

## 204 · [Mondal et al. — Modular Agentic Planner v5](https://arxiv.org/pdf/2310.00194v5)

Figure 1 and Algorithm 1 split action proposal, constraint checking, prediction, evaluation, decomposition and completion. In §4.1 removing the monitor produced 31% invalid moves on the three-disk task versus zero for the other ablations. Table 1’s version without tree search solved 27.4% of Mystery Blocksworld versus 10.6% for chain-of-thought. Transfer from Hanoi yielded just 6.6% in Table 3. Constraints can remove invalid steps while leaving difficult tasks unresolved. Single-run PlanBench scores and task-specific prompting limit generalization.

**Decision.** Implement independent executable checks on source existence, experiment validity and task completion. Inject an invalid dependency, then a valid but insufficient plan. Check that Tital catches the former and keeps the latter unresolved. Report invalid actions and correct scientific conclusions separately.

## 205 · [Fan et al. — SGA-ACR v2](https://arxiv.org/pdf/2511.20993v2)

Section 4 separates entity descriptions from prerequisite graphs, requests revisions after critique and awards a bonus once per achieved subgoal per plan. Table 2 reports a geometric Crafter score at one million steps of 17.6% versus 15.8% with text retrieval, 13.9% without the critic and 15.5% with repeated bonuses. The graph derives from a manual and implementation code. Unknown prerequisites in scientific work could invalidate a plan even with accurate execution tracking.

**Decision.** Store each completed prerequisite with its observed change and immutable evidence ID. Replay the same event after an interruption, then introduce a genuine correction. Check for a single credit, reopening dependent work on correction and no improvement in support from repeated retrieval.
## 206 · [Zhou et al. — Language Agent Tree Search v3](https://arxiv.org/pdf/2310.04406v3)

Section 4.2 searches alternative actions, combines model judgment with repeated action counts and records failed trajectories with feedback. For 100 HotPotQA questions, Table 8 gives 0.63 exact match versus 0.58 without reflection and 0.42 with depth-first search. Section 5.1 supplies correctness feedback after each answer. Such a signal is unavailable for a novel hypothesis. Table 9 also conditions token consumption on success, leaving expected spending on failures uncertain.

**Decision.** Branch only on reversible synthetic queries. Compare retrieval with and without stored errors at equal total cost, including exhausted branches. Hide answer labels from the entire planner. Use logged contradictions as feedback and score the final claims against the labels after execution.
## 208 · [Zhang et al. — SPIRAL v1](https://arxiv.org/pdf/2512.23167v1)

Figure 2 assigns proposal, predicted observation and critique to three prompts on a shared model. Table 3’s DailyLifeAPIs result with Maverick is 83.61% versus 67.39% for LATS in a cascade after initial failures. This measures planning. Appendix H leaves validation against actual tools open. In Table 7, six of twenty inspected failures violate ordering or dependencies, even when individual operations look plausible. Three stop early.

**Decision.** Mark proposed outputs as hypothetical and require typed, observed inputs at execution. Give a mock planner a persuasive forecast for an analysis whose control data are missing. Reject any completion, then supply the control and verify that the dependency order is respected.
## 210 · [Luo et al. — GlobalRAG v4](https://arxiv.org/pdf/2510.20548v4)

Section 3 aligns the dependency structure and meaning of subquestions with a teacher plan and separately rewards intermediate answers. In Table 2 removing the intermediate reward lowers 2Wiki exact match from 42.3 to 34.7. The semantic reward is less consistent. Removing it improves Bamboogle F1 from 49.3 to 51.4. The limitations section identifies single-reference supervision and the inability to repair a faulty initial decomposition during retrieval.

**Decision.** Record which earlier answer each retrieval query actually used. Replace an intermediate entity with a plausible namesake in a synthetic chain. Test whether Tital revises dependent queries, retains independent results and accepts a valid alternative route. Measure recovered evidence paths and final conclusions separately.
## 211 · [Wang et al. — DyFlow v1](https://arxiv.org/pdf/2509.26062v1)

Algorithm 1 builds one stage at a time, reads keyed intermediate outputs and revises the next stage after execution. The trained designer learns from expert plans and whole-trajectory preference labels. With the same Phi-4 executor, Table 4 reports an average of 61.45 versus 56.48 for a single planning stage. Whole-run labels can discard a correct subgraph when a later step fails. Appendix E explicitly excludes database and search integration, limiting direct inference about evidence recovery.

**Decision.** Keep a verified extraction even if later analysis fails. Inject a faulty summarizer after successful extraction and compare targeted revision with full restart. Measure recomputation, corrected conclusions and false rejection of valid evidence.

## 212 · [Huang et al. — Understanding the planning of LLM agents v1](https://arxiv.org/pdf/2402.02716v1)

Sections 3–7 compare advance and interleaved decomposition, alternative plans, external solvers, feedback and memory. They distinguish updates to retrieved records from learning model parameters. In Table 2, one Reflexion retry increases ScienceWorld average reward from ReAct’s 15.05 to 19.39 while reported expenses rise from $356.03 to $724.48. Section 8’s experiment covers six prompt methods with one model. It cannot resolve the relative merits of retrieved versus trained memory, or whether extra computation alone accounts for the gain.

**Decision.** Compare no retry, a fixed retry and adaptive correction on identical synthetic tasks. Hold total operations constant. Record the first erroneous step and count successful repairs, repeated failures and damage to previously valid steps.
## 213 · [Bai et al. — TwoStep v2](https://arxiv.org/pdf/2403.17246v2)

Section III generates helper goals, solves individual plans symbolically and updates shared conditions before scheduling independent steps. Table I reports mean lengths of 58.9 versus 57.1 for expert subgoals on sixteen examples. In Table II the embodied comparison yields 129.8 steps versus 129.0 for a single agent despite fewer planner timeouts. Coordination can consume the savings. Algorithm 1 uses a heuristic beyond two agents, with deterministic state assumptions and single-agent fallback.

**Decision.** Parallelize extraction only where inputs can share an immutable snapshot and writes are disjoint. Compare one, two and four workers under injected conflicting updates. Require serially consistent results and report wall time, wasted actions and stale writes.
## 215 · [Kwon et al. — Multi-level goal decomposition v2](https://arxiv.org/pdf/2409.19250v2)

Sections III–IV decompose a goal, solve each segment symbolically or search a fixed tree built from sampled plans, and prune invalid prefixes. Figure 3 and §V.B give 100% validated symbolic success versus 88.2% average for sampled-tree search on Gripper-new. Sampling was faster in Barman-new but slower in the other two domains. Routing is empirical. Section V.D documents execution failures even after symbolic validation, including inaccurate initial observations.

**Decision.** Solve small prerequisite sets by deterministic enumeration and track when a wider search becomes worthwhile. Deliberately omit the only valid action from sampled plans and corrupt the initial state separately. Measure recovery under each failure and distinguish missing candidates from infeasible goals.
## 216 · [Chen et al. — ARMAP v1](https://arxiv.org/pdf/2502.12130v1)

Sections 3.2–3.4 infer a goal from an observed trajectory and train a separate scorer against altered trajectories. On seen ScienceWorld tasks, Table 3 reports 28.3 with tree search and a trained scorer, 26.5 with a prompted judge, and 18.6 for a supervised policy. The policy comparison also changes the generation system. Appendix A.5 documents missed constraints. Redefining a research goal retrospectively could falsely reward a failed attempt.

**Decision.** Freeze the original question and generate paired synthetic traces differing in one condition, such as a missing comparator or incorrect unit. Compare a local ranker against fixed rules on unseen conditions. Require any mandatory violation to veto completion regardless of rank.
## 220 · [Chittepu et al. — ML-Tool-Bench v3](https://arxiv.org/pdf/2512.00672v3)

Sections 4–5 use named objects visible only along one search path, stage conditions verified against objects and logs, and stage-specific tool lists. Tables 2–3 cover six official splits. Shaped rewards achieved median valid-run frequency 0.70 versus 0.65 for hierarchical search, while median leaderboard percentiles were 18.32 versus 20.80. Validity and quality can reverse the ranking. Tool assignments were manually reviewed, rollouts used immediate reward and direct code generation beat both approaches in §5.2.

**Decision.** Persist versioned artifacts per branch. Run two synthetic pipelines that reuse an output name with incompatible data and interrupt between steps. Check isolation and resume against a scripted baseline. Report valid analyses and scientifically correct estimates separately. Fit transformations only on training data.
## 221 · [Zhuang et al. — ToolChain* v1](https://arxiv.org/pdf/2310.13227v1)

Sections 3.2–3.3 prioritize action sequences by similarity to remembered successes, sampling frequency and estimated remaining work. Table 2 reports ToolBench success of 68.5%, 40.3% using future cost alone and 62.3% using cumulative cost alone. The method extends memory with successful plans during evaluation. Scores can therefore depend on item order. Its learned estimates also lack a lower-bound guarantee for optimal search.

**Decision.** Freeze a development memory snapshot before comparing planners. Reverse task order, rename operations and include a rare mandatory check missing from familiar paths. Log missed checks, search cost and order effects. Reserve exploration for unfamiliar actions with valid prerequisites.
## 223 · [Zhang et al. — WebUncertainty v2](https://arxiv.org/pdf/2604.17821v2)

Section 3 switches between an explicit plan and choosing the next subgoal, then adjusts exploration using self-reported action confidence and its entropy. Figure 3 reports Qwen-Max success on 129 selected WebVoyager tasks of 63.6%, 58.1% with implicit planning alone and 54.3% without action uncertainty. The selection excludes open-ended tasks. Table 4’s success falls to zero at the strictest evaluation threshold. Confidence-derived quantities need independent calibration before interpreting them as distinct kinds of uncertainty.

**Decision.** Test missing observations separately from conflicting valid measurements. Compare extra retrieval, competing explanations and abstention under a fixed budget. Report calibration and confidently wrong completions when a misleading source is repeated.
## 224 · [Lobo et al. — StructuredAgent v1](https://arxiv.org/html/2603.05294v1)

Sections 3.1–3.4 pair explicit all-required and alternative branches with local repair and a candidate-by-constraint table. On complex shopping tasks, Table 1 gives human success of 63.3% with memory against 58.3% without it. Automated averages on easy shopping drop from 83.3% to 78.3%. With Claude 3.7 on hard tasks the advantage disappears in Table 3. Figure 8 also exposes evaluator disagreement on ambiguous constraints.

**Decision.** Track each candidate’s supported, contradicted and unknown requirements with immutable source references. On simple and compound questions compare this table with flat notes. Reject combining evidence from different candidates to satisfy a conjunction. Test exhaustion of alternatives and preservation of failed paths.
## 225 · [Soemers et al. — Real-time Monte Carlo tree search v1](https://arxiv.org/pdf/2407.03049v1)

Section IV reuses prior search subtrees, discounts their scores in stochastic settings and revisits novelty judgments near the root. Across sixty games, Tables I and V report 48.4% wins with eight enhancements versus 31.0% at baseline. Table II shows why survival alone misleads. Early losses fell as a fraction of losses with breadth-first initialization, while win rate was 30.0%. The simulator supports copying states and observing outcomes immediately, both strong assumptions for research.

**Decision.** On restart compare full replay, unchanged priorities and selective recomputation after a source revision. Keep observed failures intact. Discount only search preferences. Track useful new evidence per operation and count tasks that run longer without resolving a question.
## 226 · [Liang et al. — GOAL-MEM v2](https://arxiv.org/pdf/2605.12213v2)

Sections 4.1–4.3 retrieve each required relation separately and ask for missing antecedents until bindings agree across subgoals. With a 60-memory cap on LoCoMo, Gemma and BM25, Tables 1–2 report judged accuracy of 77.69% versus 60.51% standalone and 60.89% with query reformulation. Figure 4 favors deeper refinement over additional decompositions. The unification tests use model judgments. On LongMemEval with Gemma and Mem0, ReAct reached 61.33% versus 58.67% here.

**Decision.** Start at a scientific claim and retrieve its missing comparator, population and measurement period. Require deterministic agreement of experiment IDs, units and time windows across records. At a fixed retrieval cap, measure complete chains, mismatched joins and abstention when a necessary relation is absent.
## 228 · [Gan et al. — MASTER v2](https://arxiv.org/pdf/2501.14304v2)

Sections 3.2–3.4 create children from parent context, validate facts before estimating progress and revise scores after failed terminals. On 100 HotpotQA questions, Tables 3–4 show 76.0% exact match versus 62.3% without validation. Raising branches from two to three changes 76.0% to 76.3%. The same model performs validation and grading, and Table 5 shows expansion limits can preclude a solution. This evidence gives little reason to fix a large team size.

**Decision.** Compare additional branches with a dedicated deterministic evidence check at equal cost. Plant a plausible false premise shared by every branch. Count cases where validation catches it, and require unresolved status when budget expires before all mandatory checks.
## 229 · [Xie et al. — SGA-MCTS v1](https://arxiv.org/pdf/2604.14712v1)

Section 3 distills successful offline searches into reusable state, goal and action records. Entity values become typed slots, while control literals remain intact. On StableToolBench, Table 1 reports Qwen3-8B success of 43.80% versus 19.30% with LangMem. Equation 3 mixes prerequisite coverage and similarity additively, so a close match can still lack a required argument. Section 7 acknowledges limits from seed diversity and offline verification.

**Decision.** Extract reusable investigation methods from verified synthetic traces, preserving the original traces and failures. Test transfer to unseen hypothesis families after renaming variables. Require complete, compatible bindings before applying a method and compare with whole-trace retrieval on inappropriate reuse and evidence yield.
## 230 · [Wang et al. — GAVEL v1](https://arxiv.org/pdf/2609.19315v1)

Algorithm 2 checks action prerequisites, applies repairs uniquely determined by the transition model and detects repeated edits. Table I reports 76.2% success for graph repair alone versus 76.4% for feedback-based replanning with Qwen3-8B, rising to 91.8% combined. In §V.F, 21 of 38 remaining failures in the multi-task experiment involve object extraction. The study assumes symbolic actions and independently specified targets. A valid plan can still implement the wrong question.

**Decision.** Validate extracted requirements before scheduling and after every repair. Allow deterministic insertion of a missing computation from verified inputs. Leave ambiguous population definitions unresolved. Test cyclic repairs, missing inputs and a correctly executable plan for a misread question.
## 231 · [Nguyen and Shareghi — STEP v1](https://arxiv.org/pdf/2411.08432v1)

Algorithm 1 routes prior insights through an active subtask planner and checks proposed actions against remembered rules. Table 1 reports ScienceWorld scores of 67.4 versus 57.2 for CLIN with the same backbone. Table 2 reports a 10.9-point loss without the planner. Section 4.1 selects the best of five episodes and retains peak progress before critical failures. This obscures first-attempt reliability. Section 5 records loops from wrong goals and strategies retaining irrelevant actions.

**Decision.** Retain a failed run’s trace separately from its proposed lesson. Remove dispensable steps by synthetic replay before reuse. Test the lesson on a shifted task, reporting first attempt, all attempts, worst regressions and protocol compliance.
## 232 · [Sun et al. — DecoupleSearch v2](https://arxiv.org/pdf/2510.21712v2)

Sections 3.2–3.4 fit separate planning and retrieval scores on shared model parameters. Table 2 reports HotpotQA exact match of 38.62 versus 35.35 without planning expansion and 36.75 without search expansion. Increasing plan candidates to five reduces it to 35.29 in Table 3. Inference commits to one plan and one result per step. Also, the written intermediate scoring rule in Equation 6 omits the retrieved documents, leaving the grounding signal unclear.

**Decision.** Log plan adequacy, query adequacy and retrieved evidence coverage independently. Test a good subquestion with a poor query and an irrelevant subquestion with excellent lexical matches. Measure whether the planner revises the correct component and preserves unresolved alternatives.
## 245 · [Hu et al. — CompassMem v1](https://arxiv.org/pdf/2601.04726v1)

Sections 4.2–4.3 preserve source spans, times and participants per event. Explorers start from diverse topics, share a visited set and prioritize evidence for unsatisfied subgoals. Figure 4 reports LoCoMo temporal F1 of 47.2 versus 39.4 without subgoals. Figure 3 shows a cost of 21.73 seconds per answer versus 3.43 for CAM on its timing sample. Inferred relations can be wrong and NarrativeQA sampling covers only ten documents.

**Decision.** Index observations, revisions and withdrawals as distinct linked events. Compare diverse starting points with simple nearest-neighbor selection on synthetic evidence chains. Track missing counterevidence and latency. Require independent justification for any causal assertion even when the traversal followed a proposed causal edge.

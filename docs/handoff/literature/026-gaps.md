# Additional source reviews on learning and planning

These notes cover the linked main texts. Numerical outcomes are author-reported. Decisions are tests for synthetic development. No model training, benchmark reruns or operational actions are implied.

## 271 · [Qiu et al. — EvoFoundry v1](https://arxiv.org/pdf/2612.06629v1)

Sections 2–3 distinguish cached success, assisted retries and fresh attempts after adapter training. Table 2 shows 56% initial success for one base model, 70% after guided retry, 60% after adaptation alone and 74% with both. The same 50 tasks informed training and selection. Section 5 acknowledges assisted supervision, checkpoint selection bias and no unguided retry control.

**Decision.** Compare unaided and lesson-guided retries on matching failures with equal budgets. Separate saved artifacts from fresh retention tests and measure new-task transfer separately. Missing verifier outcomes must block a complete comparison.

## 296 · [Xiao et al. — GeoForge v1](https://arxiv.org/pdf/2608.10494v1)

Workflow order, local corrections and procedures have distinct retrieval paths. Table 3 reports 74.33% accuracy versus 52.66% without the skill component. Table 2 still shows lower argument accuracy than GeoEvolver, 33.96 versus 35.42. The visible checks in Eq. 17 require a tool and a complete answer but do not verify its correctness. Equation 18 explicitly passes this flag only to the procedure update.

**Decision.** Require outcome verification on all three memory writes. Inject a completed yet incorrect synthetic measurement and confirm it creates a failure lesson only. Require fresh measurements after a dataset revision even if the workflow remains reusable.

## 279 · [Zhang et al. — AgentOdyssey v3](https://arxiv.org/pdf/2606.24893v3)

Section 3 separates rule knowledge and episodic recall from progress in evolving text environments. Table 2 reports 47.7% quest completion with long context versus 30.0% with retrieval plus recent history on the same backbone. Token budgets differed sharply. Section 6 finds that supervised adaptation plus recent memory can improve progress while knowledge answers deteriorate. Forgetting is a proposed explanation.

**Decision.** Test retained facts, newly acquired rules, goal resumption and repeated invalid actions independently. Hold total tokens fixed when comparing full history with bounded retrieval and include a delayed probe after unrelated work.

## 249 · [Oota et al. — Do LLM Agents Execute the Plans They Declare? v1](https://arxiv.org/pdf/2609.38108v1)

Section 3 distinguishes mode selection, executor dispatch and step completion. Table 5 reports ALFWorld success for DeepSeek of 0.480 with a plan in context, 0.721 with automatic routing and 0.918 for fixed search. A post-hoc permutation test found no reliable task-specific routing benefit. Dispatch order is guaranteed for routed plans, while generic runs are judged against actions. Retrying a fixed mode closes much of the oracle gap.

**Decision.** Trace plan revisions and verified outputs per step. Compare routing to fixed and shuffled modes with equal retries. Dispatch alone cannot close a required evidence check.

## 239 · [Correa et al. — Resource-rational Task Decomposition to Minimize Planning Costs v1](https://arxiv.org/pdf/2007.13862v1)

Equations 1–2 trade path length against the cost of searching for it under a distribution of goals. Figure 1 shows one decomposition reduces nodes visited from 49 to 26 with breadth-first search and from 28 to 13 with heuristic search. Figure 2B finds no gain on another graph despite human bottleneck preferences. The model assumes optimal local paths and omits learning the decomposition.

**Decision.** Compare a flat workflow against shared checkpoints on repeated synthetic questions. Include planning overhead and invalidation cost after corrections. Keep a reusable subgoal only when measured savings preserve answer quality.

## 217 · [Jain et al. — Lever v1](https://arxiv.org/html/2610.11862v1)

Section 3 propagates costs across alternative plans and required subgoals, updating estimates from previous attempts. Table 1 reports 96.3% versus 80.0% solved with local contexts and a common assumed cache rate. The reported savings drop from 34% to 16% using observed cache behavior. Only a selected 80 problems entered evaluation. The formal checker verifies completed proofs but negative judgments can be informal.

**Decision.** Log actual and remaining costs separately, charge shared evidence once and preserve discarded branches. Test a cheap incomplete path against a costlier verified path. An exhausted or abandoned branch must remain distinct from a refutation.

## 250 · [Xiong et al. — MCTS-KBQA v2](https://arxiv.org/pdf/2502.13428v2)

Section 3.3 removes copied question terms before ranking intermediate query branches by a perplexity ratio. Table 6 finds 100% recall at three on KQA Pro but rank correlation only 0.11. Table 5 shows fewer generation calls than voting while elapsed time increases by 24%. The score omits the length factors in the derivation. Each knowledge base has specialized supervision.

**Decision.** Compare branch coverage and final ranking on ambiguous entities, reversed relations and overlapping question text. A retrieval score can allocate search without entering confidence in the scientific conclusion.

## 238 · [Liu et al. — Cognitive Models and AI Algorithms Provide Templates for Designing Language Agents v1](https://arxiv.org/pdf/2602.22523v1)

This position paper describes a module dependency graph per decision, with state carried between decisions. Sections 5.2.2–3 contrast sampling a plausible environment with selecting an informative action. The favorable example for information-directed selection comes from prior work in one game. A verbal uncertainty summary lacks a calibrated posterior. Section 3's written edge equality would include self-loops and conflicts with acyclicity.

**Decision.** Specify a subset of permitted edges, typed inputs, outputs and persistent state per module. Test a case where a low-reward diagnostic reveals the correct branch, comparing equal-cost selection rules using deterministic values first.

## 241 · [Koh et al. — Tree Search for Language Model Agents v4](https://arxiv.org/pdf/2407.01476v4)

Sections 3 and 5.4 use best-first search with observations and replay from reset. Table 2 reports VisualWebArena success of 26.4% versus 18.9% without search. On 200 tasks Table 4 shows 37.0% with 20 sampled evaluations versus 28.5% with one. Exploration can multiply calls and assumes reversible state. A simulator reset cannot undo a real write.

**Decision.** Restrict branching to isolated synthetic states. Verify a restored state against the recorded observation before resuming, and test a replay where input data have changed. Count every discarded expansion against budget.

## 237 · [Aghzal et al. — Why Do LLM-based Web Agents Fail? v1](https://arxiv.org/html/2603.14248v1)

Sections 2–5 separate planning, action grounding and one replan on 104 tasks. Table 4 reports invalid actions falling from 34% to 2% by selecting enumerated IDs. Section 5.2 still reports only 36.4% final success with reference plans. After replanning, Table 2 shows missing structured steps rising from 2.2% to 14.5%. A model judges outcomes and also serves as a tested executor.

**Decision.** Expose valid operations plus an uncertainty outcome. Force one synthetic step to fail and check that replanning preserves every mandatory scientific criterion. Track syntactic validity, changed state and fulfilled evidence obligations independently.

## 236 · [Leung et al. — Knowledge Retrieval in LLM Gaming v1](https://arxiv.org/html/2505.18607v1)

The v1 title differs from the catalogue title at the same identifier. Sections 3.2–3.3 align preconditions and outputs across chunks, then recursively collect prerequisites. Table 3 gives Gemma goal satisfaction of 0.9538 with the prerequisite list versus 0.8308 when the tree is added. Evaluation uses the extracted tree itself as a reference, and the environment has unusually explicit dependencies.

**Decision.** Compare flat prerequisites with dependency trees at equal context size. Verify against independently stated requirements. Include aliases with conflicting units and a cycle to test refusal to merge incompatible goals or declare circular support.

## 234 · [Liu et al. — ProsaBuddy v1](https://arxiv.org/html/2610.03796v1)

Sections III-B–E delegate only terminal obligations, preserve solved branches and independently check the original statement. Table VI lists 17 of 24 proofs for the full system and 12 observed without the curated skills. The latter arm skips seven cases conditioned on full-system failure. Those omissions preclude a clean paired estimate. Even a verified proof cannot certify fidelity of the formalized statement to human intent.

**Decision.** Freeze the question, assumptions and success criteria in a record outside the proposed answer. Rerun a synthetic dependency after one premise changes and check that unaffected branches survive. Keep skipped, failed, and timed-out tests distinct.

## 235 · [Zhao et al. — Environment Preference Optimization v2](https://arxiv.org/pdf/2408.16090v2)

Sections 3–5 train separate subgoal and action predictors from an estimated reward and token targets. In Table 3 the learned executor with feedback alone scores 0.5116 on unseen ALFRED validation scenes versus 0.5383 for the deterministic program. Adding reward learning reaches 0.5542. Contrary to the broad prose, Table 4 shows interaction feedback alone slightly ahead of combined signals on unseen scenes. Actions here are discrete and simulator feedback is immediate.

**Decision.** Keep deterministic checking as a baseline. Compare routing from raw execution outcomes, semantic context and both together on unseen synthetic tasks. Do not assign a scientific validity label from a successful execution.

## 240 · [Xie and Zou — Multi-phase planning v1](https://arxiv.org/pdf/2405.18208v1)

Sections 3.3–3.5 separate the outline and collection strategy from detailed evidence and score alternative daily plans in code. Table 1 reports 91.7% delivery and just 6.7% final pass for GPT-4-Turbo, up from 0.6% final pass. Table 2 finds GPT-3.5 delivery still at 99.4% without plan search, with zero final passes. These are 180 validation queries, and the strategy ablation keeps part of the module.

**Decision.** Track all required conditions per question and report both per-condition and all-conditions rates. Test whether retrieving earlier dependencies beats a recency window when a final decision needs an early exception.

## 242 · [Zhang et al. — Reinforced Advantage feedback v1](https://arxiv.org/html/2405.14314v1)

Sections 3.1–3.3 fit a critic to trajectories and use estimated marginal or joint value to prompt replanning. Table 1 resets a simulated task after three steps. ReAd-S succeeds in 10/10 runs versus 0/10 for RoCo and 5/10 when RoCo is told of the reset. This is one narrow disturbance. An estimated critic can misrank actions, and waiting in research may change the available evidence.

**Decision.** On resume, inject a stale checkpoint with one outdated source. Compare simple replay and revalidation against the latest evidence state. Measure recovery, repeated work and incorrect reuse separately.

## 233 · [Xin et al. — BFS-Prover-V2 v2](https://arxiv.org/pdf/2509.06493v2)

Sections 2.3–2.4 combine filtered expert iteration with several workers on the same current subgoal. A verified result cancels duplicate searches and survives replanning. Table 1 reports cumulative miniF2F test success of 86.1% for 32B and 95.1% with a planner. ProofNet's 41.4% is on the 32B row, with no planner result given. Cumulative search budgets limit attribution.

**Decision.** Test cancelling redundant computations when a reproducible result fills the same obligation, keyed by dependencies and inputs. Continue independent searches for disconfirming evidence. Record cumulative success and first-attempt success separately.

## 222 · [Wang et al. — Seed-CTS v1](https://arxiv.org/html/2412.12544v1)

Section 3.2 guides token search with public execution feedback including partial pass fractions. At 64 maximum rollouts, §4.2 reports LiveCodeBench-Hard success 0.351 with explicit planning versus 0.305 with direct prompting. Figure 7 and §4.4 disagree on the CodeContest rollout cap. Multiple attempts and public tests preclude interpreting this as one-shot accuracy.

**Decision.** Compare continuous progress scores for prioritizing development retries against a binary retry rule. Keep the independent scientific acceptance gate unchanged and exclude its hidden outcomes from search. Measure actual calls and elapsed compute.

## 244 · [Zhao, Lee and Hsu — Commonsense knowledge for planning v2](https://arxiv.org/pdf/2305.14078v2)

Sections 2–3 use language-generated state priors and action preferences inside tree search. On unseen apartments with three novel composed tasks, Table 1 gives 38.8% for GPT-3.5-MCTS versus 6.9% for direct policy. Table 2 finds no successes without heuristic action selection in the listed conditions. Transition rules are known and observations deterministic. Section 4’s complexity argument depends on representation assumptions.

**Decision.** Test a bounded graph search using prior experience to order evidence checks. Compare direct replay, uniform search and guided search on unseen combinations of familiar relations. Preserve an exploration allowance for exceptions and audit erroneous mappings.

## 243 · [Zhang et al. — WebPilot v1](https://arxiv.org/html/2408.15978v1)

Sections 3.2–3.3 combine revision of the whole plan with local action checks and sibling feedback. Table 2 reports WebArena 37.2% versus LM-TS 19.2%. Table 3 shows 95.6% versus SteP 96.0% on simpler MiniWoB++ tasks. Table 4’s ablations select 100 previous successes, so they cannot estimate net component impact on failures.

**Decision.** Record a failed retrieval and its reason for sibling branches. Test whether it reduces redundant work while preserving the option to rerun with changed evidence. Include both solved and failed cases in paired comparisons.

## 207 · [Wei et al. — PlanGenLLMs survey v3](https://arxiv.org/pdf/2502.11221v3)

Figure 1 and §§3–9 compare decomposition, symbolic planning, search and tuning across six evaluation dimensions. The survey separates rejecting infeasible goals from reaching feasible ones, and both from executing admissible actions or minimizing cost. Sections 10–12 document inconsistent baselines and underrepresentation of multi-agent and natural science work. This is an evaluation framework with no pooled effect estimate.

**Decision.** Include impossible and underspecified synthetic questions. Track correct abstention, false refusal, feasibility, evidence-backed completion and resource use separately across held-out families. A parseable plan still needs a semantic check against the request.

## 248 · [Johnson et al. — Qualitative comparison of long-horizon designs v1](https://arxiv.org/html/2612.01746v1)

Table 1 classifies 21 frameworks by planning, feedback, grounding, persistence and topology. Sections 4–6 find eleven relying on model-based checks, one reporting failure detection and none reporting false success frequency. One framework improves relaxed success while strict success drops from 12.3% to 11.8%. Qualitative sampling and disjoint benchmarks prevent causal ranking.

**Decision.** Evaluate the checker against independently labelled successes and failures. Report false acceptance, false rejection and recovery conditional on detection alongside strict task success. Vary one component at fixed executor, evidence and budget.

## 218 · [Williams and Nowicki — GATS v1](https://arxiv.org/html/2607.08894v1)

Sections 3.2–3.5 reuse transitions at canonical graph states, starting with symbolic specifications and falling back to prior observations or a generated prediction. Table 1 reports 100% versus 92% for LATS at budget ten. Table 4 attributes every planning transition to complete symbolic coverage. Section 6 notes the baseline lacked that access. Equation 6 raises confidence from counts regardless of disagreement.

**Decision.** Reuse identical, verified transformations under versioned inputs. Give comparison arms equal access to specifications. Inject repeated inconsistent outcomes and verify that frequency alone cannot certify them. Include initialization in cost.

## 290 · [Ngoc et al. — Continual Graph Memory v1](https://arxiv.org/html/2609.04651v1)

Sections 4–5 separate immediate lessons from typed, filtered updates to a persistent graph with frozen weights. Table 4 shows only partial recovery of hit rate after category shifts, 37.5% and 42.9% of the drop versus 11.1% and 16.7% for static memory. In Table 2, differences on Games and ML-1M lack statistical significance. The right item was always in the candidate set.

**Decision.** Score a question before revealing feedback. Compare a read-only graph, recent lessons and gated revisions over ordered synthetic regime changes. Include missing targets and contradictory evidence. Require independent support for promotion and measure recovery alongside retained earlier knowledge.

## 219 · [Li et al. — Embodied Agent Interface v3](https://arxiv.org/html/2410.07166v3)

Section 2 specifies temporal goals, subgoals, action sequences and transition models. Table 6 gives GPT-4o execution success of 81.3% versus 71.5% task success on VirtualHome action sequences. On BEHAVIOR the missing-step rate is 36% despite zero parse errors. Abstract simulators and choosing the best bounded realization of a subgoal in §2.4 limit transfer.

**Decision.** Test evidence workflows against both final state and event order. Inject a measurement after the conclusion, duplicate checks and missing prerequisites. Count order, omission and redundancy errors separately from invalid syntax.

## 281 · [Cai et al. — StuLife v6](https://arxiv.org/html/2508.19005v6)

Equation 9 tests knowledge on subsequent tasks against a fresh agent. Table 5 finds retained-task success on Qwen3-235B-A22B of 5.42% unaided, 4.69% with vanilla retrieval, 6.86% with MemGPT and 9.39% with memory, planning and skills. Initiative with MemGPT alone drops from 1.80% to 1.44%. Tool use and recall are entangled. Section 4.2 uses the generating model for initial answer verification.

**Decision.** Test recall, acting when a dependency becomes ready and new-task transfer separately. Add delayed probes with stale information, compare against a clean agent and measure forgetting on earlier valid facts. Counting added memories cannot establish learning.

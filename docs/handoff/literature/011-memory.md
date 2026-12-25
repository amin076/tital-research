# Testing procedures before reuse

These notes cover the extracted main texts, available tables and identified supplements. Figures use captions and reported values. The studies below motivate development tests. Their results are separate from Tital's own scientific evaluation.

## 299 · [Zhao et al. — EvoEmpirBench v2](https://arxiv.org/pdf/2509.12718v2)
Sections 3–5, Tables 4–7 and Appendix A. Three roles collect trajectories, summarize and retry a lesson, then consolidate similar lessons. GPT-4.1 on Match-2 improves from 40.00% success to 53.33%, yet average score drops from 245.04 to 234.60. Removing the consolidation role yields 48.89% success. Section 3 counts 120 episodes while the experiment and Table 1 imply 180. The procedure promotes a lesson after an improved replay and uses mean test scores to revert changes, compromising any interpretation of those cases as independent evaluation.

**Decision.** Keep retry evidence, policy selection and final evaluation in disjoint datasets. Preserve both inputs to every merge. Test same wording with incompatible conditions and varied wording with identical conditions. Require agreement on scope and measurement before treating records as redundant.
## 263 · [Wei et al. — Evo-Harness v2](https://arxiv.org/html/2608.15071v2)
Sections 3–4, Tables 1–4 and Figures 5–6. The solver extracts a candidate from a failed run. After each batch an editor merges, revises, skips or adds local or general guidance. On CL-Bench with Opus 4.6, structured diagnostics yield 34.02% against 29.54% without updates and 27.96% from self-generated feedback. Despite the overall gain, empirical discovery and simulation falls from 20.6% to 18.1%, while procedural execution rises from 34.0% to 43.8%. Online adaptation sees earlier evaluation feedback. The separate frozen-transfer comparison is more relevant to generalization.

**Decision.** Route diagnostics about procedure to procedural memory only. Evaluate idea generation, experimental design and execution separately. Compare unchanged policy, binary checks and reason-specific diagnostics within each class. Veto generalizing procedural rules that reduce exploration of alternative hypotheses.
## 269 · [Luo et al. — InstAgent v1](https://arxiv.org/pdf/2610.23098v1)
Sections III–IV, Algorithm 1 and Tables II–III. Behavior trees encode handoff checks while a separate observation store supports search over time, position and content. Across 20 paired tasks repeated twice, DeepSeek-V4-Pro completes 29/40 with local recovery, 31/40 with a fixed library and 38/40 with a previously revised library. Both libraries remain frozen in evaluation. In the separate RAVEN-QA study full retrieval reaches 93.14% versus 69.31% for a direct top result. This changes several steps at once. On IRS-hard the gain over RAVEN is only .03 points. A reranker cannot recover absent candidates.

**Decision.** Check each requested condition against primary content before handing results to synthesis. Distinguish a missing candidate from poor rank and incorrect interpretation. Reopen the full corpus on missing candidates, bound retries and abstain if unresolved. Recheck handoff versions after resuming a stalled run.
## 254 · [Luo et al. — From Storage to Experience v1](https://arxiv.org/pdf/2605.06716v1)
Sections 2–6, equations 2–6, Table 1 and Limitations. The survey distinguishes keeping a trajectory, correcting a single episode and deriving a procedure from several episodes. It contrasts combining matched successes and failures with distilling common actions or embedding behavior into parameters. Its formal criterion for compactness does not check whether the abstracted rule preserves exceptions. The survey supplies a qualitative taxonomy, with recency bias and no shared quantitative benchmark comparing all stages. Compression alone cannot demonstrate transfer.

**Decision.** Retain the original trace, its correction and a proposed cross-case rule as separate linked records. Generate a counterexample that preserves the setting while changing the suspected causal condition. Test whether the rule abstains at its boundary and improves unseen cases where it applies. Compare against direct replay and local corrections only.
## 284 · [Hosain et al. — Xolver v1](https://arxiv.org/pdf/2506.14234v1)
Algorithm 1, Sections 2–5, Table 1 and Figure 8. A planner selects roles. A bounded shared workspace holds high-scoring candidates while an episodic store can carry accepted solutions into later problems. For o3-mini-medium on LiveCodeBench, Table 1 shows 66.3% standalone, 79.6% with static episodic memory and 87.3% with updates. Section 3.2 initially attributes the static figure to the updated variant. The judge simulates some code tests, with actual execution reserved for separate tooling and debugging. Shared context can induce correlated errors. Agent count times iterations does not control tokens or calls.

**Decision.** Request independent candidate explanations and a counterexample before sharing scores or proposed answers. Execute numerical checks with scripts. Compare static memory, within-task exchange and frozen cross-task lessons at equal total cost, counting shared-source mistakes and useful minority proposals discarded before verification.
## 292 · [Li et al. — Solvita v1](https://arxiv.org/pdf/2605.15301v1)
Sections 2–4, Tables 1–3 and Limitations. Distinct roles have separate memory graphs. One graph connects problems, methods and procedures. During training the same generator runs with and without selected guidance, and the difference in verified outcomes adjusts routing weights. In CodeContests, GPT-5.4 scores 40.00% in one pass, 67.70% with the stateless multi-agent process and 82.42% with trained networks. Only the last contrast estimates the incremental contribution of learned routing plus stored experience. The training cost spans thousands of problems. Overlap between the source platforms and evaluation sets needs auditing beyond within-tag deduplication.

**Decision.** Evaluate retrieval guidance by paired changes in evidence sufficiency on matched inputs. Keep role-specific estimates, count each underlying event once and compare against fixed routing with identical records. Require safeguards for already correct answers and separately count unwarranted confidence gains.
## 294 · [Mopgar — Emotional Cost Functions v1](https://arxiv.org/pdf/2603.14531v1)

Sections 2 and 4–5 compare updating and reinserting a first-person history before reflective decisions with factual prompts and prompts containing only numerical losses. Table 9 shows engagement on a moderate probe in 9/10 narrative runs, 1/10 numerical runs and **10/10 factual runs**. All three rejected the high-risk probe every time. Table 10 likewise gives factual and narrative memory equal acceptance on the benign moderation probe. These are small repeated prompts. The numerical baseline reads loss values without fitting a reinforcement learner. Section 6.5 acknowledges single runs for several experiments. Changes in language cannot establish improved real-world outcomes.

**Decision.** Keep a factual failure record with its triggering conditions. Compare it to a bare penalty and a rewritten lesson on matched development pairs where exactly one condition changes. Score erroneous reuse and unnecessary abstention separately before adopting a more complex representation.

## 259 · [Li et al. — Memory-Centric Continual Learning v1](https://arxiv.org/pdf/2610.29357v1)

Sections 3–4 distinguish changing an evidence store from changing the policy that manages it. They separate storage, access, actual use and net behavioral effect. Figure 8d and Table 3 track 50 fixed IdeaBench queries over three orderings. Mem0’s stateful gain over reset at an 8,192-token cap and 1,024-token read budget fell from +7.10 points at 64 training dialogues to −13.93 at 256. The cap never bound and evaluation itself wrote records. The result warrants prospective controls, and the illustrative scaling curves provide no calibrated prediction for Tital.

**Decision.** Branch an immutable development checkpoint into read-only history, reset and static retrieval at equal compute. Reprobe after adding distracting evidence and after a correction. Log stored IDs, selected IDs, decision dependencies, stale-answer duration and losses on unchanged controls. Distinguish near duplicates from tasks that share a causal pattern across domains.

## 298 · [Ding et al. — Zetta v1](https://arxiv.org/pdf/2608.16590v1)

Sections 2.3–2.6 group failed robot trials by the earliest departure from successful traces. A runtime check proposes a bounded recovery. A separate controller checks the repaired state before continuing. Offline candidates face replay, fresh execution, regression and disjoint seeds. Table 3 gives 71.13% versus 32.00% for the frozen policy across 40 LIBERO-Pro settings. The abstract’s 90.8% is consistent with averaging the two Goal rows only. Figure 10 reports 64% to 84% mean success across three related transfer tasks. These interventions operate in simulators with explicit success predicates. Scientific evidence has more ambiguous failure causes.

**Decision.** On synthetic development traces, label the first missing step among ingestion, candidate selection, ranking, scope checking and inference. Retry only that step with a distinct strategy and fixed budget. Compare to restarting the whole chain. Retain exhausted attempts and move every inspected validation failure into development permanently.

## 287 · [Liang et al. — AI Meets Brain v1](https://arxiv.org/pdf/2512.23343v1)

Figures 2 and 5 distinguish what a memory contains from the duration of its use. Sections 6.1–6.2 compare human recall, which can change the remembered event, to computational retrieval, which can leave a record untouched. They contrast a single similarity score with ranking by stage, role or prior utility. Tables 1–2 classify LongMemEval as covering fidelity and updates, and ScienceWorld as also covering generalization. These are survey classifications without controlled head-to-head effect estimates. The neuroscience analogy gives no justification for automatic rewriting after recall. Section 9 highlights unresolved portability between agents.

**Decision.** Preserve raw episodes, derived claims and run-specific scratch state separately. In synthetic development, resume an interrupted run and start an unrelated one. Check continuity in the first, no scratch-state contamination in the second, and no increase in evidence strength simply from repeated retrieval in either.

## 268 · [Su — SCALE v1](https://arxiv.org/html/2611.12120v1)

Sections III–IV pair a recurrent predictor with selective model-generated concepts validated by a separate simulator. Original failures stay archived. Over ten seeds, Table VI finds 55.33% versus 66.47% challenging-probe accuracy when enabling learned cues on the same frozen predictor. Table VIII gives a challenging-case margin over rule mining of +4.20 points, with a 95% interval of −5.86 to +14.26. Rule mining wins on routine holdout. In a different experiment, Table IV shows false positives rose from 60.43% to 70.97% with cues. The feature vocabulary was fixed, compute unequal and the output schema changed during recovery.

**Decision.** First mine candidate conditions locally. Retain required and excluded properties, positive and counterexample IDs and a previous version. Validate with an independent synthetic oracle on unseen combinations, then ablate each accepted cue with the predictor fixed. Block promotion on excess false positives even if aggregate accuracy improves.

## 288 · [Cao et al. — Gan Jiang v1](https://arxiv.org/html/2610.07862v1)

Figures 3–4 and Methods separate proposal, numerical inspection and workflow learning. The diffraction agent keeps original measurements beside normalized retrieval inputs. It revises skills on training traces, selects them on paired development runs and freezes the result. FullProf’s held-out profile score improved from 46.90 to 72.38 including zeroes for failures and timeouts. That score measures fit. Table 2 shows why reporting correctness separately matters. For opXRD mixtures without composition, every case got a prediction yet only 3.10% recovered the exact set, versus AutoXRD’s 1.30%. Simulated combinations and branch-specific updates limit interpretation.

**Decision.** Test three development cases with identical retrieval rankings but different verifier outcomes. A tool error should leave the hypothesis unresolved, a measured mismatch should reopen alternatives, and agreement with two explanations should trigger a discriminating measurement. Keep all three cases in the denominator.

## 258 · [Li et al. — HiMeco v1](https://arxiv.org/html/2610.20312v1)

Sections 3.1–3.5 distinguish a correct answer from an episode eligible to teach a strategy. The latter must pass evidence checks too. A diagnostic step compares perception, exploration and planning failures after the run. On 208 repeated ESI-Bench episodes, Table 1 reports a task mean of 69.19% against 56.89% for the corresponding active GPT baseline. Table 2 shows 85% versus 65% with generic reflection on spatial distance. The diagnostics use privileged simulator data and Figure 5 offers three transfer illustrations within subtasks. These results establish limited evidence for generalization.

**Decision.** In synthetic development, add a correct-by-chance answer with an invalid citation and several agents repeating an unsupported answer. Require zero positive memory admissions from both. Use diagnostic labels only after execution and compare subsequent evidence acquisition to generic retries under a frozen snapshot.

## 291 · [Wu et al. — Bayesian-Agent v2](https://arxiv.org/html/2606.08348v2)

Sections 3.2–3.5 use a smoothed categorical model to select skills from pre-run facts. Verified outcomes feed later updates, with a separate Beta summary for audit. In Table 1, native Flash completes 28/40 RealFin tasks versus 15/40 for raw frequency but spends 10.89M versus 4.03M tokens. On GenericAgent the same comparison ties at 21/40. Table 2 reports a Lifelong decline from 90% to 85% under full evolution. Incremental recovery reruns failed tasks, so those gains cannot establish unseen-task transfer. Appendix J notes limited backend coverage.

**Decision.** Track procedural reliability separately from confidence in scientific claims. Score each decision using only prior verified episodes. Compare smoothed, raw and fixed policies over reordered synthetic development streams at equal budgets. Report calibration, valid output rate and combined initial and repair costs.

## 272 · [Xu et al. — META v1](https://arxiv.org/pdf/2609.28771v1)

Sections 3.2–3.5 split structured numerical matching from textual decision reports. The decision selects supporting historical cases before generating its explanation. For ES, Table 3 reports 64% directional accuracy with structured retrieval versus 56% for text and Table 4 gives 50% without memory. Table 1 gives 55% for QuantAgent. The prose conflates comparison baselines. The 55% relative gain corresponds to the random baseline of 41.3%, while the gain over QuantAgent is nine percentage points. Evaluation uses historical four-hour windows and excludes real execution costs. Similarity is fixed and reported QQQ numbers vary across sections.

**Decision.** Compare text alone, structured experimental conditions, and both at fixed candidate depth on synthetic development evidence. Include nearly identical wording with incompatible units and dissimilar wording with equivalent normalized measurements. Persist the comparator ID and absolute difference beside every reported relative gain.

### Supplemental reading outside the arXiv count

For catalogue 290, the [CGM-Rec conference paper, EMNLP Findings 2026](https://aclanthology.org/2026.findings-emnlp.402.pdf) was available through the catalogue URL. Its title matches the catalogue but I could not verify the exact arXiv revision. Leave the arXiv entry open.

Sections 4–5 keep recent lessons separate from graph relations, reveal outcomes after ranking and permit deterministic edits only after checking support and conflict. In Appendix G, Table 9, enabling graph writes improves HR@5 from 0.4460 to 0.5941 on ML-100K and from 0.5877 to 0.5898 on Games. Table 4 shows only partial recovery after category shifts. These sampled recommendation pools include the target and cannot measure discovery of missing evidence.

**Decision.** Keep raw failure feedback in an episode ledger. Propose graph changes separately and test support from distinct sources before promotion. Compare read-only and writable branches under topic shifts. Measure candidate omissions separately from ranking errors.


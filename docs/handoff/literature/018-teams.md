# Collaboration, correction and disagreement

All findings below are attributed to the cited revisions. Each proposed test concerns synthetic development data. No benchmark result reported here measures Tital.

## 302 · [Ozer et al. — Multi-Agent Reflexion v2](https://arxiv.org/pdf/2512.20845v2)

Figure 2 introduces several critics after a failed attempt and a judge that summarizes their disagreement for reuse. Table 3 reports HotPotQA exact match of 47% against 44% for Reflexion on 100 selected questions. The authors report roughly triple the calls and latency. They also describe misleading negative feedback reversing a semantically correct answer. The retry protocol makes the reported code scores difficult to interpret as single-attempt performance.

**Decision.** Trigger additional review only for repeated unresolved errors. Compare direct retries with a source check and an alternative explanation under equal cost. Include equivalent wording and incorrect evaluator feedback. Track regressions from initially correct results alongside repairs.
## 305 · [Hegazy et al. — MAFA v1](https://arxiv.org/pdf/2510.14184v1)

Section 4 distributes distinct examples across four rankers using different fields and representations, then reranks their candidates. Table 2 gives Banking77 top-one accuracy of 0.873 versus 0.829 for four agents alone. Table 4 requires clarification. With conventional reciprocal rank on the same FAQ cases, 0.355 top-one accuracy limits the mean reciprocal rank to 0.6775 even if all remaining hits rank second. The reported 0.790 exceeds that bound. Production and evaluation latency figures also differ.

**Decision.** Combine complementary field-specific retrieval lists on ambiguous synthetic claims. Compute recall and reciprocal rank directly from stored positions. Reject inconsistent metric summaries and report candidate coverage before and after reranking.

## 308 · [Luo et al. — AgentArk v4](https://arxiv.org/pdf/2602.03955v4)

Sections 3–4 compare imitation, diverse example selection and policy optimization using a step evaluator trained on debates with known answers. Table 1a contradicts the claim that process supervision leads on every dimension. It leads on coherence, but diverse examples score higher on error localization, 2.91 versus 2.78. Figure 3 shows limited gain from increasing the teacher count beyond five for the smallest student. An automated grader and lexical overlap provide weak evidence of factual retention.

**Decision.** Preserve externally verified corrections with the failed step, evidence and changed conclusion. Before any training, compare retrieval of these records against retrieval of final answers alone on unfamiliar hypothesis families. Score localization and factual correctness separately.


## 309 · [Wang et al. — MADRA v2](https://arxiv.org/pdf/2511.21460v2)

Sections 3–4 place a structured critic before planning and test near-identical instructions with different underlying constraints. The critic scores evidence, inference, exceptions and clarity. Table 1 reports Qwen-Max rejecting 93.4% of invalid cases and 11.6% of valid cases versus 88.9% and 36.4% with a safety prompt. Table 2 reveals substantial sensitivity to the critic. Text simulations cannot establish real-world performance. Section 3.4 adds proposed repairs to a memory described as successful executions without clearly requiring a successful replay.

**Decision.** Keep suggested repairs provisional until an observed replay passes. In paired synthetic studies vary only a prerequisite and check both erroneous authorization and unnecessary refusal. Preserve the exact unmet prerequisite with the result.


## 312 · [Liu et al. — HCP-MAD v2](https://arxiv.org/pdf/2604.09679v2)

Equations 13–18 track two kinds of stalling, repeated swaps and unchanged disagreement, and reset the respective counter when a pattern breaks. The process then mixes blind and history-aware reviewers. Table 1 reports 82.46% mean accuracy at 2,137 tokens against DOWN at 80.09% and 2,638. Yet Figure 2 gives only 75.73% accuracy among GPQA early agreements. Table 4 also places seven voters above five on both benchmarks despite the text favoring five on MMLU.

**Decision.** Detect oscillation using normalized hypotheses together with evidence versions. Test whether new independent observations reset the counter and stale paraphrases leave it intact. After repeated stagnation require a distinct measurement or return unresolved.


## 313 · [Yao et al. — Peacemaker or Troublemaker v1](https://arxiv.org/pdf/2509.23055v1)

Section 3 distinguishes correct and erroneous agreement from two disagreement states, depending on whether any answer is correct. Table 1 reports 81.00% CommonsenseQA accuracy for decentralized Qwen–Llama versus 86.49% with a Qwen judge and 85.50% for the best single agent. Equation 1 treats unresolved dissent as failure in peer debates while the judge must decide. This makes comparisons of collapse rates sensitive to the reporting protocol. Figure 2’s correlation also depends on model assessments of copying.

**Decision.** Preserve the strongest counterexample before discussion. Score lost correct alternatives, unresolved conflicts and justified revisions separately. Test whether a persuasive but unsupported majority can erase an observation that refutes it.


## 314 · [Tang et al. — Task Complexity in Evaluating LLM-Based Multi-Agent Systems v1](https://arxiv.org/pdf/2510.04311v1)

Sections 2 and 4 vary dependency depth and capability breadth in 900 arithmetic problems and 2,500 constrained writing prompts. Figures 3–4 attribute more of the relative gain over one Qwen agent to depth. Absolute math performance falls for both systems as complexity grows. The model assumes independent successes across agents sharing context. Its unbounded relative advantage requires a per-step advantage and can coexist with vanishing absolute reliability. The writing benefit largely involves constraint satisfaction.

**Decision.** Cross dependency length with number of distinct evidence types, holding retrieval volume constant. Compare single, independent and interactive checks with the same compute. Report absolute completion and first invalid step by cell, including shared-source errors.


## 315 · [Eo et al. — Debate Only When Necessary v2](https://arxiv.org/pdf/2504.05047v2)

Section 3 gates peer review by mean generated-token probability or verbal confidence and selects a threshold balancing accuracy and skips. Table 2 reports StrategyQA accuracy of 82.53% at 1.07 calls for Llama-3.3 with voting versus 80.35% at six calls for full debate. Qwen drops from 79.91% to 77.73%. Table 3 conditions on changed answers and its mixed-model correction share trails full debate, confounding the broad claim of consistent improvement. The study covers English.

**Decision.** Calibrate routing on separate development families and measure the rate of confidently skipped errors in Persian and English. Compare confidence alone with explicit missing-evidence and contradiction triggers. Keep scientific acceptance independent of the routing score.


## 316 · [Zhang et al. — Learning to Generate and Extract v2](https://arxiv.org/pdf/2603.02909v2)

Equations 5–8 penalize excessive or unusually low proportions of empty fields because an extractor can score trivial empty synthetic records highly. Table 2 shows a Wiki2Wiki span F1 drop from 47.62 to 38.70 for Qwen when removing this constraint. Figures 4 and 6 show declining losses alongside weakening transfer after early iterations and decreasing diversity. Selecting each run’s best iteration complicates replication. Event types are disjoint, but roles can overlap.

**Decision.** Evaluate extraction on held-out schemas and unseen roles separately. Include real omissions and plausible fabricated completions in synthetic records. Measure span recovery, unsupported filling and diversity across revisions. Never force missing scientific quantities to match the training distribution.


## 317 · [Wan et al. — MAMM-REFINE v1](https://arxiv.org/pdf/2503.15272v1)

Sections 2 and 4 isolate sentence detection, critique and repair. Table 2 shows 99.2% critique error match with gold detection for two Claude instances but 68.3% with predicted detection. Table 4 reports MeetingBank MiniCheck dropping from 82.1 to 76.9 after direct GPT-4o revision and rising to 87.4 under the full pipeline. The improvement concerns consistency with provided context, assessed automatically. It cannot establish that a source is reliable or the output complete.

**Decision.** Pin each defect to a sentence and source span. Rerank minimal repairs including the original and abstention. Compare against unconstrained rewriting on planted errors, measuring omissions of correct details and newly invented qualifiers after repair.


## 318 · [Feng et al. — MoCo v3](https://arxiv.org/pdf/2601.21257v3)

Sections 2–3 distinguish routing, text exchange, distribution combination and weight merging. The library supports 25 benchmarks but the main comparison uses 11. Table 1 reports gains in 61% of evaluated settings. With general models, prompt routing averages 0.649 against 0.582 for the best single baseline and 0.475 for multiagent feedback. Figure 3 holds pool size fixed while varying model diversity. Methods have unequal compatibility and training cost, and adaptations differ from the original algorithms.

**Decision.** Keep an evaluation manifest with route, shared model lineage, budget, data split and skipped tasks. Test complementary checkers against repeated calls to one checker. Measure new successes alongside previously solved cases lost to aggregation.


## 320 · [Tang et al. — The Value of Variance v1](https://arxiv.org/pdf/2602.07186v1)

Sections 2–4 track stance changes, disagreement and sensitivity to removing one voter. The training objective also uses labeled answer correctness. Table 2 reports GSM8K accuracy of 92.3% versus 84.8% when dropping the system-level term. Figure 3 shows high correlations between indicators, limiting interpretation as independent evidence. Equation 1 sums T transitions with a denominator containing T minus one and differs from Section 2’s indexing, so reproduction requires settling the counting convention.

**Decision.** Use disagreement as a diagnostic. Check zero, one and repeated transitions, evidence-backed reversals and unanimous errors. Estimate sensitivity to dropping a whole source lineage and compare with dropping one reviewer.


## 321 · [Nilayam et al. — Borrowed Strength, Imported Risk v1](https://arxiv.org/html/2611.20649v1)

Section 2 subtracts ordinary self-revision in a homogeneous panel from the change in mixed panels. In Table 4, changing the peer while holding Qwen-7B receivers fixed raises first-exchange gains from 7.89 to 16.92 percentage points. Section 4.6 finds only three of nine positive-gap directions beat one pass from the influential model, even choosing the best round retrospectively. Several directions share items. The reception rate and accuracy gain also share outcomes, limiting causal interpretation of the regression.

**Decision.** Compare each proposed specialist with a direct route to that specialist. Count corrections from peer-only knowledge, losses of previously correct records, and discoveries absent from all initial candidates. Cluster uncertainty by case family.


## 324 · [Lymperaiou et al. — Reasoning or Pattern Matching? v1](https://arxiv.org/pdf/2601.13705v1)

Section 2 distinguishes latent rule inference, analogy, procedural execution, deduction and spatial grounding. Sections 3.2–3.5 contrast identifying elements with preserving their relations under transformation. They describe successful visual recognition followed by failed analogical transfer and individually valid moves producing inconsistent global states. This is a survey across heterogeneous puzzles. Its Section 4 suggestions for collaborative judging and abductive testing have no common quantitative treatment effect.

**Decision.** Compare inference given raw passages with inference given verified structured observations. Cross cosmetic transformations with real relation changes. Require the original conclusion to survive the first condition and a justified update or explicit ambiguity in the second. Localize failure to extraction, rule inference or execution.


## 326 · [Du et al. — Improving Factuality and Reasoning through Multiagent Debate v1](https://arxiv.org/pdf/2305.14325v1)

Section 2 starts from independent solutions and iteratively exposes each agent to the others’ outputs. Table 1 gives 85% grade-school math accuracy for three agents debating over two rounds versus 81% majority and 77% individual. Figure 11 illustrates recovery where both starting answers failed. The mixed-model check covers just 20 problems. Section 5 reports confident errors and attention drifting toward recent messages. A missing disputed claim can also improve apparent factuality while reducing coverage.

**Decision.** Log initially absent solutions separately from selection of a correct minority answer. Compare a compact summary retaining disputed source IDs with raw history, measuring retention of early disconfirming evidence under a fixed budget.


## 327 · [Arunkumar V et al. — Agentic Artificial Intelligence v1](https://arxiv.org/pdf/2601.12560v1)

Equation 2 links memory updates to observation and execution feedback. Tables 2, 4 and 5 compare exact records with compressed memory, bounded loops with tree search, and role-based interaction with explicit transition graphs. Section 4.3 separates reusable skills from model tuning. This architectural survey offers no controlled head-to-head comparison. Its Section 5.4.1 generalization about debate reaching truth conflicts with incorrect consensus documented in source 326.

**Decision.** Store exact result records separately from summaries and version any reusable procedure. Interrupt execution around each tool receipt and memory write. On restart, verify exactly one accepted result, identical provenance and bounded retries. Report cost, recovery and scientific correctness independently.


## 328 · [Wang and Yang — The Consistency Illusion v1](https://arxiv.org/pdf/2606.08457v1)

Sections 3–4 compare supporting steps among agents choosing the same answer and require claims, named grounds and stances. Figure 3 reports expert point coverage of 88.8% for independent voting, 80.2% after free discussion and 85.6% after structured debate. Section 6 finds no significant accuracy gain. The contradiction comparison reverses under pessimistic imputation of missing majorities. Table 2 classifies complementary noncontradictory paths as severe misalignment, a poor objective for explanation discovery.

**Decision.** Track answer agreement, incompatible premises, missing evidence and independent complementary explanations separately. Test paired cases where the same conclusion follows from different valid paths or from mutually exclusive assumptions. Only the latter should trigger a conflict.


## 330 · [Morandi — Sequential Consensus for Multi-Agent LLM Debates v1](https://arxiv.org/html/2605.19193v1)

Algorithm 1 accumulates likelihood ratios of judge scores and distinguishes two stopping boundaries from exhausting a budget. Table I uses parameters selected to match planning targets. In Table III the real GSM8K evaluation takes 4.06 calls at 97% accuracy versus 15 at 99% for five rounds, while a single vote already achieves 99% at three calls. On MMLU nearly indistinguishable score distributions drive 99.5% of cases to the cap. Correlated rounds weaken sequential error guarantees.

**Decision.** Store a distinct stop reason for disagreement, insufficient discriminatory signal and budget exhaustion. Replay correlated and flat scores against a one-pass baseline. Disable extra rounds when the score fails calibration on separate development data.


## 335 · [Zhou et al. — LatticeMind v1](https://arxiv.org/pdf/2608.08236v1)

Algorithm 1 reconciles same-scope claims on write, preserving disputed records and transitions. Table 9 reports 73 of 75 correct against majority voting at 0.61. Appendix A.9 preserves source order and adds 1.29 reconciliation calls per case. Neutral names alone cannot exclude position effects. Table 2 shows a reversal on repository replay, 0.51 for structured memory versus 0.61 for a summary. Figure 5 raises extraction from 0.30 to 0.48 by selecting entity and field before value.

**Decision.** Bind study, population, method and interval before comparing values. Keep distinct scopes, preserve conflicts and require a linked correction for supersession. Permute source order and replay late stale duplicates. Score extraction, resolution and historical retrieval independently.


## 336 · [Jia et al. — LiteLong v1](https://arxiv.org/pdf/2509.15568v1)

Algorithm 1 generates and filters topics within a fixed taxonomy, then retrieves 256 documents per topic by BM25. Table 1 reports 61.90 average versus Quest’s 55.25, with six versus 806 GPU hours for generation. Those figures omit model training. Table 3 shows only 0.45 points attributable to debate versus direct generation. Figure 3 links broad topics to reasoning and specific ones to recall, but changes the generating models at the same time.

**Decision.** Test cached method-level and entity-specific search queries against document-by-document expansion over identical synthetic collections. Fix candidate count, deduplicate source families and measure both exact evidence retrieval and transfer to unseen mechanisms. Account for indexing and reranking time.


## 337 · [Wang et al. — Mixture-of-Agents v1](https://arxiv.org/pdf/2406.04692v1)

Equation 1 passes independent drafts to later synthesis layers without tuning model weights. Table 3 gives a 61.3% length-controlled preference win rate with six different proposers versus 56.7% with repeated sampling. Increasing from two distinct proposers to three actually decreases the score from 58.8% to 58.0%. Table 4 also shows role specialization. The judge measures preferences and Figure 5 estimates latency using uncertain compute assumptions.

**Decision.** Test a proposal pool separately from its synthesizer. Record which supported facts each contributor uniquely adds and which the final answer omits. Compare reranking, evidence-constrained synthesis and direct output on the same candidates, including actual elapsed time.


## 338 · [Sivakumaran et al. — DART v1](https://arxiv.org/pdf/2512.07132v1)

Section 2 routes specific disagreements to relevant tools, computes per-agent agreement with their outputs and revisits answers. Table 4 shows A-OKVQA scores of 68.9 with all components, 67.8 without agreement scoring and 65.7 without expert outputs or scores. The prompt assumes tools are right, and several tools use one underlying model. Lower word overlap in Table 3 cannot establish independent new evidence.

**Decision.** Attach each disputed premise to a discriminating operation such as checking units, recomputing a statistic or rereading an exact span. Compare targeted checks with arbitrary extra discussion. Include failed tools and two wrappers around one source. Preserve unresolved conflicts if the observation is missing.


## 341 · [Qian et al. — CollabEval v1](https://arxiv.org/pdf/2603.00993v1)

Figure 1 gathers independent evaluations, shuffles the order of discussion and escalates unchanged disagreement or exhausted rounds. Table 2 gives 60.2% on Chatbot Arena versus 59.7% for one Llama evaluator and 57.7% for sequential discussion. Table 1 undermines the general superiority claim, with Mistral at 55.9% on consistency versus 48.2% for the team. The team’s consistency error bins sum to 104.8%, requiring clarification. Preference and scientific validity have different targets.

**Decision.** Preserve independent judgments by dimension. Replay changed reviewer order and swapped candidate positions. Compute disjoint severity counts from case records, preserving ties and measuring false acceptance separately from unjustified rejection.


## 344 · [Morandi — RTLC v1](https://arxiv.org/pdf/2605.13695v1)

Algorithm 1 combines a teaching prompt, ten samples and a critic sharing the same model. Figure 2 reports 77.7% for voting and 78.6% for critique across 350 pairs, implying three additional correct answers. Section VI-E reports 18 versus six correct on disagreements, implying twelve additional correct answers. Section VI-D explicitly constructs category estimates from aggregate constraints. Section VII-G’s stated output counts also fail to support the claimed cost multiplier. These inconsistencies prevent relying on the effect size.

**Decision.** Recompute every claimed delta from paired case IDs. Flag synthetic breakdowns and test arithmetic consistency before ranking methods. Compare an explanation-gap check with a formatting-only control at matched temperature and token budget.


## 345 · [Lakara et al. — MAD-Sherlock v1](https://arxiv.org/html/2410.20140v1)

The catalogue uses the [v2 title LLM-Consensus](https://arxiv.org/abs/2410.20140v2). This review covers v1. Section 3.3 retrieves original image contexts and summarizes up to three pages before discussion. Table 1 gives 86.2% versus 77.1% without retrieval. Section 4.2 uses a test subset for protocol selection. Appendix A.4 reports that half of participants followed a wrong false-positive judgment on one item. The repeated-measures study covers ten examples, and retrieval filters out non-English pages.

**Decision.** Bind each figure to its original population, caption and study ID. Test reused figures in misleading and legitimate contexts. Score unsupported accusations and abstentions when original context is absent.


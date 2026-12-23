# Auditing transfer across studies and settings

Reviews cover linked main texts and selected supporting material. Proposed transfers are development tests with synthetic data.

## 975 · [CoDaS, Kim et al. v2](https://arxiv.org/pdf/2604.14615v2)

Figure 2 and §§2.5–2.6 separate deterministic statistics, restricted label access, critique and a computed fact sheet. The 11 dependent checks are exploratory. Section 5.4 rejects a transformed proxy despite 10 passes. Table 10’s correlation reverses from −.145 to +.435 on confirmation despite 8 passes. Tables 3–4 distinguish the primary AUC of .535 from .694 under a separate post-hoc protocol. In Appendix C, ten splits compare two filters with equal-size random removal. Table 11 reports +.117 for replication rate with filtering in one cohort while held-out R² changed by −.007. The same metric partly defines one filter. Section 8 reports no matched independent replication.

For Tital, store outcome definitions, data dependencies and exclusion reasons alongside numerical results. Test a derived target proxy, a sign reversal and a changed outcome definition. Block promotion regardless of aggregate passes, expose suppressed failures in the audit, and compare against random removal at equal retained count. Track factual errors separately from panel preference as in Figure 6 and Table 5.

## 874 · [From Deep Learning to LLMs in Quantitative Investment, Cao et al. v1](https://arxiv.org/html/2503.21422v1)

Section 2.2 separates four workflow stages and the feedback monitor. Table 1 covers numerical, relational, alternative and simulated data. The discussion of Figure 9 combines prediction, optimization and execution. Sections 4.2–4.3 distinguish FinMem’s temporary and time-sensitive long-term memories, FinAgent’s two levels of reflection and FinRobot’s scheduler. These are survey descriptions. The paper provides no shared experiment isolating memory effects, and warns about omitted costs, latency and the gap between textual sentiment and measured outcomes. Figure taxonomies 7–8 were unavailable in the HTML rendering.

For Tital, timestamp stable priors and short-lived evidence independently. Under identical retrieval budgets introduce an expired relation and a new contradictory measurement. Compare fixed, recency-only and validity-aware retrieval on consequential decision errors, false suppression of valid older evidence and elapsed time.

## 339 · [From Language to Action, Chowa et al. v2](https://arxiv.org/pdf/2508.17281v2)

Figure 3 and §3.5 report 108 selected studies, 75 from A* conferences. Four reviewers rated eight dimensions with an inclusion threshold of 48/64. This favors broad coverage and can omit focused negative results. Table 7 lists 68 datasets with limitations. Figures 4–6 and §§7.3–8.4 distinguish episodic feedback, factual retrieval, procedural knowledge, and weight updates. Section 8.3 includes a counterexample where reflective memory hurts multitasking. No matched test establishes an optimal team size.

For Tital, give reflections task-specific scope, keep source facts separately versioned, and distinguish procedural updates from model training. Interleave synthetic workflows with conflicting local rules, interrupt both, and compare recent-only, relevance-only and scoped hybrid recall. Track recovery of verified subgoals, cross-task errors, repeated calls and final evidence quality independently.

## 25 · [From AI for Science to Agentic Science, Wei et al. v1](https://arxiv.org/pdf/2508.14111v1)

Figures 1–3 distinguish task autonomy, goal autonomy and a prospective invention level. Tables 3–6 connect five capabilities to four stages. Equation 6 constrains cost minimization by validity, Eq. 7 updates beliefs and Eq. 8 separately updates policy. Table 12 gives MAPPS and MatPilot four stage marks each yet assigns different autonomy levels. Sections 9–10 acknowledge sensitivity to prompt wording and the unresolved problem of assessing novelty. These survey classifications alone establish neither reproducibility nor a tested learning rule.

For Tital, keep observed outcomes, candidate beliefs and reusable policies separately versioned. Interrupt an investigation after an adverse result but before strategy revision. Replay using frozen data, tool and policy versions, then inject a corrected source. Verify the original decision remains auditable, only dependent claims reopen, and a cheaper invalid method never wins selection.

## 367 · [RBioBench, Piao et al. v1](https://arxiv.org/pdf/2612.02482v1)

Figures 1, 4–5 and Supplementary Table 6 separate execution failures from wrong results via concealed references over 296 tasks. Of 876 runs encountering an error, 830 later executed cleanly and 514 passed. Among 1,849 runs ending cleanly with all files, 476 were wrong (25.7%, task-cluster bootstrap interval 22.3–29.3%). Methods restrict trace analysis to seven settings. Access to inputs varied, some agents saw placeholders and each task had one graded fixture. Missing submissions count against the full denominator. Lookup frequency has no causal interpretation.

For Tital, require separate execution and content verdicts before recording a reusable success. Test a clean synthetic run with swapped units, a second using a different quantile convention, a missing output and a correct result. Keep failure evidence and distinguish independent retries from revisions conditioned on prior feedback.

## 396 · [BioDSA-1K, Wang et al. v1](https://arxiv.org/pdf/2505.16100v1)

Sections 2–3, Figures 4–8 and Appendix F distinguish contradiction, missing observations and failed execution. Against references extracted from abstracts, Figure 5 shows roughly .20–.25 evidence overlap. The strongest reported recall of untestable claims is 92% on 100 deliberately mismatched examples. This misses subtler partial coverage. Table 2 contradicts the claimed Translational advantage of ReAct-R* over CodeGen-R* on Type I error (.098 exceeds .060). Even the ReAct execution percentage differs between Figure 4 and §3.3 (64.9 versus 84.9).

For Tital, the crucial loophole follows directly from equations 1–4. Always abstaining earns zero of both errors and perfect untestable recall. Equation 3 also leaves spurious extra evidence unpenalized. Publish all nine decision counts, coverage by class and grounded evidence precision alongside recall. Test an abstaining policy and an output padded with unrelated citations. Reject both even with apparently perfect individual metrics.

## 994 · [BAISBench, Luo et al. v2](https://arxiv.org/pdf/2505.08341v2)

Methods, equations 1–2 and Figures 4–6 compare hierarchical labels on 15 datasets with recovery of published conclusions in 193 questions from 41 studies. Table 1 credits all five systems with procedural steps, yet AutoBA produced no valid labels and only three systems entered the question comparison. STELLA led among them under a different model mix and larger budget. Five human participants divided the questions without overlap. Manual correction of the direct GPT-4o baseline and asymmetric tool access further limit comparisons. The Discussion explicitly bounds discovery scores to recovery.

For Tital, compare answer recovery with and without the evidence bundle and report an additional condition with evidence direction reversed. Account for every unsupported task and manual fix. Give partial hierarchy credit only as a diagnostic. A generic answer or unjustifiably specific descendant cannot establish a new claim.

## 856 · [A Survey of Large Language Models for Financial Applications, Nie et al. v1](https://arxiv.org/pdf/2406.11903v1)

Sections 3.1, 3.3.2 and 3.5 link layout-sensitive extraction, mixed forecasting results and layered memory. Table 2 and §4 distinguish FLARE's four language tasks and one prediction task over nine datasets. Success on one task says little about transfer to another. Sections 5.1–5.3 discuss feedback contamination, training dates, uncertainty and changed test environments. The up-to-40% reduction in calls cited in §5.2 comes from a separate routing study. This narrative inventory supplies no common cost or efficacy experiment.

For Tital, preserve row and column coordinates, release time, model knowledge date and whether a source derives from a previous answer. Simulate a dated correction, its paraphrase and its parent under a fixed historical cutoff. Neither a later correction nor an inferred duplicate should become independent evidence for the earlier decision. Measure recall, false support and compute separately per task.

## 992 · [NVAITC AI Scientist, Huang et al. v1](https://arxiv.org/pdf/2607.11084v1)

Sections 3–6 couple durable run identifiers to aggregate evidence and team review. Read the comparison as single-site replication after expert reconciliation. Figure 4 supplies visual agreement without independently checked effect sizes. Table 3’s cells sum to 302,634 including missing labels versus 286,422 in Table 2. The two numbers called reconciled counts in §5.3 also appear in the pre-reconciliation missing-reference column. Without a population crosswalk those tables cannot certify agreement. Tables 5–6 show 0/18 first-pass rewrites and 852 evaluator flags across stages, with no independent estimate of missed errors.

For Tital, checkpoint each run and record which definition, reviewer and population version produced every count. Require a reconciliation table including missing rows before endorsing concordance. Test a synthetic comparison that silently drops mismatches, interrupt it and resume. Preserve the rejected result alongside the reviewed revision, never as independent support.

## 227 · [Agentic Reasoning for Large Language Models, Wei et al. v2](https://arxiv.org/pdf/2601.12538v2)

The PDF title differs from the catalog and the identifier agrees. Section 2.2, especially equations 2–5, distinguishes selecting an action sequence, changing the model and updating persistent state across episodes. Table 5 warns indirectly against confusing a successful retry with learning. Table 6 separates factual from experiential memory. Section 5.1 identifies five functions including memory curation and communication. They do not prescribe five model instances. Figure 10 adds four independent choices about how information is structured, shared, partitioned and maintained. Its examples include evidence of replay before admission and role-specific views of a common history.

Sections 6.2, 6.5 and 7 connect citation checks, research planning and end-to-end evaluation. Section 7.1.3 describes five LongMemEval tasks, including abstention and updating. The 35% MIRIX gain mentioned in §5.3.2 is a secondary figure for multimodal questions. No matched comparison here establishes a preferred agent count or expected transfer. Sections 8.2–8.6 leave delayed credit, coordination costs and auditing unresolved.

For Tital, version observations, failed attempts, reusable procedures and policy parameters separately. In a synthetic stream, compare a fixed model with no memory, unchanged facts, and facts plus reviewed procedures under equal budgets. Reveal a conflicting correction after a restart, then change the task family. Measure correct decisions on first attempts, evidence recall, use of obsolete facts and tool cost. Count retries separately. Admit a procedure only after it helps on new instances without overwriting its failure history.

## 32 · [Scientific discovery through Bayesian optimization, Yu et al. v3](https://arxiv.org/pdf/2604.01328v3)

Sections 2, 6–7, 10–11 and 13 separate a predictive distribution over possible outcomes from the utility that selects a follow-up. Sections 18–21 compare five tasks over 16 seeds. Four use fitted oracles. In §19.3 the standard method ends at about 252 versus random search at 245 and HEBO at 219, lower being better. The text also says random never went below 250. Section 18 prints a running minimum for best-so-far regret under maximization, which would make regret increase when a worse observation appears. Table 1 and §19.1 disagree on 9.7 versus 9.2. Figure 10 bands are standard errors, Figure 11 bands standard deviations. Treat savings claims cautiously.

For Tital, distinguish learning which hypothesis is supported from finding a large proxy score. Benchmark on synthetic noisy curves against uniform search with identical feasible sets and initialization, retaining each seed and all failed evaluations. Verify that best-so-far regret never rises and sign reversal plus swapping max/min preserves choices. Reserve independent observations for judging the selected candidate.

## 394 · [BRAD, Pickard et al. v3](https://arxiv.org/pdf/2409.02864v3)

Figure 1 and §§2–3 describe a modular assistant where tools share state, logs and files and users can inspect source documents. Section 3.2 reports 500 documents over 18,000 pages. Figure 3 compares retrieval configurations using GPT-4o-mini, whereas Table 1’s GPT-4o rows report roughly 680, 2,864 and 1,034 tokens per query for unaided, standard and enhanced retrieval. Compression carries its own costs. Section 5.2 explains that even an erroneous source can earn faithful reproduction, duplicates the FN definition under TN and describes only two of five announced measures. Section 5.3’s demonstration changes model and input access together.

For Tital, hold model and document access fixed, then ablate multi-query search, reranking and compression separately. Place a correction adjacent to a high-similarity false statement. Score passage recovery, factual accuracy, faithfulness, and total work over all calls. An accurately cited superseded claim should fail current-fact evaluation.

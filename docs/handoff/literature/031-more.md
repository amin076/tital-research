# Additional reviews on evidence retrieval and verification

These entries reflect the main text of each identified arXiv version. Results are those reported by the authors, with discrepancies flagged. Proposed checks are synthetic development work.

## 156 · [Deng, Wang and Stevenson — Scientific fact-checking beyond abstracts v1](https://arxiv.org/html/2506.20844v1)

Section 2 and Equation 3 add verifier probabilities of support and refutation to semantic relevance. Table 1 raises SciFact-Open recall at five from 57.17 to 62.61, but Check-COVID recall at one falls from 58.28 to 55.56. These tests use abstracts. Section 2 says three extra hits at five, yet Table 2 moves the fifth item from 302nd to 27th, leaving only two new hits at five. Sections 4–8 propose provenance tracking and linking tables to methods and scope.

**Decision.** Test direction-neutral evidence ranking with a contrary result and a topically similar distractor. Cross-check a numerical claim against the cited row, metric, cutoff, denominator and limitations. Keep contradictions visible, including those inside a single paper.

## 163 · [Quelle and Bovet — The perils and promises of fact-checking with LLMs v1](https://arxiv.org/html/2310.13549v1)

Sections 3–4 allow up to three searches of ten results each, filtering known fact-check domains. For 259 Persian claims with context, Table 3 reports GPT-3.5 F1 of 48.58 in Persian and 69.15 after English translation. Table 2 reports 36.26 and 71.96 without context, respectively. Translation loses F1 for Thai in both settings. On PolitiFact, grouping half-true with true masks poor exact verdicts. Filtering domains cannot rule out training leakage.

**Decision.** Compare original Persian and English reformulations against identical synthetic evidence. Check negation, dates, names and numerals before merging retrieval results. Record exact and grouped judgments and isolate translation-induced reversals.

## 135 · [Zheng et al. — SciLENS v1](https://arxiv.org/html/2609.03338v1)

Sections 2–4 couple a document index, dense search and citation traversal via shared identifiers. Training trajectories come from sampled subgraphs. Equation 1 requires unanimity of four verifiers drawn from twenty per instance. With identical tools, Table 2 reports SciFR scores of 0.1654 for the base model, 0.6611 after supervised training and 0.7594 after reinforcement learning. Removing planning supervision reduces structural synthesis from 0.7607 to 0.6855 in Table 3. A local model judges outputs on a static corpus, limiting inference about live research.

**Decision.** Split synthetic cases by connected evidence families before generating questions. Test independent removal of planning, graph traversal and provenance checks at a fixed retrieval budget. Check every chart total against underlying records.

## 138 · [Tang et al. — SciExplore v1](https://arxiv.org/html/2607.20926v1)

Sections 3–5 separate 103 expert tasks into navigation, ambiguous paper search, citation completion and structured synthesis. For the 18 synthesis tasks, OpenAI Deep Research reports 30.14% item recall and 18.59% complete-row recall, versus 23.53% and 11.49% for search-enabled Gemini-3-Pro. Table 4 gives the latter perfect formatting but just 21.42% primary-key recall. Experts discarded quickly solved and ambiguous cases. The correlation between search calls and accuracy across systems does not identify a causal budget effect.

**Decision.** Count missing entities, incorrect cells, incomplete rows and unsupported joins separately. Insert a corrective result deep in a synthetic paper whose abstract favors the initial hypothesis. Compare broadening the query with repeating it under equal cost.

## 186 · [Irankhah et al. — DM-Lab at TREC 2026 RAG v1](https://arxiv.org/html/2611.28233v1)

Sections 3–4 combine lexical query variants by reciprocal rank, select claim-linked evidence before final depth truncation and remove citations judged unsupported. Table 5 reranking raises mean nDCG@30 from 0.599 to 0.604 on the same 22 tuning topics. The paired interval spans −0.003 to 0.012. Local citation precision rises from 0.725 to 0.926 but the submission leaves 1,948 of 8,003 sentences uncited. Table 7 shows batch-two manual versus automatic vital coverage of 0.461 versus 0.077.

**Decision.** Trace each required fact from retrieval through synthesis. When the final citation fails, narrow the sentence to supported content or quarantine it. Include uncited sentences in recall and report disagreements between evaluators.

## 190 · [Barua et al. — CiteGuard-RAG v2](https://arxiv.org/html/2609.15830v2)

Algorithm 1 checks candidate sentences, permits one repair and otherwise abstains. Section 2.6 accepts a valid citation plus either 0.10 lexical overlap or 0.40 embedding similarity. Table 8 shows controlled grounded accuracy falls from 98.3% to 86.2% with heuristic reranking. In Table 11 the 50-question CUAD stress test reaches 100% retrieval recall and citation validity, yet evidence support is 36% and false refusals 56%. Document and task type shift together. Similarity thresholds can miss reversals.

**Decision.** Keep citation resolution, entailment, answer accuracy and erroneous abstention separate. Flip signs or denominators while preserving overlap. Restrict repair to one logged attempt and send unresolved discrepancies to review before memory promotion.

## 149 · [Zhao et al. — LoHoSearch v4](https://arxiv.org/pdf/2606.12837v4)

Sections 2–3 construct 544 human-reviewed questions from connected graphs. For trees, all root constraints jointly identify a unique answer, yet dropping any one must restore ambiguity. Table 3 gives DeepSeek-V4-Flash accuracies of 1.93% without tools, 10.02% with search and 92.92% with oracle pages. Figure 4 finds a correct sample in 38.3% of 16-attempt sets but confidence selection reaches 24.6%. Graph uniqueness only applies inside that snapshot, and difficulty filtering affects representativeness.

**Decision.** Generate development tasks with independently necessary conditions. Run separate tests with hidden, retrieved and supplied evidence. Remove one required edge and require explicit ambiguity. Score finding an adequate candidate separately from choosing and defending it.

## 134 · [Liu et al. — Entity familiarity for deep-search distillation v1](https://arxiv.org/html/2610.16251v1)

Sections 3–5 retain unfamiliar seeds and intermediate entities using a teacher’s self-report. Table 1 gives AUC 0.600–0.706 for predicting closed-book success from independently sourced evidence checked by the teacher itself. Table 5 reports 55.13% versus 63.59% for ungated versus gated Kimi-K3 trajectories on 130 BrowseComp items. Matching trajectory counts leaves more tokens and tool use in gated traces. Adding 5,411 examples from reused graphs confounds reuse with sample size.

**Decision.** Keep immutable evidence graphs reusable. Key any familiarity estimates to the model version. Compare synthetic renamed and familiar entities with the same hidden structure and tool budget. Verify that withholding necessary evidence removes the answer advantage.

## 105 · [Zhou et al. — VideoResearchAgent v1](https://arxiv.org/pdf/2610.04911v1)

Sections 3–4 remove questions solvable without visual inspection, then vary rank, metadata and distractors in a local video simulator. General web search stays live. Table 2 reports 30.00%, 36.67% and 40.48% accuracy across base, supervised and randomized reinforcement stages on 210 questions. The direct randomized versus fixed comparison in Figure 4 uses 63 tasks and reports slopes of +0.39 versus +0.05 percentage points per ten steps. Attribution of the full gain to randomization would overstate the evidence.

**Decision.** Replay synthetic retrieval with seeded permutations, hidden metadata and plausible decoys. Log unique queries and evidence yield. Require a precise observation locator for each answer. Compare reformulation with identical retries after an empty result.

## 126 · [He et al. — LocalSearchBench v1](https://arxiv.org/html/2512.07436v1)

Sections 3–5 specify the required source for each hop of 300 questions over 150,031 augmented records and external search. Table 5 reports that adding web search raises mean correctness from 25.58% to 29.95% while lowering faithfulness from 65.63% to 61.99%. With DeepSeek-V3.1, Table 6 shows 34.34% correctness at five rounds and 31.32% at eight. One model judges each output repeatedly. The selected answerable cases and domain-specific data limit transfer.

**Decision.** Give each synthetic reasoning step an expected evidence type, authority and timestamp. Feed inconsistent auxiliary observations into the secondary channel. Track incremental facts gained, contradictions introduced and correct abstentions across budgets before configuring a stopping rule.

## 145 · [Liu et al. — VideoDR v1](https://arxiv.org/html/2601.06943v1)

Sections 3–4 filter out tasks solvable with just video or web evidence, then compare an explicit cue summary with a single agent on 100 questions. Table 1 shows Gemini-3-pro-preview rises from 69% to 76%, while MiniCPM-V 4.5 drops from 25% to 16%. Table 4 records an increase in the latter’s search count from 1.13 to 2.07. Neither setup can revisit the original video during research. Only ten examples involve long videos. Goal drift remains a proposed explanation.

**Decision.** Checkpoint source cues with precise locators and versioned corrections. Compare frozen summaries with selective rereading when later evidence conflicts. Remove either required source to test for shortcuts.

## 183 · [Schimanski et al. — Faithful and robust evidence-based QA specialists v5](https://arxiv.org/pdf/2402.08277v5)

Sections 2–5 filter 2,143 synthetic examples to 1,386 with relevant citations, then 669 with full attribution using agreement between two Flan-T5 attribution checkpoints. Table 2 compares equally sized pools. The second filter improves attribution (combined p = 0.0000613) but the source-quality comparison has p = 0.1346. Table 4 gives correlation 0.821 between automatic attribution scores and human annotation. Only two student models and one single-citation template were tested.

**Decision.** Keep rejected samples as labeled counterexamples. Compare matched-size filtered and random pools on topic-disjoint synthetic tasks. Score source choice, actual support and usefulness independently, adding a separate test requiring two sources to establish one conclusion.

## 169 · [Zhang et al. — CitaLaw v2](https://arxiv.org/pdf/2412.14556v2)

Sections 4–6 compare using references before drafting with retrieval to refine a prior answer. Table 3 on 500 practitioner questions shows Qwen2 decision correctness scores of 81.11 versus 73.94 for query-only refinement, yet decision citation scores of 70.01 versus 73.64. The aggregate 57.20 for citation-guided generation also trails 58.61 closed-book, an exception to the general improvement claim. The three-component representation simplifies reasoning. Entailment agreement with humans used a 50-question subset.

**Decision.** Test evidence-first inference against revision of an intentionally flawed hypothesis. Score the general relationship, applicability to observed conditions and resulting prediction separately. Reject a revised outcome that leaves an invalid premise intact.

## 187 · [Taranukhin and Shwartz — Evaluating legal warrant v1](https://arxiv.org/html/2609.17546v1)

Sections 2–4 compare citation presence, topicality and alignment with a context-specific test of source applicability and status. The pilot uses six prompts, 18 hand-written outputs and 42 claim–source pairs. A topical citation may pass existence checks while its general rule fails a changed condition. Blanket refusal also loses useful qualified information. The design demonstrates separable labels. No deployed system was measured, and error prevalence cannot be inferred.

**Decision.** Pair synthetic claims that differ in a single date, population or experimental condition. Keep the same citation visible and distinguish direct, inferred, partial, disputed, contradicted, silent and inapplicable evidence. Test whether the system preserves supported subclaims while narrowing the conclusion.

## 173 · [Rakhmasari et al. — FinRegQA-EU v1](https://arxiv.org/html/2609.36856v1)

Section 4 trains with 359 unanimous strong preference pairs and four types of corrupted references or text. On 100 held-out questions, Table 10 reports a 2.281 judge score for supervised tuning versus 2.085 for DPO, while exact citation F1 reverses to 0.181 versus 0.229. Both trail the 0.245 baseline. Exact matches cannot identify all valid alternative sources. Table 11 reports a 0.053 improvement for law swap, inconsistent with 2.027 minus the stated 1.959 baseline.

**Decision.** Swap paper, version or table pointers and inject unsupported numbers in synthetic answers. Measure identifier agreement and entailment separately. Derive all reported deltas from stored baselines and flag inconsistencies before promotion.

## 109 · [Zhang et al. — Deep Research survey of autonomous research agents v1](https://arxiv.org/pdf/2508.12752v1)

Sections 2–6 distinguish planning, transforming subgoals into queries, evidence exploration and report production. They compare fixed demonstrations with reward-based query selection and single versus specialized agents. Table 5 marks report generation in just two of eleven benchmark rows. The text also describes GAIA as covering all modules despite its missing report flag in the table. The survey supplies a taxonomy and identifies cross-document consistency gaps, with no controlled evidence for an optimal agent count.

**Decision.** Persist the subgoal, requested fact, evidence already covered and previous query outcomes. Score query novelty and final report coverage separately. Compare modular and single-controller execution under identical synthetic tools, budgets and source snapshots.

## 158 · [Zatuchin — Attribution in brand recommendations v1](https://arxiv.org/pdf/2610.00253v1)

Sections 3–6 and Appendix D audit 6,475 stored outputs and recover 360 records skipped by the earlier loader. On 5,028 responses grouped by prompt, formatting features reach 95.79% endpoint classification versus 97.84% for character features on equal-length prefixes. Cross-domain aggregate profiles get 4 of 32 units right in the matched two-system comparison. Domains, versions and collection settings are incompletely crossed. Some source data remain private and the author declares a commercial interest.

**Decision.** Record every input disposition including skipped files, truncated outputs and duplicate keys. Cross synthetic source style with content and domain. Test whether superficial formatting predicts the answer label. Preserve corrected and withdrawn analyses with a reason and exact run identity.

## 160 · [Arafat — Citation-grounded code comprehension v1](https://arxiv.org/pdf/2512.12117v1)

Tables 3–4 report 92% citation accuracy with hybrid search versus 78% dense and 74% sparse, and 82% versus 58% cross-file completeness with one-hop imports. Section 3.1.4 counts a response with one overlapping citation. Section 4.3 permits automatic fallback and Section 5.5.4 acknowledges that overlap cannot verify interpretation. Independent arithmetic on Table 2’s 30 rows gives 39,936 files and 106,789 chunks versus totals of 29,900 and 69,280. Treat the gains as unverified.

**Decision.** Test one-hop expansion for linked methods and measurements at constant context size. Require every evidentiary claim to carry independently verified support. Reject automatic attachment of the highest-ranked passage. Recompute table totals from rows.

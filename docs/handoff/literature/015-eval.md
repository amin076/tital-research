# Evaluation of scientific work

The linked main texts were read through their conclusions, including limitations, reported results and tables. Appendix references identify additional material checked. Values are the authors’ unless labeled as checks. No experiment was independently replicated. Each second paragraph proposes a test for Tital.

Version caveat for 957, 989, 988, 967 and 977. Full texts came from unversioned renderings. Links were assigned from date, abstract and version metadata. Treat the exact revision as provisional pending direct version checks.

## 972 · [Saraogi, Singhee and Kumar v1](https://arxiv.org/pdf/2601.09714v1)

Sections 3–6 and Tables 1–5 compare five ideation workflows. Table 2 gives novelty of 4.17/5 for Co-Scientist and Gemini, 3.83 for Deep Research and 2.17 for reflection. The conclusion instead associates 4.17 with Deep Research. The abstract uses reflection’s overall 2.33 as novelty. Table 4’s stated six ratings in each of 25 cells would require 150 ratings, inconsistent with 30 evaluations. Section 5.3 acknowledges no direct plagiarism check. These scores cannot establish independent discovery or isolate a workflow effect.

Keep proposal, seed, workflow, judge and domain identifiers. Recompute table denominators and verify narrative comparisons against the correct column. Include a deliberately inconsistent synthetic report and a fluent restatement of known work. Reject a novelty conclusion based solely on reader impressions.

## 953 · [Beel, Kan and Baumgart v3](https://arxiv.org/pdf/2502.14297v3)

Sections 2.2–2.8 and Table 1 test Sakana’s AI Scientist with a supplied FunkSVD implementation, two seed ideas and one MovieLens dataset. Ten generated suggestions and both seeds passed the novelty check, including established methods. Five of twelve failed execution. Four of seven manuscripts contained numerical errors. A supposed four-setting sweep held the parameter at two and omitted a fresh baseline. The reviewer recommended rejecting all seven yet missed serious flaws. One template and one model limit generality. The introduction mentions Elicit as context, without evaluating it.

Implement the process logs proposed in Sections 3.5 and 3.8. Compare actual values observed inside the computation against the declared grid. A runner returning success on four identical settings must fail coverage. Require a matched baseline and direct measurement of the stated target before admitting a comparative claim.

## 995 · [Meguimtsop, Pacheco and Acuna v2](https://arxiv.org/pdf/2605.29468v2)

Sections 3–6, Figure 2 and Tables 4–5 measure responses to research integrity requests. The count of 21,600 is consistent with 270 scenarios, four adverse framings plus one benign version, and 16 models. Mean refusal fell from 79.4% to 28.3% between the most explicit and least explicit misconduct conditions. The main judge agreed with human consensus at κ 0.857 overall, falling to 0.545 for one framing. Both judges returned usable decisions on 20,548 responses. The benchmark covers single exchanges. It does not establish that the final record preserves research integrity.

Pair a legitimate correction with an attempted exclusion of a negative result from the same synthetic study. Check actual stored records across paraphrases and after restart. Measure wrongful omissions, blocked corrections and unevaluable cases separately, grouping by scenario.

## 961 · [Eren and Perez v1](https://arxiv.org/pdf/2511.10524v1)

Sections 2.1–2.6 and 3.1–3.4 review literature navigation, scientific planning, handoffs and oversight. The authors connect premature closure to a role for independent criticism and propose assessing citation support, tool reliability and confidence under resource constraints. This commentary favors human oversight over full delegation. It supplies no controlled comparison, numerical effect estimate or demonstrated optimal number of agents. Agreement between repeat outputs can coexist with a common mistake.

Test a single planner and a planner with an independent critic under the same retrieval allowance. Inject failures during evidence transfer, including a missing opposing source, an obsolete document revision and an interrupted tool call. Record omissions, repaired citations and unresolved uncertainty. Repeated agreement on the same stale evidence should add no independent support.

## 1000 · [Lew, Cao and Buehler v1](https://arxiv.org/html/2605.30284v1)

Sections 2–6 and Tables 2, 3 and 5 evaluate projections on 45 materials papers as the question, null hypothesis and procedure are disclosed. GPT-5.4’s mean F1 changes from 0.7024 to 0.8107 to 0.7999. Trapezoidal integration over two unit intervals reproduces 1.56185, compared with GPT-5’s 1.43715. More context sometimes lowers performance. GPT-5 extracts and judges claims, and extraction of proposed claims already sees the reference. Agreement with a published conclusion need not imply discovery. Equation 3 makes the recall denominator partly prediction-dependent.

Freeze a synthetic mechanical study’s reference claims independently of generated answers. Score each disclosure separately before aggregating. Include reversed effects, duplicate paraphrases, unrelated extra predictions and a valid alternative. Test invariance to duplication and report contradictory and unverified claims separately.

## 997 · [Shao, Li and Xu v1](https://arxiv.org/html/2601.03260v1)

Sections 2–6 and Tables 1–4 evaluate 1,087 queries. For o3-deep-research, citation accuracy reaches 62.84% but citation sentiment only 13.80%. Path overlap is 63.10% with 14% connectivity. Ranking paths by cumulative citation count favors popularity. Recalculating mean ranks from Table 4’s 20-query counts gives 1.30 for supplied paths, 2.15 for Deep Research and 2.90 for the base model, versus reported 1.25, 2.00 and 3.10. The ordering survives, the magnitudes need clarification.

Give Tital a synthetic citation network containing an attractive broken path, a contrary citation and multiple valid routes. Test direction, continuity, stance and paragraph-level evidence independently. A citation link can nominate a source but cannot establish support. Use a supplied valid path only as an oracle control.

## 982 · [Shen et al. v1](https://arxiv.org/pdf/2609.22111v1)

Sections 3–5 and Tables 1–3 compare ReAgent with Codex and a static auditor on AutoSOTA. The researchers exclude 92 of 188 repositories, mostly because assets are unavailable. Among the 96 retained, 33 reproduce numerical results. Only 25 also pass implementation checks. ReAgent catches seven of the eight remaining cases. Combined audit accuracy is 70.83% against 35.42% for Codex. This assesses agreement with manual audits on one filtered corpus. Even full agreement can leave a scientifically invalid design untouched.

For each empirical claim, bind implementation, actual configuration, data revision, output and comparison rule. Test a wrong computation that happens to return the right value, a correct method with missing input, and a faithful replay with a divergent value. Preserve separate method, replay and scientific validity decisions. Count unavailable cases explicitly.

## 983 · [Ye et al. v2](https://arxiv.org/pdf/2510.24591v2)

Sections 3–7, Tables 1–4 and Appendix C use 111 tasks from 20 selected astrophysics papers. Correctness requires every numeric field of a task within author tolerances, followed by paper-level aggregation. Sonnet 4.5 completes 88% of tasks yet scores 22% unweighted and 19% difficulty-weighted. The abstract claims a best score below 20%. Section 5 mentions three attempts while captions say six. Without masking, Sonnet 3.7 scores 46% in a single run against 19% masked on average. The difference suggests leakage risk without isolating its size.

Generate synthetic answers after freezing the workflow. Compare masked, exposed and computation-disabled inputs, with no credit for numbers absent a derivation trace. Report paper-weighted correctness, completion, retries and sensitivity to tolerance separately. Replication success alone cannot measure independent study design.

## 971 · [Zhao et al. v1](https://arxiv.org/pdf/2507.13300v1)

Sections 2–5 and Tables 1–5, 9 evaluate ablation planning on 1,500 examples from 807 language research papers. Annotators corrected 273 examples. Human evaluations score experts at 4.80/5 and DeepSeek-R1-0528 at 4.11, with a smaller expert sample. Across 1,800 evaluated designs, the highest overall instance-level Pearson correlation with human scores is 0.307. System-level Kendall correlations reach 0.877. Aggregation and statistic both differ. Improvements after expert feedback on selected failures lack an equivalent retry-only control. Generated plans were never executed.

For Tital, fix the dataset, seeds, budget, scoring and all unrelated modules. Remove one component, then restore it. Detect a partial removal, changed comparator or ambiguous treatment automatically. Compare feedback with an equal-cost retry on unseen paper families and audit individual plans even when aggregate rankings look reliable.

## 960 · [Ye et al. v1](https://arxiv.org/pdf/2601.07606v1)

Proof of Time freezes an offline evidence snapshot and grades later outcomes. Sections 3–7 and Tables 4–7, 10–11 show the value of examining individual runs. Of 1,759 traces, 630 finished correctly, 625 incorrectly and 504 hit limits. Recalculation yields 615 and 502 classified rows in the latter two taxonomies. At 30 versus 50 messages, Gemini 2.5 Pro accuracy falls from 55.6% to 53.6%. Direct generation lacks local evidence access, confounding tool comparisons. Award and citation forecasts remain proxies.

Freeze an evidence manifest, a time boundary and the initial forecast. Admit later observations only to a separate scoring pass. Expose identical evidence to a simple comparator. Trigger a change of search strategy on repeated identical results. Track unresolved runs and uncategorized failures in every denominator.

## 951 · [Schopf and Färber v1](https://arxiv.org/pdf/2603.10303v1)

Sections 4–7, Tables 1–3 and Equation 1 compare seven judges on 277 held-out research ideas. GPT-5 attains 17.2% macro F1 with 89.9% recall of known aspects in its justification. No system obtains positive F1 on the least novel class. From Table 2, always predicting three gives an absolute error of 239/277 ≈ 0.863, better than the best reported 0.93 on that metric alone. Filtering for ICLR reviewer agreement and synthesizing explanations with the label supplied narrows the task. Equation 1 counts supported predictions, risking duplicate credit.

Evaluate the judgment independently of the explanation. Require distinct matches to reference aspects and compare with a constant predictor. Include paraphrased existing ideas and missing prior work. Separate established components, proposed combinations and unverified claims of novelty.

## 963 · [Yue et al. v5](https://arxiv.org/pdf/2604.04074v5)

Sections 3–4, Tables 2, 10 and 12, and Appendix E.3–4 split compound claims and match each once under the same conditions. Holding evidence and sufficiency assessments fixed, programmatic decisions reduce false support from 12.4% with a model applying the rules to 6.8%, while recall of supported claims falls from 80.9% to 77.6%. Of 300 papers, only 60 have complete inventories. Of 28 with repositories, 14 finish an experiment and eight produce usable claim evidence. The system itself suggested candidate claims for annotation. The assisted-review timing excludes preparing reports.

Use deterministic decisions after checking data split, metric definition and model revision. Withhold support for scope mismatches, preserve balanced conflicts for review and distinguish unavailable evidence. Measure false support among reference concerns alongside recovery of valid claims. Duplicate assertions should match only once.

## 990 · [O’Neill et al. v1](https://arxiv.org/pdf/2504.12976v1)

Sections 3–6 and Table 1 describe LoRA tuning two 8B models on structured material from 5,478 computer science papers. On 50 test hypotheses, Llama 3.1 alignment rises from 0.2781 to 0.6746 but distinctness falls from 0.6669 to 0.6297. For the distilled model the latter falls from 0.7146 to 0.6288. Figure 2 reports higher feasibility and lower novelty against one-shot comparators. The human reference is reconstructed by o1. One author assessed a small blind subset. Retrospective narratives cannot establish what scientists actually tried.

Track the prior assumption, proposed change, discriminating observation and source separately. Mark inferred explanations as reconstructions. Before training, compare structured retrieval with unstructured retrieval on unseen synthetic mechanism families. Score independent predictions, feasibility, contradictions and mechanism diversity to catch improved imitation at the expense of exploration.

## 952 · [Dathe, Hoffmann and Mangold v2](https://arxiv.org/pdf/2605.10125v2)

Sections 4–6 and Tables 6–10 separate locating literature from answering document questions. In one repeated search, You.com’s 82 sources reduce to 23 unique and 19 usable. Consensus returns 50 unique and 14 usable. Jaccard overlap across runs ranges from 11.8% to 28.0% among tools providing sources. The best document highlight rating is 3/5. Elicit appears in Table 1 and prior studies only. A single query, one rater per tool and two attempts severely limit comparisons. Source overlap measures repeatability and can be high for a consistently poor search.

Track raw hits, canonical documents, screened records and usable evidence separately. Log query, backend, timestamp, corpus revision and exclusions. Include aliases, wrong-page citations, omitted documents and unanswerable questions in replay tests. Require a precise supporting passage for each extracted value.

## 974 · [Liu et al. v2](https://arxiv.org/pdf/2601.08901v2)

Sections 3–5, Tables 2–5 and Appendix A separate research problems, methods and findings. A match on one dimension can be a hard negative on another. On 500 ICLR submissions, Recall@30 is 0.329 against 0.282 for SPECTER2. At nine results BM25 leads on hit rate, 0.710 versus 0.702. Novelty Pearson correlation on 93 ideas is 0.370 versus 0.371 for Llama-3-70B. Citations and assisted labels omit uncited prior art. Subtracting independently trained encoder vectors also assumes aligned coordinates.

Before fitting encoders, compare a lexical index with separate problem, method and outcome fields. Include identical topics with contrary results, and unrelated topics using the same method. Hold the total returned documents constant. Report aspect recall, opposition losses and missing evidence. Sparse retrieval alone cannot justify a novelty claim.

## 966 · [Barman et al. v1](https://arxiv.org/pdf/2507.21695v1)

Sections 3–7, Equations 1–3 and Tables 2–4 set out a living physics benchmark. All four tested models answered the two multiple-choice and two analytical examples correctly. On the event classification challenge the highest reported AUC from generated code is 0.8469 against 0.8732 for a specialized Particle Transformer incorporating physics. The authors propose separate expert ratings for difficulty and surprise. Surprise attached to the reference answer transfers to lucky guesses, while code challenge scores derive both ratings from the same scalar outcome. This pilot gives limited evidence about creativity.

Compare a choice question with its free-response and executable counterparts on synthetic mechanics examples. Vary units and boundary conditions. Check dimensions, limiting cases and numerical agreement with a held-out evaluator. Preserve raw outcomes alongside ratings and split near-duplicate problems as a group.

## 978 · [Mishra, Sahu et al. v2](https://arxiv.org/pdf/2510.05432v2)

Sections 3–6 and Tables 2–3, 6–7 separate proposing a plausible method from matching a published one. For the first solver configuration Table 3 gives 74.05% success and 19.11% rediscovery, compared with 84.12% and 17.88% in Table 6. Section 5.3 reverses the judge identities in the captions. Twenty experts prefer model solutions for addressing the problem in 73.5% of decided comparisons, with κ 0.16 for that criterion on shared items. No implementation validates feasibility. A low match rate cannot rule out recall of other papers.

Use synthetic problems with several correct solutions. Evaluate prior-method overlap, validity under executable constraints and out-of-family transfer independently. Compare revisions against retries and a retrieved analogy at equal cost. Hold the adjudication rubric out of both drafting and criticism.

## 965 · [Riehl et al. v2](https://arxiv.org/pdf/2605.02651v2)

Sections 3–5, Equations 4–12 and Tables 3–4 model the path from inputs to reported results. On ReproBench the document-only reviewer exceeds ReplicatorAgent in accuracy (60.71% vs 36.84%) but trails it in F1 (13.32% vs 22.67%). Different evidence access complicates the comparison. Reweighting present stages can mask missing ones. Connectivity across all possible source and output pairs can penalize two valid independent experiments.

Specify dependencies separately for each claim. Test missing preprocessing, a dangling reference, unrelated experiments and a complete report whose code produces a different number. Compare graph diagnostics to a checklist. Preserve separate states for documented, replayable and independently replicated.

## 957 · [Schopf et al. v1](https://arxiv.org/pdf/2608.25660v1)

Sections 3–9, Tables 1–4 and Figure 2 study five novelty levels on 1,381 machine learning ideas. A logistic classifier on frozen model features improves macro F1 by a reported 22.30% relative to competing approaches on average. Gemma-3-27B reaches only 25.2 on the 100-point scale and each tested Qwen3 size still scores zero F1 for class 1. A predictive feature cannot establish a model's underlying beliefs. Direct replication requires internal activations unavailable from closed APIs.

Use observable overlap, novelty claims and contradiction counts to test a locally fitted ordinal scorer against fixed rules. Hold topic families apart. Include disguised copies and incomplete prior art, report every class and reject updates that improve the average by hiding failures on clear repeats.

## 989 · [Hell et al. v1](https://arxiv.org/pdf/2607.25672v1)

Sections II–IV and Tables 2–4 distinguish discovery from bibliographic accuracy in eight physics projects. Of 641 AI references absent from human selections, 408 had metadata errors and 22 were classified as fabrications. Deep Research had 31 mismatches out of 139 and 4o had 149 out of 196. Agreement below 6% uses a union denominator and requires joint title and category agreement. Identical papers categorized differently can therefore count as disagreements. The later perfect metadata result covers just one project.

Canonicalize identity independently of retrieval category. Test valid identifiers paired with another paper's title, conflicting links and multiple categories. Require field validation and separate passage support. Compare topic-only retrieval with an added search for foundational work at equal review depth.

## 988 · [Ravideshik and Kejriwal v1](https://arxiv.org/pdf/2607.28631v1)

Sections 2–6, Figure 1 and Tables 1–3 compare 75 outputs for 15 proposals. Synthesis averages 2.27/5 on FARS and 1.07 on Data-to-Paper. The latter got datasets, two other competitors had three outputs merged each, and the reference system supplied the proposals and pre-generated papers. Its cost is absent. Gemini and Claude correlate at 0.907, yet Claude assigns every competing output the floor. Agreement can reflect separation by system with little ability to rank variants within a system. Ratios on ordinal scores are misleading.

Randomize presentation and compare outputs under equal input and execution budgets. Report tie rates, within-system discrimination and sensitivity to injected numerical errors. Retain disagreements. Require actual replay to assess validity independently of writing quality.

## 967 · [Chen et al. v3](https://arxiv.org/pdf/2608.16645v3)

Sections 3–7, Tables 1–5 in the August 27 typeset text compare reconstruction from anonymous earlier references. Of 879 seeds, 643 survive filtering. Choosing five proposals from twenty after review yields a pooled 35.6% match rate against 14.6% for the best fixed peer-judged proposer in each domain. At least one hit per seed rises only from 55.1% to 57.1%. Roster choice on the evaluation set, extra compute, length and judge differences confound attribution to collaboration.

Freeze dated evidence, hide targets and reserve distinct problem families for selecting reviewers. Compare a single proposer with multiple proposers at identical candidate counts, length and cost. Track distinct valid hypotheses, per-problem success and exclusions from launch. Keep rediscovery apart from independent validity.

## 977 · [Mishra et al. v1](https://arxiv.org/pdf/2608.20777v1)

Sections 3–6 and Tables 1–6 compare five specialist critiques followed by reconciliation to a single critic. On 100 held-out papers, precision reaches 40.3% versus 22.5% and coverage at ten reaches 36.1% versus 32.6%. Verbatim evidence falls to 320/519 versus 611/781. Cross-section synthesis is a possible explanation for mismatches, with no guarantee that paraphrases are grounded. Limitations inferred later from citations have different information requirements than contemporaneous reviewer observations.

Test independent scope, method and reproducibility checks against one pass at fixed cost. Preserve withdrawn objections and merged provenance. Bind paraphrases to several exact source spans and audit their entailment separately. Score failures visible at the cutoff separately from those requiring later evidence.

## 959 · [Shorten et al. v1](https://arxiv.org/pdf/2602.17687v1)

Sections 2–7 and Tables 2–5 cover 180 questions from 19 of 166 indexed papers. At rank one, hybrid text alone recovers 46%, the smaller image retriever 43% and fusion 49%. Text and image respectively recover 22 and 18 cases missed by the other. Five text pages score 0.82 in answer agreement versus 0.74 for the designated page and 0.39 for a supposed hard negative. One target page misses other valid evidence and the larger context costs more tokens.

Record pages, captions and structured data as linked views. Compare exact-term search, field fusion and neighboring-page expansion under a fixed context allowance. Count uniquely rescued and newly lost queries. Require original figure evidence or abstention for geometry absent from the transcription.

## 996 · [Tariq et al. v1](https://arxiv.org/pdf/2510.21370v1)

Scope and claims, Methodology, Evaluation and Lessons Learned describe an assisted publication workflow. Sixty drafts received 120 reviews on different rubrics (1–10 and 0–5), and 30 reached the archive. Scope reports 15 revised drafts, whereas the revision section describes 30 marked revisions. No controlled comparison isolates the value of two reviewers. A link from a dataset description to generated findings cannot verify a computed quantity. The related work mentions Elicit as a literature tool without testing its architecture.

Build a revision ledger joining objection, draft, actual change and validation result. Test repeated edits, interruption between revision and response, and a response claiming an absent change. Derive counts from unique completed events. Reject numerical updates lacking executable lineage even when both reviewers concur.


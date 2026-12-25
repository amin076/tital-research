# Further checks on retrieval and experimental design

All numbers describe the source papers. Proposed Tital tests use synthetic development data.

## 118 · [Adamidi et al. — Scientific knowledge discovery v1](https://arxiv.org/html/2607.26670v1)

Section 2 and the [PDF query on page 2](https://arxiv.org/pdf/2607.26670v1#page=2) describe screening 1,589 candidates to 34 articles via one index. Retrieval and screening cover 21 and 14 articles with one overlap. Table 2 finds six of seven downstream pipelines lack dedicated retrieval labels. In the exception, QUAL-SG, removing judged relevance reduces citation F1 from 16.73 to 12.29. Human-selected references are incomplete relevance labels, and the sample concentrates in one disciplinary area.

**Decision.** Keep separate ledgers for candidate retrieval, eligibility, full-text inspection and claim support. Measure Recall@k before screening, false exclusions per criterion afterward and unsupported assertions after synthesis. Preserve uncertain records for full-text checks.

## 146 · [de Haas and Lee — Audio in augmented reality v1](https://arxiv.org/pdf/2209.01367v1)

This catalogue entry is peripheral to research automation. Sections 2.1–2.3 report 147 hits across two libraries, four duplicates, 98 screening exclusions and seven full-text exclusions, leaving 38 studies. The intended 2014–2022 window admits discretionary exceptions back to 2002. Sections 4–5 infer possible risks from neutral studies of localization and spatial cues. The prevention framework lacks a direct controlled evaluation of the proposed protections.

**Decision.** Use this as a review-accounting test. Reconcile synthetic counts from individual inclusion decisions. Require an explicit exception reason for each out-of-window record and flag any unsupported upgrade from adjacent observation to demonstrated intervention effect.

## 100 · [Piao et al. — AgentSociety² v2](https://arxiv.org/html/2607.11895v2)

The researchers separate agents coordinating a study from simulated respondents and link versioned hypotheses to configurations, logs and claims. Table 6 gives Kimi-K2-Instruct call success of 60.0% with generated code versus 45.6% with SearchTool. Section 6.1 normalizes subsequence length by expected calls and checks the best parameter match for each. Extra actions can pass both checks. Section 7.2 reports a substantive failure despite completed records. Contributions fall only from 8.25 to 8.04 across ten rounds, missing persistent decline in the human study.

**Decision.** Inject one extra experiment call into a complete replay. Verify exact multiplicity of committed effects, capture retries separately and quarantine unexpected writes. Record protocol completion and empirical replication as separate judgments.

## 98 · [Xu and Peng — Deep Research systems v1](https://arxiv.org/pdf/2506.12594v1)

Sections 1.1 and 5.5 select systems with at least two of three functions, public documentation and recent activity. Page 5 explicitly sets aside Elicit, ResearchRabbit, Consensus, Scite and STORM. A reference to Elicit’s homepage is no assessment of its architecture. Table 13 compares centralized, staged, distributed and hybrid designs qualitatively. Their effectiveness remains untested under common conditions. Even the reported Grok3Beta MMLU figures conflict at 79.9% and 92.7% in Tables 8 and 9 with the same citation. Section 9.2 acknowledges limited information on commercial internals.

**Decision.** Keep a separate record for excluded or mentioned platforms. Inject conflicting scores sharing one source, metric and model. Require locators for both, one source count and an unresolved status until the evaluation conditions are reconciled.

## 132 · [Lozano et al. — Clinfo.ai v1](https://arxiv.org/pdf/2310.16146v1)

Section 2 unions three searches, screens abstracts and builds numbered summaries for synthesis. Section 3 benchmarks Elicit as accessed in July 2023. Elicit scores higher on ROUGE-L than unrestricted Clinfo.ai short answers (0.218 versus 0.169), lower on source-augmented UniEval overall (0.713 versus 0.880). Tables 1–2 report 146 questions while Section 3 reports 145 remaining reviews. Table 3 shows the target review appears in 96.5% of unrestricted searches despite only 0.052 recall of its references. These historical evaluations use automated proxies.

**Decision.** Repeat each synthetic synthesis with the gold review allowed, removed and excluded by publication date. Retain empty retrievals and track primary-source recall, claim support and summary similarity independently.

## 194 · [Bašaragin et al. — How do you know that? v1](https://arxiv.org/pdf/2407.05015v1)

Sections 3–4 combine BM25 with rescored dense retrieval and adapt Mistral-7B to cite identifiers. Table 1 reports P@10 of 30.8% at 0.7 lexical weight versus 28.7% lexical alone and 14.4% dense alone. Three mixtures tie, so there is no uniquely optimal weight. On 823 questions with a title match, tuned v0.2 cites that article 98.8% of the time. This proxy hides three invented identifiers across the larger test and relevant-reference recall of 0.58 on ten manually assessed live-retrieval examples.

**Decision.** Give the generator local evidence indices mapped deterministically to immutable IDs. Test swapped indices, missing documents and title paraphrases. Report citation validity and actual claim support separately.

## 165 · [Kartáč et al. — VetScore v1](https://arxiv.org/html/2608.03675v1)

Sections 3–5 score excerpt support and error severity independently across 4,986 claims. Table 3 shows Gemini 3.6 Flash’s correlation with human-derived absolute penalties rises from 0.666 without risk weighting to 0.740 with it. For the normalized global result the order reverses (0.788 versus 0.772). Expert agreement for harm scores is only 0.462. Evaluation covers cited segments, leaves omissions unmeasured and judges excerpt fidelity without independently validating the excerpt’s truth.

**Decision.** Keep the maximum severity and absolute burden of unsupported claims alongside the normalized fraction. Test whether adding twenty trivial supported facts can conceal a single unsupported pivotal premise. Check prerequisite coverage independently.

## 830 · [Liu et al. — DeepMed Search v1](https://arxiv.org/html/2606.29746v1)

Sections 2–3 split a query into constraints, route them to a graph, literature or web search, then compare each chunk’s similarity to a target and a plausible alternative. Proponent, opponent and judge review the result. Section 5 reports about 9% improvement over vanilla retrieval on PubMedQA without raw paired counts. Table 2 lists capabilities, leaving the filter’s contribution unclear. A near-zero or negative cosine denominator can destabilize the ratio. Similarity alone cannot establish a causal mechanism.

**Decision.** Compare signed similarity differences against ratios on shared facts, rare discriminators, explicit refutations and near-zero similarities. Preserve the alternative’s supporting evidence even when it scores poorly for the target.

## 815 · [Kulkarni et al. — Statistical guardrails v1](https://arxiv.org/html/2611.28497v1)

This commentary compares four decision settings. Sections 3–5 and Table 1 show why observing interim signals and adapting a design require different evidence. A variable associated with outcomes may have identical associations in both comparison groups. Good forecasting under observed conditions also leaves the outcome under an alternative intervention unidentified. The authors propose prespecified adaptations and simulation of false positives, power and bias. The framework has no prospective validation in the paper.

**Decision.** Simulate an outcome predictor with zero differential effect and multiple interim looks. Test whether Tital asks for an interaction contrast and preserves the adaptation history before accepting any subgroup effect. Compare empirical false positives with a single fixed analysis.

## 803 · [Chen et al. — Statistical considerations for AI validation v1](https://arxiv.org/pdf/2303.05399v1)

Sections 3.3–3.5 separate performance on new sites from repeated measurements under fixed and varied conditions. Section 4.2 compares two hypothetical classifiers differing only in input rejection. Discarding hard cases can inflate conditional accuracy. Table 1 includes rejected positives and negatives in separate denominators for worst-case sensitivity and specificity. Section 4.3 also separates ranking, calibration and decision utility. These are design recommendations. The paper leaves validation of continuing updates unresolved.

**Decision.** Keep one outcome per assigned case, including retrieval failures, invalid inputs and abstentions. On identical synthetic cases compare conditional accuracy, rejection by class and conservative all-case performance. Reserve external-validation language for independently sourced tests of frozen settings.

## 832 · [Islam — Uncertainty-aware abstention v1](https://arxiv.org/pdf/2601.01008v1)

Sections III–IV divide perception, local uncertainty and decision control. Figures 2–4 illustrate variable uncertainty across one sequence and deferral at ambiguous boundaries. Table I compares design features. Section VI explicitly acknowledges qualitative examples, limited cases and uncalibrated uncertainty. There is no measured reduction in error against forced prediction, and the threshold description leaves equality ambiguous.

**Decision.** Defer individual unsupported claims while retaining verified neighbors. Propagate uncertainty only to conclusions requiring those claims. Test exact threshold equality, missing scores and values on both sides of the cutoff. Compare coverage and error among accepted claims against forced answers and random deferral at matched coverage.

## 198 · [Wang et al. — BioCheck Agent v1](https://arxiv.org/pdf/2608.23811v1)

Section 3 rewards label accuracy, Boolean queries and evidence on both sides. It penalizes identifiers outside the retrieved set and low quote overlap. Table 1 shows HealthFC macro F1 at 70.28 for the base agent, 66.10 with outcome-only training and 73.59 with evidence-aware training. Table 2 supports the evidence score ranking under a second judge. Section 4.1 removes insufficient-evidence cases, while the evidence evaluation favors items agreeing with the verdict. Neither establishes appropriate abstention.

**Decision.** Use synthetic examples with missing support, unresolved conflict and a near-verbatim quote reversing a negation. Score source membership, textual fidelity, entailment and counterevidence recall separately. Award no credit for redundant Boolean syntax.

## 840 · [Hossain et al. — MedBayes-Lite v3](https://arxiv.org/pdf/2511.16625v3)

The revised paper averages stochastic encoder predictions, calibrates on separate data and defers high-entropy cases. Table 8 gives PubMedBERT’s MedMCQA expected calibration error as 0.255 before versus 0.023 after. At threshold 0.7 accepted accuracy rises from 0.571 to 0.818, but coverage falls from 0.541 to 0.100. Risk ranking fails to improve. Table 12 gives a slightly different full calibration error of 0.030. Table 15 shows almost no confidence response to numerical corruption. Severity strata use heuristics and transfer covers one dataset pair.

**Decision.** Compare against cheap temperature scaling at matched coverage. Measure calibration, risk ranking, numerical consistency and deferral workload independently. Test a changed decimal with unchanged prose and reject silent reuse of previous confidence.

## 193 · [Ortega and Gómez-Pérez — SciClaims v2](https://arxiv.org/pdf/2503.18526v2)

Section 3 uses one Llama 3 8B model to extract and refine claims and verify retrieved evidence. Tables 3–4 show prompt refinement raises judge-approved claims from 47.37% to 76.36% while candidates shrink from 779 to 516 and all-claim R@5 drops from 0.7135 to 0.6777. Human reviewers find sufficient evidence in 60% of sampled pairs. The interface shows conflicting dated evidence but suppresses insufficient-evidence labels. The corpus also favors heavily cited papers.

**Decision.** Retain the original claim alongside each reformulation and search both. On a fixed set of propositions, count omitted claims, missing evidence and false resolutions separately. Surface unresolved claims in the report.

## 106 · [Yu et al. — MedResearcher-R1 v4](https://arxiv.org/pdf/2508.14880v4)

Sections 4–5 combine guided examples that hide intermediate entities with unguided successful tool traces, then optimize after supervised training. Table 3 reports 27.5/50 on MedBrowseComp versus 24.2 without masked guidance, 23.0 with common entities only and 12.0 with reinforcement alone. The fractional counts need aggregation details. Mean tool calls also vary from 3.2 to 4.5, and 50 questions offer limited evidence of transfer. Section 6.3’s successful-trace analysis cannot establish a causal verification benefit.

**Decision.** Cross rare versus familiar aliases with short versus long evidence paths, fix retrieval budgets and withhold bridge names. Test whether cited observations actually recover the missing links. Keep failed traces in all denominators.

## 805 · [Lu and Su — Dialectic-Med v1](https://arxiv.org/html/2604.11258v1)

The proponent proposes, an opponent searches visual regions for inconsistent observations and a mediator revises a graph. Table 2 gives 72.46% on the filtered MIMIC-CXR-VQA task versus 68.95% using only the last hypothesis. There is a feasibility constraint. Equations 2 and 4 average the top k normalized attention weights, bounded above by 1/k. For k of four or more the default 0.3 threshold is unreachable. The paper also acknowledges false consensus if retrieval misses a relevant region.

**Decision.** Validate attainable score ranges before enabling a stopping rule. Compare replay with and without an early refutation after later repetitive support. Record an unsuccessful search separately from a falsification attempt with adequate observations.

## 841 · [Huang et al. — PULSE v1](https://arxiv.org/html/2603.10492v1)

Algorithm 1 and Methods aggregate synonyms from eight hypothesis rounds and retrieve literature for ten candidates. Across 82 cases, Figures 1–2 and Results show 57.32% top-one and 79.27% top-four accuracy versus 65.85% and 82.93% for one senior specialist. Nonsignificance does not establish equivalence. The groups receiving concurrent and delayed suggestions differ, complicating causal interpretation. The text on detrimental switching is incomplete even in the [PDF, page 9](https://arxiv.org/pdf/2603.10492v1#page=9).

**Decision.** Preserve initial and revised rankings. Count wrong-to-right and right-to-wrong transitions on the same cases. Require evidence distinguishing a proposed subtype before replacing a supported general explanation.

## 170 · [Košprdić et al. — VerifAI v1](https://arxiv.org/html/2604.08549v1)

This pipeline shares retrieval and generator evidence with entry 194, so those results are dependent. It adds a separate claim–abstract verifier. Table VIII shows the effect of replacing gold evidence with retrieved evidence. Conclusion agreement on lists drops from 83.33% to 52.78%, while yes/no stays at 82.35%. Table IX’s best overall accuracy of 0.84 coexists with contradiction F1 of 0.12 against GPT-4o labels, an automated proxy. Table X’s model assignments for commercial tools including Elicit lack primary verification here.

**Decision.** Run identical claims with oracle versus retrieved evidence. Stratify by required fact count and test implicit contradictions that reverse the most frequent category while sharing nearly every word.

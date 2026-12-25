# Tool validation, benchmark design and generalization

These notes examine the main text of each listed version. Numerical comparisons come from the authors. Proposed Tital tests require separate development data and independent verification.

## 810 · [Lou et al. — CXRAgent v2](https://arxiv.org/pdf/2510.21324v2)

Section III and Algorithm 1 let the director validate supporting and refuting observations and choose whether to recruit a team. Under three distractors per correct response, Table IX improves Qwen accuracy from 26.1% to 31.8% on MIMIC-CXR. Most cases still fail. Table XI improves GPT RaTEScore from 0.538 to 0.569 with access to previous tool and validation results. This tests within-case memory. The director also validates its own inputs, creating correlated error risk.

**Decision.** Inject three conflicting tool results against one grounded observation. Compare raw voting, director review and independent source checks with and without prior observations. Test restart recovery separately from same-run context.

## 93 · [Lupidi et al. — AIRS-Bench v1](https://arxiv.org/html/2602.06855v1)

Sections 4–5 define isolated labels, fixed metrics and at least ten seeds per task under common resources. Figures 7–8 report 58.8% valid submissions and an average normalized score of 23.4%. Tables 3–5 record four of twenty tasks exceeding literature baselines in at least one run, including 93.1% versus 90.5% using out-of-fold stacking for SICK. Best runs exaggerate typical outcomes. Equation 2 also lets a new worst run change historical normalization.

**Decision.** Freeze reference scores and seeds before comparing sequential and branching research policies. Persist raw scores, invalid attempts, best and typical runs independently. Interrupt after a valid result and verify recovery preserves it when subsequent work fails.

## 96 · [Xie et al. — How Far Are AI Scientists from Changing the World? v2](https://arxiv.org/pdf/2507.23276v2)

Figure 1 separates acquisition, ideation, experimental challenge and feedback-driven improvement. Section 6 distinguishes improvement of one artifact from sustained learning across projects. In Tables 4–5 a single DeepReviewer model flags experimental weaknesses in all 28 public manuscripts from five systems and reproducibility concerns in 20. Zochi’s highest mean score of 4.63/10 rests on two papers. Public selection and a common automated judge limit the ranking’s reliability.

**Decision.** Record a falsifier, executable control and failed predictions for each candidate. Evaluate whether a stored correction reduces the same error on different synthetic tasks after restart while preserving previously solved cases. Track manuscript quality separately.

## 823 · [Berger et al. — Reasoning LLMs in the Medical Domain v1](https://arxiv.org/pdf/2508.19097v1)

Sections V–VIII contrast fixed specialist hierarchies, intent-based routing, prompt tuning and separate evidence stores. The survey quotes 83.9% PubMedQA accuracy for MDTeamGPT and 82.6% for AutoMedPrompt. These are secondary figures from different studies. They cannot isolate a benefit from maintaining separate answer and reasoning stores. Section X warns that visible explanations can remain unsupported and that longitudinal updates need further evaluation.

**Decision.** Separate verified outcomes from proposed explanations. Correct a premise without changing the answer, then check whether downstream explanations are revalidated. Compare intent-based routing against a fixed team on identical evidence, including the worst-performing task family.

## 828 · [Ma et al. — Medical Reasoning in the Era of LLMs v2](https://arxiv.org/pdf/2508.00669v2)

The v2 subtitle says “Comprehensive” where the catalogue says “Systematic.” Sections 3.1–3.2 distinguish weight updates from retrieval, selection and debate during inference. Section 3.2.3 proposes explicit uncertainty on contradictions between fixed knowledge and retrieved updates. Equation 1’s logic term allows format checks that could reward invalid content. Section 6 and Limitations discuss unfaithful explanations, incomplete study capture and limited depth. No pooled result establishes a winning conflict policy.

**Decision.** Pair an authentic correction with a newer low-quality contradiction. Verify source identity, scope and chronology before superseding a claim. Test abstention on unresolved conflicts, and reject syntactically perfect arguments with unsupported premises.

## 802 · [Tong et al. — Agentic AI in medicine v1](https://arxiv.org/html/2607.25489v1)

Figure 1 and Sections 2–3.1 distinguish 2,192 database hits, 1,649 screened records and 557 provisionally included studies. The 445 Europe PMC hits were never individually screened. Table 2 and Figure 4 compare controller, collaborative, retrieval and multimodal designs while separating functional complexity from validation maturity. The authors report no consistent superiority of multi-agent systems over strong single models. Heterogeneity and incomplete exports preclude pooled ranking.

**Decision.** Keep discovery, duplicate resolution, full-body review and independent replication as distinct evidence states. Verify counts against excluded and inaccessible records. Benchmark added roles by marginal error recovery and citation fidelity, recording tool failure even on correct final answers.

## 209 · [Zhang et al. — CityNavAgent v1](https://arxiv.org/html/2505.05622v1)

Sections 4.2–4.3 combine hierarchical goals with a graph of successful prior trajectories. Table 3 reports simulated success of 28.3% against 11.7% without graph memory, but substitutes random exploration for search in that ablation. Table 1 reports only 11.7% success for the full system in unseen settings. The authors acknowledge absent backtracking. Reuse and generalization therefore need separate tests.

**Decision.** For synthetic literature search compare the same planner with and without stored evidence paths. Retain failed searches separately, record the first invalid link and backtrack to its parent. Report performance separately for recurring questions, novel domains and misleading aliases.

## 246 · [Kemmerling et al. — Beyond Games v1](https://arxiv.org/pdf/2303.08060v1)

The catalogue’s resolved title is blank. The indexed ID and stamped PDF identify this systematic review of 129 neural Monte Carlo tree search applications. Figures 7 and 9 find 79 papers describing learned guidance during selection, versus 18 during expansion. Expansion details are missing in 53. Sections 5.2 and 5.8 distinguish evaluating a previous best policy from using relative performance as a learning signal. Heterogeneous tasks and possible publication bias limit design recommendations.

**Decision.** Compare deterministic selection, learned ranking and early pruning on synthetic search trees with a deliberately weak-looking correct branch. Track missed discoveries, execution costs and replay accuracy. Preserve stochastic failures alongside the best checkpoint.

## 176 · [Michelucci — An Introduction to Large Language Models for Scientists and Professionals v1](https://arxiv.org/html/2610.37684v1)

Table 6.1 contrasts seven chunking strategies. Retrieving a narrow passage and returning its containing section can recover lost context, while overlapping windows add redundancy. Sections 8.7.5–15 structure a classroom exercise around lookup, cross-paper synthesis and interpretation. It asks students to check at least five claims directly, probe for missing outcomes and verify explanations for disagreement. The exercise provides no measured accuracy gain or preferred chunk size. Section 7.4 places limited agent decisions inside a fixed workflow.

**Decision.** Compare overlapping windows with parent retrieval at equal token cost. Place a qualification across a synthetic boundary, omit a requested endpoint and vary study duration. Score qualification recovery, abstention and whether the system labels inferred explanations separately from findings.

## 214 · [Tang et al. — A Survey on (M)LLM-Based GUI Agents v2](https://arxiv.org/pdf/2504.13865v2)

Section 2.3.2 distinguishes state-dependent guidance from paired success and failure traces, subtask retrieval from hierarchical memory and search by content. Table 1 and Figure 9 compare evaluation methods. Matching a fixed trace can reject valid routes even when extra steps are allowed. Checking final state can overlook skipped prerequisites. Graphs permit alternative routes with separately verified subgoals. Sections 5.1 and 5.3 identify interruption recovery as an underrepresented test. The survey offers no controlled estimate for research reasoning.

**Decision.** Interrupt synthetic research before and after a source correction. Permit independent searches to reorder. Require every dependency of a revised claim to refer to a current source, measure duplicate work and reject resumed reports missing verification even when their conclusions match.

## 813 · [Han et al. — Large language models in medical time series analysis v1](https://arxiv.org/html/2609.22262v1)

Table 3 separates the type of supervision from the subset of weights updated. Figure 2 contrasts six ways of conditioning predictions, including retrieved records, supplied labels and learned prompts. Table 4 and Section 5 show a sampling imbalance across 62 studies, with 34 using ECG and seven using PPG. These are overlapping categories. The authors acknowledge narrative selection. Metrics from different tasks cannot establish which prompt is best. Poor compression and a misleading retrieved neighbour can both yield persuasive explanations.

**Decision.** Give Tital synthetic sensor traces with identical averages but opposite event order. Compare summaries, raw intervals and retrieved histories. Score temporal ordering, unsupported mechanism claims and abstention when the critical interval is missing.

## 197 · [Zhi et al. — Reinventing Clinical Dialogue v1](https://arxiv.org/pdf/2512.01453v1)

Figure 3 and Table 7 cross the source of knowledge with the degree of action delegated. Sections 3.3 and 3.4 distinguish a ledger of queries, sources and evidence gaps from the state of a prescribed workflow. One can improve query selection using feedback while keeping source approval independent. Table 9 separates statement support, complete response support, citation relevance and claim coverage. The taxonomy provides no controlled demonstration that a citation requirement guarantees entailment. The PDF retains placeholder publication metadata.

**Decision.** Construct a synthetic answer with four supported claims and one invented quantity beside a real citation. Require the response check to fail, preserve the four supported claims and reopen only the failed dependency.

## 825 · [Khaled et al. — Leveraging MIMIC Datasets for Better Digital Health v1](https://arxiv.org/pdf/2506.12808v1)

Sections 2.3–2.6 compare custom extraction with shared preprocessing, identifying coding changes, informative missingness and unstable inclusion criteria. Table 7 reports AUROC ranges of 0.75–0.82 for logistic regression and 0.87–0.92 for late fusion. Variable protocols preclude a matched comparison. A citation audit finds a concrete failure. Sections 3.1.3 and 3.1.4 both cite reference 226. The bibliography identifies a mortality challenge, leaving the separate CheXpert dataset claim unsupported by that pointer.

**Decision.** Attach dataset, protocol, split and metric to each result. Test a reused citation number supporting only one of two synthetic claims. Require independent verification of each and block ranking across different evaluation cohorts.

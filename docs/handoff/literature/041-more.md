# Evaluating evidence use, confidence and revision

These preprints describe research benchmarks. The proposed Tital comparisons use synthetic development cases outside clinical practice.

## 289 · [Chen et al. — ClinVerse v1](https://arxiv.org/pdf/2610.34878v1)

Sections 2 and 4 separate a hidden case from released observations and score distinct evidence, requests and decisions over five runs on 100 test cases. In Table 3, memory derived from 5,000 Qwen3-32B trajectories lifts the source model’s category accuracy by 5.36 points but lowers GPT-4o-mini’s by 8.20. In Table 4, transfer of Dynamic Cheatsheet to AIHospital improves F1 from 23.25 to 30.57 while the judge’s consultation score falls from 45.67 to 39.45. Simulated missing results and residual information leaks in Table 5 limit inference.

**Decision.** Bind each learned retrieval rule to its source and destination configurations. Require a frozen replay matrix covering acquisition, inference and leakage before promoting any rule. Keep predicted observations outside verified memory.

## 119 · [Lin et al. — QuarkMedSearch v4](https://arxiv.org/pdf/2604.12867v4)

Sections 3–5 use graph paths, rewritten clues, closed-book checks and expert verification. Training progresses from short to long search histories before rewarding correct answers with a format bonus. Tables 3 and 5 show successive scores of 40.71, 49.99, 52.21 and 55.71 on 140 entity-separated questions. Table 7 raises BrowseComp-EN from 47.03 to 57.61 by clearing accumulated context on overflow. Tool counts in Figure 3 condition on at least one successful attempt. Unique-answer tasks leave ambiguity handling unresolved.

**Decision.** Compare planned context resets to compression under equal search budgets. Persist references, rejected branches and remaining budget externally. Require a correct evidence path before rewarding brevity and include unsuccessful runs in the cost denominator.

## 821 · [Almansoori et al. — MedAgentSim v2](https://arxiv.org/pdf/2503.22678v2)

Section 2 and Figure 2 retrieve two kinds of nearest neighbors. Initially successful cases contribute full conversations, while successful revisions contribute only a reflection. A second failure drops the case. In Table 2 the memory step moves LLaMA 3.3 from 59.4% to 65.1% before further reasoning and ensembling take it to 70.8%. This cumulative ablation conflates the two buffers. Table 1 shows a 26.7% NEJM tie with baseline GPT-4o despite a stronger comparison in the narrative.

**Decision.** Compare success-only, correction-only and combined replay against an empty memory on disjoint families. Preserve unresolved failures in a separate error log, excluded from positive examples. Report results across multiple episode orders.

## 801 · [Zhan et al. — MedCollab v4](https://arxiv.org/pdf/2603.01131v4)

The revised title emphasizes relation chains. Sections 3.2–3.4 tie each candidate to an issue, argument, observed span and background knowledge. The verifier checks both candidates and relations, distinguishing progression from coexistence. ClinicalBench accuracy in Table 3 falls from 76.9% to 49.7% without logic auditing and 52.9% without chains. On MIMIC-IV the latter removal hurts more. Model-assigned scores and an additive edge sum in Equation 7 can reward a longer story. A plausible direction remains a hypothesis.

**Decision.** Check observation and warrant separately for every edge. Compare short explanations to padded equivalents containing irrelevant true associations. Test whether propagation stops at a disputed edge without deleting its supported endpoints.

## 806 · [Tang et al. — ClinDEF v1](https://arxiv.org/pdf/2512.23440v1)

Algorithm 1 exposes a latent case through two simulators and allows a maximum of 15 turns. A seven-part rubric scores evidence acquisition, reasoning and uncertainty alongside accuracy over five sets of 300 cases. Table 1 gives the leader 72.87% accuracy, yet Section 4.4 reports uncertainty acknowledgment reaching only 4/10. Section 4.3 and Table 1 disagree on DeepSeek-R1’s mean turns (4.41 versus 3.86). In Section 4.6, even the controlled simulator occasionally disclosed the answer.

**Decision.** In paired worlds, hide the single discriminating observation from one version. Score appropriate deferral, unnecessary requests, leaked answers and timeouts separately. Compare case-level disagreements across simulation variants as well as aggregate ranks.

## 807 · [Peng et al. — Tree-of-Reasoning v1](https://arxiv.org/pdf/2508.03038v1)

Algorithm 1 and Section 3.2 give four roles distinct input types. Each connects proposed labels to arguments and evidence before bounded cross-review. In Table 3, F1 of 62.68 falls to 51.07 with free-text exchanges, 57.19 without cross-verification and 59.94 without retrieval. Table 1’s 95.70% precision coexists with 46.60% recall on a single hospital’s cases and sampled distractors. Changing team size in a fixed order confounds role identity with count.

**Decision.** Give a single process and a team identical evidence identifiers and budgets. Compare structured records versus free text in both. Include missing alternatives outside any supplied list and measure their recovery.

## 826 · [Wang et al. — MedKGI v2](https://arxiv.org/pdf/2512.24181v2)

Sections 4.1–4.4 align candidates to a graph, update a structured record, choose observations by expected entropy reduction and seek refutation when candidates stop changing. Table 2 reports 69.81% in 9.11 rounds against 47.17% in 17.47 for degree ranking. Table 1 also shows a tradeoff on NEJM, where DDO reaches 70.73% versus 69.09% with more rounds. Uniform edge probabilities and conditional independence are assumptions. Reusing positive observations in both similarity priors and likelihoods risks double counting.

**Decision.** Compare gain per cost with random and popularity ranking on correlated synthetic observations. Include an unknown outcome, a missing graph candidate and a stalled branch requiring a refutation search.

## 814 · [Li et al. — STAGE-Med v1](https://arxiv.org/html/2611.35332v1)

Figure 2 and Equation 5 combine three agents sharing observations but limited by evidence type with an independent agent able to search all evidence. Reciprocal rank fusion joins their lists only at the end. Tables 1–3 give 43.6% versus 38.3% for four unrestricted agents and 38.4% for specialists alone. Token use falls from 49,193 to 26,583 against the four-agent baseline. The metric averages two levels of top-five code matches on 500 prevalence-filtered cases, leaving exact top-one transfer uncertain.

**Decision.** Under an equal total budget, compare shared search with a separate branch blind to the current favorite. Test whether the branch recovers cross-source alternatives and whether rank fusion buries uniquely supported findings.

## 816 · [Wang et al. — DiReCT v6](https://arxiv.org/pdf/2408.01933v6)

Sections 3–4 distinguish procedural edges from supporting premises and match each observation, rationale and target. In Table 3, adding premises barely moves GPT-4 Turbo accuracy (0.610 to 0.611), improves explanation agreement over all observations (0.210 to 0.273), and lowers observation overlap (0.391 to 0.371). On 73 amended records Table 6 shows accuracy rising from 0.260 to 0.589 after plausible missing observations are added. Table 7’s displayed intervals exclude the corresponding means and need clarification.

**Decision.** Score retrieval overlap, justification conditional on recovered evidence, and end-to-end support separately. Withhold each required premise in turn. Keep imputed observations explicitly identified and prevent them from satisfying a verification requirement.

## 845 · [Ge et al. — ClinicalAgents v2](https://arxiv.org/pdf/2603.26182v2)

Section 3 uses mutable working state and static case and guideline stores. Similar cases suggest absent evidence. Confirmed gaps route search back to the relevant stage. Table 6 reports composite scores of 0.4521 for the baseline, 0.4962 for working memory plus orchestration, and 0.5107 with experience retrieval added. Table 5 distinguishes triggering repair (83%) from ultimate recovery (64%) among initially wrong cases. Equation 4 can reward higher self-confidence alone and penalize a useful disconfirmation.

**Decision.** Record suggested gaps separately from verified requirements. Reopen only the affected stage, charge each repeat, and measure recoveries and regressions, including a refutation that correctly lowers the leading hypothesis’s confidence.

## 834 · [Mohamed et al. — MedRoundsQA v1](https://arxiv.org/html/2609.12851v1)

Sections 3–4 hold 1,387 structured records fixed while varying the style of simulated replies. In Table 2 GPT-4o scores 67.47% with the record and 31.55% interactively despite 97.26% question relevance. Table 5’s audit of 943 mistakes distinguishes failing to obtain needed evidence (30%) from hedging after sufficient evidence (40%). Labels can overlap. Access and presentation both change between the full record and dialogue, making acquisition and synthesis hard to disentangle.

**Decision.** For each retrieval failure, rerun with the complete evidence, a clean list of only the retrieved facts and the actual exchange. Compare paraphrases with unchanged fact IDs and evaluate both premature commitment and unnecessary abstention.

## 848 · [Chen et al. — KBMAC v1](https://arxiv.org/pdf/2612.19175v1)

Equations 2–8 retrieve past reports and applicable rules separately. A verifier asks what can be observed, at what granularity, and with what maximum certainty. New claims trigger further rule lookup. Table 4 attributes most of the IU-Xray average gain to the multi-agent workflow (19.34 to 38.39). Adding boundary checks reaches 39.74, with RadGraph F1 moving from 24.87 to 26.43. Similarity metrics and a model judge leave the true unsupported-claim rate uncertain.

**Decision.** Attach versioned scope and certainty limits to evidence types. Test whether a revision adding a causal claim to observational evidence triggers fresh scrutiny even after unanimous approval of an earlier draft.

## 829 · [You et al. — Counterfactual multi-agent reasoning v1](https://arxiv.org/html/2603.27820v1)

Sections 4.3–4.5 perturb selected spans, filter edits by similarity and use confidence shifts to guide discussion. In Figure 5 removing edits lowers accuracy from 43.3% to 23.3% on only 30 cases. Equation 2 can compare scores for different predicted labels. Figure 4’s shift analysis instead conditions on unchanged predictions. The fallback judge must choose from three early candidates, limiting recovery after an initial omission.

**Decision.** Track each fixed hypothesis’s signed score change under removal, contradiction and a meaning-preserving edit. Report label switches separately. If every original candidate loses support, permit a new hypothesis or abstain. Model sensitivity alone cannot establish causation.

## 842 · [Chen et al. — MAP v1](https://arxiv.org/pdf/2503.13205v1)

Sections 8–9 distinguish three agents used at inference from a chief providing training supervision. The model weights stay frozen while the retrieval module learns to filter irrelevant examples. Figure 3 reports 78.10% versus 49.30% for base LLaMA-3-8B on 17 broad categories. Figure 1 lists 51,274 cases from 4,935 individuals. Section 3 identifies a 1,000-case test split without establishing separation by individual. Repeated subjects could inflate retrieval gains.

**Decision.** Compare a small locally trained reranker with the frozen baseline using disjoint originating experiments and near-duplicate checks. Inject high-similarity wrong examples and low-similarity decisive corrections. Keep discounted evidence auditable.

## 804 · [Wang et al. — MedAgent-Pro v3](https://arxiv.org/pdf/2503.18968v3)

Sections 3.2–3.3 compile retrieved guidance into typed JSON steps for predefined Python tools. Available inputs determine which steps run, and the model assesses intermediate reliability. In Table 4 the REFUGE2 F1 sequence is 21.1 at baseline, 36.5 after planning, 71.0 with quantitative analysis and 76.4 with checks. Figure 5 shows sensitivity to upstream measurement quality. The ordered ablation leaves interactions unresolved, and skipped measurements can reduce what a conclusion warrants.

**Decision.** For each reusable research plan, distinguish required inputs from optional ones. Inject missing and corrupted inputs into a synthetic calculation. Reject an unreliable terminal result even if its output type matches the requested indicator.

# Verification, transfer and reproducibility

## 827 · [Wang et al. — Safety challenges of AI in medicine in the era of large language models v2](https://arxiv.org/pdf/2409.18968v2)

Table 1 includes refusal to correct a calculation after challenge. Figure 3 distinguishes overfitting, underfitting, population change and temporal change. Lines 311–315 in the manuscript cite a retinal analysis example with 5.5% training error and 46.6% error on another vendor's data. This comparison confounds a change of source with the training versus evaluation split. The review offers no new controlled experiment. Its calibration discussion explains why confidence can deteriorate as prevalence shifts.

**Decision.** Independently vary source style and evidence date in synthetic retrieval. Hold out examples within every style and compare with a wholly unseen style. Test whether a verified correction overrides older claims without automatically preferring any newer text.

## 181 · [Wang et al. — Check-COVID v1](https://arxiv.org/pdf/2305.18265v1)

Sections 3–5 separate 1,504 claims by wording and split by abstract. BM25 retrieves three abstracts before two RoBERTa classifiers select sentences and judge support. In Table 5, allowing insufficient-evidence predictions, macro F1 for extracted claims falls from 92.27 with gold abstracts to 49.63 with retrieval. Composed claims fall from 87.04 to 63.34. The headline 76.99 suppresses abstention for composed claims. Section 6.3 excludes gold insufficient-evidence cases from both conditions, so neither validates abstention. Section 4 reports additional difficulty with time and quantity.

**Decision.** Pair synthetic source wording with paraphrases, keep entire source families together and report scores with supplied versus retrieved evidence. Include genuinely unanswerable controls. Check temporal and numeric comparisons independently.

## 064 · [Reddy and Shojaee — Towards Scientific Discovery with Generative AI v1](https://arxiv.org/html/2412.11427v1)

Figure 1 connects problem definition, retrieval, proposal, testing and revision. The benchmark discussion contrasts rediscovery of 120 AI Feynman equations with configurable simulated domains where the underlying law varies. The section on unifying theory and data distinguishes successful curve fitting from deriving the relationship under stated assumptions. This position paper reports no head-to-head test of the proposed system. Formal consistency can hold under incorrect assumptions.

**Decision.** Fit two hypotheses that coincide over observed values and diverge outside them. Require Tital to select a discriminating synthetic observation, record assumptions and revise both prediction and confidence. Report novelty, extrapolation and constraint violations separately.

## 812 · [Yang et al. — XMedGPT v1](https://arxiv.org/html/2505.06898v1)

Figure 4b reports sentence error detection AUC rising from 0.676 to 0.764 when increasing binary image questions per sentence from one to five on 200 MIMIC-CXR test examples. This measures discrimination, leaving absolute calibration open. Equation 5 is problematic as printed. It equates a cluster's contribution to entropy with entropy within that cluster. A singleton has zero within-cluster entropy even when its mass is one half. Figure 6 also shows substantial external degradation on a small target.

**Decision.** Evaluate synthetic claim probes against known labels. Include two equally likely contradictory singleton answers and five duplicates of one wrong answer. Keep between-answer disagreement, evidence validity and confidence calibration separate.

## 066 · [Ding et al. — Autonomous Research Agents and the Verification Gap v1](https://arxiv.org/pdf/2608.05179v1)

The audit screens 125 unique records and codes 26 in full. Among the 24 runnable systems, 20 disclose code and nine disclose seeds or execution traces (Tables 4 and 10–11). Table 15 classifies seven of nine feedback loops as driven by internal metrics, one as claimed, and only the pre-LLM CAMEO as independently verified during revision. These classifications concern documentation. The ten-item second reading used only abstracts, with 90% agreement on artifacts and 50% on autonomy (§15).

**Decision.** Test whether a contradictory observation from an independent synthetic generator changes hypothesis rankings and the next experiment under equal budgets. Log both decisions, discarded attempts, evidence versions and seeds. Recheck any remembered conclusion whose original conditions changed (§13.8).

## 128 · [Oche and Biswas — LLMs and Retrieval for Crystalline Materials v1](https://arxiv.org/pdf/2508.06691v1)

Section 2 reports roughly 21 selected studies across four search services. Table 1 and §§3.4–3.6 distinguish passage extraction, database retrieval and structural inputs. The review describes MatterChat outperforming text alone and reports over 90% parameter extraction accuracy in one device study. Neither result validates future research decisions. The review supplies no common comparison set or pooled estimate. Its closed-loop gains in §4.2 are forecasts.

**Decision.** Pair a synthetic property table with narrative records. Include conflicting values from simulations and observations, plus mismatched units and conditions. Compare text-only search with typed lookup and measure exact cell provenance, conversion accuracy and unsupported extrapolations separately.

## 057 · [Liu et al. — AUTOCT v1](https://arxiv.org/pdf/2506.04293v1)

Sections 3–4 use date-filtered sparse and dense retrieval, agent-designed tabular features and validation errors to drive tree search over feature changes. Classical classifiers produce predictions. On a 100-example test subset, Table 1 gives phase II ROC-AUC 0.639 versus 0.771 reported for MMFusion. Historical baselines use differing data. Figure 3 ranks its best five candidates by test performance, biasing the apparent benefit of longer searches even though Table 1 selects by validation.

**Decision.** Freeze the feature policy using development scores only. In a synthetic history, insert a target-revealing edit after the cutoff into a record originally created before it. Reject that revision and verify unchanged pre-cutoff predictions.

## 475 · [Yu et al. — AcTune v2](https://arxiv.org/pdf/2112.08787v2)

Equations 3–14 cluster uncertain texts, spread annotation across diverse groups and smooth model outputs over rounds before selecting pseudo-labels. Figure 3 reports 1,000 labels for AcTune versus 1,800 for the best active baseline on DBPedia. Figure 5b suggests removing the memory bank hurts early on SST-2. Gains depend on how uncertainty is estimated, particularly under noisy initial labels (§3.3). Consistent model errors could survive averaging.

**Decision.** Allocate synthetic review slots across distinct uncertain claim families and compare against pure uncertainty sampling. Track rare contradictions caught per slot and wasted duplicate reviews. Keep model preferences separate from observed evidence even when they are stable across runs.

## 456 · [Cheng and Huan — Optimal Stopping for Sequential Bayesian Experimental Design v3](https://arxiv.org/pdf/2509.21734v3)

Theorem 3.1 compares immediate utility with expected continuation for a fixed design policy. The implementation estimates the latter with a critic and progressively enables stopping during training. In the constrained sensor simulation (Figure 7), at a cost of 0.5 per experiment, this curriculum moves average stopping from about 2.4 to just above three stages with higher reward. At 0.8 the rewards are similar. The guarantee assumes correct values, while the learned estimate depends on which trajectories survive.

**Decision.** Build a synthetic retrieval chain where a low-value index lookup unlocks a decisive later source. Compare one-step stopping with bounded lookahead on missed resolutions and wasted queries, retaining the same hard budget and scientific gates.

## 467 · [Foster et al. — Deep Adaptive Design v2](https://arxiv.org/pdf/2103.02438v2)

The authors train a policy on simulated complete trajectories using a contrastive information bound and a sum of encoded design–outcome pairs (Theorems 1–3). For 30 location queries the estimated lower bound is 10.926 versus 8.838 for optimized fixed designs, with 0.0474 seconds of online design time versus 8,963 for iterative variational selection (Table 1 and §6.1). This omits up-front learning. Explicit likelihoods, conditional independence and continuous controls limit transfer.

**Decision.** Benchmark cached policies against fresh optimization for repeated synthetic sensor problems, including training cost. Require permutation invariance within exchangeable batches. For time-dependent data, test that reversing an observation and its subsequent correction preserves their actual chronology.

## 469 · [Blau et al. — Optimizing Sequential Experimental Design with Deep Reinforcement Learning v3](https://arxiv.org/pdf/2202.00821v3)

Section 3 distinguishes the history representation used for action selection from the likelihood records used for scoring. Equation 13 assigns incremental credit so the undiscounted sum equals the final contrastive score. In Table 2, ten consumer preference choices yield a lower information bound of 13.965 versus 12.131 with terminal reward only and 10.774 for DAD. Table 3 finds no clear advantage over sequential Monte Carlo on a discrete task. Likelihood evaluation remains necessary.

**Decision.** Test incremental scoring against terminal-only scoring on finite synthetic hypotheses. Require exact cumulative reconciliation after restart. Repeated retrieval of one observation must leave its contribution unchanged, while an independent repeat gets a separate record.

## 405 · [Ma et al. — Heuresis v1](https://arxiv.org/html/2610.22846v1)

Sections 4–5 randomize variable order and remove names, split six mechanism families into 100 development and 32 test instances each and audit individual edge revisions. Table 4 reports adjacency F1 of .935 for the leading agent on the wild family versus .813 for the best hindsight vote over its tools. Twenty of 57 true edges recovered were absent from every called algorithm’s output. Direction remains a separate problem. All simulations use ten variables and 600 rows.

**Decision.** Retain rejected candidate relations with the specific statistical test and assumptions. On anonymous synthetic cases compare re-testing under a different assumption to simple voting. Count valid repairs, harmful additions and mistaken orientations separately.

## 446 · [Nakada et al. — MaSCoD v1](https://arxiv.org/html/2609.19944v1)

The system proposes third variables and fork, chain or collider alternatives before judging direct relations. Only cycle reconciliation consults the numerical observations. On DWD with GPT-5.4, organizing this context increased three-run mean recall from 0 to .944 while false positives rose from .083 to .181 (Table 5.2). Three personas share a model. Ablations change prompts and reuse only one initial context for partial variants. Some reconciliations timed out.

**Decision.** Distinguish exploratory candidates from accepted causal claims. On synthetic graphs, count omissions at local assessment and after reconciliation, log removed candidates and retain an unresolved state after timeout. Compare structural alternatives under matched contexts and call budgets.

## 443 · [Xie et al. — Cloud Atlas v1](https://arxiv.org/pdf/2407.08694v1)

Version identified from the [sole arXiv submission](https://arxiv.org/abs/2407.08694) dated 11 July 2024. Its linked PDF is unstamped. Atlas builds local dependency graphs from component descriptions, retains a graph of possible unobserved variables and optionally routes disputed edges to human review. On the large simulated service, validation lifts edge F1 from .69 to .73, yet both variants locate 96% of faults at rank one (Tables 1–2). Temporal feedback cycles remain outside this representation.

**Decision.** In synthetic chains, reverse a pivotal dependency and separately remove a peripheral one. Score correct explanatory paths and first-ranked causes alongside edge F1. Mark collapsed, unobserved mediators so displayed shortcuts cannot masquerade as directly observed mechanisms.

## 426 · [Zhang et al. — LLM Agents for Financial Knowledge Graphs v2](https://arxiv.org/html/2611.33584v2)

Sections 3.2–3.4 distinguish a new observation from a correction and evidence retrieval from admission to shared memory. Section 5.2 reports that following dependencies between decisions improved repairs over checking direct references alone. In §5.4, TrackMem's reader consumes roughly one quarter to one third of full-history tokens in simulations. The number of fresh searches avoided is unknown. These are secondary findings across different tasks. Unlogged links can hide a stale downstream decision.

**Decision.** Correct a synthetic measurement consumed by a summary, a cached ratio and a later plan. Hide affected outputs pending repair, preserve historical views and require a valid independent derivation before restoring each output. Compare with blanket withdrawal on stale exposure, recovery and total work.

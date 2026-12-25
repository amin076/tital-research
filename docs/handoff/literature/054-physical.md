# Evidence coverage and measurement uncertainty

These records describe extracted main text and selected results. Proposed Tital tests are inferences for synthetic evaluation. Results remain attributed to their authors. No replication or operational validation is claimed.

## 646 · [Löhner et al. v1](https://arxiv.org/pdf/2311.10925v1)

Sections 5, 9.7 and 10.1 distinguish weighted fit, detection and identification. The simulated example reports a detectable change with one measurement site and a more clearly defined region with six. The forward model also generated the observations. Figure captions, visual comparison and falling residuals provide no estimate of false attribution under model mismatch. Section 11 explicitly leaves uncertain measurements open.

In Tital score anomaly detection and identification of a unique explanation separately. Give two hypotheses indistinguishable predictions under all available measurements, then add a genuinely discriminating observation. Check invariance to compatible unit changes and retain ambiguity when the observation is below resolution. Repeat with a different data generator.

## 694 · [Chandrasekhar et al. v1](https://arxiv.org/pdf/2502.20541v1)

Sections 3–4 describe MPNet retrieval, reranking and an eight-billion-parameter Llama model, with three passages selected after trying other counts. The authors report a technical depth and accuracy advantage in every response. Fourteen appendix comparisons mix detail, references and presentation. Table 2 favors the baseline for readability. The appendix labels the comparator Groq while §4.1 specifies Llama without retrieval, leaving exact matching unclear. A preference for richer text does not measure citation entailment or recall.

Freeze model, tokenizer, corpus snapshot and answer budget in Tital. Select passage count on development queries. On held-out synthetic cases measure passage recall, unsupported details and readability independently. Include persuasive but unrelated citations, a short fully grounded answer and an unanswerable query.

## 663 · [Cheng et al. v1](https://arxiv.org/html/2502.02905v1)

Sections 2–6 distinguish screening a finite library, adaptive search and generating candidates conditional on objectives. Section 3 quotes a reduction of up to 50-fold in high-cost calculations for one surrogate-assisted search versus its conventional counterpart. Figure 3f compares a separate tree search with random sampling. These are secondary examples with different objectives and budgets. The review generates no new observations and leaves experimental validity and genuine extrapolation open.

Give Tital a small synthetic search space with known optima and multiple explanations per target. Compare ranking, adaptive search and proposing new hypotheses at fixed total cost, including failed evaluations. Separate candidate novelty, feasibility, predicted utility and success under an independent verifier. Report both within-library and unseen-family performance.

## 652 · [Zimmermann et al. v2](https://arxiv.org/html/2505.03049v2)

This expands the same May 2024 event as #678. Section 6.1 and Figure 9 report 66,000 abstracts and 1,000 hypotheses, with 243 judged feasible, 175 useful and 12 highly novel. Section 7.1 builds a graph using introduction text. Section 5.2 reports better results on homogeneous records than on diverse manual entries. These are 24-hour prototype findings. A model grading hypotheses against the generating corpus leaves validation open.

Keep feasibility, utility and novelty as independent, reviewable labels. Test a highly rated candidate contradicted by a results table and a low-rated one supported by new independent measurements. Mark introduction-derived links as background. Require a discrimination test and separately sourced evidence before changing confidence.

## 678 · [Zimmermann et al. v2](https://arxiv.org/html/2411.15221v2)

The overview reports 34 submissions, 32 described in detail. Appendix 21 and Figure 29 track a claim over 160 abstracts. A 20% starting estimate stays below or at 30% while the market peaks near 60%. The approach excludes future citation counts but uses journal prestige, subjective priors and unvalidated abstract labels. Agreement with a market cannot establish calibration. Appendix 22.5 supplies the same hypothesis counts reused by #652. The reports are dependent.

Replay Tital’s synthetic evidence chronologically under different priors. Keep publication, availability and correction dates distinct. Test repeated summaries of one observation followed by a genuinely independent contradiction. Compare against a frozen no-update forecast using known outcomes and a proper score, with no future metadata.

## 658 · [Mei et al. v1](https://arxiv.org/pdf/2605.19802v1)

Sections 4–7 and Tables 3–5 connect identity, metadata, access, workflows and interoperability to raw and derived records. The staged roadmap targets three to five pilot datasets initially and at least twenty reusable datasets by the second phase. Section 10 identifies metadata burden and weak decision value as failure modes. These are proposals. The data statement confirms no new experimental datasets and no measured gain over expert-only practice.

Give Tital a synthetic chain from raw observation through corrections, derived features and prediction to the decision. Change the calibration record and require invalidation only of affected descendants. Test replay under different access scopes. Compare missing provenance, held-out error and evaluations per resolved claim with a flat archive, retaining failed trials.

## 691 · [Liu et al. v3](https://arxiv.org/pdf/2405.17009v3)

Sections 4–6 separate learning from past interactions, retrieval at decision time and action execution. Appendix C tests a 25-million-parameter model pretrained over ten tasks. Each target still receives fine-tuning data from 10% of its replay buffer. Figure 2 shows the last of 50 evaluation episodes with one training seed. No comparative performance statistics are reported. The case excludes the proposed language-model alignment stage.

Compare Tital with memory off, relevant experience, random experience and contradictory stale experience at matched budgets. Save observations, chosen actions and outcomes separately. Restrict retrieval to information available before the choice. Distinguish an unseen family from one where target examples were available. Check improvement over multiple seeds alongside retention on older tasks.

## 649 · [Gewers et al. v2](https://arxiv.org/pdf/1804.02502v2)

Section IV and Figure 8 show how unit variance scaling can magnify a noisy channel. Section IX, Table II and Figure 11 compare twenty datasets. For 1,500 text reviews with 10,000 features, one component preserves over half the unstandardized variance but little after scaling. Across datasets the fitted decay parameter correlates −0.38 with feature count. These are selected numerical datasets after filtering. Variance retention alone cannot establish downstream discrimination.

In Tital compare full and compressed retrieval features with training-only scaling. Include a rare low-variance contradiction indicator, a large irrelevant coordinate and a near-constant noisy field. Report rare-evidence recall and hypothesis reversals alongside explained variance. Test replay using distances and rankings invariant to a component sign flip.

## 662 · [Van et al. v1](https://arxiv.org/pdf/2506.20743v1)

Tables 1–2 and §4.1.2 associate MaScQA, about 1,500 exam items, with LLaMat-Chat instruction tuning. Compare #652's use of 650 MaScQA items to evaluate language models. This identifies a possible dependency if these systems and datasets are combined. Neither exact question overlap nor misuse by the study follows from the shared name. Section 5 contrasts more than two million computational candidates from one project with 41 originally reported successes among 58 experimental targets in another. See #671 for the corrected count. Neither supplies a shared success denominator.

Track each dataset snapshot, item family and use across training, retrieval, prompt selection and evaluation. Test whether a reworded training question in a purportedly unseen benchmark invalidates the independence claim even when its identifier changes. Distinguish confirmed overlap from undocumented provenance.

## 676 · [Gridach et al. v1](https://arxiv.org/pdf/2503.08979v1)

Sections 2–4 distinguish the number of agents from the extent of human oversight. ResearchArena divides survey work into three stages. CiteME separately tests attribution. Table 1 lists twelve resources with widely different purposes. Sections 6–8 single out literature review as Agent Laboratory's highest-failure phase, without giving the underlying counts or a matched-cost comparison of teams against single agents. The survey cannot identify the right team size for Tital.

Compare one worker with a retriever and an independent critic at equal total retrieval, generation and retry budgets. Score discovery, selection, synthesis and claim-to-passage support separately. Interrupt a run after selection and measure repeated reads, recovery cost and retained counterevidence. Count polished summaries with incorrect citations as attribution failures.

## 692 · [Zhang et al. v1](https://arxiv.org/pdf/2506.19613v1)

This position paper proposes four autonomy levels across three layers. Table 1 and §4.5 distinguish scripted execution, local adaptation, feedback within familiar tasks and learning that transfers to new ones. Sections 5–7 acknowledge unresolved measurement alignment, simulation mismatch and concentration on data-rich domains. The case studies illustrate components. The paper reports no common benchmark proving that the top level has been attained.

In Tital report separate evidence for successful restart, a decision changed by contradictory observations and improved performance on unseen synthetic task families after that change. Replay the same histories with the memory frozen and with feedback withheld, at fixed compute. Audit old-task regressions, uneven gains by family and human interventions before attributing improvement to learning.

## 675 · [Handoko and Made v1](https://arxiv.org/pdf/2508.03278v1)

Sections 2.2 and 4 identify a representation problem. Different strings can describe one object and identical strings can hide physically distinct states. The same issue affects claims. Section 2.2.2 reports 380,000 stable crystals, while #662 §5.1 reports over 2.2 million. Both cite Merchant et al. The [primary paper's stability section and Figure 1](https://www.nature.com/articles/s41586-023-06735-9) distinguish 2.2 million candidates relative to a previous reference set, 381,000 new entries after allowing the candidates to compete, and 736 experimental matches. This targeted check of the cited study adds no catalogue completion.

Bind the comparative claim to its reference set, evidence type and date. Test a change of baseline that reverses a conclusion while the underlying measurement is unchanged. Tital should retain the prior result under the old conditions, link both reviews to one study and avoid reporting either computational count as experimental.

## 665 · [Chepkasov et al. v1](https://arxiv.org/html/2610.23776v1)

Sections 2–5 separate choosing which examples to label from updating a model. In §4.1 the original bulk error rises from 11 to 302 meV per atom after specialization. Separate heads limit it to 27 at about 100 times the training time. Table 8 reports that 46% of five-property combinations lack any passing model among 2,300 tested, versus 2% for pairs (§10.1). Table 7 still repeats the superseded A-Lab tally after the correction noted in #671. Publication date alone would pick the wrong claim.

Cross a fixed candidate pool's random, coverage and uncertainty selection policies with frozen and updated scoring rules. Compare at matched labels and total cost. Require joint passage of initial capability, rare-event and new-family tests on untouched data. Resolve conflicting counts through the primary study's correction history before using them for feedback.

## 661 · [Peivaste et al. v1](https://arxiv.org/pdf/2601.12554v1)

Section 5.7 reduces 11,252 alloy records to 5,692. Tree models reach 97% accuracy on solid solutions, falling to 86% when more phases enter the task. Models emphasize different variables, and the 80/20 split leaves transfer to unseen families uncertain. Sections 5.5.3 and 8.2 and Tables 7–8 motivate reasoning across a graph with millions of links. Scale alone cannot resolve the missing failures, uncertain applicability and causal ambiguity discussed in §§7.1–7.3.1. The extraction covered through §9 and declarations but clipped part of the bibliography.

Compare graph and flat retrieval in Tital on synthetic unfamiliar families. Remove the only measurement supporting a causal step while retaining derivative summaries. Count hypotheses still proposed, inferences wrongly asserted as observed and valid multi-step conclusions lost when the measurement returns. Track accuracy by family and exclusions before averaging.

## 612 · [Jaiswal et al. v1](https://arxiv.org/pdf/2610.03082v1)

The arXiv rendering has no version stamp. The v1 link provisionally matches the submission timestamp and secondary metadata. Sections V-C–F and Tables II–IV report 100 coincident detections within one second on ADC1. That is 28.65% of 349 signal-processing detections and 2.79% of 3,579 Isolation Forest detections. Both missed all 18 injected ADC1 events. On ADC2, the respective counts were 6 and 18 of 18. The original observations lack truth labels and come from a single site.

For Tital report directional overlap of retrieved evidence sets alongside recall against independently planted records. Include one group where both methods agree but miss every decisive record. Measure run time and retain group failures even when overall recall rises.

## 628 · [dos Santos and Magnenat-Thalmann v1](https://arxiv.org/pdf/2611.39211v1)

The arXiv rendering has no version stamp. The v1 link provisionally matches the submission timestamp and secondary metadata. Sections 4–7 and Tables 1–3 separate surface evidence from a learned reconstruction of missing regions. Across 1,746 objects with 719 damaged, one annotator supplied the masks. For arrowheads, adding estimated shape increased mean Dice from 1.0% to 27.7%. Three comparison methods predicted empty masks. Unseen-category transfer failed qualitatively, without a reported matrix of scores. Within-category gains cannot establish generality.

For Tital explicitly label a predicted missing piece as inference. Hide a measurement and compare recovery with or without prior information. Repeat after changing the underlying family, count false reconstructions and ensure the inferred piece never becomes its own corroborating observation.

## 671 · [Yang et al. v1](https://arxiv.org/pdf/2608.21612v1)

The arXiv rendering has no version stamp. The v1 link provisionally matches the submission timestamp and secondary metadata. Some citation markers are empty. Sections 4–5 contrast matching one labeled geometry with testing its predicted response, warning that the evaluator can itself fail on unfamiliar candidates. Section 6 quotes 36 of 57 for A-Lab, where #662 quoted 41 of 58. The [updated primary study](https://www.nature.com/articles/s41586-023-06734-w) agrees with 36 of 57. Its [January 2026 correction](https://www.nature.com/articles/s41586-025-09992-y) explicitly narrows novelty to the prediction platform. These targeted checks add no catalogue completions.

In Tital give several hypotheses equal predictions under the original conditions. Require a new discriminating test. Separately inject a source correction that changes both numerator and denominator. Refresh dependent conclusions, preserve historical answers by date and distinguish novelty to the system from novelty to science.

## 682 · [Zhao et al. v1](https://arxiv.org/pdf/2606.09147v1)

The arXiv rendering has no version stamp. The v1 link provisionally matches the submission timestamp and secondary metadata. Section VIII references a summary table absent from this rendering. Sections II, IV.5 and V separate three senses of stability. Equilibrium preference can coexist with slow change, while device performance can deteriorate despite phase retention. The authors advocate at least two observation classes plus intervention predictions. Endpoints T80 and T90 describe different thresholds, and either can be unobserved at cutoff. This is a methodological proposal without a common comparative trial.

Test Tital on synthetic observations with the same early trajectory and different late transitions. Retain censored observations. Require matching endpoint, measurement window and protocol before treating claims as contradictory. Compare random splits with complete held-out batches, checking calibration after a mechanism change.


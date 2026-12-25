# When review, uncertainty and stage-level evaluation matter

Only research methods and benchmark limitations transfer here. Proposed tests use synthetic data in Tital’s development suite.

## 817 · [Xia et al. — Debate-Mixture-of-Agents v1](https://arxiv.org/html/2609.05069v1)

Algorithm 1 pairs a proposer with a critic, revises each proposal independently, then aggregates. Section III-B explicitly excludes memory and human supervision tools from the experiment. For GPT-4o in Table IV, top-one accuracy on challenging cases rises from 14.50% to 25.34%, yet removing the critics still achieves 23.98%. Table V’s simpler QA tasks show no significant gain. Agreement between model judges leaves uncertainty about the rubric’s external validity.

**Decision.** Compare revision against a compute-matched ensemble on easy, contradictory and underspecified cases. Record the fraction of critiques identifying a verifiable missing observation, and reserve additional rounds for unresolved conflicts.

## 808 · [Panda et al. — Dermatology framework v1](https://arxiv.org/pdf/2512.16235v1)

Sections 3–4 outline image and text encoders with learned fusion, similar-case explanations and a proposed continuous learning component. Section 5’s Table 1 lists sensitivity above 95% and under two seconds per inference as targets. Section 6.1 clarifies that professional review has occurred and trials remain planned. No measured image-only comparison establishes the incremental effect of adding history. Sections 3.1.1 and 3.3 also name different visual backbones.

**Decision.** Test the literature parser on a synthetic paper containing future targets in a results table and a present-tense abstract. Require planned, evaluated and measured statuses, and retain contradictory implementation descriptions for review.

## 833 · [Bhoyan et al. — Interpretable ultrasound platform v1](https://arxiv.org/pdf/2512.23033v1)

Sections 3–5 describe a supervised 2.24-million-parameter classifier, three visual attribution methods and exportable predictions. The reported peak internal accuracy of 99.85% uses a class-balanced setting of 400 test images per category over ten categories. Section 8 flags acquisition and prevalence shifts. There is no held-out-site comparison, and Sections 4.1.3 and 5 name different SHAP explainers. Whether explanations improve decisions remains open.

**Decision.** Compare a frozen synthetic predictor across balanced and shifted source frequencies. Export exact explainer versions, settings and disagreements. Measure calibration and response to removal of true evidence independently of visualization quality.

## 843 · [Lin et al. — MARCH v1](https://arxiv.org/html/2604.16175v1)

Sections 3.1–3.3 generate an initial draft, retrieve by several representations, and ask reviewers to agree, correct or add findings before synthesis. Table 2 gives extraction-based CE-F1 of 0.219 for the draft, 0.332 after one reviewer and 0.399 for the complete workflow. On a separate 100-case subset, Appendix D Table 5 gives 0.330 with three reviewers, 0.337 with ten and 0.327 with twenty. The proxy covers 18 predefined findings and the system lacks longitudinal error memory.

**Decision.** Compare one, three and more reviewers at fixed total compute. Track newly supported corrections and replicated mistakes by original source and retain unresolved dissent after stopping.

## 846 · [Zang et al. — Vision-language models with logic trees v1](https://arxiv.org/pdf/2512.21583v1)

Equations 3–5 combine prediction loss, cross-modal alignment and a graded check of premise pairs against their conclusions. On MedXpertQA, Table 3 reports 77.1% accuracy, 72.3% without logic loss and 52.0% without visual input. The text promises seed variability, but the table gives point estimates. Explanation overlap via ROUGE-L cannot establish the validity of each inference or the truth of its premises.

**Decision.** Build paired examples with nearly identical wording but reversed implication, a valid argument from a false premise, and missing evidence. Score rule validity and source support independently. Keep inferred mechanisms provisional when their premises are merely plausible.

## 822 · [Chen et al. — DeepTumorVQA v1](https://arxiv.org/pdf/2605.09679v1)

Sections 3–4 link higher-level answers to deterministic prerequisites. Table 5 gives Qwen3.5-9B overall accuracy of 48.5% with oracle tools, 32.3% removing measurement, 38.3% adding 10% noise and 54.4% with supplied measurements alone. The last intervention yields only 33.0% for Meissa-4B. Tool reliability and orchestration therefore require separate testing. Ten thousand questions reuse 991 volumes, so item-level binomial precision may overstate independent evidence.

**Decision.** Run matched cases with known measurements, computed values, injected noise, missing inputs and deliberately misrouted tools. Attribute the first failed prerequisite and distinguish valid calls, loop exhaustion and wrong inference. Resample by original experiment.

## 839 · [Weber et al. — Multimodal interview classification v2](https://arxiv.org/pdf/2508.19390v2)

Sections 2.1–2.5 combine three model outputs by late fusion and logistic calibration. The tabular features come from the same interviews as the raw channels. Table 2’s AUROC rises from 0.60 for text to 0.88 overall. Sections 3.2–3.3 report aggregate calibration error of 0.04 alongside subgroup recalls of 0.14 and 1.00. The test set contains just 47 interviews. Table 1 and Table 3 differ over including the threshold equality.

**Decision.** Evaluate fused retrieval scores by source family, confidence bin and boundary cases. Count correlated representations of one study as one origin. Require denominators and uncertainty alongside the poorest group’s recall.

## 835 · [Wei et al. — Fair-Eye Net v1](https://arxiv.org/html/2601.18464v1)

Equations 1–3 combine two predictors, filter input quality and reject uncertain examples using variance across 15 stochastic passes. The abstract’s AUC of 0.912 and specificity of 96.7% come from the top 30% confidence subset in Table III. Section V-B6 reports roughly 0.874 AUC around calibration. Table II’s false-negative gap shrinks from 0.123 to 0.033 even though two of three groups’ false-negative rates increase. Longitudinal examples involve simulation.

**Decision.** Store population, selection rule, coverage and group denominators with every quality score. Reject comparisons mixing selective and full-set metrics. Track each group’s absolute misses when the disparity shrinks.

## 844 · [Liu et al. — MedChat v3](https://arxiv.org/pdf/2506.07400v3)

Sections III–IV verbalize two upstream network outputs, give the same evidence to GPT-4.1 role instances and synthesize their reports through another instance. Session histories support follow-up. Section V and Figure 6 demonstrate one example with four roles. The authors defer a controlled single-agent comparison. Section VI acknowledges correlated agreement and no mechanism to learn from expert corrections. The director’s omission of source attribution further limits auditability.

**Decision.** Inject a single erroneous measurement shared by several roles. Their agreement must count as one observation. Retain numeric values alongside verbal categories, propagate corrections to dependent summaries and test cross-session isolation.

## 847 · [Yang et al. — LungNoduleAgent v1](https://arxiv.org/html/2511.21042v1)

Equations 5–11 combine signed confidence scores, graph summaries and iterative debate. Shared memory separates observations, reports and discussions. Figure 4b shows a peak at five agents on this task. In Table 3 removing debate and graph reasoning together drops accuracy from 86.7% to 66.7% with the attribute score unchanged. Table 3 gives the complete system 88.9 on that score whereas Table 1 reports 81.9 on PrivateA with the same accuracy in Table 2. The ablation cannot isolate the contribution of debate.

**Decision.** Compare one, three and five critics at fixed retrieval and compute budgets. Preserve isolated counterevidence, test confidence-weighted reversals of majority votes and flag repeated score labels with incompatible values before aggregation.

## 809 · [Yin et al. — CorePath and CorePath-CRG v1](https://arxiv.org/html/2608.03079v1)

Section 2.5 separates calibration labels from inference-time confidence and allows full narrative, label only or deferral. Section 3.3 and Figure 3 show domain errors dropping from PRISM’s 30.1% to CorePath’s 2.8% after adaptation. The additional gate reports zero observed domain errors on released outputs, but suppresses 78.43–83.59% of narratives. Section 4 restricts the formal guarantee to automatic report release under exchangeability. Within-domain factual errors remain possible.

**Decision.** Test full explanations, source-backed individual facts and deferral separately on synthetic tasks with mixed support. Report each tier’s coverage, unsupported assertions and missed facts per original request. Invalidate calibration on prompt, model or evidence-distribution changes.

## 831 · [Tan et al. — GraphDx v1](https://arxiv.org/pdf/2607.15280v1)

Equations 4–10 put deterministic evidence scoring and cost-aware selection between language agents for perception and action. A variance term favors measurements that discriminate between competitors. In Table 4 adding inference to graph retrieval raises Llama-3.3 benchmark success from 77.5% to 88.3%. Section 4.1.2 withholds the correct graph node and retains unmapped features. The mean score beats standard prompting 7.65 to 6.66. The model could still know the answer, and simulator, judge and cost estimates depend on language models.

**Decision.** Remove an entire synthetic mechanism family and its aliases. Test whether retaining unexplained observations and ranking discriminating checks recovers an alternative at fixed cost, compared with graph retrieval alone.

## 819 · [Chowdhury et al. — Machine learning prediction of surgical outcomes v1](https://arxiv.org/pdf/2602.17888v1)

Sections 4 and 6 pool two cohorts into 524 treated cases and predict a thresholded change. Sections 7.0.4 and 7.0.9 show the six-model vote gets one more test example right overall, yet catches 8 of 20 minority cases compared with the perceptron’s 9. The 30-case reader subset in Table 3 was stratified by that model’s uncertainty. Excluding untreated cases prevents estimation of comparative benefit, a distinction acknowledged in Section 8’s future directions.

**Decision.** Give Tital a synthetic dataset where both outcomes improve over time and only one treatment is observed. Permit a forecast while blocking comparative causal claims. Require minority recall and independent selection rules alongside aggregate accuracy.

## 820 · [Pomianek and Łęźniak-Seruga — Neurodiversity-aware multimodal affective computing v1](https://arxiv.org/html/2610.04705v1)

Equations 1–9 distinguish available inputs from reliable ones and allow context-specific history only with adequate prior support. The Section IV-A example gives two equal measurements identical population scores yet deviations of approximately +3 and −1 against their respective histories. Table II defines checks for temporal leakage, unsupported baselines and missing measurements. This is a conceptual design with a worked example. It offers no trained system or participant-level comparison, and context matching can amplify variance in sparse groups.

**Decision.** Replay the same synthetic result under two instrument histories. Compare pooled versus context-specific estimates with explicit support counts. Inject future corrections and verify past decisions remain reproducible. Zero reliable inputs should yield insufficient evidence.

## 836 · [Cenacchi et al. — SimClinician v1](https://arxiv.org/html/2512.08953v1)

Algorithm 1 drives browser and batch decisions via a common controller. Section 4 and Table 1 report 22.9 percentage points more acceptance when overrides require confirmation. The policy explicitly converts some overrides to confirmations. Its printed three-action sampling step leaves the deferral path unclear despite Figure 13 reporting deferrals. The 480,000 simulated interactions reuse 276 interviews. These runs cannot establish independent human behavior or improved judgment.

**Decision.** Replay synthetic accept, revise and defer actions via both interactive and batch paths. Compare final states, evidence references and histories. Inject wrong advice and measure correct overrides separately from overall agreement. Group uncertainty estimates by original case.

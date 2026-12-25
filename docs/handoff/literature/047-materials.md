# Prior knowledge, uncertainty and scientific validation

The records below cover the extracted main text and reported comparisons. They do not imply replication or independent checks of every appendix. Each second paragraph proposes a test for Tital on synthetic data. Any calculations beyond the paper are identified.

## 666 · [Zhang et al. v1](https://arxiv.org/pdf/2507.04053v1)

Sections 2.3–2.6 separate orchestration, five specialized agents and computational subtasks with checkpointed polling. In §3.5 a removed termination marker triggers resubmission before results enter the graph. This checks one failure type. Table 2 reports Qwen2.5 at 94.55% versus Qwen3 at 90.90% on 110 questions. Their 566,258 and 722,308 tokens imply a 21.6% saving by my calculation. The conclusion confuses fraction used with fraction saved. Database retrieval also differs from prediction of unseen properties.

Test restart just before and after job submission, output corruption and a repeated terminal error. Persist a job identifier, verify before publishing to memory, cap retries and invalidate cached facts on changes in parameters. Recompute reported cost savings from raw totals.

## 657 · [Ghafarollahi and Buehler v1](https://arxiv.org/pdf/2407.10022v1)

AtomAgents (Table 1, §§2–4) couples a planner and critic to specialist tools. Humans wrote the simulation scripts. The visual classifier needed labeled examples after initial failure. The study uses five samples by default and cites a request for 20 in Experiment IV. There a plot-based correlation supports the proposed proxy, and a follow-up reuses the same simulations. Four demonstrations give no matched comparison against a script and no independent test of proxy transfer.

Compare reuse against fresh computation on synthetic follow-ups. Record who supplied code and labels, link derived claims to the same data and verify plotted trends numerically. Include a hidden setting where the correlation reverses. Test whether the system restricts the original claim’s scope.

## 695 · [Wang et al. v3](https://arxiv.org/pdf/2506.07043v3)

Sections 2–3 explicitly address overlap among variants of parent structures. An independent set of 1,685 synthetic structures yields 0.101 eV/atom energy MAE across four seeds. Table 1 reports 0.005 for Uni2D and 0.054 for MatterSim on a different benchmark using different reference calculations per model. Section 3.3’s raw shear correlation is −0.12 despite strong energy fits. Table 2’s twelve survivors from 1,701 share one structural template and include known examples.

Split synthetic hypotheses by parent before augmentation. Score each solver against one common reference and report named alternatives separately. Check derived outcomes against independent calculations even if base prediction is accurate. Measure missed valid cases among rejects and deduct rediscoveries from novelty.

## 683 · [Akter et al. v2](https://arxiv.org/pdf/2605.27229v2)

Table 1’s random split favors classical models on average (0.55 vs 0.59 V MAE for MACE), but leaving out each of 14 clusters reverses that order (0.82 vs 0.71). After 154 uncertainty-selected additions, MACE improves from 1.253 to 1.027 V on a fixed set despite worse internal validation. Sections 2.7–2.9 show that first-generation predictions influence evaluation sampling and only 101/150 reference calculations converge. There is no equal-size random expansion control.

Test random, disagreement-based and novelty-based selection while keeping one independent validation cohort fixed. Preserve nonconverged cases, report coverage by source and compare random splits against exclusion of entire hypothesis families. Flag apparent regressions due to harder input distributions separately.

## 651 · [Zhang et al. v1](https://arxiv.org/pdf/2603.13744v1)

Table 1 and §§2.2–2.5 distinguish finding a new domain from optimizing within it. They separate representation, architecture, learning objective and inference. The example encodes binary systems as 94 edges on 38 nodes and ternary ones as 352 triangles on 47 nodes, without a controlled graph-versus-table comparison here. Equation 1’s concentration bound alone cannot certify generalization under adaptive selection. Low-rank adaptation can train new parameters even while the original weights remain fixed.

Compare graph retrieval and a table join with identical observations. Withhold entire interactions and avoid creating edges from withheld outcomes. Report missing evidence separately from observed failures, and attribute any improvement to changes in retrieval, fitted parameters or both by freezing one component at a time.

## 532 · [Makke and Chawla v2](https://arxiv.org/pdf/2211.10873v2)

Tables 2–3 and §§4–9 show that an excellent local fit can conceal the wrong expression. On Nguyen-5, linear symbolic regression with polynomials alone returns R² 0.999 and misses the expression. Extending the basis yields −3.97. The authors report 3% recovery of Nguyen-12 for neural-guided search using the narrower of two libraries. They also identify duplicate functions and implausible sampling of constants in popular benchmarks. These outcomes depend on the chosen basis and range.

Compare bounded expression composition with a fixed library over narrow and shifted ranges. Hold physical constants fixed, group algebraically equivalent targets and score numerical fit, structural recovery and extrapolation separately. When several hypotheses agree locally, request the observation with the greatest separation relative to noise.

## 531 · [Xiang et al. v5](https://arxiv.org/pdf/2510.04978v5)

Table III defines four outputs with different criteria for state estimation, law-based reasoning, prediction and intervention. Section G-A cites CLEVRER-Humans scores of 54.0% per option but 26.9% per question, against 84.5% and 71.4% for humans. Section D-D reports ScienceAgentBench completion of 32.4% independently and 34.3% with expert knowledge. This survey’s examples support testing each interface. They do not isolate effects of a specific architecture or prove a mandatory four-stage sequence.

Use synthetic tasks where distinct laws fit the observed trajectory but conflict under intervention. Score recovered observations, law choice, counterfactual prediction and discriminating experiment separately. Replace one intermediate result with a known correct result to locate where failures propagate. Report whole-task performance alongside component scores.

## 608 · [Yang et al. v3](https://arxiv.org/pdf/2507.15026v3)

Sections 3.1–4 distinguish imputation, augmentation, adaptation with some target data and generalization with none. Table 4 cites one adversarial approach with R² 0.9946 for imputation and a separate unseen-domain study improving accuracy from 15.44% to 31.62%. Table 3 uses an error-based accuracy definition alongside classification measures. Neither these metrics nor the diverse tasks constitute a common comparison. Table 6 flags loss of rare features, distortion and unstable training.

Log the exact definition and direction of each metric. Under synthetic missingness compare dropping, simple interpolation and model-based imputation. Score recovered observations and rare-event decisions separately. Mark access to target data and ensure that imputed points cannot become new independent observations through memory reuse.

## 681 · [Hu et al. v2](https://arxiv.org/pdf/2602.04510v2)

Sections III–V of OSCAgent distinguish measured references from top-ranked predictions in a planner, generator and evaluator loop. Table II gives validity 0.705 with both stores and feedback, 0.518 without retrieval and 0.387 without the evaluator. Validity includes thresholds on predicted properties. Table III shows no consistent advantage for seven examples from each store over five references and three predictions. The predictor covers 73.3% at one standard deviation (§V-C2) on its evaluation data. That gives no direct calibration on candidates selected by optimizing this predictor.

Test each store independently and jointly with equal compute. Track errors on the highest-ranked proposals under an independent synthetic oracle. Check that repeated predictions never establish an experimental claim and that a new measurement can overturn the planner’s preferred candidate.

## 570 · [Luna Falcon et al. v1](https://arxiv.org/pdf/2610.30404v1)

The unversioned rendering matches the only listed submission and its date. Algorithm 2 is imperfectly rendered. Sections 2–4 use synthetic slices from six original volumes. Figure 15 shows that joint requests for incompatible properties and texture can preserve texture while missing the properties. Figure 19 estimates modulus at 191.7 ± 2.9 GPa over 1,000 generated cases using a surrogate trained on the same data. This spread assumes negligible surrogate error and lacks a demonstrated coverage rate on new families.

Compare independent and shared validation models on known synthetic constraints. Group all derived slices by original source before splitting. Require per-constraint residuals and measure whether incompatible requests trigger an explicit conflict instead of a plausible partial solution.

## 587 · [Li et al. v1](https://arxiv.org/pdf/2607.24777v1)

The unversioned text matches the only listed submission date. Sections 2–4 of GenTO reuse a symmetry-specific generator and update it with feasible selected samples. In Case 2 (supplementary Tables 4, 7–8) normalized Pareto hypervolume reaches 0.5723 with 48 frontier samples versus 0.2851 with 71 for genetic search. Each budget is nominally 200,000 evaluations. Screening losses and retraining cost can differ. Leaving the observed sample hull in another task demonstrates a new response relative to those samples, with no proof of generalization to new physical laws.

Compare fixed retrieval, task-specific proposal reweighting and fresh search with matched total cost, tracking both coverage and verified quality. Keep the original prior intact. Reverse the objective and measure negative transfer before allowing experience from one task to modify another.

## 656 · [Babu et al. v1](https://arxiv.org/pdf/2606.02507v1)

This review compares eight search paradigms in Table 4. Sections 5.7–6.5 connect selection bias and declining diversity to an explicit scheduler coordinating five modules (Figure 5). Section 6.1 separates validity, uniqueness, novelty and diversity, stability and efficiency. An increase in selected hit rate can mask concentration in a single familiar family. The paper supplies no new trial estimating the benefit of that scheduler. Equation 12 bounds a single evaluation as written, so a cumulative budget needs explicit accounting.

Measure every stage against both the preceding stage and all initial proposals. Simulate a highly ranked family of near-duplicates, missing observations and retries. Compare greedy and diversity-aware acquisition on unique independently verified findings per total validation cost, charging unsuccessful attempts and preserving the novelty reference version.

## 654 · [Chen et al. v3](https://arxiv.org/pdf/2601.06971v3)

The revised title starts “Data-driven active learning”. Sections 3.2, 3.5 and 5.3 distinguish initial sampling, screening known pools and extrapolation. The review cites up to 95% redundancy for some within-distribution predictions and a separate 98-solvent benchmark for selecting a search rule. Neither establishes a general compression rate or best strategy. The suggested shift from representative early choices to later uncertainty sampling draws partly on vision research and depends on the model’s calibration.

Compare random, similarity, diversity and uncertainty sampling at multiple fixed budgets and initial seed sizes. Add a policy that switches only after predictions on later batches show reliable uncertainty. Measure acquisition cost to first discovery and error in unseen families. Retain rare contradictions when compressing repetitive material.

## 504 · [Javadi and Pong v1](https://arxiv.org/pdf/2504.04621v1)

This review adds three simulated comparisons with 80/20 splits (§IV). In Table VI all methods round to R² 0.999 for both outputs. On the first output the mean squared errors are 1.6×10⁻⁶ for SINDy, 4.8×10⁻⁵ for ARGOS and 2.1×10⁻⁵ for deep symbolic regression. Elapsed times are 0.36, 1.9 and 9.53 seconds. These timings include different software environments. Section V flags reliance on the supplied candidate terms, noise sensitivity and the gap to independent validation.

Run sparse fitting before expensive search on synthetic oscillators. Remove a true term, inject noise and provide an unseen trajectory. Record structural recovery, transient errors, long-run error and work separately. Check whether persistent residuals trigger a new hypothesis class or an explicit unresolved status.

## 622 · [Gui et al. v1](https://arxiv.org/pdf/2601.13891v1)

The unversioned text matches the only listed submission date. Cable diagrams are absent in some rendered table cells. Section III-A and Table V cite R² above 0.99 against reference gauges while reported bottom-plate errors shift from about 28.3% to −1.9% across loads. In §II-A polymer attenuation is expressed per kilometre but Table I uses metres and a different upper endpoint. These are review-level values from heterogeneous studies. The underlying units and study identity require checking before reconciliation.

Create competing prose and table extractions for a synthetic instrument. Store raw units, reference instrument, setting and source location. Test that the system flags conflicting quantities before averaging them and reports signed errors per condition even with excellent pooled fit.

## 516 · [Zheng et al. v1](https://arxiv.org/pdf/2602.16166v1)

Sections III–IV combine a sparse model, a learned residual and local derivative checks, then fit a compact expression to the residual. Table IV gives 75.6735 versus 0.2215 with derivative constraints. The discussion concerns eigenvalues while the table note mentions trajectories. Treat the 341.6-fold ratio as metric-specific until clarified. Table V shows a cost of compression. Average errors rise from 0.4246% and 0.5360% to 0.5814% and 0.8883%. Agreement over this range cannot identify a unique causal law.

Generate synthetic trajectories with two competing mechanisms that fit equally well but differ under small perturbations. Compare trajectory-only ranking against independent derivative checks, then retest any simplified law on fresh perturbations. Preserve uncertainty when neither test distinguishes the alternatives.

## 613 · [Cunha et al. v2](https://arxiv.org/pdf/2204.06362v2)

Sections 3.5–3.6 cite poor forecasting after a change in brake configuration alongside 100% localization on one target dataset after graph matching and domain alignment. The tasks differ, so the latter gives no transferable accuracy guarantee. Sections 5–6 contrast smooth surrogates that underestimate sharp peaks with local refinement or residual correction. Figure 14 illustrates a linear model augmented by online learning under contact nonlinearity. The cost advantage across tasks remains an open question.

Give two synthetic data families similar histories but different narrow peaks. Compare pooled predictions against a model with family-specific corrections. Track peak error, onset detection and forecasting separately. Measure whether reusing memory helps a new family under a fixed observation budget, including cases where the old correction has the wrong sign.

## 680 · [Wang et al. v5](https://arxiv.org/pdf/2408.08044v5)

Sections 2 and 4 contrast strings and geometric graphs. The review reports 94.95% successful SLICES reconstruction over 40,000 examples and describes cases where a distance-based graph conflates distinct structures. Section 4.2.1 cites 59.3% recovery within 800 samples over 3,547 unseen experimental structures versus 83.2% in the subset below 20 atoms per cell. The subgroup advantage and §6.4’s discussion of underrepresented extremes caution against pooling complexity levels. The review aggregates results with differing protocols.

Round-trip synthetic hypotheses through the memory representation. Check for equivalent records splitting under reordered inputs and distinct records collapsing when conditions disappear. Report recovery at fixed proposal budgets by structural complexity, together with signed prediction bias for rare cases.

## 685 · [Tsitsvero et al. v1](https://arxiv.org/pdf/2512.05979v1)

Sections 2–4 preserve ordered operations, conditions, units and linked intermediate results in expert-curated trees. On 153 examples from one patent, Table 3 reports pooled five-fold R² of 0.9648 for a frozen encoder with a trainable head, 0.9599 for full tuning and 0.8880 for limited adaptors. The prose is unclear about pooled sample roles. Mixed clusters in Figure 7 do not demonstrate transfer to a new publication. Standard fingerprint baselines remain future work.

Compare ordered evidence graphs against flat records on paired synthetic experiments that differ only in step order or assignment of conditions. Exclude hidden outcome nodes and their descendants from retrieval, separate documents and families before splitting, and report test-only results with sample identifiers.

## 533 · [Qraitem et al. v1](https://arxiv.org/html/2008.12642v1)

Sections 4–6, Tables 1–3 and Figure 7 feed an imperfect simulator into a recurrent corrector. The cavity experiment tests 500, 750 and 1,000 initial frames against successive 250-frame windows. Improvement over the uncorrected simulator fades with distance, with useful extrapolation estimated at roughly one training span. The moving cylinder's reported frequency discrepancy of 0.0239 on the paper's percentage metric is conditional on supplied cylinder positions. Agreement at dominant frequencies cannot certify indefinite trajectory accuracy. Measurement noise was excluded.

For Tital test a prior, a correction and a prior-free baseline under the same information cutoff. Record whether future inputs came from measurements, simulation or an assumption. Keep claims about spatial interpolation, forecast horizon and recovered mechanisms separate.


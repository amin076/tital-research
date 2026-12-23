# Evidence under uncertain measurement and transfer across conditions

These readings cover the extracted main texts, including available results and tables. Measurements and comparisons come from the cited studies. The proposed checks use synthetic data and do not certify real-world use.

## 639 · [Khurjekar and Harley v1](https://arxiv.org/pdf/1911.02743v1)

Sections 3–4 train on simulated traces with a random dispersion multiplier and white noise. Figure 3 reports mean localization error 0.0321 m versus 0.0742 m for clean training at 25 dB. The physical baseline omits the added uncertainty. Neither the 2,500 simulations nor the dropout discussion establish calibrated intervals or transfer beyond the simulated perturbation family.

Cross process variation with observation noise in four training conditions. Hold out correlated noise and a different process perturbation. Compare an uncertainty-aware analytic baseline, report tail error, and assess interval coverage separately.

## 615 · [Khurjekar and Harley v1](https://arxiv.org/pdf/2202.00570v1)

Sections 2–4 and Table 2 show two perturbation-trained methods with identical detection probability 0.923 yet false-alarm rates 0.000 for the autoencoder and 0.600 for the likelihood network. The positive class is in-distribution. Training examples are simulated, while two labeled experimental signals calibrate the baseline and cutoff. The 76 observations form one time series with a single change.

Store which class defines normality and which labels influenced preprocessing and thresholds. Repeat calibration across independent synthetic runs with different transition times. Report false alarms and uncertainty by run even when the observed count is zero.

## 618 · [Liu et al. v1](https://arxiv.org/pdf/2002.02105v1)

Algorithm 1 reconstructs a frequency component then rescales it using estimated system properties. Table 1 compares 16 representations across two tasks. Under a frequency shift the proposed localization RMSE is 0.38 versus 0.33 for IMF 1, despite beating raw input at 0.57. Several other wins are ties. Five simulated systems share vehicle settings and the authors acknowledge boundary effects.

Test invariance axis by axis before combining shifts. Require estimates of normalization parameters without test labels, score boundary cases separately, and count ties explicitly in comparative claims.

## 642 · [Cronin et al. v2](https://arxiv.org/pdf/2010.13261v2)

Sections 3–4 align a shared road representation across two autoencoders while separating vehicle-specific signals. At 40% parameter perturbation vehicle classification reaches only 68%. Figure 5 reports input recovery correlations spanning 0.20–0.98 across classes. The link between the initial 1,000 samples and the later 1,580 evaluation traces is unclear. Filtering favorable classes changes the population.

Build two synthetic observation channels that hide different input frequencies. Test whether retrieval identifies information loss, asks for a complementary channel and abstains when both channels mask the decisive feature. Report retained fraction by class alongside conditional accuracy.

## 630 · [Hebbache et al. v1](https://arxiv.org/pdf/2511.14040v1)

Sections II–III combine saliency and a linear-pattern filter to emphasize local regions before multi-label detection. Table II gives mAP at overlap 0.5 as 0.91 without emphasis and 0.99 with it. Table III reports 99.6% for the proposed approach. The conclusion’s 8.3% gain cannot be reconstructed exactly from the displayed pair. Component effects and site-separated transfer remain unclear.

For missed synthetic evidence, compare local emphasis, a pattern detector and their combination. Track false positives on salient distractors and retain both reported scales, precision and denominators before quantifying improvement.

## 648 · [Madabhushi v1](https://arxiv.org/pdf/2301.09791v1)

Sections 3–8 use 31 repeated runs for each of 20 mass levels. Combining acceleration and Fourier components gives a selected Gaussian process RMSE around 10 g versus 14 g for support vector regression. Section 4 centers by the known weight group using all runs. Such a transform can leak target membership and would require information unavailable for an unknown mass. RMSE cannot establish prediction interval coverage.

Reject preprocessing that requires the answer at inference. Fit transforms inside training folds, hold out complete weight groups, perform nested model selection and test whether measurements can be processed one at a time.

## 644 · [Jaiswal et al. v1](https://arxiv.org/pdf/2603.28225v1)

Sections IV–V aggregate 3,775,112 raw samples over eleven days into minute intervals. The density method highlights a manually identified event missed by the five highest peaks from each alternative. The reference time was chosen from the same signals. Grid search, unequal alarm rules and a single labeled event limit prospective conclusions.

Store event count independently of row count and flag labels derived from the measurements under test. Compare fixed alarm budgets on future synthetic intervals, include no-event periods and report detection delay separately from retrospective timestamp matches.

## 635 · [Schlumbohm et al. v1](https://arxiv.org/pdf/2611.37038v1)

Figures 2–4 show residual dependence across 36 channels after linear temperature adjustment. Equations 4–9 estimate conditional covariance and use it for principal components. Three components explain about 90% on average, nine over 99%. Bandwidth 2 follows qualitative trials. Flat conditional score means cannot demonstrate retained sensitivity to rare events or independence.

Test equal-mean synthetic regimes with different covariances and weak signals in low-variance directions. Compare fixed and conditional adjustment on unseen time blocks, checking signal retention and false alarms at sparse extremes.

## 627 · [Zhang et al. v1](https://arxiv.org/pdf/2101.03701v1)

Tables 1–2 report later-day identification accuracy of 0.56 for individual signals and 0.75 for paired ratios. The latter problem has seven classes instead of fourteen. Raw signals point to two candidates, the paired result narrows the choice and the decision section explicitly awaits physical verification. The abstract sounds more certain. Two malfunctioning channels were excluded.

Tag derivatives of shared observations with a common origin. Test that a ratio can narrow a candidate set without contributing an independent vote. Distinguish a group-level match from confirmation of an individual member and keep equipment failure as a competing cause.

## 614 · [Yang et al. v1](https://arxiv.org/pdf/2006.01045v1)

Tables 3, 6 and 9 compare joint convolution and recurrence against isolated models. The combined accuracy advantage over CNN is 0.014 on the scale model and 0.005 in the simulation. Its scale-model epoch costs 52 s versus 32 for CNN and 80 for GRU. Serialized size and working memory are distinct quantities. A 60/20/20 division does not establish separation of complete acquisition runs.

Test local evidence, chronological context and their combination at matched capacity. Hold out entire runs before windowing, scramble order as a control, and record peak working memory and time to the chosen validation target.

## 625 · [Vasilache et al. v1](https://arxiv.org/pdf/2408.00516v1)

Sections IV–VII, Tables I–II. Seven of twelve spiking-network studies compared against conventional neural networks, yet only two showed hardware implementations. Neither of those two supplied an ANN comparison in Table I. The eight tabulated ANN approaches lack reciprocal SNN tests. Accuracy under custom data and hardware from another study cannot jointly establish an energy advantage.

Require the same benchmark, preprocessing, hardware and accounting boundaries before comparing efficiency. A synthetic pair with measured power on one platform and accuracy on another must leave comparative energy per correct decision unknown.
## 645 · [Zhou et al. v1](https://arxiv.org/pdf/2412.03880v1)

Sections 3.1.3 and 3.4, Tables 2–6. With 550 labels on the first site, autoencoder pretraining yields F1 of 80.52% against 77.16% supervised and 74.08% for GAN pretraining. Minority patterns remain hard. Unlabeled pretraining used the full original sample, including test inputs. Table 3 also lists 578 noise samples but the three splits account for 498.

Track unlabeled exposure in the split manifest. Compare transductive and training-only pretraining on equal-label synthetic runs. Reconcile split totals, report rare-class recall and retain negative transfer.
## 633 · [Ijaz et al. v1](https://arxiv.org/pdf/2603.10484v1)

Sections 3–6, Tables 5–6. A 32-source collection of 78,093 images yields a balanced benchmark with 4,204 test images. DenseNet201 scores 0.98534 F1 versus MobileNetV2 at 0.98214. This image-level split uses single-label surface classes including cob, absent from the enumeration in §4.2. Perceptual deduplication cannot exclude cues from acquisition sources.

Test evidence classification on synthetic documents whose originating collection predicts the label. Compare balanced random splits with held-out collections and natural prevalence. Preserve raw labels and warn when declared classes differ from evaluated labels.
## 609 · [Riahi Samani et al. v2](https://arxiv.org/pdf/2412.02643v2)

Sections 3–5, Table 2. In the 15% noise simulation the recurrent feature extractor improves overall MAPE from 2.77% to 1.20% with a bidirectional estimator. The same substitution worsens MAPE from 3.60% to 4.50% in the forward-only estimator. One simulated configuration, fixed speed and precise frame positions limit transfer. Bidirectional reconstruction consumes subsequent observations.

Evaluate feature extraction and inference jointly in a factorial ablation. For a synthetic historical query, censor later evidence and record any reversal of the ranking relative to retrospective reconstruction.
## 617 · [Neumann et al. v1](https://arxiv.org/pdf/2409.17735v1)

Sections 2–5, equations 1–5, Figure 14. Kernel smoothing of residual covariance changes the calibration of Mahalanobis distances. Below 2°C Phase I false alarms fall from 25.8% with mean correction to 5.8% with both corrections. Above 2°C they rise from 1.5% to 3.1%. The pooled 4% still exceeds the nominal 1%. One measured confounder and a retrofit proxy limit sensitivity claims.

Simulate unchanged means with shifting variance and correlation, then inject small true changes. Tune on disjoint blocks and reject claims of calibration based on pooled improvement alone. Compare conditional errors and detection delay by regime.
## 619 · [Anaissi et al. v1](https://arxiv.org/pdf/2003.04497v1)

Sections 3.2–4.2, Algorithm 3 and Figure 6. An online tensor factorization guides whether to update a one-class classifier under common changes across sensors. Reported average false alarms on eleven normal nodes are approximately 0.1% versus 10% offline. All four classifiers detected the separate anomalous node. A single positive example offers little evidence against absorbing widespread genuine changes into the baseline.

Test incremental memory with both widespread nuisance drift and widespread genuine contradictions. Quarantine ambiguous updates and replay known counterexamples against the previous snapshot before promoting any change.
## 631 · [Benfenati et al. v2](https://arxiv.org/pdf/2404.02944v2)

Sections 5.3–6.7, Tables 4–6 and Figures 8–9. Multisite masked pretraining improves over training from scratch, but its advantage over local pretraining is unclear in UC2. There, the light-vehicle column gives MSE 0.95 versus random forest 1.50 and MAE 0.75 versus 0.73. The abstract reverses the vehicle labels for R² relative to Table 4. Distillation cuts measured regression inference from 164.93 to 40.12 ms, with accuracy varying by task.

Retain row, column, metric definition and conflicting abstract claims. Compare pooled, local and no pretraining on identical synthetic holdouts. Require task-specific error and latency jointly before preferring a smaller model.
## 621 · [Fan and Kopsaftopoulos v1](https://arxiv.org/pdf/2410.01127v1)

Sections 4.1–4.2.4, Tables 4–6 and Figures 14–17. Type II combines nine paths and reports maximum mean reconstruction error below about 0.15%. Omitting 10 kN from training widens the displayed prediction range there from about 0.3 to over 1.5 kN despite coarse 5 kN label spacing. Test reconstruction informed hyperparameter choices. Table 4 also prints 0.9840 for a 10 kN mean, conflicting with the narrative.

Require separate tuning data and score latent-state recovery and forward reconstruction independently. Compare missing interior values with outside-range extrapolation. Record continuous errors before rounding.
## 634 · [Marafini et al. v2](https://arxiv.org/pdf/2603.12069v2)

Section 2.2, Algorithm 1 and Table 8. Nine synthetic datasets contrast a 26,280-hour reference with abrupt, progressive and sensor-only changes and a combined condition with 30% contamination. The generation procedure can retry up to ten times to match a reference frequency. This selection affects the error distribution. A scalar linear response cannot identify a spatial mechanism.

Keep initial and retained draws with acceptance reasons. Measure whether the same detector succeeds before filtering. In synthetic paired evidence, corrupt only one reporting channel and check whether the system wrongly revises the underlying mechanism.
## 641 · [Zhang et al. v2](https://arxiv.org/pdf/2510.22868v2)

Sections II–IV, Tables VII–VIII. MiniLM and CLIP retrieve candidates for Qwen-VL-Max, with keyword and length reranking. Macro F1 rises from 0.7038 without reranking to 0.9055 with it, yet six of twelve structural cases are missed. The v2 abstract describes 30 perfect classifications while the body reports 94.55% on 110. Section V reverses the removed modality associated with zero structural F1 in Table VIII.

Store retrieval candidates, reranked evidence, original answer and parsed decision independently. On synthetic held-out source families, ablate each channel, score negation errors and minority recall, and flag abstract or conclusion conflicts with table cells before accepting a claim.
## 604 · [Soleimani-Babakamali et al. v1](https://arxiv.org/pdf/2212.04002v1)

Sections 3.3–5.4 and Figures 11–26. Aligning baseline spectra permits classifier reuse, but the zero-shot label concerns target positives. Section 4 allocates 10% of normal target data to alignment and 40% to calibration, changing alignment to 50% for Z24. Yellow Frame mean AUC reaches 0.9984 in one setting, while individual cases fall to around 0.7 with fewer channels and shorter windows. A high ranking score still permits threshold errors.

Label evaluation by target exposure and reserve independent alignment, calibration and test partitions. Under a fixed synthetic source budget, compare discrimination and false alarms with and without adaptation.

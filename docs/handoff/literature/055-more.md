# Experimental choice, uncertainty and transfer

These evidence notes describe published analyses and proposed tests on synthetic data. None of the reported numbers is a Tital validation result.

## 480 · [Barlas et al. — Robust Experimental Design via Generalised Bayesian Inference v2](https://arxiv.org/pdf/2511.07671v2)

Sections 4–5 use the same robust loss for updating beliefs and weighting candidate outcomes in acquisition. In 20 simulations with asymmetric outliers, Table 14 gives two-dimensional localization predictive discrepancy (MMD) .0388 with exponential decay versus .1243 for ordinary Bayesian design and .0509 for ordinary acquisition with robust inference. With correct specification, the ordinary design scores .0001 against .0011. Performance depends on loss, learning rate and sampling proposal.

**Decision.** Compare standard selection, robust inference alone and joint robust selection on clean, outlier-contaminated and genuinely changed synthetic relationships. Measure sensitivity to persistent contradictions. Keep raw observations available to distinguish a new regime from corruption.

## 457 · [Chu et al. — Bayesian Optimal Design and Soft Material Properties v2](https://arxiv.org/pdf/2409.00011v2)

Algorithms 1–2 select simulations by expected information and update each candidate model's parameters with an ensemble. In Figure 4b,d two fits have trajectory errors .030 and .026, yet the model weights are .001 and .999 under the assumed uncertainty. In Figure 7 adaptive selection improves viscosity estimation over random designs with comparable modulus error. Evidence comes from two synthetic materials. Section 6 explicitly limits model probabilities to supplied candidates and flags Gaussian assumptions.

**Decision.** Generate a synthetic system outside the entire candidate set. Even a dominant normalized weight must trigger an adequacy check on untouched observations. Count false acceptance and ability to request a new model when all predictive residuals fail.

## 470 · [Barba et al. — Diffusion Active Learning v1](https://arxiv.org/html/2504.03491v1)

Algorithm 1 conditions a learned prior on measured projections and chooses the angle at which plausible reconstructions disagree most. Table 1 separates acquisition from reconstruction. Holding diffusion reconstruction fixed, active versus uniform acquisition yields 32.7 versus 25.2 dB on composites after 20 angles and 31.3 versus 31.3 on lung images. Projections were simulated from reference slices. Familiar structures can dominate reconstruction and conceal rare defects.

**Decision.** Cross two acquisition policies with two fixed estimators to attribute gains. Include synthetic cases where every candidate shares a wrong assumption and a cheap uniform probe detects it. Report anomaly recall alongside mean fit.

## 473 · [Shen and Huan — Sequential Optimal Experimental Design with Policy Gradients v2](https://arxiv.org/pdf/2110.15335v2)

Theorem 1 equates expected terminal and incremental information objectives. Algorithm 1 trains an actor and critic from simulated histories. In the four-experiment sensor task, Figure 14 reports mean reward 3.435 versus 3.057 greedy and 2.856 batch. Figure 13 shows a two-step instance where greedy wins. Weak sensitivity still limits estimation of one parameter in the longer task. Evaluating terminal rewards requires posterior grids that grow exponentially with parameter dimension.

**Decision.** Compare fixed, greedy and short-lookahead retrieval on histories requiring feedback. Audit individual unresolved parameters and the lower tail of rewards. Test equality of expected information over repeats, avoiding an incorrect requirement that KL increments telescope for every realized sequence.

## 458 · [Huan and Marzouk — Sequential Bayesian optimal experimental design via approximate dynamic programming v1](https://arxiv.org/pdf/1604.08320v1)

The title comes from the PDF matched by identifier because the catalogue field is empty. Algorithm 1 fits future value by backward regression on exploratory and policy-generated trajectories. Algorithm 2 independently replays decisions and observations with a common evaluator. Figure 10 reports mean reward .26 versus .15 for batch selection over 1,000 simulated histories when a first observation may unlock a better measurement. Section 4.1 shows a linear case where feedback adds nothing. Gridded posteriors scale poorly.

**Decision.** Give every retrieval policy the same synthetic evidence, cost and eligibility rules. Rescore replayed histories with a separate evaluator. Include a control where no observation changes the next best action and flag apparent gains there.

## 485 · [Go and Chen — Derivative-informed latent attention for sequential Bayesian design v1](https://arxiv.org/html/2409.09141v1)

Sections 3–4 recompute the remaining schedule after each observation and train a surrogate on outputs and their sensitivities. On 100 simulated test cases in Table 2 the neural ODE has 1.63% final one-step error, yet recursive error reaches 95.91%. The attention surrogate has 2.27% final trajectory error and 1.57% reduced Jacobian error. Table 2 places the 8.05% peak on day one despite prose saying day three. The approximation assumes a locally Gaussian posterior and low effective rank.

**Decision.** Evaluate the same synthetic memory updates with correct prior context supplied each step and with the system's own recursively generated context. After interruptions, compare accumulated error against an independent replay of raw observations.

## 838 · [Wang et al. — LatentDx v2](https://arxiv.org/pdf/2606.13945v2)

Sections 3–4 train only communication interfaces and keep language models frozen. At a fixed retrieval budget on 401 test cases, Table 1 shows Qwen3 overall accuracy tied with structured retrieval at .64, with macro F1 .61 against .52. On the Zenodo subset, raw cache sharing does better on accuracy (.67 versus .59). Table 3 still shows measurable information leakage. Section 6 clarifies that the five institutions are simulated partitions and narratives are generated.

**Decision.** Test whether separate evidence stores improve rare-category coverage at equal total retrieval cost. Compare auditable structured summaries against independent local outputs. Report per-store errors and keep internal model states within the original trust boundary.

## 144 · [Raiyan et al. — Artificial Intelligence for Mathematical Reasoning v5](https://arxiv.org/pdf/2606.08728v5)

Sections 1.5 and 9 compare 238 selected records by what a checker can certify. Section 5.2 reports InterGPS accuracy of 57.5% with parsed inputs, 58.0% after supplying annotated text, 75.0% after supplying annotated diagrams alone and 78.3% with both. Section 6.4 records two withdrawn PutnamBench successes after statement errors. These are secondary findings. Only eight included records address discovery, and budgets and benchmark releases vary.

**Decision.** Run the same synthetic cases under a two-by-two crossing of retrieved versus reference evidence and extracted versus reference hypotheses. Hold the solver and budget fixed. Record both recovered and lost cases, candidate coverage versus selected accuracy, and reject novelty claims without a dated comparison under matching assumptions.

## 432 · [Khatibi et al. — ALCM v2](https://arxiv.org/pdf/2405.01744v2)

Sections 3–4 combine several causal estimators and solicit language-model edits to individual edges. Table 3 reports Asia F1 .942 for the refined hybrid versus .466 unrefined. The Neuropathic row lists .89 precision and .9773 recall with .9788 F1, inconsistent with their harmonic mean of about .932. Section 4.2 uses scores requiring reference graphs as input features, leaving their availability on unseen graphs unclear. Section 6 acknowledges reliance on self-assessed confidence.

**Decision.** Treat proposed edits as pending hypotheses. Test graph recovery with anonymized and misleading variable names. Recompute all metrics from stored edges, reject inputs requiring hidden labels and keep ambiguous directions unresolved until independent evidence arrives.

## 428 · [Mahadevan — PROMETHEUS v1](https://arxiv.org/pdf/2605.12835v1)

Algorithm 1 and §7 propose storing claims under overlapping contexts with source pointers. Compare predictions only on shared tests and preserve unsupported or conflicting cells separately. The ocean example has 3,065 extracted events from 11 documents. Table 5 places 1,335 on topic and 218 in explicit off-topic groups. The study reports no controlled gain over ordinary retrieval and withholds the new code. Section 13.2 uses published proxy data because inputs for full replication are incomplete.

**Decision.** Keep observations and simulated changes on distinct branches. On synthetic conflicting records, require matching time, conditions, measurements and source lineage before combining support. Measure false transfers, drift detection and the stability of unrelated claims after a local correction.

## 492 · [Foster et al. — A Unified Stochastic Gradient Approach to Designing Bayesian-Optimal Experiments v2](https://arxiv.org/pdf/1911.00294v2)

Theorem 1 and §4.1 separate optimizing an information lower bound from evaluating frozen designs using a pair of bounds. In Table 1's 400-dimensional regression test over ten runs, the ACE lower estimate is 16.1 versus a two-stage Bayesian optimizer's upper estimate of 9.6. The estimates for the three gradient methods overlap, leaving their ordering uncertain. The design variables are continuous, limiting direct transfer to categorical retrieval choices.

**Decision.** For synthetic numerical planning, freeze candidate designs and estimate their bounds independently. Use an analytic case to audit estimator bias, identify ambiguous comparisons and log Monte Carlo errors separately from the gap between theoretical bounds.

## 460 · [Asano — Sequential Bayesian experimental designs via reinforcement learning v1](https://arxiv.org/pdf/2202.07472v1)

This bachelor's thesis uses off-policy replay and terminal information rewards under per-step and total movement constraints (§4.4). For simulated acoustic localization Table 5.2 reports 5.955 reward after 15,000 episodes for RL-SED versus 4.164 after 750,000 for DAD. The distribution-shift tests use selected checkpoints. Table 5.5 shows the higher absolute score can coexist with a larger relative drop (.945 versus .953 retained). Chapter 6 highlights the cost of representing the entire history.

**Decision.** Record both absolute performance and loss under distribution shift on synthetic retrieval tasks. Freeze checkpoints before evaluation, enforce separate per-step and lifetime budgets across restarts, and include replay computation in efficiency reports.

## 459 · [Shen et al. — Variational Sequential Optimal Experimental Design using Reinforcement Learning v2](https://arxiv.org/pdf/2306.10430v2)

Sections 2–3 learn a design policy by approximating an information lower bound with separately weighted targets. Table 2 demonstrates the tradeoff. The model-discrimination policy achieves 1.020 estimated information on model identity versus .896 for the parameter policy, yet yields 5.956 versus 10.567 on parameters. The comparison uses three candidate source models. The authors flag poor approximations for multimodal posteriors and exclude discrete designs.

**Decision.** Label each proposed synthetic observation by purpose before selecting it. Compare discrimination, parameter recovery and predictive calibration on the same held-out trajectories. Include a missing-model condition and ensure that duplicate rewards for deterministic transforms cannot double a proposal’s priority.

## 062 · [Tie et al. — AutoResearch AI v1](https://arxiv.org/html/2605.23204v1)

Tables 1–3 and §§3.5, 4.2 and 6.1 separate the stages a system executes from who decides to discard an idea. AI Scientist-v2 covers all five stages in Table 3, yet the authors classify its pipeline within human-verified automation. Exploring new implementations can leave an invalid initial hypothesis intact. The survey maps replication and attribution benchmarks to different scientific questions. The assignments reflect the authors’ judgments, with no common experiment to validate their autonomy scale.

**Decision.** Give Tital an executable synthetic model with a reproducible result and a later observation contradicting its premise. Track which component reopens the hypothesis, preserves the failed branch and revises dependent conclusions, plus any human intervention. Score replication and correction separately.

## 078 · [Kong et al. — AI for Auto-Research v2](https://arxiv.org/html/2605.18661v2)

Sections 2.3 and 7.1 compare sequential, search, tool and multi-agent systems across eight stages using literature search, citation tracing and repository tracking. Section 3.2.3 explicitly mentions Elicit for multi-source retrieval and report generation. It gives no evidence for a specific foundation model behind Elicit. Section 5.2.3 cites an audit averaging 11.8 commitments per paper at ICLR 2025, roughly one quarter unfulfilled. Section 7.4.4 identifies a related failure in joining a claim and citation from different editions. These are secondary findings across heterogeneous evaluations concentrated in computer science.

**Decision.** In a synthetic review replay, issue a change request and a superseding paper version. Require a matching document version, evidence span and committed result before closing the request. Measure stale citations and false closures after restart.

# Physical modeling, evaluation and decision support

These are proposed synthetic development tests. They do not establish Tital performance.

## 543 · [Ramstead et al. — Noumenal Labs white paper on grounded world models v1](https://arxiv.org/pdf/2502.13161v1)

Sections 4.2–4.5 propose typed objects with boundary variables, sparse time-varying interactions and a common interface for composing previously unseen pairs. Section 5 gives an agent the additional role of choosing interventions to reduce uncertainty about those interactions. The comparison with language-based prediction and reinforcement learning is conceptual. Section 6 supplies prospective use cases without a measured baseline, identification test or demonstration that observational boundaries remain sufficient after an intervention.

**Decision.** Compare typed mechanism retrieval with text similarity on synthetic coupled objects. Withhold entire pairs and add an unobserved common driver. Require predictions before revealing intervention outcomes, measure transfer and count unsupported causal edges separately.

## 564 · [Garay et al. — Physics-informed neural networks for blood flow inverse problems v1](https://arxiv.org/html/2308.00927v1)

Sections 2–3 infer boundary parameters from synthetic slices plus a pressure curve taken from the simulation. Table 4 reports steady estimates across five initializations with mean resistance error below 2% per the discussion. Transient outlet 2 in Table 5 has proximal resistance 1.10 versus 0.71 and distal resistance 16.75 versus 12.02 in table units. Figure 10 improves some flow features with a subsequent solver. Initial guesses span half to double each true parameter. The study provides no clinical validation.

**Decision.** Audit whether a synthetic inverse task supplies hidden reference values through initializations or auxiliary measurements. Rerun without those advantages, stratify errors by regime and label any postprocessing separately.

## 538 · [El Mabsout — Survey on safe robot control via learning v1](https://arxiv.org/pdf/2501.01432v1)

Section 3.2.2 contrasts fitting a Lyapunov function on samples with actively searching for violations. Section 4.2 describes how scheduling delays can invalidate proof assumptions. A problem with Section 2.4.1 is that nonincrease in Equation 3 alone permits indefinitely stalled trajectories. For the identity transition and a squared distance to zero, all three displayed conditions hold while every nonzero point stays fixed. The survey offers illustrative arguments and secondary results without a joint end-to-end trial.

**Decision.** Give the synthetic research scheduler a self-loop that preserves every invariant but resolves no question. Test for bounded progress, timeout, checkpoint and recovery independently of compliance with resource limits.

## 541 · [de Silva et al. — Physics-informed sensor fault detection v1](https://arxiv.org/pdf/2006.13380v1)

A decision tree combines raw signals with sustained deviations from a Kalman observer. Table 2 records 96.1% pointwise accuracy on flight 16 despite missing the entire event when an auxiliary signal was absent. Labels for those flights were estimated by hand. In the second simulation, Table 4 reports perfect within-type accuracy for the catastrophic-only training condition but zero recall on the other types. Mixed training reached 97.67% recall on its own split, with exposure to all types.

**Decision.** Replay synthetic evidence corrections with one metadata channel missing. Report event recall, first detection delay including never-detected events, and erroneous reversals for each unseen failure family alongside pointwise accuracy.

## 574 · [Cao et al. — Physics-informed MTA-UNet v2](https://arxiv.org/pdf/2209.01009v2)

The study combines a shared encoder and task-specific decoders with attention, adaptive loss weights and equation residuals. Table 2 compares against single-task U-Nets on 500 simulated cases after 10,000 training examples. The first displacement output has reported relative error 1.30% versus 2.23%. Within the shared model, Table 3 shows a smaller gain from equation penalties at 5,000 examples (2.28% to 2.17%) than at 200 (6.46% to 6.07%). One fixed geometry limits extrapolation and the comparison bundles multiple architectural changes.

**Decision.** Ablate sharing, weighting and prior constraints separately on synthetic tasks across sample sizes. Publish every task's error and test unseen geometries before treating aggregate improvement as generalization.

## 592 · [Schmid et al. — Calibration and uncertainty in bonded granular materials v1](https://arxiv.org/html/2509.10484v1)

In this reporting audit, Section 5 validates a surrogate on simulated outputs. Section 6.3 then compares fresh model runs against the same experimental summaries used for Bayesian calibration. Table 6 reports errors within 10%, while Table 5 still includes a point estimate for a parameter with an essentially flat posterior. Section 6.2 calls one matched change 140% higher. Dividing the corresponding Table 5 estimates gives about 1.411 times the baseline, a 41.1% increase. The data statement limits independent reproduction.

**Decision.** Test automatic detection of ratio versus percentage-change errors on synthetic tables. Track which observations informed calibration and block any claim of independent confirmation from replaying those observations.

## 600 · [de Campos et al. — Generative design with real-time physics explainability v1](https://arxiv.org/html/2611.17560v1)

Section 4 cautions that reversing the complete generated state can guarantee a trivial match. In Section 7.3, a residual selects one of ten airfoil proposals per target. Table 7 reports a reduction of estimated lift RMSE from 0.125 across draws to 0.122 after selection. Forward moment RMSE of 0.0788 still exceeds the training-mean baseline of 0.0754. The round trip uses a learned evaluator. A low internal discrepancy and convincing surrogate visualization leave independent physical confirmation open.

**Decision.** Give the same synthetic proposals to a trained scorer and an independent exact evaluator. Log all draws, compare their rankings and quantify incorrect acceptances as the number of proposals rises.

## 552 · [Datta — Autonomous discovery of porous oxide energy materials v2](https://arxiv.org/pdf/2608.02858v2)

The indexed full text explicitly marks the manuscript v2. The [mirrored submission record](https://arxiv.cnoctave.top/abs/2608.02858) lists an August submission and November revision. The versioned PDF link remains provisional because direct access failed.

Section 4 revisits earlier comparisons of an adapted language model with a diffusion model. Both could produce oxygen-free proposals for an oxide objective despite apparently credible outputs. Table 1 connects six semantic layers including conditions and evidence. Sections 7–8 propose updating the knowledge base after failed experiments. This perspective reports no new synthesis or controlled test of continual learning.

**Decision.** On synthetic candidates compare constraint-aware generation with post-filtering at equal cost. Track explicit objective violations, provenance, negative results and downstream repeat failures after restart.

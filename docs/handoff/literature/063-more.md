# Physical constraints and scientific model evaluation

These notes distinguish source findings from suggested synthetic development tests. They report no Tital validation results.

## 557 · [Banerjee et al. — Physics-informed computer vision v1](https://arxiv.org/pdf/2305.18035v1)

Sections 2.1–2.2.1 and Tables 1–2 separate priors introduced through data, architectural restrictions and training penalties. The five-stage taxonomy treats inference as fixed. Yet §3.5 and Figure 10 describe a diffusion method using residual gradients during sampling. The exception matters when assigning credit to a trained representation. Section 4 finds more coverage of forecasting and super-resolution than segmentation, with custom datasets and no common performance comparison.

**Decision.** Record both the origin and the application stage of each Tital constraint. On synthetic heat maps, compare training penalties with inference correction using identical observations and a fixed compute budget. Log residuals and hidden-pixel errors before and after correction to detect improvements confined to the imposed law.

## 551 · [Jin et al. — Machine learning in experimental solid mechanics v2](https://arxiv.org/pdf/2303.07647v2)

The review contrasts simulation-trained inverse maps with physical constraints and Bayesian estimation. Section 3.1 reports roughly 5% mean absolute percentage error for one ultrasound crack-identification method. Section 3.3 and Figure 4 illustrate why load–depth measurements alone can fit several material parameter sets and how a surface profile contributes distinct evidence. Sections 4.1–4.3 distinguish measurement modality from fidelity and identify extrapolation risks. The advice to tune on testing and validation data would compromise a final holdout.

**Decision.** Give Tital synthetic curves compatible with two models. Compare repeated low-precision observations against a second discriminating measurement. Retain both hypotheses when ambiguity remains, label simulation ancestry and reserve a separate final check.

## 565 · [Herrmann and Kollmannsberger — Deep learning in deterministic computational mechanics v1](https://arxiv.org/pdf/2309.15421v1)

Sections 2.2.1.2 and 2.2.2.2 contrast learning coefficients in a presumed equation with discovering terms through sparse regression (Eq. 49) or recursive reduction by symmetry and separability. The cited AI Feynman result covers 100 textbook equations. Latent-coordinate sparsity can sacrifice interpretability. Sections 3.3.3 and 7 warn that an accurate forward map can still supply wrong sensitivities and reported inference speed can omit training. The abstract lists five categories, while the conclusion says six and enumerates five.

**Decision.** Test an unknown synthetic law with an omitted basis term, then add it in development. Score coefficient recovery, derivative sign and multi-step prediction independently on unseen initial conditions. Count search time and preserve cases where pointwise fit concealed a wrong response.

## 566 · [Faroughi et al. — Three ways to incorporate physics in neural networks v1](https://arxiv.org/pdf/2211.07377v1)

Sections 2–4 contrast simulation-derived examples, residual penalties and rules encoded into the architecture. Figure 12a reproduces a Fourier operator trained at 64 × 64 × 20 and evaluated at 256 × 256 × 80. Section 4.2 reports better predictions by U-FNO than FNO and CNN on a heterogeneous reservoir task alongside reduced flexibility across discretizations. These examples qualify the binary capabilities in Table 9. A change of grid gives limited evidence about a change of governing law, and continuous depth alone provides no evidence of learning from new experience.

**Decision.** Index transfer by changed dimension. Test a synthetic predictor separately across resolution, coefficients, boundary conditions and dynamics. Require per-shift errors and retain failures even if the aggregate improves.

## 474 · [Terejanu et al. — Sequential Bayesian design and disagreement v1](https://arxiv.org/pdf/1107.1445v1)

Equation 11 ranks candidate observations by expected information about parameters. Across 100 simulations in §2.5 and Figure 3, maximizing output entropy worked comparably under constant noise but could trail random sampling when the noise varied by design. Figures 8 and 13 show why posterior concentration alone is insufficient. Successive distributions kept shifting under real observations despite reduced entropy. Neither measurement bias nor model error is uniquely identified. The 0.5-nat illustration applies to that simulation, and greedy selection gives no joint optimality guarantee.

**Decision.** Compare an informative observation with a noisier distractor. On a separate synthetic stream, alternate conflicting high-precision estimates. Track concentration and movement jointly, retain outliers and trigger a disagreement check before declaring convergence.

## 476 · [Moffat et al. — Sequential design under model uncertainty v2](https://arxiv.org/abs/1907.02179v2)

Provisional version inferred from [SciRate metadata](https://scirate.com/search?q=au%3AHainy_M+in%3Astat), a 2020 citation in §4.3.3 and the seven main plus five supplementary figures. The transcription carries a July 2019 date and omits some displayed formulas. The comparison uses intact descriptions and Algorithm 1.

Sections 4–6 combine parameter precision and model discrimination using sequential Monte Carlo. Over 40 simulated settings, each repeated 30 times with 25 observations, adaptive selection beat fixed design on both targets. In §3 the true model probability falls from 0.62 to 0.47 while one parameter tightens. Effective sample size can collapse toward one under misspecification.

**Decision.** In synthetic trend tests, score model choice and parameter accuracy separately. Check distinct particle counts after resampling. Include an unseen mechanism and measure unsupported certainty.

## 488 · [Tosh et al. — Targeted active learning for probabilistic models v1](https://arxiv.org/pdf/2210.12122v1)

Sections 2–4 define disagreement by a specific scientific loss, then estimate the remaining risk over posterior model pairs. Section 5.1 and Figure 1 compare sign recovery, largest coefficient identification and ranking across four synthetic regression families and 250 seeds. The authors report the clearest advantage over variance, random and information-gain sampling for a single sign, and smaller gains for linear regression. The retrospective comparison uses a full-data model as reference. Theorem 5 assumes correct specification and equal conditional entropy across parameters, among other conditions.

**Decision.** Predeclare a synthetic trend question and vary unrelated nuisance variance. Compare sign error and global fit at matched budgets, then deliberately misspecify the candidate family to test whether posterior agreement hides confident errors.

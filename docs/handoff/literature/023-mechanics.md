# Mechanics, generalization and empirical validation

Reviews cover the extracted main text through the final discussion, including available results and tables. Numbers are paper findings, with separate proposals for synthetic development checks. These experiments have not been independently replicated.

## 580 · [Trinh et al. v1](https://arxiv.org/pdf/2506.17994v1)

Sections 2–5 and Table 1 distinguish inferred motor torque from direct joint torque. On axis 1 the Lagrangian model scores RMSE 0.1291, improving to 0.0436 with an explicit residual network, versus 0.0322 for the Newtonian hybrid. Axis 6 reverses the apparent advantage, with LSTM 0.1375 against 0.1654 for that hybrid. One robot and filtered current estimates cannot establish hardware transfer or direct torque performance.

Bind a measurement operator to each observation. Simulate direct force and a dissipative proxy with identical units. Compare the same law with and without a residual term on unseen trajectories. Require a proxy mismatch warning before changing the physical law and report per-regime outcomes.

## 563 · [Xie et al. v1](https://arxiv.org/pdf/2403.07228v1)

Equation 16 combines normalized physical residual with distance from previous samples. In Section IV and Figure 3, 40 simulated sensors yield evaporation relative error 0.00389 against 0.00675 random and infiltration error 0.0105 against 0.0218. The comparison lacks distance-only and residual-only controls. Equation 4 defines m as one minus the reciprocal of n, yet Section IV reports n=2 and m=1.5. Reproduction needs clarification.

Test the two individual criteria, their combination and random choice under equal synthetic budgets. Include constant residuals, duplicate coordinates and a misspecified process law. Use independent unseen sites and report both global error and worst-region error. Flag incompatible parameters before scheduling.

## 582 · [Li et al. v4](https://arxiv.org/pdf/2007.03117v4)

Sections 3–6, Algorithms 1–2 and Figures 1–2 select fidelity and location by expected information about the high-fidelity maximum per cost. Over five repeats the paper reports 25× and 60× faster acquisition than MF-MES and MF-PES. Different optimizer initialization and manual tuning confound timing. Park1 inferred regret under 10⁻⁶ after one query measures the estimated maximum value and cannot certify location accuracy. Chart glyphs are corrupted in text extraction, so these figures rely on the authors’ prose.

Use synthetic coarse and fine functions with a deceptive cheap optimum. Compare high-only, random and information-based selection with identical initial costs and optimization routines. Charge fitting plus acquisition, then independently evaluate each recommended location at high fidelity.

## 559 · [van Delden et al. v1](https://arxiv.org/html/2310.05469v1)

This revision is titled Vibroacoustic Frequency Response Prediction with Query-based Operator Networks. Sections 3–6 and Tables 1–3 compare scalar responses and intermediate physical fields. On V-5000, the field-based query model improves normalized MSE from Grid-UNet’s 0.12 to 0.09 and peak location error from 3.1 to 2.7 Hz. Transfer between the two halves is asymmetric. Testing excludes 251–300 Hz and all geometries are simulated plates, limiting extrapolation.

Score synthetic resonances with global error, matched peak displacement and missing or extra peaks. Hold out response complexity independently of input complexity and measure transfer in both directions. Use equal supervision when testing whether intermediate fields help.

## 590 · [Markidis v2](https://arxiv.org/html/2401.15661v2)

Sections 3–6 and Figures 2–5 show that compression and modularity yield different outcomes. On a harmonic Poisson example, pruning to sparse connectivity raises Euclidean error from 0.0094 to 0.023. At nine hidden units, three small modules instead outperform one dense layer, 0.083 versus 0.57. These are different baselines. The single one-dimensional building block, activation dependence and lack of hardware timing limit broader efficiency claims.

Compare candidate compositions against dense and analytical baselines at matched work. Hold out higher-frequency mixtures and track residual, boundary violation, reference error, peak memory and wall time separately. Require multiple initialization seeds before promoting a reusable module.

## 562 · [Kumar and Kochmann v1](https://arxiv.org/pdf/2109.08419v1)

Sections 2–4 and Figures 1 and 4 contrast nearest admissible observations, sparse physical-law discovery and learned surrogates. Their inverse example composes two networks and scores reconstructed properties, allowing multiple structures to satisfy one target. The authors note prior generative work using millions of examples for two-dimensional designs. This is a perspective with cited examples and no new controlled effect size. A shared inaccurate surrogate can approve a wrong inverse.

Keep multiple hypotheses that predict equivalent synthetic observations and distinguish them from a uniquely identified cause. Recheck the proposed solutions with an independent forward solver, then request a condition on which their predictions diverge. Test whether ranking remains ambiguous when every affordable observation overlaps.

## 596 · [Moseley et al. v1](https://arxiv.org/pdf/2006.11894v1)

Sections II.D–IV and Figs. 3–7 compare a wave solver trained on early finite differences with and without an equation penalty. Marmousi used 100 training and 20 unseen source positions. The main front travels well, weak reflections do not. Labels stop at 0.04 s but residual samples extend to 0.4 s. Each medium requires retraining. A roughly day-long fit precedes the reported millisecond point query, compared with a full simulation.

Track where constraints as well as labels have been seen. Cross held-out source and medium changes independently, score weak events separately, and compare total costs for identical requested outputs.

## 553 · [Ellath Meethal et al. v1](https://arxiv.org/pdf/2205.08321v1)

Algorithms 1–2 fit a predictor to discrete equations and return a residual for forward predictions. Table 4 gives means 1.004 versus 1.016 for the finite element reference after shifting inputs. The inverse example uses simulated target stiffness. Fixed geometry and linear operators limit transfer. Figure 2d and Section 3.1 disagree on the velocity and diffusivity used.

Keep conflicting settings in separate provenance records. Challenge a residual-based acceptance rule with an ill-conditioned synthetic system where small equation errors hide large prediction errors. Compare against a direct solve and record fallback costs.

## 577 · [Dedoncker et al. v2](https://arxiv.org/pdf/2309.04177v2)

Section 4.3 generates 1,000 proposals per request, evaluates ten finalists by simulation and picks the best. Across 100 requests it beats lookup 92% of the time with 416 training designs. At 1,666 designs the prose says 79% and Fig. 6 says 78%. Table 3 separates proposals, simulations and measurements. All four tested designs showed a weaker third gap omitted by the two-mode model (Section 5.3).

Give lookup the same verification budget. Preserve proposal rank before and after verification and test whether a recurring unrequested feature reopens the hypothesis even when both requested targets pass.

## 556 · [Gupta et al. v3](https://arxiv.org/pdf/2412.12122v3)

Sections 4.4–4.5 describe 648 training and 72 validation simulations, later calling the 10% split a test set. In Fig. 12 the inverse reconstruction scores 0.991 on image similarity while response MSE rises from 0.0834 to 0.1939. Section 2 specifies damping of 0.001 while the discussion attributes deviations to its omission. Neither a distinct final split nor a consistent setting can be assumed.

Keep evaluation identities attached through denoising and prediction. A synthetic near-copy with a changed response should fail the functional check despite high reconstruction similarity. Flag ambiguous split reuse and model settings for audit.

## 558 · [Wu v1](https://arxiv.org/pdf/2407.20026v1)

Sections 2.2–2.3 check outputs against a commercial solver and sensitivities against finite differences. Table 3 changes the winning method as problem size grows. Dense GPU takes about 0.007 s for 6,006 degrees of freedom and exhausts memory at 48,006. At 3.9 million, GPU assembly with CPU sparse solution takes 4.59 s against 48.718 s for GPU sparse. Coverage is linear and static, with particular hardware and sparse structure.

Route experiments by measured cost and peak memory per size range. Include first compilation and retries, test output and gradient tolerances independently after fallback, and retain memory failures as observations.

## 571 · [van Delden et al. v1](https://arxiv.org/pdf/2506.15263v1)

Table 1 compares four runs with roughly 40,000 predictor evaluations and four simulation finalists. At 200–250 Hz, guided flow achieves 20.7 dB, genetic search 22.8, random 23.4. Random search is fastest. Section 5 describes a 1.5 dB prediction discrepancy and simplified constraints. Appendix D adds about 250 hours of parallel simulation and 43 hours of training. The generator can explore shapes unavailable to the parametric competitors.

Budget generation, search and verification separately. Cross the search procedure with the available proposal space on synthetic tasks. Track winner optimism and failures per candidate, since high pixel compliance can hide a failed constraint.

## 581 · [Anton and Wessels v2](https://arxiv.org/pdf/2212.07723v2)

Sections 3–5 combine normalization, reparameterization, global work balance and manual weighting. The experimental rod estimate differs 7.41% from least-squares finite elements. Figure 12 reports 2.67% versus 34.68% mean absolute relative error for Young’s modulus and Poisson’s ratio at synthetic noise SD 0.0005 mm, despite initial estimates set to truth. Clean simulations also include a 17.62% modulus error.

Make acceptance parameter-specific. Vary starts and measurement noise jointly, retain worst runs, and withhold identification when two force and parameter combinations explain the same displacement. Include retraining per observation in runtime estimates.

## 591 · [Guo et al. v1](https://arxiv.org/pdf/2507.19663v1)

Algorithms 2–3 repeatedly select kernels on a held-back subset, then choose among acquisition proposals. Table 2 includes negative median relative improvement of −18.8% for one adaptive variant on AlpineN2. In Table 3 its broader adaptive family costs 20.33–23.50 seconds per iteration versus 7.05 for standard optimization there. Section 4’s 50-call saving uses the worst baseline. Table 7 also includes a y value of 10 against Table 4’s lower bound of 20.

Treat all reused selection data as development evidence. Compare elapsed time to a fixed target against the strongest preregistered comparator, verify domain bounds and retain missed targets.

## 584 · [Li et al. v1](https://arxiv.org/pdf/2603.16277v1)

Sections 4–5 separate temporal extrapolation from unseen conditions. Training at rotation amplitudes 2 and 4 leaves 3 for interpolation and 5 for extrapolation. The embedded solver outperforms a penalty-only alternative yet still drifts at 5. Table 1 shows 2.7 versus 8.8 GB for one-step and five-step training. Figure 12 compares a truncated 80×40 domain to a full 717×382 domain, limiting the 200× inference claim.

Create a crossed test of known versus unseen conditions and short versus extended horizons. Compare constraint penalties with explicit state updates, measuring phase drift, violation onset and cost at equal output coverage.

## 585 · [Torzoni et al. v1](https://arxiv.org/pdf/2405.13648v1)

Sections 3–4 train a contrastive encoder and map parameters into its feature space for Bayesian updating. The beam case 4 posterior mean error drops from 0.399 m to 0.044 m versus the earlier raw-trace comparison (Tables 1–2). In Table 4 case 2 the position misses by 1.58 m despite a reported posterior SD of 0.38 m. Simulated tests assume known operating inputs there. Chain agreement alone cannot establish calibration.

In synthetic memory retrieval pair same-mechanism observations under different conditions and hard negatives sharing surface features. Estimate coverage separately under biased nuisance inputs. Preserve source simulator identities across all derivative records.

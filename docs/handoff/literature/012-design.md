# Experimental design safeguards

Each entry covers the main text of its linked version. Unless qualified, numerical findings are from the paper. Calculations here check consistency and do not reproduce the authors’ experiments.

## 462 · [Gruhlke et al. v3](https://arxiv.org/pdf/2504.13320v3)

Sections 3–8, Algorithms 6.1–6.2, Figures 7.8–7.14 and Appendices A–B separate ensemble optimization from sampling. When the estimated information bounds diverge, they consider refining the posterior approximation. For the scalar heat problem with 1,000 particles and observations at steps 5, 10 and 15, the reported Laplace advantage over Gaussian approximation faded after the first observation. The nonlinear sampler lacks a general convergence guarantee. Empirical estimates can cross even when population bounds hold.

The extracted covariance below Equation 3.11 shows addition where Corollary A.3 subtracts. Verify typesetting before attributing the error. A unit Gaussian prior observed with independent unit noise gives variance 1/2 by conditioning and 3/2 by addition. Require this scalar test, a singular-covariance fixture and independent rescoring in Tital. Flag a wide or inverted estimated interval before using a design rank.

## 489 · [Li, Kirby and Zhe v2](https://arxiv.org/pdf/2012.00901v2)

Sections 3–7, Figures 1–2 and supplementary sections 8–11 compare selecting input and fidelity jointly with random, variance and parameter-information queries. The three-resolution Poisson example starts with 10, 5 and 2 labels, then adds 100 queries at relative costs 1, 3 and 10 in five runs. The authors report lower normalized error at matched query cost. Figure 8’s 42-fold and 466-fold prediction speedups exclude learning. Their cost analysis favors direct solves for few uses. The first-order approximation check on two scalar functions does not validate high-dimensional uncertainty.

Equation 5 assigns entropy to a same-fidelity query. Treat this as a scoring convention. A continuous variable’s mutual information with itself generally diverges. Test Tital with cheap proxies correlated globally but reversed near a decision boundary. Record proxy fidelity and verify gains against independently evaluated targets, counting acquisition, fitting and reuse costs.

## 484 · [Jagalur-Mohan and Marzouk v3](https://arxiv.org/pdf/2006.04554v3)

Proposition 2.1 gives conditional independence as a sufficient condition for diminishing information returns. Theorems 3.1–3.3 weaken the batch guarantees using two ratios when interactions are possible. Algorithm 1 ranks individual increments, ignoring within-batch dependencies and reducing objective calls by roughly the batch size. Sections 5–6 and Figures 5.2–5.6 report that smaller batches helped under structured correlated errors across 1,000 random operators with 100 candidate observations and 20 parameters. In contrast, Figures 5.9–5.11 show little gain on 1,642 climate sites for batches from 10% to 100%. The costly 1% case was omitted there. Performance is measured against information from the full pool, not the best subset of the same size.

Benchmark Tital against exhaustive enumeration for small pools of redundant, independent and complementary observations. Include a pair whose shared nuisance cancels jointly. Compare one-pass, progressively refreshed and reverse-removal selections on matched budgets. Track joint utility separately from summed item scores.

## 461 · [Musekamp et al. v2](https://arxiv.org/html/2408.01536v2)

Sections 4–6, Figure 7 and Tables 1–10 compare uncertainty sampling, feature diversity, random and Latin hypercube selection across six simulation settings. At the last iteration on the combined equation, stochastic batch selection reduced RMSE from 0.01108 to 0.00318, a recalculated 71.3% improvement. Its reported runtime was 25.4 versus 16.2 hours. On Kuramoto–Sivashinsky the same strategy lowered the 99th percentile from 0.708 to 0.619 while worsening the 95th from 0.094 to 0.119. The gain depends on the chosen loss and tail. Sharing a proposal distribution between pool and test limits evidence of transfer.

Reuse one acquisition trace across two independent Tital reasoning implementations. Compare both with random traces at equal total cost, reporting median, 95th and 99th percentiles. Shift the pool away from the test mixture and retain failed seeds. Predeclare which errors the selector seeks to reduce.

## 481 · [Iollo et al. v2](https://arxiv.org/pdf/2402.07160v2)

Algorithms 1–2 introduce a new observation in fractional likelihood steps, limiting collapse of the particles used to choose the next design. Section 7 and Figures 3–4 report a 30% gain in the sequential information lower bound over RL-BOED for 30 two-source measurements over 100 runs. At 50,000 particles on a V100, Table 1 gives 25.9 seconds with tempering versus 25.1 without. The basket experiment lost the early advantage at steps 0–2. Appendices D.5–D.7 disclose that uniqueness of the optimum is unverified and that experiments used stratified resampling while Proposition 1 assumes multinomial resampling.

In Tital, inject one surprising synthetic measurement between checkpoints. Compare a direct update and tempering against exact enumeration using posterior error, surviving modes and next-action regret. Persist the fraction applied, observation ID, weights and random state. Crash mid-update and require an identical resumed posterior without counting fractional steps as separate observations.

## 497 · [Dubey et al. v1](https://arxiv.org/pdf/2607.28894v1)

Equations 8–10 describe posterior inference. The evaluation ranks designs with a separately supervised information predictor. In Tables 2–3 the neural system, linear regression and a largest-tree heuristic all rank four synthetic planning environments perfectly. On the winning tree, the surrogate’s joint parameter accuracy is 0.458 against 0.883 for exact inference on the Monte Carlo benchmark. RQ3 quotes 0.773 and 0.728 for the two leading trees in the expanded benchmark. Tables 7–8 instead report 0.739 and 0.670. Preserve both records pending clarification. Appendix F limits transfer to symmetric trees. Adaptive selection remains untested.

Give Tital separate checks for experiment choice and hypothesis recovery. Build a cheap baseline that always selects the largest evidence pool. Then vary pool size independently of information using redundant items, hold out complete environment families, and test disagreement on the hardest hypothesis pair. Report rank, regret, posterior calibration and gain per independent observation.


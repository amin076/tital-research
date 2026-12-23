# Acquisition under distribution and budget uncertainty

Read extracted main text, tables and figure descriptions in the specified versions. Results are author reports unless stated otherwise. No model or simulation was run.

## 455 · [Ren et al. v2](https://arxiv.org/pdf/2302.00098v2)

Sections 3–7, Tables 1–3, Figures 3–5 and supplementary Tables 4–5 assess 11 regression acquisition methods on eight tasks at candidate-to-query ratios 2, 4, 8, 16, 32 and 64. Each setting had five runs, starting with 80 labels and 50 batches of 40. Eight methods sometimes underperformed random selection on integrated error. The three robust methods encouraged input-space diversity. At ratio 2 on the robot benchmark, sampling alone cost 756.6 ms for EMOC versus 2.15 ms random. The prior ratio selected on the same suite does not validate transfer. Appendix D reports tuning the underlying model on 2,000 labels, an important cost beyond acquisition.

Vary pool size independently of review slots and record both the screening cost and the worst-task loss in Tital. Test near-duplicates and sparse opposing cases. Input-space diversity in regression is different from suppressing a second finding from one provenance root. Compare source-level and finding-level diversity explicitly.

## 479 · [Gudur et al. v1](https://arxiv.org/pdf/1906.00108v1)

Sections 3–5 and Tables 1–4 compare incremental adaptation with no adaptation and different sample selectors. In the nine-user activity data, Table 2 gives 61% initial mean accuracy, 83.05% with a 40% query share and 85.87% using the whole pool. A random window split from the same user cannot test future temporal drift. The experiment demonstrates a single acquisition update, not indefinite retention.

For the second dataset section 5.2 maps 150 of 265 windows to 40%, while recalculation gives 56.6%. Table 3 gives the cited individual score at 60%. Leave the discrepancy unresolved. Tital should derive realized fractions from unique record counts, compare adaptation against frozen and random baselines, and replay a previous topic after each update to measure forgetting.

## 487 · [Caron et al. v2](https://arxiv.org/pdf/1905.08628v2)

Sections III–IV, Figures 3–7, Table II and Appendices A–B compare committee disagreement and random queries over seven repeats. In the fixed pool, early label savings erode as boundary cases run out. For regenerated 19-dimensional candidates, the ratio of random to active time at matched accuracy goes from 0.9674 at 100 microseconds per query to 4.3736 at one millisecond. These are hardware-dependent scenarios. The regenerated experiment uses a learned surrogate as oracle, so successful imitation cannot validate exclusion against independent observations. Keep Figure 4’s stated 5–6 time factor separate from the 6–7 sample factor in III.A.2.

In Tital, track distinct unresolved rivals and remaining informative candidates alongside query count. Compare a static pool, replenishment and a reserved random sample under matched costs. Test a confident but wrong surrogate and require new independent evidence before retiring a rival.

## 471 · [Yang et al. v1](https://arxiv.org/pdf/1501.02467v1)

Sections 3–6, Figures 2–4 and Appendices A–C use information about template weights to select astronomy filters. A Gaussian process allows departures from all templates. In the two-template simulation after ten observations, reported root posterior mean square error was 5.5% with sequential Monte Carlo selection, 6.0% greedy and 6.6% random. Omitting the true third template, only 27% of posterior mass with a discrepancy process attained sup-norm error at most that of the cited best template. These are simulations. A one-filter histogram in Figure 5 offers limited support for a multivariate tail approximation.

In Tital, test a missing true hypothesis as well as two different explanations whose observable aggregates agree. Compute discriminability after applying the measurement process. Require abstention on observational equivalence and a logged proposal to expand the hypothesis set on systematic residuals. Preserve rare outcomes outside any precomputed likelihood grid.

## 464 · [McQuarrie, Guo and Chaudhuri v1](https://arxiv.org/html/2601.00038v1)

Sections 2–5, Algorithm 2 and Figures 4–6 and 9–11 rank candidates first by frequency of numerical failure, then by variance among stable predictions. The heat-equation test used 50 trials and a 400-point grid. With seven adaptively chosen parameters all trials were stable on the grid with reported total error below 1%. Some Latin hypercube trials still showed instability at ten. For Burgers’ equation random selection was initially more stable at two samples, while adaptive sampling reached stability across all trials at five. Grid reuse and finite posterior draws limit generalization. Variance among survivors alone can conceal failure.

For Tital, track failed calculations separately from negative findings. Return undefined uncertainty when all replicates fail. Test a failure-prone simulator alongside a calibrated but noisy one, comparing random and diagnostic acquisition on unseen settings. Cap retries so persistent numerical failures trigger model review instead of consuming the entire budget.

## 477 · [Rainforth et al. v2](https://arxiv.org/pdf/2302.14545v2)

This statistical review contains no new comparative trial. Sections 2–4 and Figures 1–2 distinguish greedy posterior updates from upfront learning of a policy conditioned on the full observation history. Equations 7–8 give nested estimation cost N × M and a typical optimized mean squared error rate of order cost to the power −2/3. Equations 12–15 show that changing the estimator can reverse the bound direction. Equation 17 sums incremental gains in expectation. Section 5.3 warns that a linear acquisition model may repeatedly choose endpoints while missing interior curvature.

For Tital, score the specified prediction target, retain nuisance updates in the history, and enumerate outcomes exactly in small cases before accepting an approximation. Compare greedy selection, two-step planning and reserved exploration when endpoint predictions agree but the interior changes. Score held-out predictive loss separately from information gain. Log bound direction and simulation budget.

## 486 · [Holthuijzen et al. v2](https://arxiv.org/pdf/2508.13071v2)

Section 2.2 and Algorithms 1–2 compare a fixed reference set with posterior-sampled locations for the same emulator information criterion. The latter approximates the calibration objective. In 60 Lorenz ’96 problems, Table 1 reports significantly lower mean absolute error for targeted versus standard design at 200 evaluations. Section 3.3 reports 0.85 for standard design versus 0.50 for Calibrate–Emulate–Sample at 200, but Table 1 does not establish significance for that pair. Ten scores below −50 were omitted from analysis. The second system in section 4 has just one parameter setting. External supplements were not reviewed.

Compare target-conditioned and global candidate selection in Tital under the same realized evaluation and planning budget. Keep extreme scores in the primary analysis. Use paired differences per simulation and report coverage under deliberately biased initial beliefs to detect neglected regions.

## 468 · [Foo Hui-Mean and Yuan-chin Ivan Chang v1](https://arxiv.org/pdf/2601.00615v1)

Sections 2.1–2.7, 3.1–3.5, Tables 3–5 and Appendices A–B propose shortlisting candidates, assigning evaluations through a bandit and sharing results asynchronously. For 15 alternatives over 150 iterations Table 3 reports 2.137 versus 0.548 seconds with four agents, a 3.90-fold ratio by recalculation. Equation 22 averages multiple evaluations of the same alternative, leaving equal work per iteration unclear. In the separate synthetic benchmark Table 5 gives only a 1.017-fold ratio for one versus four CPUs with the neural surrogate, calculated from 39.693 and 39.029 seconds. Section 3.5 acknowledges missing bandit ablations.

Do not infer a worker count from Equation 14. At β = 1, substituting Equation 13 into 4 gives a constant plus a positive term proportional to 1/K for a partly parallel workload, with no finite minimum. Test Tital with equal evaluation counts, delayed and duplicate completions, and a disabled scheduler baseline. Report total processor time alongside elapsed time.


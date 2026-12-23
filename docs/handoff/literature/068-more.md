# Discovering equations and evaluating candidate explanations

These readings distinguish study results, local consistency checks and proposals for synthetic development tests. Tital has yet to demonstrate transfer from them.

## 503 · [Baig and Gillani — SymLang v1](https://arxiv.org/pdf/2603.06869v1)

Algorithm 1 separates grammar-constrained proposals, constant fitting and description-length scoring with block resampling. Table 4 reports 83.7% structural recovery at 10% noise versus 72.4% with uniform proposals. Training and evaluation draw on overlapping benchmark families, and the split is by trajectory. In Stage 3 the parity test confuses time reflection of observations with reversal of state. The trajectory y(t) = t passes its antisymmetry test exactly, yet the generating law f(y) = 1 is even. The resulting grammar could exclude the true law.

**Decision.** Keep inferred symmetries defeasible. Compare constrained and exploratory proposals on disjoint synthetic equation families with deliberate counterexamples, including constant drift. Log each rejected structure and rerun without an inferred constraint when prediction fails.

## 547 · [Tan et al. — SymTorch v2](https://arxiv.org/pdf/2602.21307v2)

Section 4.2 fits a neural dynamics model in a learned coordinate system, substitutes symbolic expressions learned from its hidden layer and optionally updates the encoder. In Appendix D, Table 6, derivative MSE for the later half of the same Lorenz trajectory favors the network (8.18) over symbolic (15.65) and fine-tuned (12.66) replacements. On 200 trajectories with new initial conditions the ranking reverses in Figure 3. The learned coordinates are arbitrary and the expressions approximate the teacher. Even an accurate attractor shape allows different equations.

**Decision.** Require separate scores for fitting a teacher, forecasting new trajectories and recovering a known law up to declared transformations. Repeat with unseen observation maps before claiming transferable recovery.

## 513 · [Brum et al. — Discovering equations from data v2](https://arxiv.org/pdf/2508.20257v2)

Sections IV–V compare six symbolic regressors on nine synthetic systems, using a random forest baseline, with unequal access to known structure and manual selection (Table II). Table V credits PySR with every structure. Yet Table III prints a Lorenz damping coefficient of 0.6 versus the reference 2.6 and Table V gives this row a double check. Failure to reject a paired difference with a Wilcoxon test cannot establish equivalence. Figure 5 varies noise for just two systems under fixed settings.

**Decision.** Store signed coefficient errors, structural matches and held-out forecasts separately. Require prespecified equivalence bounds and equal disclosure of allowed priors and manual interventions. Flag conflicting summary and detail tables before ranking methods.

## 536 · [Di Caprio and Leblebici — SINDybrid v1](https://arxiv.org/html/2506.12498v1)

Equations 2–7 fit sparse corrections to a prior model, penalizing both coefficient size and the number of equations edited. On the synthetic oscillator Figure 3 reports roughly 70% lower absolute error with ten samples instead of five. Section 3.2.2 also records held-out integrations that failed even after the algorithm correctly localized a discrepancy, qualifying the conclusion's blanket test accuracy claim. Section 3.4 assumes known parameters and fully observed states. Either assumption can confound structural diagnosis.

**Decision.** In a synthetic pendulum test vary sensor bias, missing observations and true changes to the law separately. Compare minimal revision with full refitting and no revision. Retain every failed trajectory in the denominator and preserve the previous hypothesis.

## 529 · [Brunton and Kutz — Machine Learning for Partial Differential Equations v1](https://arxiv.org/pdf/2303.17078v1)

Sections 2–4 distinguish extracting governing terms, transforming the state and learning the solution operator. Figure 4 reproduces a prior neural operator example training at 64 × 64 by 20 time points and evaluating at 256 × 256 by 80 with a different initial state. It changes both factors together. Figure 6 reports learned interpolation inside a numerical solver against direct simulation. These are secondary examples of approximation and efficiency, with no independent test of underlying law discovery.

**Decision.** Index evidence by task, original study and discretization. Cross initial state with mesh size in a synthetic heat equation benchmark. Keep solver accuracy and time at matched error apart from success identifying the governing terms.

## 515 · [Lou et al. — Data-driven discovery of governing differential equations v1](https://arxiv.org/html/2606.09638v1)

Figure 2 crosses three levels of structural flexibility with three kinds of coefficient variation. The same residual can support missing structure, a varying parameter or observation error. Figures 3–4 separate representation, evaluation and optimization, add solvability to fit, simplicity and physical consistency, and catalogue demonstrations. An empty cell indicates absent evidence. It cannot establish failure. Figure 5 proposes seeking independent conditions where candidate laws diverge. This is a review with no matched trial of that policy against random sampling.

**Decision.** Give Tital indistinguishable synthetic explanations over the initial observations. Compare targeted disagreement sampling against random sampling under identical budgets. Count resolved alternatives on separate conditions and penalize false certainty when no permitted experiment can separate them.

## 542 · [Oellerich and Emelianenko — Recovery of symbolic conservation laws v1](https://arxiv.org/pdf/2403.04889v1)

Algorithm 1 compares candidate function libraries using a gap in singular values of the derivative matrix. Table 6.3 reports 100% accuracy in its final row even though two laws appeared in place of one and the coefficient error is undefined. For the negative control, Table 6.4 finds no laws in the two clean cases and spurious candidates in all four displayed noisy cases. Section 7 acknowledges near ties among libraries and threshold dependence. Recovery of the intended library is an incomplete success measure.

**Decision.** Pair an ideal synthetic oscillator with a damped version and a noisy drifting control. Score correct count, invariance on unseen trajectories and false discoveries under a frozen threshold before treating an inferred constraint as binding.

## 518 · [Feng et al. — Ill-conditioning in dictionary-based dynamic-equation learning v1](https://arxiv.org/pdf/2603.11330v1)

Section 2.2 examines candidate columns corresponding to omitted and spuriously selected terms after sparse regression. Even small subsets can be almost dependent. Figures 1 and 3 compare monomials with Legendre and Chebyshev features. Changing basis alone can worsen conditioning. The reported zero identification errors with aligned sampling concern two simulated baselines. The nine additional benchmarks use interpolated data for diagnosis. The error-subset analysis relies on knowledge of the true terms, making it retrospective.

**Decision.** On synthetic coupled oscillators, compare errors after changing units and sampling windows. Record column dependence, model-selection stability under perturbation and recovery on unseen states. Use sensitivity to flag ambiguous explanations without claiming that a particular condition number certifies discovery.

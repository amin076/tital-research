# Evidence for scientific generalization

These readings identify testable proposals. No proposed experiment counts as an executed Tital evaluation.

## 579 · [Cuomo et al. — Scientific machine learning through physics-informed neural networks v4](https://arxiv.org/pdf/2201.05624v4)

Section 2.4 separates optimization, approximation and generalization errors. Section 3.4 tests where additional observations help a nonlinear Schrödinger solver against a spectral reference. Table 2a holds the network and 20,000 interior samples fixed. Doubling initial observations from 40 to 80 at 50 boundary points reduces mean squared error from 0.019 to 0.005 over ten runs. Doubling boundary samples alone leaves it at 0.019. Figure 4 shows a local peak error around 0.1 even in a favorable run. The result depends on one equation and sampling scheme.

**Decision.** In synthetic trajectory studies, randomize the location of extra observations at matched cost. Record early, late and worst-window errors separately and distinguish an illustrative run from replication means.

## 560 · [Hao et al. — A survey of physics-informed machine learning v2](https://arxiv.org/pdf/2211.08064v2)

Sections 2–4 distinguish using priors in data, architecture, optimization, objectives and inference. Learning a solution operator across parameters has a different target from fitting one trajectory. The survey reports no common benchmark establishing universal gains. A specific problem appears on PDF page 15. Equations 73–74 give separate position and momentum dynamics. Equation 75 prints the position derivative twice. In our SymPy check with H = (p² + q²)/2, q = cos(t) and p = −sin(t), the printed loss gives 1 at t = 0. The loss implied by 73–74 is identically zero.

**Decision.** Preserve the published expression, the suspected typo and its executable counterexample separately. Test old and proposed objectives on exact solutions and perturbed trajectories before reusing either.

## 573 · [Poudel and Khadka — PDE-constrained optimization for neural image segmentation v1](https://arxiv.org/html/2602.01069v1)

Section 4 and Appendix A compare a baseline image segmenter with a second stage using two regularizers. One image category, 215 examples, is reserved for distribution shift. At 10% training data Table 2 reports held-out Dice rising from 0.3602 to 0.7681. With all data it falls from 0.8880 to 0.8800, and both other held-out metrics also decline. The nominally similar full-data comparison in Table 3 starts from 0.8766 and reaches 0.8940. Different baseline values and limited run details preclude pooling the opposite effects. Extra training can also confound the comparison.

**Decision.** Preserve both results with distinct table, run and data-fraction identifiers. On synthetic studies require matched training time and baseline identity before attributing improvement to regularization.

## 567 · [Ahmadi et al. — Physics-informed machine learning in biomedical science and engineering v1](https://arxiv.org/pdf/2510.05433v1)

The review compares fitting a constrained state, learning continuous dynamics, and learning mappings between functions. Section 5 separates uncertainty in measurements, model structure and inputs. A reporting caveat matters for transfer. In Section 4.1 the authors report 75% lower test error for a heterogeneous model and refer to Figure 4. The comparison actually appears in Figure 5c with multiple baselines. The text assigns 120 of 1,398 observations to training and validation and 1,098 to testing. This leaves 180 unaccounted for. The repeated observations come from a single specimen.

**Decision.** Test split accounting on synthetic grouped data. Require a disposition for every sample, record the independent unit and distinguish held-out time points from transfer to new units.

## 554 · [Toscano et al. — From PINNs to PIKANs v2](https://arxiv.org/html/2410.13228v2)

Section 3 distinguishes changing a representation from changing the governing equations and optimization. Section 5.2 illustrates a wrong flow assumption producing disagreement even with data. The survey cites smaller polynomial networks relative to multilayer perceptrons without a shared, controlled benchmark establishing general superiority. The Chebyshev recursion printed immediately after Equation 8 in the HTML has a plus sign on the older term. Under standard first-kind initial conditions our SymPy check gives 2x² + 1 at degree two. The reference polynomial is 2x² − 1. This checks the printed rule only, leaving implementation behavior unresolved.

**Decision.** Test imported recurrences against independent low-order evaluations. Retain the exact source variant and error as a separate claim, pending verification of the cited implementation.

## 576 · [Machine learning of nonlinear waves v1](https://arxiv.org/html/2510.15069v1)

Section 4.1, Equations 56–58 and Figure 5, provide a counterexample to recovering mechanisms from aggregate accuracy. The learned coefficients −0.569 and 0.069 sum to the correct −0.500. Sparse regression predicts the sum of two energy contributions despite missing their separate evolution. Enlarging the polynomial library introduces overfitting. Section 6.3 independently illustrates why a successful algebraic test can still miss the intended mathematical structure. Equation 69 also uses separate position and momentum derivatives, consistent with the correction suggested for source 560.

**Decision.** Generate pairs of synthetic mechanisms that share a total but allocate it differently. Credit agreement on the total, mark component explanations unresolved and select the next observation by the predicted difference between components.

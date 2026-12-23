# Separating the measured population from the research claim

Main texts and extracted result tables. The following are critical readings, not replications. The design implications apply only to synthetic evaluation.

## 478 · [Wang v1](https://arxiv.org/pdf/2112.14811v1)

The discussion below Table 1 claims lower loss on both responses. Its second row instead moves from .0097235223 to .054959413 while sign accuracy increases. Section 2.3 reduces 10,710 observations to the 4,760 in a complete grid. Section 4 scores on the full pool, which includes acquired examples and changes its training fraction each round. A model-derived proxy for unseen outcomes also favors consistency with earlier predictions. The strict greater-than stopping rule in §4.3 allows nine queries from zero, whereas §4.4 describes eight.

Audit each metric direction and the executed budget separately. Freeze an untouched comparison population and retain exclusion reasons. The printed results alone cannot establish sample efficiency outside this grid.

## 125 · [Garcia et al. v1](https://arxiv.org/pdf/2412.03531v1)

Sections 2 and 4 describe model screening followed by manual checks, and losses when unstructured records are condensed. Figure 1 gives 672 database hits and 23 duplicates, then 649 screened minus 602 excluded, or 47, but 53 reports sought. The last steps reconcile to 14. A records-to-reports mapping might explain the six, but is not supplied. Section 2 requires quantitative evaluation while Table 1 also lists a qualitative-only study. Its Sonnenburg row prints 25% precision, 23% recall and 50% F1. Confirmed visually on PDF pages 3 and 7. The arithmetic audit gives a rounded upper bound below 24.46% for pooled or identically weighted F1. Aggregation unknown. Do not attribute the discrepancy to the underlying study without its own data.

Persist transitions by unit (record, report, study), and quantify what compression loses before comparing extraction to synthesis. Use both independent and batched questions on the same evidence.

## 760 · [Nian et al. v2](https://arxiv.org/pdf/2109.06123v2)

Sections 2.1–2.3 turn mentions within abstracts into weighted links, then neighborhoods. Querying both subjects upstream already conditions the graph on an association. Table 1 reports frequent pairs whereas Table 2 ranks proximity and even labels “Age” as a gene, requiring identifier disambiguation. Only 20 of 4,300 abstracts contributed one sparsely represented pair type despite 161 unique pairs. Neither edge count nor a visually separated cluster tells how many independent studies support a directed effect.

Store the query, mention role and originating record. Contrast each proposed bridge against a high-frequency unrelated term in the same conditioned collection. A missing link there can reflect incomplete coverage.

## 768 · [Younis et al. v2](https://arxiv.org/pdf/2603.00612v2)

The strongest comparison is the shared-backbone control in §IV.C. Figure 3 gives 48% preferred, 33% tied and 19% lost over 42 ratings, just seven scenarios crossed with six judges. Other controls receive 35 ratings. Figure 2's spread is across judges. Matched control means in prose differ from figure labels on plausibility and testability. The grounding preference rises while novelty falls slightly. All components change together, including evidence access. Judgments cannot establish actual outcomes.

Tag inferred links separately and retain rejections with scope, version and reason. Reopen a rejection if a critical premise changed. Pair by scenario and common judges. Keep ties and separately verify whether a cited item actually supports its claim.

## 182 · [Das et al. v1](https://arxiv.org/pdf/2610.26946v1)

Table VII shows why atomic support, authorized fact recall and citation validity need separate denominators. All three reports in the first case cover 27/27 target facts, yet one has 0/135 valid required citations. The second case provides context but authorizes zero findings, yielding undefined recall and 48 substantive statements after 17 exclusions. Eight supported statements there do not expand the authorization boundary. Reviewers disputed 118/612 labels. The six single-generation reports used different output caps (Table III), so the pooled claim counts cannot estimate run variance. The PDF has missing figure placeholders, with key numbers present in tables.

Test with a predeclared answer inventory, including an explicitly empty inventory. Count omissions even when the model emits nothing. A supported extra claim can still be outside scope. Do not use target statements to generate the output.

## 147 · [Perri et al. v1](https://arxiv.org/abs/2610.26730v1)

EpiLens fixes the retrieval budget and label schema locally and restricts the generator to supplied passages. §4.2.2 is a useful control. Flash's data-access Jaccard rises .241 → .504 → .670 from abstract to random to targeted body chunks. Selection at fixed budget clears the within-task adjustment only on accessibility. On that axis five runs at temperature zero give exactly stable labels on 66.8% of papers for Flash and 100% for fully local Qwen despite Qwen's lower agreement (.539). Table 3 includes settings optimized on the evaluation set. Only one annotator labelled 214 of 2,297. §5.2 reports 61% coverage of review inclusions where counts are available. Membership in a source review cannot attribute a particular number to each included paper.

Benchmark passage selection against length-matched random selection. Audit stable errors separately from run changes. Reinspect after schema or corpus changes. Classifier validation does not validate the separate item extractor or live access. The indexed text has the original submission date, later v2 exists.

## 495 · [Lin and Terejanu v1](https://arxiv.org/pdf/1407.5141v1)

Equations 8 and 13 distinguish expected information about a parameter from spread in the observable. They differ when the conditional entropy changes across choices. Figures 2 and 4 average 100 simulated trials each. Joint concentration can improve while individual parameters barely change. The nonlinear approximation and information estimator introduce additional error even before considering misspecification. PDF pages 3–4 confirm issues in the printed equations. In (21) the innovation subtracts a matrix from a measurement vector in general dimensions. Equations 27–30 repeat the first two left sides despite describing four states. The actual simulations cannot be inferred from these expressions alone.

Include dimension and variable-coverage checks on extracted equations. Evaluate uncertainty against synthetic truth and separate marginal coverage, joint concentration, and parameter error.

## 427 · [Fox and Ghosh v1](https://arxiv.org/pdf/2404.04224v1)

Algorithm 1 scores against an already available global graph. That evaluates compression given a target. It does not demonstrate recovery with an unknown target. Figure 3 reports similar predictive performance with random acquisition. Nearest available observations in Figure 4 are proxies for the hypothetical changes.

Equation 1 as printed on p. 5 cannot separate equal-size loopless DAGs using their directed adjacency eigenvalues. Every such matrix is strictly triangular in a topological order. I checked all 64 edge subsets of one four-node order by exact characteristic polynomial. All give t⁴. Nonzero plotted distances need clarification of representation or implementation, e.g. symmetrization would change the metric. Use named edge orientations, collider structure and disagreement on the actual adjustment question, retaining alternatives.

## 415 · [Squires and Uhler v2](https://arxiv.org/pdf/2206.01152v2)

Examples 3–5 distinguish minimality, Markov equivalence and faithfulness. In Example 5 the path cancellation concerns X1 and X4 despite a covariance subscript X2. §3.2.1 characterizes observational equivalence by skeleton and unshielded colliders. With known intervention targets and observational data, directions across the target boundary can refine this partition. §4 distinguishes asymptotic consistency from finite-sample behavior and limitations of permutation-restricted posteriors. §5 motivates learning only distinctions relevant to a decision.

Report when observationally equivalent graphs disagree about a proposed adjustment. Name the reversed edges and possible single-variable contrasts, with no estimate of power or permission to intervene. Do not apply the fully observed equivalence test to a marginal graph containing latent confounding.

## 403 · [Tigas et al. v3](https://arxiv.org/pdf/2203.02016v3)

The joint choice of target and value is separate from how many different experiments fit a batch. Figure 3 controls these factors in simulation. Table 1 shows 284.98 vs 24.17 seconds for greedy vs soft selection with value optimization, but the six-seed simulation in Figure 4 holds values fixed and thus cannot validate that part. No latent confounding, sparse graphs and additive noise matter. Section 2 prints marginal log density minus conditional, the opposite sign from the entropy difference in Eq. 4. The implemented sign needs separate verification.

Test information scores on one independent and one perfectly revealing synthetic bit. Distinguish computational cost, number of observations and decision error. Do not apply an exact greedy bound to noisy approximate scores or shared batch errors without verifying its hypotheses.

## 440 · [Sussex et al. v2](https://arxiv.org/pdf/2105.14024v2)

Section 4's two ground sets matter. Adding a separate experiment can help even when enlarging the target set of a single experiment hurts. Lemma 2 and Proposition 1 invalidate a simple substitution across objectives. Figure 2 includes counterexamples where one candidate generator misses useful contrasts. The finite-sample test in §5 explicitly inserts every graph in the true equivalence class before posterior reweighting. It cannot measure failures when the true structure was never proposed. Infinite-sample bounds and uniform-sampler assumptions do not carry over automatically. The pseudocode's inclusive loop bound also warrants checking against the actual cap.

Expose whether the generator ever included the true mechanism. Hold both interventions and total measurements fixed in comparisons, and explicitly test when all proposed explanations are wrong.

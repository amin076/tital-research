# How much evidence, and about what?

Main-text readings. No physical experiments or model calls.

## 436 · [Castelletti and Consonni v1](https://arxiv.org/pdf/2206.00755v1)

The design prior and the analysis prior serve different purposes. Equations 20–22 average decisive correct evidence over the possible directions. Taking the maximum of marginal sample-size requirements in Algorithm 2 does not guarantee simultaneous success. Section 5 acknowledges reliance on a previously selected class. Fewer experiments need not mean fewer total observations.

Table 2 reports 2.10% probability of exceeding 10 under H0 with n=100. But Eq. 14 is at most g(100)=7.99881734 since squared correlation is nonnegative. Its ceiling first crosses 10 at 157, consistent with the subsequent discussion of zero through 150. Confirmed the formula and table on PDF pp. 14 and 22, and computed the gamma ratio independently. Flag the table, do not silently change it. Check feasibility before simulation, and report misleading and inconclusive rates by rival assumption.

## 416 · [Uhler and Zhang v1](https://arxiv.org/pdf/2511.04790v1)

Observational equivalence under Markov/faithfulness (Example 5 shows cancellation risk), shared ancestry under interventions (Theorem 21), and latent identification up to scale/permutation with strong measurement anchors (Theorem 28) answer different questions. Even a complete order and its sparse chain have identical reachability. Section 4 changes acquisition with the target. Record measurement assumptions, target function, covered interventions and the actual ambiguity that remains. Do not infer a direct edge from changed descendants, or equate a working encoder with identified factors.

Two checks on the exposition. After Theorem 7 a clique limit of d−1 for maximum indegree d fails on a complete three-node DAG, indegree two and undirected essential clique three. And conditioning on one endpoint's parents needs the appropriate non-descendant ordering. In A → B → C, A and C are nonadjacent but conditioning on A's empty parent set cannot block the chain. Keep explicit graph/path tests.


## 081 · [Yu v1](https://arxiv.org/html/2603.28361v1)

Sections 3, 5.2 and 6.4 separate environment, work stage and human responsibility. A director persists a plan, workers inspect sources, the director decides whether to continue, and a reviewer checks attribution. Section 6.1 explicitly lists Elicit, scite, ResearchRabbit and SciSpace. It does not establish their private implementations. Section 6.2 allows tool orchestration with existing weights as well as agent training. Measure retrieved experience separately from parameter updates.

Table 2 assigns the same supervision level across digital examples without a common measured task or uncertainty analysis. Some linked names disappear in HTML extraction. The open/closed performance judgment in §5.3 is therefore unsuitable as a model-selection rule. Give each stage a scope, authorizer and result kind. Replay a successful synthetic run interrupted before review and ensure that automatic resumption cannot turn it into an approved real-world result.


## 984 · [Mossel v5](https://arxiv.org/pdf/2601.02380v5)

Critical appraisal only. The PDF title changed relative to the index. No source text, training data, embeddings or article summary included. A confound in §3.3 is editorial use. Observing a prose edit cannot identify the origin of the underlying argument or estimate unattributed reuse. The comparison in §4.2 is also insufficient to infer provenance. Two search procedures can independently reach the same result.

For Tital, score correctness on freshly generated cases independently of attribution and priority. Insist on failed runs in efficiency denominators (§2.4). Try inserting an earlier solution into the same evidence snapshot. Accuracy may be invariant but novelty must be reopened. No-match is always scoped to the indexed version and search policy.


## 496 · [Gibson et al. v1](https://arxiv.org/pdf/2610.07323v1)

The title-matched secondary extraction contained the conference formatting guide instead of the body. Checked the actual 19-page PDF via [the mirror](https://pdfs.assets.alphaxiv.org/2610.07323v1.pdf). The conference header is no proof of acceptance. For an evaluation audit, separate coverage of a set from finding one example. Table 1's 100D Ackley F1 changes from .163 to .322 with 50 calibration points and then falls to .029 with 375. Extra calibration spends the measurement budget. Section 5 accounts for calibration differently across comparators.

Check Table 4 visually on PDF p. 9. Time to first hit omits unsuccessful pairs. The stated binary pair rate out of twenty has five-point resolution, incompatible with the 26% uniform MNIST cell unless additional aggregation or a changed denominator is supplied. Eq. 7 also needs an unordered pair sum or a doubled denominator. Test a two-point set and require the average to equal the sole distance. Carry only the reporting checks into Tital.


## 500 · [Sheng et al. v1](https://arxiv.org/html/2610.19404v1)

Results around Figures 3–5. An emulator grounded in 95 measurements (including 28 without product) provides 6,101,172 grid points, not millions of experiments. Early PI versus EI advantage vanished on matched starts. Of the initial twenty batches for each, seven versus one were already productive. The five runs plotted and wider comparisons need separate denominators. Noise sensitivity drove a different choice than initial speed.

All 18 prior-informed starts already crystallized. The overall 67/72 implies 49/54 subsequent successes. One campaign never improved its initial best, and the prior temporarily reversed in two. The six related campaigns establish feasibility, without a randomized lab comparison or proof of downstream properties. Compare residual adaptation to a frozen prior and a cold start with identical initial observations. Log quality at time zero, subsequent gains, and negative transfer, not only the maximum.


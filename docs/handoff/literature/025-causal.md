# Causal inference and research decisions

Main texts and reported tables were assessed at the linked versions. Proposed tests are for synthetic development only. Each reported result belongs to its source.

## 421 · [Maturo et al. — ARCADIA v1](https://arxiv.org/pdf/2512.00839v1)

Algorithms 1–2 retain failure memos and cap structural edits. Table 4 counts a graph as valid if both variables survive. At 20 features ARCADIA and GOLEM each pass 20/20, though GOLEM retains just two nodes on average. That endpoint is weaker than the identification, overlap and model checks in the method. The 434 observations are deliberately balanced, and latent confounding remains possible.

**Decision.** Save both the best candidate and its failed checks at budget exhaustion. Test a graph containing both endpoints and a hidden common cause. Passing structural checks must leave identification and generalization open.

## 430 · [Li et al. — Causal Ensemble Agent v1](https://arxiv.org/pdf/2606.10607v1)

Sections 3.1–3.3 pool resampled expert graphs and reweight disputed relations. Table 2 shows precision–recall area 0.793 on Insurance versus 0.683 with uniform weights and 0.695 with direct generation. The authors flag possible memorization on Asia. Missing candidates are irrecoverable at aggregation, and §3.3 still permits a model to orient unresolved edges as a last resort.

**Decision.** Keep unresolved edges and log adjudication separately. Test misleading names and a deliberately omitted link. Check that positive normalized weights never push a score outside the original experts’ range and that absence from every candidate triggers a coverage warning.

## 424 · [Li et al. — CaSKG v1](https://arxiv.org/pdf/2608.25500v1)

Sections 3.2–3.5 rank candidate skill links through multiple channels, simulate removal, substitution and reversal in text, then attenuate uncertain links before graph expansion. Table 3 records 73.57% versus 71.43% success publishing all links and 67.14% for semantic-only candidates. Just 500 of 9,937 links were probed despite 3,292 published. Figure 2 shows two task families regressed. Text probes cannot establish operational necessity.

**Decision.** Keep untested, contradicted and uncertain links distinct. Replay prerequisite removal, replacement and reversal on synthetic workflows with equal context budgets. Compare direct lookup against expansion for single-step queries, and count downstream verification failures.

## 411 · [Annadani et al. — Differentiable Multi-Target Causal Bayesian Experimental Design v2](https://arxiv.org/pdf/2302.10607v2)

Section 4 scores a whole batch by joint information and contrasts posterior sampling with reuse of prior samples. Table 2 reports expected graph error 0.44 versus 15.59 for SSGb. Section 5.5 adds graphs from the true equivalence class to the proposal and allows only one method to optimize values. In §5.3 the prior-only effective sample size reaches one.

**Decision.** Reject privileged access to the generating class in development comparisons. Record effective sample size and flag collapse. Compare joint and greedy scheduling with identical candidate choices, budgets and observations.

## 412 · [Scherrer et al. — Learning Neural Causal Models with Active Interventions v2](https://arxiv.org/pdf/2109.02429v2)

Section 3 compares disagreement between candidate graphs against noise within each graph, masking the variable being set. In Table 1, active targeting reduces average graph error from 7.2 to zero on ER-4 with 15 nodes, yet leaves seven errors on a complete graph. The learning schedule was fixed and Figure 8 uses only three random graphs per noise level.

**Decision.** Compare raw disagreement against noise-adjusted disagreement on synthetic forecasts with unequal variance. Include matching means with different tails, a zero denominator and an initially wrong high-confidence candidate. Record recovery and abstention separately.

## 406 · [Toth et al. — Active Bayesian Causal Inference v2](https://arxiv.org/pdf/2206.02063v2)

Equations 3.3–3.6 integrate a target query over competing models and choose observations by predicted information about that query. Figure 4 reports lower query divergence than graph-directed selection after ten experiments even when direct targeting is unavailable. The 30 runs use ten simulated models on one fixed graph with three restarts each. Section 6 excludes confounding, cycles and varying noise variance.

**Decision.** Save the target query and action constraints alongside the model set. Test two equally plausible structures with the same query answer and a second query where their answers diverge. Require separate uncertainty reports and compare against random selection.

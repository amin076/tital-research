# Tital development sequence, 24 December 2026

Packages 1–5 are recorded in [the handoff](handoff/RESUME.md). The remaining original sequence is 6 causal alternatives, 7 experimental design, 8 learning from outcomes, 9 cross-domain transfer, 10 changes in conditions, 11 autonomous priorities and resource limits, 12 long-run recovery, 13 integrated storage and provider validation, 14 independent synthetic evaluation and 15 release checks, monitoring and deployment.

## 6. Causal reasoning under competing assumptions

Add an optional search object to a registered contrast adjustment. Its covariates are observed variables with positive integer prices. The engine enumerates affordable subsets of up to ten registered options and checks the back-door criterion separately on each directed acyclic graph. Results expose the least expensive valid set per graph, the shared minimum when it exists and the number of feasible sets. A mediator in one rival can be a common cause in another. The engine can decline to recommend a common set even if every graph individually has one. The original adjustment and its decision remain visible.

## 7. Informative experiments

The same search accepts up to twelve allowed intervention targets, costs and a separate interventionBudget. Both cost fields are planning units. Use questionDesign.comparisons[].adjustment.search with covariates, measurementBudget, interventions and interventionBudget. Each option contains variable and cost. Read nextObservation with comparePortfolio enabled. No budget is debited by a proposal.

The [designer](../src/director/causal-audit.mjs) maximizes separated observationally equivalent graph pairs, breaks ties by disagreement on adjustment and then lower price and fewer experiments. It lists a distinguishing target for each covered pair and explicitly reports every unresolved pair. Each intervention is a separate ideal assignment in an assumed fully observed graph. Latent variables block the intervention recommendation. No automatic causal conclusion or experiment execution. Real feasibility, effect size and statistical power remain untested.

The [development oracle](../test/causal-design.test.mjs) independently removed incoming arrows in all affordable ordered intervention sequences on a four-variable path. All 96 budget and option combinations matched optimal coverage and cost. The combined local causal and protocol suite passed 41 tests including the existing graph checks.

# Paths and outcomes in research planning

## 498 · [Bengio et al. — GFlowNet Foundations v5](https://arxiv.org/pdf/2111.09266v5)

Equation 18 assigns termination probability from flow on the exit edge. In Figure 5 a node carries flow 4 while its reachable terminal rewards sum to 6 because some paths bypass it. Proposition 32 restricts the graph to descendants while preserving each reachable reward. Section 7.2 explains why a trajectory entropy objective in the deterministic example weights each outcome by its route count. These are theoretical comparisons. Approximate estimates can fail normalization (§5.1), and recovery from incomplete coverage has no general guarantee (§3.4).

**Decision.** Give two synthetic hypotheses equal planning reward and one versus three routes. Require half the selection mass each, against a route baseline of one quarter versus three quarters. Keep every provenance path. Test that replay adds no support and that independent evidence can change the reward. Keep selection mass separate from belief.

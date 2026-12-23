# Scientific interpretation and the cost of verification

These readings separate reported evidence from proposed synthetic tests. Results from individual studies describe their settings, with no claim of replication or validation in Tital.

## 800 · [Haucke et al. v2](https://arxiv.org/pdf/2609.25657v2)

Equations 6–9 keep score calibration separate from the inferred conclusion and replace a score with its verified label to avoid double counting. In Table 1 targeted review takes a median 35 acoustic checks versus 130 by score for occupancy agreement, but 45 versus 35 for detection coefficients. The maximum of separate medians cannot establish a simultaneous pass. Appendix A uses positive labels to select camera regions, limiting claims about initial performance. In Appendix G’s 30 paired simulations with score drift, separating calibration reduces slope error by 0.204 but raises site RMSE by 0.035.

Compare information gain for competing explanations against random, highest-score and most-uncertain review. Preserve superseded evidence and calculate first sustained joint pass. Test rare cases excluded from the study and post-hoc stopping rules from Figure 4 on disjoint synthetic streams.

## 794 · [Yang et al. v1](https://arxiv.org/pdf/2611.29231v1)

Sections 4–5 describe EVis+. Application code sequences two GPT-5-mini agents for literature synthesis and analysis, with GPT-5-nano checking intent. Researchers select hypotheses and inspect six possible view templates. In §6.1, 1,240 of 1,338 passages match at least approximately, but 57 have attribution errors. That leaves 1,183/1,338 (88.4%) passing both checks by my calculation. Even a matching passage overstated a single tested level as a range (§6.2). Two developer-operated comparisons in §6.5 used the baseline first for 48 minutes including training, then EVis+ for 15. They cannot establish a speedup.

Independently check passage, attribution, primary observation, units, scope and inferred mechanism. Test a synthetic 10% observation against claims about values above 10%. Record exploratory discrepancies as new hypotheses requiring fresh evidence, as the alignment heuristic in §7 cannot itself validate them.

## 798 · [Lapeyrolerie et al. v1](https://arxiv.org/pdf/2106.08272v1)

Sections 3.1–3.2 and Figures 2–5 illustrate three distinct comparisons. Near-optimal simulated returns conceal divergent actions for infrequently visited states. Historical observations from 1986–2014 permit comparing recommendations with past decisions but cannot identify outcomes had those decisions changed. On a second simulator the adaptive policy overtakes a steady policy only around step 200 and abandons 3 of 100 runs. The optimum there is unknown. Section 4 acknowledges dependence on simulator assumptions and potentially misspecified objectives.

For Tital, evaluate a frozen synthetic research scheduler against a fixed rule at short and long horizons. Retain catastrophic failures, action disagreement by state frequency and evidence type. Test that replay on historical observations cannot establish causal improvement.

## 791 · [Doser et al. v1](https://arxiv.org/pdf/2109.01894v1)

Equations 4–10 separate latent occurrence and imperfect source-specific detection under conditional independence. Table 2 reports 41.9% higher precision for the unreplicated detection intercept but larger absolute bias (0.235 vs 0.101). Table 3 gives the three-source fit the best aggregate log score (−16,294 vs −16,383 for HBEF+BBS), yet it loses locally at HBEF and NEON. The two-fold evaluation uses fitted latent references. One source supplies 77% of observations. The stated three chains of 450,000 steps minus 200,000 burn-in per chain thinned by 20 imply 37,500 saved draws, in tension with 52,000 on p. 15.

Test Tital on a synthetic corpus with known missing evidence, duplicate observers and skewed exposure. Require source-stratified results and flag contradictory sampling arithmetic. A missed document cannot establish absence.

## 787 · [Allahyari et al. v2](https://arxiv.org/pdf/1707.02919v2)

This introductory survey offers a taxonomy rather than a common benchmark. Sections 2, 4 and 5 distinguish order-insensitive similarity, topical grouping and directed relations. Section 6.3 describes summary overlap, which can reward reversing subject and object. More concretely, §3 calls F1 a geometric mean, whereas Equation 4 defines the harmonic mean. With precision 1 and recall 0.25 these yield 0.5 and 0.4 respectively. Equal values would conceal the discrepancy.

For Tital, seed asymmetric confusion matrices and check named metrics against independent arithmetic before comparing papers. Use swapped directional claims with identical word counts as a negative control for retrieval versus support.

## 796 · [Xu et al. v1](https://arxiv.org/pdf/2307.08774v1)

Figure 1 separates observation, action and impact assessment. Section 3.3 explains how a prediction used as a causal outcome can import systematic measurement error. Section 4.4 describes human verification over a collection exceeding 50,000 images representing over 2,000 individuals. Neither figure establishes time saved against manual review. The 10% share for model work in §4.3 is workshop testimony. The footnote on p. 19 explicitly pools individual and group opinions without measuring consensus.

For Tital, distinguish anecdotal estimates from measured costs. Compare retrieval-only and human-reviewed synthetic reports using attribution error, documents handled per hour and verification minutes. Keep a downstream impact claim unresolved when only an upstream prediction score is available.

## 789 · [Goodwin et al. v1](https://arxiv.org/pdf/2109.14737v1)

Figure 4 and §§3–4 distinguish three established examples from four emerging uses. Section 3.1 cites classification accuracy of 99.27% and 87.74% on different datasets. That comparison cannot establish a transfer penalty without matching cases and evaluation conditions. More directly, §2.2's ten-example illustration with a single trout classified as cod has 90% accuracy. Its precision labels are reversed. The stated counts imply 5/6 precision for cod and 4/4 for trout. The stated recalls of 100% and 80% are consistent.

For Tital, test label swaps that leave aggregate accuracy and macro-precision unchanged. Require denominators reconstructed independently by class. Store projection, reported result and recomputation separately so a correction preserves the original text.


# Assess the target, not just the fit

These are critical readings for evaluation design. No laboratory workflows are being implemented.

## 417 · [Mehrjou et al. v1](https://arxiv.org/pdf/2110.11875v1)

Methods and Figures 2–3 use two outcomes on archived data. Predictive loss on a fixed 20% split and cumulative coverage of extreme records can rank methods differently. Five seeds describe algorithmic variation conditional on the data. Two of the four outcomes come from the same underlying report. In §5 a fresh fit is made every cycle. The comparison cannot establish transfer of learned weights or the effect of independently repeated observations, a gap acknowledged in §6.

The small batch settings capped at 40 cycles have 640, 1,280 and 2,560 samples respectively. A comparison at the same cycle therefore need not be budget matched. For Tital synthetic evaluation plot simultaneous coverage of rare missing qualifiers and overall claim error against unique documents inspected. Compare common budgets and count the shared study only once in uncertainty estimates.


## 499 · [Rubbi et al. v1](https://arxiv.org/html/2605.10196v1)

Audit of the statistical claims. Table 2 gives a ratio while Table 3 uses counts. The five displayed differences from the random comparator in Table 3 are 124.2, 354.2, 176.4, 32.2 and 30.6. Their equal-weight mean is 143.52, outside rounding distance of 107 in §5.3. Five seeds for each row do not explain the discrepancy. Two rows favor a different comparator. The synthetic sensitivity plots also change the observation budget.

A logical caveat to Theorem 4.3 and Remark 4.4. Assumption 4.2 only requires one qualifying record. Appendix Lemma B.3 explicitly requires one still available. Without replacement the total can never exceed the number in the pool. For a synthetic literature list with one relevant item, test the cap at one even after many queries. Separate thresholds on known values from retrospective quantiles. A finite retrieval claim needs both the available count and the denominator. Do not transfer a blanket asymptotic guarantee.


## 441 · [Jain et al. v2](https://arxiv.org/pdf/2302.00615v2)

Sections 3–5 separate the target of information gain, the terminal reward and the paths used to sample candidates. Figure 4 reuses a proxy comparison. Figure 5 checks small edge marginals, which cannot validate the full joint distribution or an intervention. Neither demonstrates a generally calibrated sampler. Assumptions include adequate support, capacity and a specified reward. Latent variables, calibration and multiple fidelities remain open.

Check Eq. 26 against Eq. 25 on pp. 21–22. For equally weighted binary models with event probabilities .2 and .8, (25) gives .5. In (26) the target for a fixed outcome is weighted again by that outcome's model probability. The least-squares optimum at the event is (.2² + .8²)/(.2 + .8) = .68, and also .68 at its complement. Unless further constraints or reweighting are specified this does not recover (25). Verified the printed loss on p. 22. Use enumerated small models to check normalization, predictive accuracy, path multiplicity and target-specific information before approximating any of them.


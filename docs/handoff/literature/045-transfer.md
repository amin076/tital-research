# Transfer, retrieval and metric validity

Reviews based on extracted main bodies, including accessible table and figure text. Numerical results are author reports unless specifically identified as checks. No independent replication.

## 797 · [Stevens v1](https://arxiv.org/html/2511.16315v1)

Sections 1–5 use frozen representations on nine ecological tasks from six imaging regimes. Across 46 checkpoints, the reported ImageNet coefficient of determination is .34 and rank correlation .55. Section 2's .82 to .55 change at the cutoff differs from the introduction's .55 to .42. The pooled task mean also combines distinct metrics, and Table 2 marks changes in averaging convention. Transfer under fine-tuning is untested.

Footnote 1 converts Spearman correlation to a pairwise reversal rate using an identity for Kendall correlation without ties. A Python enumeration gives two rankings against ascending 0–4: (0,3,1,4,2) and (1,0,4,3,2). Both have squared displacement 10 and Spearman .5. The observed inversion counts are 3 and 4 out of ten. In Tital record actual disagreements between development and transfer rankings, with ties and missing models separate. Do not infer them from correlation.

## 790 · [Robin and Le Hasif v1](https://arxiv.org/pdf/2108.07480v1)

Sections 1.2–4 restrict the monitoring data to a single species, years after 2010 and sites with at least five observations, leaving about 2,200 counts. Ten methods include imputation using neighboring records. Across ten repeats, rankings depend on which large counts are withheld. Table 1 gives four different RMSE winners across four sampling schemes. Gradient boosting leads relative RMSE throughout, and also leads deviance on the small-only subset despite Section 3.3's unfavorable general description.

The small-only test leaves all extremes in training. The relative metric needs a documented rule at zero. Sites revisited across years are not independent transfer tests. For Tital freeze decision-specific metrics and splits. Compare point errors, coverage of rare conflicts and direct decision reversals under chronological and whole-source exclusions. An unavailable denominator is not a favorable result.

## 793 · [Kroll et al. v1](https://arxiv.org/pdf/2509.09687v1)

Sections 2–4 and Algorithm 1 preserve document graphs, intersect postings across query concepts and rank incident edges by summing document scores incorporating term rarity, spread and extraction confidence. A crucial interface failure in §4.2 is that following an edge drops the other initial constraints. The five interviewees already knew the service. Their feedback cannot establish retrieval recall or the precision of the relation extractor.

For Tital retain the original scope and version on every drill-down. Distinguish a co-mention from an asserted relationship. Test an edge supported only in a later revision and another repeated in derivative sources. Neither should gain new independent support in a query about the earlier period.

## 783 · [Dörpinghaus et al. v1](https://arxiv.org/pdf/1912.06194v1)

Sections 3–6 add provenance-bearing context to edges and nodes and suggest using ordered decision diagrams to compress repeated portions of finite exploration routes. The graph store allowed semantic queries, but §5 reports that the entire dense graph could not be stored. No controlled comparison establishes density as the cause. A route through annotations establishes connectivity, with no validation of the implication or its direction.

Keep the evidence ledger authoritative. Materialize a bounded subgraph per question, retaining explicit links to unexpanded context and conflicts outside a projected DAG. Test that repeating one common annotation across many documents does not inflate support and that hitting the exploration budget yields incomplete coverage.

## 795 · [Dörpinghaus and Stefan v1](https://arxiv.org/pdf/2002.03686v1)

Sections 3–5 break out neighborhood traversal, sorting and attribute lookup on Neo4j 3.5.8. The Q15 timing barely changes (8.6 to 8.4 seconds). In Q1, Figure 6's 364.45 and 9.6 seconds imply 37.96×, inconsistent with 43.8×. The first publication question is sorted ascending in Cypher, but Algorithm 2 returns a maximum. No equivalence audit resolves this. The test cannot predict costs on Tital's stores.

Q15 also pairs positive and negative edges before counting. For two reports one way and three the other, counting rows of each side of a joined table gives six apiece. Count provenance units before comparing opposing sets. Test duplicates and shared ancestry across both sides. Use independent reference queries before timing any replacement.

## 767 · [Deneu et al. v1](https://arxiv.org/pdf/1909.08825v1)

A revised data pipeline replaces erroneous environmental patches and combines an environmental image network with a co-occurrence vector before classification. In Table 2 the joint model remains first while mean reciprocal rank falls from .0927 on validation to .0479 on the official test. The environmental model alone scores .0458 and late averaging .0457 on that test. The official test both imposes separation within species and limits list length. It cannot isolate a spatial effect. Neural validation uses one split.

A rank audit can miss large absolute degradation. Always show scores and candidate budgets alongside pair reversals. Cross query families, held-out provenance and truncation separately before interpreting a performance gap. A missing observation is not measured absence.

## 770 · [Boussange et al. v1](https://arxiv.org/html/2507.06358v1)

Sections 2 and 5 separate finite-sample species counts from the extrapolated asymptote of a conditional Weibull curve. Figure 2's reported 43% interpolation error reduction compares environmental features to area alone. The 32% extrapolation gain uses Chao2 and an external inventory of 184 records. Adding area contributes little to interpolation but improves extrapolation. Area correlates with environmental heterogeneity, and the inventory favors large regions. Relative feature attributions do not disentangle causal effects.

Require a target, baseline, sampling effort and unit alongside any relative improvement. Keep observed coverage separate from predicted unseen evidence. In particular, the five-run ensemble variance cannot describe a missing family of studies. The catalogue title differs from the v1 heading. Some math superscripts are absent in the text extraction.

## 771 · [Akande and Gidado v1](https://arxiv.org/pdf/2512.02260v1)

Section 3.1 uses a 12-month window and next-month target. Table 1 reports .65 versus .31 macro F1 and .72 versus .29 macro PR-AUC on five species in 2023. The baseline uses separate forests and a different temporal representation. Neither architecture nor continual updating can be isolated. Rehearsal and regularization are proposed. The evaluated rolling initialization instead uses all available past data.

For Tital document the actual update, its cost and permitted history. Compare a frozen rule, periodic full rebuild and bounded replay at matched availability times. Track regressions on old evidence separately from adaptation to revisions.

## 772 · [Chan et al. v3](https://arxiv.org/pdf/2505.02825v3)

Section 3's two class AP values, 95.31 and 73.95, average 84.63, inconsistent with 87.82 if the same classes and macro aggregation were used. In Table 1 automated filtering changes the hazard-rate point estimate from 1,680 to 2,029, with broad overlapping intervals. This measures divergence from manual annotation on new locations, not actual abundance error. In Table 2 3D-DLC has the lowest median angle error, while LToHP wins angular RMSE. The former's yaw error is lower despite contrary prose.

Keep downstream effects alongside local retrieval scores. Replay each lost span through the decision rule. Report abstentions, false sole survivors and rare catastrophic changes separately from average agreement.

## 766 · [Bobba et al. v1](https://arxiv.org/pdf/2410.12897v1)

Sections IV–VI propose one label from 182 classes on augmented mel spectrograms. Section VI reports 92% accuracy, approximately five percent augmentation improvement and under two seconds latency per recording. The split specification ends at 70 in both the HTML and PDF text. No fold count, unit-level paired observations or hardware and duration distribution is given there. The single-label objective does not evaluate simultaneous sources in one recording.

Distinguish a numerical claim in the paper from an independently checkable estimate. Require split lineage back to the raw item before augmentation. Keep a separate development case with simultaneous conflicting statements rather than scoring one dominant label.

## 755 · [Kastrin et al. v1](https://arxiv.org/pdf/2506.12385v1)

Sections 2–4 distinguish seeking intermediate concepts for a chosen pair from generating new endpoints. The survey contrasts individual edge scores with a joint path score and contextual sentence generation. Table 1 is a qualitative comparison without common test inputs or error bars. Section 4.2 repeats a paragraph, so its quoted normalization-error figure is still one secondary report. Section 4.3 provides a route to reproducible notebooks, which were not executed here.

Preserve whether an edge is a co-mention, a quoted assertion or a generated lead. Require compatible contexts and return the original premises for each proposed bridge. Measure retrieval of known missing links separately from novelty and later confirmation of new proposals.

## 451 · [Bajracharya et al. v1](https://arxiv.org/html/2407.07674v1)

Sections 3–5 emulate acquisition on an existing diffusion dataset. Temporal output discrepancy measures prediction change between updates, while one comparison uses unavailable true losses as an oracle. Table 1 gives U-Net error .20616 at half versus .20112 for random at three quarters. They are close, but this row alone cannot establish superiority with fewer labels. At one quarter the second ring worsens to .37816 from .34664. The reported 16k, 4k, 4k partitions total 24k, exceeding the 20k configurations described.

For Tital test acquisition against a frozen ordering and an explicitly isolated oracle. Compare errors in the critical region and track both measurement cost and repeated fitting. Require disjoint split identities and reconcile counts before estimating savings.

## 778 · [Sun et al. v1](https://arxiv.org/html/2609.02056v1)

Sections 2–5 screen typed graph pairs, route ambiguous cases by validation purity and retrieve evidence about both endpoints and short paths. On a 3,000-node subgraph with twenty sampled negatives per positive, R-GCN with deterministic templates and Qwen3-4B reaches .429 F1 at .351 recall. Table 3 counts routed reviews. It does not measure total tokens or all rewriting costs. Section 5.3's .460 default ablation needs its evaluation subset reconciled with Table 2's .117 HGT value. The timestamps of earliest supporting papers do not by themselves protect later accumulated counts.

Rebuild evidence and counts at the cutoff. Retrieve both sides with separate limits, retain missing edges as unknown, and measure reviewer time per genuinely new validated lead at realistic prevalence. Link recovery alone earns no discovery credit.

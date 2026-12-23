# Evidence, graph reasoning and ecological evaluation

These are proposed synthetic development tests. They do not establish Tital performance.

## 751 · [Tuia et al. — Seeing biodiversity v1](https://arxiv.org/html/2110.12951v1)

This perspective traces how observations become estimates. The opening section compares two detectors on the same reserve at 75% precision, with recall rising from 20% to 80%. The opportunities section reports a 17.9% gain in mean identification precision when Context R-CNN pools up to a month of images. The stationary sensor discussion explains why this advantage may disappear at a new site. Repeated views share backgrounds and individuals. Positive sightings alone also leave absence uncertain.

**Decision.** Evaluate retrieval on synthetic records with repeated observations of an object. Hold out entire locations and time periods. Compare context pooling to single-record retrieval at fixed precision, allowing a new identity and an explicit unknown when evidence is missing.

## 752 · [Stewart et al. — GraphAgents v1](https://arxiv.org/pdf/2602.07491v1)

Figures 1–4 and Section 4 describe five sequential roles sharing Llama 3.3 70B. A specialist graph links evidence to text chunks. A broader graph from 63,222 abstracts allows undirected exploration. Figure 8 illustrates loss of numeric constraints despite complete path coverage. Table 3 reports GPT-5 attribution scores of 7 for the full system versus 1 for direct prompting. Expanded retrieval alone scores higher on integration (6 versus 5). One prompt, coupled ablations and an automated judge cannot validate the proposed hypotheses or establish an optimal agent count.

**Decision.** Compare the two retrieval strategies at a matched budget on synthetic graphs containing reversed edges, duplicate paths and incompatible measurement ranges. Require an original directional passage for every supporting claim. Score novel leads separately.

## 753 · [Cañas et al. — A Colombian perspective on AI and conservation v2](https://arxiv.org/pdf/2503.14543v2)

A bilingual workshop synthesis documents local projects and proposals. Case 1 describes editable machine classifications in NAIRA III. Case 6 contrasts static maps with dynamic estimates covering 2000–2021. Even with at least 8,700 maps reported for the broader service, boundary errors motivated expert filtering. These are different denominators. The authors provide no controlled estimate of how much review improves accuracy. The challenges section pairs data reuse with local authority over access and attribution.

**Decision.** Give Tital translated versions of a synthetic report, a later expert correction and a restricted field. Count one study, preserve language and attribution, update affected summaries and verify that exports honor restrictions. Track boundary errors separately.

## 754 · [Feng et al. — IP-RAR v1](https://arxiv.org/html/2503.23029v1)

Table 4 separates candidate recall across queries, generated answers and keyword expansion. On 1,183 selected questions, cumulative recall rises from 40.04% to 44.06% to 66.10%. Table 5 reports final recall of 27.76%, below 32.81% without progressive generation, though precision rises from 16.13% to 47.18%. Section 4.3.2 gives contradictory and irrelevant passages the same minimum support score and falls back to the top five when none qualify. Automated grading cannot resolve this risk of confirmation bias.

**Decision.** Preserve contradictions in a separate retrieval channel. Inject a plausible false query expansion and a corrective passage. Measure lost corrections at each filter and require abstention when all candidates fail validation.

## 759 · [Dörpinghaus et al. — Context in large knowledge graphs v1](https://arxiv.org/pdf/2001.08392v1)

Definitions 1.2–1.4 attach context to both nodes and assertions, allowing a query to recover sources for opposing relationships. Table 2 compares Neo4j with two configurations that move encoded attributes into Redis. Mean time savings of 5.8% and 9.8% cover the 20 completed queries. Seven of 27 never finished, including a query for contradictions within an affiliation. Section 2.2 lists both 850 and 860 million relationships. Missing metadata and ambiguous authors also limit attribution.

**Decision.** Create a synthetic contradiction query with shared author names and different source contexts. Compare direct and indexed retrieval on exact source sets, timeouts and latency. Persist partial results as incomplete so missing responses cannot become evidence of consensus.

## 761 · [Ofer et al. — InterFeat v2](https://arxiv.org/pdf/2505.13534v2)

Sections 4–7 separate predictive utility, novelty and plausibility, then rank observed associations using literature and model annotations. Across three tasks, Table 4 records 6, 5 and 3 interesting candidates per 15 versus 1, 0 and 0 by feature importance alone. The middle result is 33%, inconsistent with the higher range in the conclusion. Table 2’s 21% example is 58 of 274 direct links, among 1,707 candidates passing utility screening. A later database entry may reflect indexing delays. The temporal check concerns the utility filter alone.

**Decision.** Evaluate synthetic rankings as of a cutoff, freeze both labels and retrieval sources, inject delayed indexing and retain explicit denominators. Measure novelty, utility, plausibility and subsequent validation separately.

## 762 · [Liu et al. — Visual species recognition and post-hoc correction v1](https://arxiv.org/html/2512.15748v1)

Tables 1–3 compare open-ended Qwen predictions (21.2% mean accuracy) with a 16-shot OpenCLIP specialist (59.2%) and Qwen reranking its five candidates using examples and confidence (65.6%). On Insecta, names alone drop the specialist’s 63.8% to 40.1% before the complete method reaches 70.5%. Figure 5 flags overlap between BioCLIP pretraining and evaluation sources. The task assumes a fixed vocabulary, and a reranker cannot recover an omitted class.

**Decision.** For synthetic evidence retrieval, vary shortlist length, shuffle order and remove the correct result on selected trials. Record candidate coverage, beneficial corrections, harmful reversals and abstentions separately, alongside cost per additional correct decision.

## 769 · [Villeneuve et al. — BATIS v1](https://arxiv.org/html/2510.19749v1)

Section 3 updates a model-derived beta prior with local observations. In Table 2, five updates in Kenya reduce mean-variance network absolute error from 0.0204 to 0.0152, yet adaptive top-k falls from 66.38 to 61.46. The deep ensemble improves less in error while preserving ranking better. Section 6 warns of observer bias and harmful early updates. The displayed failure increment uses one minus the success sum, which requires a single observation per update.

**Decision.** On synthetic binary observations, verify batch failures equal batch size minus successes. Require identical posteriors after individual, batched and interrupted ingestion with duplicate IDs. Compare prediction error and ranking to a frozen prior after each update.

## 774 · [Aloisi et al. — Association rules in Italian forests v1](https://arxiv.org/html/2508.07076v1)

Sections 2–3 discretize predictors across 6,784 plots. FP-Growth yields 15,548 rules, of which 2,783 have species-only consequents and 44 reach 70% confidence. Table 3’s fourth rule has 90.9% confidence yet 1.6% support. Its lift of 7.13 compares conditional frequency to baseline prevalence. The narrative gives 72.3% as the lowest confidence for the same consequent, while row 18 shows 70.6%. Section 4 acknowledges that these associations depend on the sampled distribution.

**Decision.** Test candidate generation against shuffled outcomes and held-out synthetic regions with changed baseline prevalence. Preserve the number of rules searched and their support, flag prose–table conflicts and withhold causal interpretation.

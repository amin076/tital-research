# Transfer across fields and levels of evidence

## 21 · [Ramos et al. v1](https://arxiv.org/html/2407.01603v1)

Sections 2–5, Tables 1–4 and Figure 5 organize encoders, generators and sequence translation separately from memory and tool selection. The PDF on p. 26 resolves icon-only entries in Table 4. Section 5.1 contrasts repeated evidence collection in PaperQA, outline construction in STORM and breadth versus depth in CoQuest. Twelve of twenty preferred breadth, whereas depth scored higher on surprise and novelty. These are different outcomes. Section 6 explicitly warns about proxy labels and benchmark quality. The A-Lab count is historical, see 671.

In the same PDF, Table 1 p. 11 gives roughly four billion for Mol-BERT. Section 3.2.2 p. 12 gives four million for the same reference 179. The corpus section of [Li and Jiang](https://doi.org/10.1155/2021/7181815) supports four million after filtering. Keep both source locations and a separate adjudication. Test synthetic table/prose unit conflicts, alias collisions with MolBERT and correction persistence after restart. A thousandfold difference must survive summarization.


## 781 · [Rolnick et al. v2](https://arxiv.org/pdf/1906.05433v2)

Table 1 p. 3 indexes techniques, Table 2 p. 60 objectives. For finance those are language processing, time series and uncertainty versus forecasting and system optimization. The expert flags on p. 4 are subjective. This is an opportunity map across 13 domains with no comparable treatment effect. Section 1.1.1 distinguishes forecast error from scheduling cost. Section 1.2 distinguishes average from marginal impact. Section 3.1 cites a 20% energy reduction with three sensors and separately discusses rebound. Subtracting figures across those studies would be invalid.

Section 7.1.2 reports emulation stability in a simplified system. Sections 7.2, 8.2 and 13 distinguish trends, events, imminent breakdown, observed anomaly and disclosure of future risk. A good short-horizon fit cannot certify any of the others. Store target, horizon, simulator lineage and action objective. Replay two synthetic schedules with equal mean error but opposite errors on a high-cost day, and an efficiency gain offset by extra usage. Test for reversed rankings under cost and total consumption. Keep the raw forecast, realized outcome and incremental counterfactual separate.


## 716 · [Ren et al. v3](https://arxiv.org/pdf/2503.24047v3)

Sections 2.1–2.5 distinguish planning, memory, actions and verification. Table 1 contrasts history, curated external sources and opaque parameter knowledge. CellAgent retains successful code globally, while the search nodes of AI Scientist-v2 include errors. Tables 2–3 distinguish reasoning, chart reading, discovery, design and execution. Checked icon columns in Tables 3–7 on the rendered pages. Table 7 gives PaSa search and reasoning actions with no verifier marked, while ResearchAgent includes a human verifier. Section 2.4.3 describes human evaluation of ideas. That alone cannot establish mandatory approval at runtime. Sections 3.3, 4.8 and 5 caution about hidden intermediate failures, narrow domain coverage and provenance. The taxonomy supplies no controlled component ablation.

Figure 4 p. 13 prints 0.91 for the illustrative reward. Equal weights on 215/200 and 480/500 yield 1.0175. Even that score masks the shortfall against 500 cycles, which Figure 10 recognizes. Preserve distinct outputs for arithmetic consistency, each necessary threshold and status of scientific verification. Test a synthetic two-objective record that scores above one while failing its second gate. Replay after restart with the failed observation missing and an unversioned correction. Neither may pass.


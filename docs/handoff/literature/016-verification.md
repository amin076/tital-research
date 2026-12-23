# Scientific claim verification and citation evidence

These notes cover the main text of each linked version. The section references point to evidence for the selected findings. Supplemental material is identified where relevant. Proposed experiments use synthetic development data and carry no independent validation status.

## 154 · [Mocan, Angermeir and Kreitz v1](https://arxiv.org/pdf/2609.07652v1)

Sections 3–7, Figures 1–2, Tables 2–6. RefVerifier binds clauses to citations, checks identity and access, localizes evidence and assigns four support levels. It resolved 571 of 992 references, with only 93% title agreement in a download audit. On full papers a reranker reaches 69% top-three hits and the combined LLM 68%, contrary to a general superiority reading. Mapping partial support differently moves Citation-Integrity accuracy from 72% to 32%. The eight-manuscript result of 71% relies on a single annotator. If the 118 supported cases are among all 145 confirmed pairs scored, constant support would reach 81.4%. A class breakdown is essential.

For Tital track source identity, available pages, passage coverage and verdict separately. Supply one sentence with two claims and swap their references. Repeat with one PDF reduced to a preview. Report incorrect attribution separately from missing access. A true statement elsewhere cannot repair its original citation.

## 185 · [Haan v1](https://arxiv.org/pdf/2511.16198v1)

Sections 3–6, Figures 1–4, Tables 1–2. SemanticCite retrieves 15 lexical and 15 dense chunks, deduplicates and reranks to three. QLoRA trains separate Qwen3 claim rewriting and verification models. Only GPT-4.1 supplied labels. The 4B classifier reports 66.36% accuracy, 49.15% macro F1 and 83.64% ordinal accuracy. That last metric assigns a greater penalty to confusing support with uncertainty than with outright lack of support. If all 112 test items counted equally, adjacent possible accuracies are 66.07% and 66.96%. The reported 66.36% needs its own denominator. The training selection excludes multiple references.

For Tital record ambiguity, unavailable evidence and contradiction independently. Preserve author, scope and values alongside any rewrite. Test two complementary references with the same metric at different timepoints. Changing 12 to 21 can preserve the entire character set used in §4.4.2. Require exact numeric and temporal agreement before joining evidence, then recheck after deleting either citation.

## 162 · [Maldaner et al. v1](https://arxiv.org/pdf/2603.23526v1)

Sections 3–7, Figures 1–4, Appendices A–D. Plato’s Cave extracts ten argument roles, validates the dependency graph, checks nodes externally and recalibrates aggregation on cached artifacts. Across 104 papers, 810 of 832 graphs passed structural validation. The 6,480 trials resample weights on those graphs. Calibration AUROC 0.7594 reflects coarse labels on that collection, with no independent comparison. Equation 10 retains about 91.7% of raw edge confidence even with zero parental trust at the defaults. Table 3 assigns counterevidence a positive transition prior to conclusions. A plausible link need not affirm a hypothesis. Appendix A also allows guessing the document when resolution fails.

For Tital validate identity first, keep unsigned relevance apart from support direction and cache both with the source version. Replay a synthetic graph with strong contrary evidence, an invalid final repair and a missing source. Opposing evidence must remain visible, invalid graphs must stay quarantined and rescoring must reuse verified artifacts without fresh calls.

## 195 · [Kelber et al. v2](https://arxiv.org/pdf/2604.01965v2)

Sections 3–7, Figure 1, Tables 1–4. A classifier chooses passage search, a named document transformation or one of 18 metadata query templates. On 108 multi-paper questions, adding retrieval to the 3B base model raises citation F1 from zero to 17.68% while the judge mean falls from 4.19 to 3.72. The 8B base model on a shifted domain scores 75.60% accuracy given reference context, 45.91% retrieving against the mismatched corpus and 64.77% without context. No standardized metadata test or final citation verifier was included. Table 2 and §4.1.2 give different LoRA model sizes.

For Tital separate metadata queries from evidence requests and log routing uncertainty. Pair a valid author lookup with an evidentiary question whose only answer lies in an omitted table. Compare supplied, retrieved, absent and wrong-domain evidence. Require abstention on the missing result even if metadata retrieval succeeds.

## 161 · [Wadden et al. v6](https://arxiv.org/pdf/2004.14974v6)

Sections 2–8, Figures 2 and 5, Tables 2–5, Appendices B–C. SciFact asks whether a particular abstract supports or challenges an atomic statement. Authors derive claims without seeing cited abstracts and different annotators mark complete sets of necessary sentences. VeriSci uses TF-IDF retrieval, then separate rationale and stance models. Test F1 for an abstract with both correct label and complete rationale rises from 46.5 to 72.7 with gold abstracts and 83.3 with both inputs supplied. The bootstrap resamples 300 test claims. The 1,409-claim collection has no claim with opposite stances in separate abstracts. Figure 2's displayed counts total 5,000, while §3 reports 5,183 abstracts.

For Tital track per-source stance and preserve alternative complete sets. Test two discontiguous statements jointly sufficient for a conclusion, one independent alternative and a contrary replication. A lone fragment cannot count as a complete set. Compare retrieved and supplied evidence so errors in direction, number interpretation or pronoun resolution remain visible.

## 180 · [Bergau, Lange and Sifa v1](https://arxiv.org/pdf/2612.14537v1)

Sections 3–9, Figure 1, Tables 1–6, Appendices A–D. One-pass hybrid retrieval competes with iterative use of the same index. Each query returns three passages. Of 244 real citation claims, 36 lacked accessible PDFs. Only ten of 208 retained claims have partial support. Gemma’s macro F1 rises from 38.0 to 44.1 with iteration, but the reported interval for the change includes zero. Increasing depth to five moves that agent to 43.7. On the simpler FEVER control, dropping unusable GPT-OSS outputs raises agent F1 from 87.6 to 93.5. Missing passage labels preclude locating the main failure in real citations.

For Tital retain invalid outputs, tool failures and exhausted budgets in end-to-end denominators. Tag them separately from scientific errors. Give the verifier a known passage, then require retrieval at equal cost across policies. Include an unrelated author comment attached to a valid cited clause. More searches cannot expand what the citation asserts.

## 164 · [Saxena et al. v2](https://arxiv.org/pdf/2509.21557v2)

Sections 3–5, Figures 1–3, Appendix A, Tables 2–4. Eight approaches are grouped by whether they insert citations during generation or after drafting. On REASONS the advanced post-hoc method has 0.989 coverage and 0.259 citation F1, versus 0.970 and 0.272 for concurrent citation. The human assessment reports 78% versus 69% answers with all claims backed. The tasks permit one approach to rewrite text while the other can inherit a fixed draft. The human hallucination criterion includes references outside the collection. Table 2 also shows lower ALCE F1 when adding retrieval to the post-hoc zero-shot method, 0.881 to 0.340. Broad claims of consistent improvement deserve caution.

For Tital preserve before/after claims and record substitutions. Test an invented source, an authentic unlisted source and an authentic but irrelevant source. Score existence, catalogue membership, entailment, omitted claims and elapsed work separately. An edit dropping a difficult assertion cannot count as improved evidence for it.

## 175 · [Sancheti, Goswami and Srinivasan v1](https://arxiv.org/pdf/2406.06938v1)

Sections 2–7, Figure 1, Algorithm 1, Tables 2–6 and Appendices A–C. ADiOSAA decomposes a fixed answer and greedily adds sentences that increase a DocNLI entailment score. On reconstructed Verifiability documents MonoT5 leads at one attribution by F1 (0.593 versus 0.459). At four, ADiOSAA has higher F1 (0.499 versus 0.389) yet lower recall (0.604 versus 0.757). HAGRID offers only 2.83 passages per development question. Results come from one run. Table 4 shows decomposition inventing a location.

For Tital check that each extracted statement follows from its original sentence with scope intact. In a small synthetic candidate pool compare greedy selection with all pairs. Include a tempting single sentence and two jointly decisive sentences that individually score poorly. Check both complete support and redundant selections. A greedy stopping point alone cannot prove absence of evidence.

## 167 · [Ramu et al. v4](https://arxiv.org/pdf/2409.17073v4)

Sections 3–8, Figures 2–3, Tables 1–6, Appendices A–C and F. Question-aware decomposition keeps meaningful clauses together, uses examples of poor splits and skips simple statements with a grammatical filter. Holding the BM25 top 100 candidates fixed, GPT-4 attribution F1 rises from 0.16 to 0.26 on QASPER. BM25 alone falls from 0.26 to 0.23 at rank one. Verifiability still sees attributions for 473 of 573 sentences marked as needing none. The survey shares the method's definition of good decomposition. QASPER labels whole answers and Verifiability labels sentences, limiting cross-task comparison.

For Tital use the question to resolve pronouns while retaining negations, qualifiers and comparators. Test an introductory sentence followed by a compound answer with an unsupported exception. Compare unsplit, minimal and context-preserving queries under equal retrieval limits. Record omitted factual material and spurious citations separately.

## 171 · [Kamalloo et al. v1](https://arxiv.org/pdf/2307.16883v1)

Sections 3–5, Figures 1–5, Tables 2–3 and Limitations. GPT-3.5 receives judged positive English MIRACL passages. Annotators mark an answer informative if any sentence helps, but attribution requires support throughout. Only 754 of 3,214 training answers received attribution labels. In development, 826 of 1,157 assessed answers passed attribution. Table 3 implies 649 uninformative answers across 4,532 generated answers (14.3%), inconsistent with roughly 40% in the conclusion. Citations favor early positions with more than five passages. This observational result does not isolate order from relevance. Multi-hop reasoning was outside scope.

For Tital keep unassessed records distinct from failures and report the labelled fraction. Rotate a necessary passage through all six positions in a fixed synthetic packet. Measure source use by stable identifier and support for every clause. A useful first sentence cannot make an unsupported second sentence pass.

## 153 · [Struß et al. v1](https://arxiv.org/pdf/2602.09516v1)

CheckThat! 2026, Sections 2–6, Figure 1 and Tables 1–2. This is a protocol. Source ranking targets a specific implicitly cited paper in three languages. Numerical verification supplies 20 generated reasoning candidates per training or validation claim and scores both retrieval of useful candidates and final verdicts. Article generation supplies the verdict and evidence in advance. Task 3 describes reference entailment even though the evaluation discussion advocates reference-free measures. Input document coverage leaves open how many unsupported claims the author added.

For Tital record which answers and documents each stage received. In a synthetic numerical comparison, include a correct verdict reached through two cancelling errors and a valid derivation. Test the intermediate units and arithmetic independently. Score writing with a supplied verdict separately from the run that must derive one.

## 155 · [Alam et al. v1](https://arxiv.org/pdf/2503.14828v1)

CheckThat! 2025, Sections 2–7, Figure 1 and Tables 1–3. This task design distinguishes subjectivity, normalization, numerical verification with 100 BM25 candidates and source identification. SciWeb separates scientific assertions, references and context as overlapping labels. Its 15,967 post–paper pairs come from explicit citations with links removed at test time. MRR@5 on that population leaves genuinely implicit allusions untested. METEOR measures normalization similarity and can overlook a flipped comparison. The paper reports task specifications, without performance results.

For Tital preserve the verbatim observation alongside a searchable normalized claim. Compare removing a link from a direct reference with independently written allusions to the same synthetic study. Include two studies with near-identical titles and opposite results. Measure identity rank and preservation of inequality signs separately.
## 166 · [Petroni et al. v1](https://arxiv.org/pdf/2207.06220v1)

System Architecture through Discussion, Figures 1–4, Table 1 and supplementary Training and Tables 2–4. Side learns from noisy existing references with the evidence passage latent. It combines 100 lexical and 100 dense results, then ranks documents by maximum cross-encoder passage score. In WAFER the original citation ranks first 48.29% of the time after reranking, compared with 24.45% for expanded BM25. Evaluation preselects retrievable citations. Among 136 crowd-labelled missing cases, full evidence actually spans multiple passages in 13.5%. In the separate Wikipedia user study, neither candidate wins in 39% of cases.

For Tital use replacement ranking to prioritize inspection. Require an independently verified claim match before changing a reference. Test an existing source whose support straddles two passages against a high-scoring distractor and a case with both sources insufficient. Record false replacement and retain earlier source versions.
## 157 · [Agarwal v1](https://arxiv.org/pdf/2408.04114v1)

Sections III–VI, Tables 1–7. Eleven data sources supply balanced binary training pairs, merging neutral with contradicted. The 780M fine-tuned Flan-T5 has average ROC AUC 78.663 against 78.037 for tuned Llama-3 8B. Their mean win-rate ranking reverses. Flan-T5 scores only 61.5 on ExpertQA and 62.3 on QMSum. Several test sets share training dataset families. ROC AUC measures ordering and cannot establish probability calibration. Public benchmark contamination and sources over 2,048 tokens constrain interpretation.

For Tital a compact evaluator merits testing as a ranking stage. Keep unsupported and contradicted labels distinct in the knowledge store. Hold out entire hypothesis families and compare error rates for neutral versus explicitly conflicting passages. Check calibration and false acceptance at a fixed development threshold alongside AUC. This paper supplies no evidence of training Tital's own model.
## 189 · [Wadden et al. v1](https://arxiv.org/pdf/2210.13777v1)

SciFact-Open, Sections 2–8, Figures 2–6 and 9, Tables 2 and 4–6, Appendices A–D. Four verifiers share one retriever. Pooling 250 high-confidence pairs per system yielded 251 evidentiary pairs among 732 reviewed across a corpus of 500,000 abstracts. MultiVerS F1 drops from 72.5 on the original collection to 52.4. Excluding ParagraphJoint from annotation lowers its measured F1 from 50.3 to 42.3. Unjudged pairs are treated as insufficient. Of 206 pairs examined for specificity, 91 mismatched. Appendix B.2 even allows evidence for a special case to support a broader claim by convention.

For Tital record signed evidence separately from scope. A subgroup result can motivate a linked narrower hypothesis while the broad one stays open. Test synthetic universal, existential and average-effect claims against the same subgroup counterexample. Expand distractor volume, report outcomes by evidence density and leave each candidate retriever out of label pooling in turn.
## 191 · [Strauss et al. v1](https://arxiv.org/pdf/2508.00838v1)

Sections 2–7, Figures 1–2, Tables 1–2, Appendix 8. A negative-binomial hurdle model examines 13,929 search-enabled responses from March and April 2025. Paired regressions estimate 0.191–0.447 additional citations per extra logged URL. The analysis treats each logged URL as relevant, strips parameters and excludes citations absent from the logs. Filtering and interface behavior can therefore change the gap without any change in reading or support. Equation 1 assigns π to zero while the subsequent odds interpretation describes a nonzero gap. These historical associations do not establish provider behavior today or identify causal effects.

For Tital log candidate, fetched, included, rejected and cited source versions separately. Compare two identical answers with a truncated trace and a complete trace, plus an answer citing all candidates indiscriminately. A zero gap from missing logs should be unknown and blanket citation should fail support precision.

## 188 · [Droste et al. v1](https://arxiv.org/pdf/2601.08472v1)

Sections 3–7, Figures 2–5, Tables 1–4 and Appendices A–D. sui-1 uses sentence tags, teacher-generated summaries, chunk merging and rank-16 LoRA on a 24B base. The reported 95.2% check measures whether tags exist. On 225 held-out examples the judge scores format at 0.895 versus 0.137 for base Mistral, yet factual accuracy ties at 0.905. Coverage improves from 0.126 to 0.600. Training is German-heavy. Identical sentences receive identical tags, and Appendix D.1 shows a bullet without a citation.

For Tital identify each occurrence by source version and span. At every merge recheck both pointer validity and the cited proposition. Test repeated sentences with different local qualifiers, a request for an absent result and an omitted negative finding under a short word limit. Report format, support and omission separately.
## 199 · [Borenstein et al. v2](https://arxiv.org/pdf/2502.14132v2)

Sections 3–5, Limitations, discussion of Figures 2–5, Table 1 and Appendices B–C. After filtering, the authors categorize links in 664K English notes using curated domains, path patterns and a model fallback. They report fact-checking links in 7% of helpful versus 1% of unhelpful notes. The narrative analysis uses 400 manually coded pairs and 8K balanced pairs, with model F1 of 0.85 on 100 balanced cases. Table 1's 22% versus 11% cells reflect sampling balanced on the presence of such links. They cannot yield the natural prevalence of reliance. A helpfulness vote is also a subjective outcome.

For Tital trace reviewer reports back to primary evidence. Give three reviewers the same secondary analysis and a fourth an independent contradictory measurement. Compare unique upstream studies with raw votes. Keep source reliability, user helpfulness and factual assessment separately inspectable.
## 184 · [Wan et al. v1](https://arxiv.org/pdf/2502.11770v1)

Sections 3–5 and Limitations, Algorithm 1, Figures 2–4 and Tables 1–4. GGatrieval aligns query components to passages, rewrites uncovered terms and augments queries with retrieved or synthetic text. Four iterations can retain five documents. With GPT-3.5, ELI5 citation F1 reaches 56.17 versus 43.88 for LLatrieval. With Llama 3 on ASQA, GGatrieval trails 41.22 to 41.50. Table 4 retains 1,712 unaligned ASQA documents despite the exclusion language. The linked version repeats references where cited appendices A and B would be expected. The retrieval savings lack that supporting breakdown.

For Tital let missing components guide bounded follow-up retrieval. Mark generated pseudo-documents as ineligible evidence. Test a passage reversing the actor and object, plus a valid answer requiring two partial passages. Verify the relation and compare original-query recall and total work at fixed budgets.
## 196 · [Zhang et al. v3](https://arxiv.org/pdf/2504.16787v3)

PAR-RAG, Sections 3–7, Algorithm 1, Equations 9–11, Tables 2–7, Appendices A–C. A predicted hop count selects an exemplar and weights judge accuracy against attribution. Low scores trigger sparse retrieval after dense retrieval. On 500 MuSiQue questions, judged accuracy is 0.43 versus 0.37 without review. Token use averages 4,781 against 906 for standard RAG. Appendix A tunes the verifier on steps collected during benchmark testing. The reported 94.28% agreement thus needs external validation. At one hop the formula can accept a maximum accuracy score even when attribution is contradictory.

For Tital use task complexity to budget retries. Explicit contradictions should block promotion regardless of estimated difficulty. Algorithm 1 shows no second verification after fallback. Test a false fallback answer and a final dependency that fails while all earlier steps pass. Require every dependency to be checked again before committing its descendants.
## 152 · [Malaviya et al. v2](https://arxiv.org/pdf/2309.07852v2)

ExpertQA, Sections 2–9, Figure 1, Tables 3–9, Appendices A–B and Table 14. Experts evaluated and revised answers to their own questions in 32 fields, yielding 2,177 examples. Fine-tuning AutoAIS increases attribution F1 from 0.53 to 0.86, with precision falling from 0.88 to 0.82. The separate FActScore evaluation yields 0.844 overall F1 but only 0.119 on the negative class, which includes unsure judgements. The sampling excludes abstentions, reaching 37.89% for one system. The domain split keeps examples from each field in training. Vicuna's domain QAFactEval falls after tuning from 2.596 to 1.739.

For Tital keep usefulness, support, source quality, factual status and need for a citation independent. Measure non-answer rates and class-specific performance. Use a full held-out synthetic field and a claim that sounds correct yet lacks a necessary cited premise. Retain the original answer beside the corrected one.
## 177 · [Huang et al. v1](https://arxiv.org/pdf/2408.04568v1)

FRONT, Sections 3–8, Figures 2–3, Tables 1–4 and 10–12, Appendices A–F. Grounding-first training teaches quote extraction before answering. Preference optimization then contrasts two responses sharing the same grounding. The filtered dataset contains 8,098 questions. On ELI5 with Llama 2 7B, citation F1 rises from 41.15 with ordinary supervised training to 46.17 with grounding and 56.92 after alignment. Claim recall falls from 9.63 to 9.18 overall. Human review finds QAMPARI quote authenticity of 0.86. Weaker-model negatives may differ in style as well as evidence use.

For Tital require source offsets for extracted text and compare it mechanically to the recorded version. Hold the quote fixed and change only a number or qualifier in the answer, then swap document identifiers. Check extraction, entailment and answer coverage separately. Do not let a high average across five claims hide one wholly unsupported conclusion.
## 159 · [Aly et al. v2](https://arxiv.org/pdf/2406.13124v2)

CaLF, Sections 3–7 and Limitations, Figures 2–4, Tables 1–7 and Appendix A.1–A.4. The loop generates candidate answers and citation replacements, filters with a consistency model and weights token losses by Shapley importance. In ASQA, MistralOrca's citation F1 is 81.5 versus 62.6 for few-shot tuning. In ELI5 human review its informativeness drops to 3.3 from 4.13. On one ASQA seed, copying whole passages yields 98.2 recall and 98.7 precision despite MAUVE of 11.8. The filter lowers its threshold when too little training data pass. Reusing the evaluation model as filter yields unusually high scores in Table 5.

For Tital isolate training selectors from assessment and keep acceptance fixed even if zero candidates pass. Test an irrelevant copied paragraph and an answer citing every passage. Log useful facts, extraneous content, passage-grounded correctness and abstentions. Re-run with the target passage last to detect position bias.
## 192 · [Zhang and Lee v1](https://arxiv.org/pdf/2502.09635v1)

CORRECT, Sections 3–5 and Limitations, Figures 2–5, Tables 3–6, Algorithm 1 and Appendix B. A graph links evidence sentences, their surrounding documents and referenced documents. Separate attention paths feed a learned prompt per verdict. Across five runs, SciFact macro F1 is 83.20 with supplied evidence and 60.26 with BM25 top three, below MultiVerS's 62.30 in the latter condition. Check-COVID removes the insufficient-evidence class only in the retrieval setting, confounding that comparison. FEVEROUS-S excludes tables and limits long context. A high attention weight alone cannot identify a supporting passage.

For Tital distinguish definition, provenance and direct result links. Test an acronym defined only in the parent section, a conflicting expansion in an unrelated citation and a missing parent identifier. Score both term resolution and evidence-backed inference. Context that explains a term adds no independent replication.
## 174 · [Irany and Akwafuo v1](https://arxiv.org/pdf/2605.01664v1)

Sections III–VI, Algorithm 1 and Tables I–V. Five PDFs were split into overlapping 300-token chunks. Hybrid retrieval and reranking returned 20 per query, with five used for generation. A separate model judged 200 of 200 extracted claims supported across 25 queries. The judge uses saved reranked evidence, while Section IV.E says retrieval ran again for generation. Exact equivalence to the five visible chunks is unclear. Table rows and generic abstentions were filtered, replies lacked explicit citations and no retrieval-only baseline or human adjudication was reported. Only 44 of 500 chunks retained rank, establishing movement alone.

For Tital freeze the exact ordered generator context and separately retain the full candidate pool. Test a synthetic claim supported only at rank six and an unsupported value embedded in a table. Distinguish retrievable evidence, visible evidence and exact citation support. Compare reranking against the same unmodified candidates.

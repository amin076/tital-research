# Evidence preservation in automated analysis

Each review covers the linked main text and selected supporting material. Proposed transfers are synthetic development tests.

## 2 · [Yang et al. v3](https://arxiv.org/pdf/2309.02726v3)

TOMATO reconstructs background and inspiration passages for 50 social science papers across seven areas. MOOSE selects titles, extracts passages, proposes hypotheses and revises them with local criticism, upstream reselection and downstream suggestions (§§3–4, Fig. 4). Appendix A.10 reveals that the upstream novelty intervention used a human heuristic after model feedback overfavored close matches. Table 4 gives expert novelty 3.197 versus 2.276 for direct prompting. In Table 5, two refinements score 3.250 and four score 3.197. One rater covered all 400 candidates, two covered 104 each. Expert–GPT exact agreement for novelty was .392 (A.6–8). Those judgments establish neither priority nor experimental support.

For Tital, keep inspiration links distinct from evidence. Compare close and distant analogies under equal budgets, record the rule behind each reselection and plant a known antecedent outside the first retrieval window. A miss must leave novelty unresolved. Score proposed tests independently from inspiration ratings.

## 391 · [Liu et al. v2](https://arxiv.org/pdf/2011.09607v2)

FinRL separates a time-driven simulator from trainable policies and task adapters. §§3–4.4 expose several reward definitions, constraints and rolling validation choices. Figure 3 trains in 2009–2014, tunes in 2015–2018 and tests in 2019–2020. Both result tables use one shared evaluation interval ending 23 September 2020. Table 1 gives SPY a higher Sharpe ratio than the index (1.49 vs 0.74) and a lower annualized return (14.89% vs 17.81%). The demonstrations illustrate metric sensitivity. They provide little evidence on variability across independent regimes or random seeds.

For Tital, freeze the simulator clock, action costs, reward and evaluation metrics independently. Replay identical synthetic searches under multiple withheld drift regimes, count retries and report each regime. Fail a run that tunes routing on any result from a test interval.

## 400 · [Liu et al. v1](https://arxiv.org/pdf/2211.03107v1)

FinRL-Meta moves ingestion and cleaning into a dedicated layer. §4.1 delays quarterly fields by two months but aligns news to its actual database arrival. §5.3 rotates three policies quarterly, with a reported Sharpe ratio of 1.53 against 1.37 for the best component (Table 2). The authors identify survivorship and repeated testing as risks. Appendix D.2–4 makes a separate reproducibility problem concrete. The library delivers access and transformation code while providers retain raw data. Repeating a query need not return the earlier observations.

For Tital, record observation, release and ingestion times independently, with the exact source revision and transformation. Insert a correction to an old observation after a frozen checkpoint. Replay must reproduce the initial result, and a new analysis must identify the correction plus any dependent claims it changes.

## 887 · [Reddy et al. v1](https://arxiv.org/pdf/2401.06915v1)

DocFinQA expands questions to whole filings, aligns overlapping windows against the original excerpt by four-gram similarity and pairs each answer with a Python derivation (§3, Apps. D–F). A single highest-overlap window serves as gold, so legitimate alternate passages may count as misses. §4 reports best hit rates .35 at one and .55 at three. Table 3 compares GPT-4 with retrieval (51.5%) and without (34.8%) on a balanced 400-item subset. The splits in §3 sum to 7,621, whereas Table 1 says 7,612. Length and the strategy for processing long inputs change together.

For Tital, expand a short case into a document with duplicate evidence, cross-window footnotes and same-value distractors. Evaluate any valid support set, every operand’s provenance and computed answer separately. Compare oracle inputs with ordinary retrieval and a fixed-budget long-context pass.

## 875 · [Xie et al. v1](https://arxiv.org/pdf/2602.10886v1)

FinMMEval specifies three assessments (§§3–5). Multiple-choice accuracy tests concepts. PolyFiQA pairs reports with news in five languages across two tiers of 172 questions each. A timed decision task requests cited rationales and reserves next-day changes as labels. This is a protocol with future releases, without system results. PolyFiQA’s primary ROUGE-1 score can reward a word-preserving reversal of direction. The decision schema places future values beside potentially usable inputs, creating a leakage risk that the evaluation runner must address.

For Tital, pair Persian and English synthetic claims, exchange the direction or unit in one language and score cited support and contradiction detection alongside answer accuracy. Hide future labels before indexing, then change them and require identical pre-cutoff outputs.

## 890 · [Choi et al. v1](https://arxiv.org/pdf/2504.15800v1)

FinDER retains 5,703 of 7,000 queries tied to filings, excluding questions without identified evidence. Two experts select passages and reconcile answers following model standardization (§3). §4 evaluates a 10% subset with automated judges. Table 5 separately compares 500 expert rewrites, with E5-Mistral precision 33.9 versus 25.7 on terse originals. Table 7 reports Claude faithfulness 84.75 and correctness 28.79 under retrieved context. Table 8 gives 33.89 correctness for the apparently same setting, so preserve that discrepancy.

For Tital, keep both the original and scoped acronym expansions, log competing entity matches and retrieve independently. Test collisions with a distractor that faithfully supports an answer about the wrong entity, plus unanswerable questions. Score entity resolution, evidence coverage, response correctness and abstention separately.

## 857 · [Long et al. v1](https://arxiv.org/pdf/2510.06426v1)

FinLFQA annotates individual clauses with supporting paragraphs, calculation programs and knowledge references. The 1,008 examples pair reports by industry and quarter (§3). On the 706 test items, iterative refinement versus joint generation raises GPT-4o execution success from 26.9% to 28.9%, while numerical F1 moves from 41.8 to 41.7 (Table 6). The 50-example judge check gives a lower human correlation on entailment (.630) than overall (.853). Number matching allows several scale factors, so a match alone leaves units uncertain (§4).

For Tital, attach explicit units, source coordinates, prior claim dependencies and a bounded arithmetic expression to each derived clause. Perturb a header multiplier or swap denominators. Reject a numerically executable derivation whose cited operands fail these checks, then re-evaluate only dependent claims.

## 859 · [Arun et al. v1](https://arxiv.org/html/2312.14870v1)

The pipeline parses tables, serializes headers and rows, retrieves one chunk and extracts operations from a generated answer (§3). Table 4 reports T5 result accuracy rising from 11.8% to 62.3% with a calculator. This analysis conditions on matching step counts, with 10% deviation allowed in the surrounding discussion. Table 5 instead reports exact matches on 256 validation samples, including 88.6% operator and 20% result accuracy for tuned Llama 2 Chat. The [PDF’s Figure 11](https://arxiv.org/pdf/2312.14870v1#page=9) illustrates unit conversion and unparseable output errors.

For Tital, instrument header parsing, operand binding, expression validation and exact execution independently. Include wrong-length expressions and parsing failures in the denominator. Test equivalent quantities at varying scales and a plausible wrong unit that must fail.

## 889 · [Phogat et al. v1](https://arxiv.org/html/2408.12337v1)

A teacher uses annotated calculation hints to generate programs. The authors filter by executed answers and train low-rank adapters (§3, Appendix A). Table 4 gives Mistral 7B 36.34% on conversational questions after 5,698 FinQA examples, versus 72.20% after 1,000 FinQA and 500 conversational examples. This is adaptation to an observed format. The latter condition already includes target-style data. §5 excludes failed teacher programs from diagnostics and supplies a formula when probing extraction. The authors also note judge errors on verbose outputs.

For Tital, retain rejected demonstrations and reasons outside the positive examples. Compare matched-size homogeneous and mixed templates with whole formula families and document formats held out. Measure unaided operand extraction, formula selection and output calibration alongside execution.

## 894 · [Mavi et al. v1](https://arxiv.org/pdf/2310.14435v1)

A parser retrieves named subsections and their ancestors on SARA. FinQA instead uses BERT retrieval with table structure retained for answering (§4). On 40 validation cases, targeted lookup gives 77.5% and whole-section inclusion 52.5% (Table 3). The questions supply the relevant references. Appendix D, Table 5 also records eight correct answers with faulty reasoning. The separate 200-question FinQA sample shows 68.0% program accuracy versus 52.5% answer accuracy for GPT-3 with BERT (Table 2), even with leniency for units.

For Tital, test narrow lookup with and without necessary sibling exceptions. Require a traceable reason to expand context. Swap a qualifying note while holding the answer string fixed and check that invalid reasoning still fails.

## 877 · [Li et al. v2](https://arxiv.org/pdf/2305.05862v2)

Eight datasets cover classification, extraction and answering. GPT-4 reaches 78.03% on FinQA with reasoning examples versus 68.79% zero-shot (Table 8). On entity recognition, 20-shot GPT-4 scores 56.71 F1, against 82.70 for an in-domain conditional random field and 17.20 for the same family trained elsewhere (Table 6). Relation extraction is tested with entities already supplied (§4.4). Some comparisons reuse published scores and ConvFinQA uses development labels. Appendix C reports variation across ten repetitions per shot count.

For Tital, evaluate mention detection, relation orientation and final inference independently. Test provided versus extracted entities after a domain shift. Change example order and report variance plus compounded error before routing by task.

## 861 · [Chen et al. v3](https://arxiv.org/pdf/2109.00122v3)

FinQA’s 8,281 questions include evidence and programs using ten operators, with references to previous results. FinQANet ranks rows and sentences then constrains decoding by grammar (§§3–5). Table 2 gives RoBERTa-large execution accuracy 61.24% and symbolic program accuracy 58.86%. Supplying gold evidence yields 70.00% and 68.76%. The introduction’s 65.05% conflicts with Table 2. Accuracy drops to 22.78% execution beyond two steps (Table 3). The dataset filters complex tables, and Fig. 5 shows isolated rows losing their time context.

For Tital, bind each input to a row, column, period and source version. Re-evaluate equivalent formulas with distinct perturbed values to expose coincidentally correct shortcuts. Report complete evidence recovery and formula validity by depth.

## 870 · [Zhu et al. v2](https://arxiv.org/pdf/2105.07624v2)

TAT-QA groups 16,552 questions by 2,757 table-and-prose contexts. TAGOP labels spans and cells, predicts an operator and resolves operand order and scale (§3). Table 3 reports 58.0 test F1. Of 100 sampled errors, 55 involve wrong and 29 missing evidence (Table 6). Training keeps the first matching occurrence, potentially confounding repeated values. Appendix A reports zero multiplication classification accuracy for its rare test category and no billion-scale test cases. Totals conceal both coverage gaps.

For Tital, pair repeated values under different headings and reverse source order without changing the question. Check signed results, order, scale and evidence identity. Report sample counts for each operation and mark absent cases as untested.

## 853 · [Srivastava et al. v3](https://arxiv.org/pdf/2402.11194v3)

EEDP requests domain knowledge, evidence, atomic operations and a result together. The study stratifies four benchmarks by operation count and table properties (§§2–5, Appendix A.4). GPT-4 scores 76.05 versus 75.26 for program prompting on FinQA, but 88.67 versus 89.99 on the TATQA subset (Table 2). Missing and wrong evidence account for 20.5% and 31.5% of MultiHiertt errors respectively (Table 3). Filtering out tables over 40 rows, variable example counts and correlated complexity limit causal conclusions.

For Tital, vary nesting depth, blank cells, operation count and magnitude independently while preserving the underlying calculation. Diagnose missing evidence, wrong evidence, formula choice, operand binding and precision separately. Use deterministic arithmetic after binding.

## 855 · [Miola et al. v1](https://arxiv.org/pdf/2609.03654v1)

FinRAG-QA covers 999 single-value prompts over 209 reports. The system enriches chunks before embedding and optionally reranks the top hundred (§4). Reranking changes NDCG@10 from .459 to .494 with contextual OpenAI embeddings but from .710 to .498 with contextual VoyageAI (Table 4). Relevance uses numeric occurrences, allowing unrelated matches. Generation conditions on retrieval, and the best system’s .852 at one chunk covers 519 cases versus .822 at ten over 950 (Table 5). That comparison does not establish the best overall cutoff.

For Tital, require a matching source, entity, measurement and date in relevance labels. Compare ranking variants over one fixed denominator including misses, report conditional scores alongside it and audit whether each reranker loses an essential passage.

## 886 · [Phogat et al. v1](https://arxiv.org/pdf/2311.14722v1)

The study contrasts direct Python program generation with a second pass that translates a proposed solution into a small expression language (§3, Figs. 1–2). FinQA GPT-4 scores 77.51% and 77.33% respectively. Beyond two operations these fall to 54.76% and 58.33% (Tables 2 and 4). Appendix B notes translation errors even after a correct proposal. The text baselines receive relaxed numerical tolerances, two datasets use development splits, and prompts target a single model family.

For Tital, compare direct structured expressions with conversion from an existing derivation under identical tolerances. Inject wrong argument references into otherwise correct proposals. A bounded interpreter should reject malformed or cyclic inputs and log translation failures separately from incorrect evidence.

## 880 · [Ajayi et al. v4](https://arxiv.org/pdf/2601.15297v4)

AfriEconQA ties generated questions to verbatim passages across 204 reports. On 826 test questions, Table 5 gives hybrid retrieval .959 top-five document hits versus .498 exact evidence hits. The latter conflicts with .502 later in §5.3. Even with the designated passage, best list F1 is .393 (Table 6). Appendix D documents near misses between projections, targets and observed outcomes. Appendix E’s audit verifies gold labels on 200 examples across splits, with two ties. The oracle has less context than ordinary retrieval.

For Tital, distinguish document hit, supported claim and complete set recovery. Vary period, geography, scenario and observed versus projected status independently. A near-identical number must fail before tolerance checks when its scope differs. Match context budgets when testing whether retrieval caused the failure.

## 863 · [Dadopoulos et al. v1](https://arxiv.org/pdf/2510.24402v1)

Document summaries and clusters guide filtering, rewriting and per-chunk metadata. A local reranker equally weights entity frequency, cluster frequency, query alignment and normalized retrieval score (§3.4). With contextual chunks and commercial reranking, filtering plus rewriting raises answer F1 from 44.1 to 44.4 but lowers claim recall from 48.2 to 42.3. Replacing three of seven ranked standard chunks with related ones drops F1 from 37.3 to 33.2 (Table 1). The 150 public examples and model judge limit generalization. Local reranking still leaves upstream model costs.

For Tital, isolate generated metadata from citable passages, keep the original query available and log which evidence each filter removes. Plant a rare counterexample outside the dominant cluster. Test its survival under a fixed retrieval budget before enabling expansion.

## 898 · [Sun et al. v3](https://arxiv.org/pdf/2212.07249v3)

APOLLO samples numeric distractors, augments equivalent expressions and rewards executable programs matching the answer (§3). At three negatives, FinQA recall@3 rises from 90.37 to 92.02 versus random sampling (Table 3). The combined generator changes execution accuracy from 66.95 to 67.99 (Table 4). Appendix B separately identifies ground-truth leakage during test construction. Its affected FinQANet figure of 65.05 also occurs in #861’s introduction. This is a possible explanation for the mismatch there. Output equality can still reward invalid reasoning.

For Tital, generate hard negatives sharing a number but changing scope. Include nonnumeric qualifiers. Permute hidden labels and verify that constructed inputs, candidate IDs and rankings are unchanged. Probe any proposed equivalent formula on perturbed inputs before retaining it.

## 888 · [Wei et al. v1](https://arxiv.org/pdf/2305.03458v1)

MVG combines graph views for table geometry, relations between text and table nodes, and numeric order. It tags spans or generates an arithmetic tree (§2). Test F1 on TAT-QA rises from RegHNT’s 78.0 to 79.1 (Table 1). On development data removing the relation view lowers F1 from 81.5 to 77.6. Supplying gold scale yields 84.4 versus 81.6 with gold operator (Tables 3 and 5). Extraction errors propagate and the comparison covers one benchmark with restricted layouts.

For Tital, retain explicit row and column ancestry plus links from footnotes to cells. Permit numeric comparison only after unit compatibility checks. Reorder rows, convert units and remove one required footnote separately. The first two changes should preserve the result and the third should force uncertainty.

# From multi-source records to new questions

These readings cover the extracted main bodies, with figure text and tables where available. Results belong to the papers. Tital applications are proposed or tested separately on synthetic examples.

## 780 · [Sierra et al. v1](https://arxiv.org/html/2410.19816v1)

Sections 3–4 split opportunistic records by observer, geography, collection campaign and habitat. Across shared species only, Table 1 reports a drop of .113 in observation accuracy from modified to wild habitats but a .322 gain on the rarity-weighted measure. Transfer in the reverse direction decreases both measures. The text calls drops greater than the distribution distance weak, reversing its preceding definition. Neither a raw distance threshold nor an average improvement validates performance on omitted species.

Run paired tests in both directions, including unseen categories, with natural prevalence and rare conflict weighting reported separately. Extract definitions from the methods before classifying changes in the results.

## 777 · [Vijayakumar and Varadaraju v1](https://arxiv.org/pdf/2607.08490v1)

Sections III–VI blend prior co-occurrence weights with a logistic transform of current strength, change and endpoint drift, then keep five neighbors per node. The PDF restores the second term of equation 3 absent in the indexed rendering. Table I gives mean AUROC .699 versus .633 and mean AUPRC .738 versus .744 across only three pseudo-temporal transitions. Neither area establishes recall gains at fixed precision. Updating edges cheaply does not include the cost of constructing the embeddings.

Preserve every original edge and treat a drifting score as a versioned retrieval hint only. Replay true publication and receipt times separately, assess new links absent from the prior graph and compare against a frozen graph at a fixed review budget.

## 763 · [Xiong et al. v1](https://arxiv.org/pdf/2411.02382v1)

Algorithm 1 uses graph paths for query enrichment, retrieves text and audits individual generated steps. On 300 balanced masked examples Table 1 gives GPT-4o greedy accuracy 86.00% versus 75.67% with text retrieval. For Llama-3.1-70B accuracy increases while graph verification falls from 35.02% to 30.78%. A masked graph link can remain visible in documents or prior training. Even a correctly recovered label in Table 2 is not logically entailed by an indirect association.

Track recovery of held-out relations, validity of each cited premise and validity of the inference separately. Suppress direct references from both search channels in reconstruction tests. A path can motivate a question without identifying an effect.

## 765 · [Xiong et al. v2](https://arxiv.org/pdf/2505.14599v2)

Sections 2–5 separate link existence from relation type and select among five candidates using decomposed claim support. In Figure 4 the combined setting reaches 63.44% versus 60.52% for voting. Without supplied retrieval the ordering reverses. In Table 2 the first row's average F1 of 66.90 is below all three component values (79.19–80.16). It cannot be their positive weighted mean. The current title differs from the catalogue.

Table 4 uses 54 pairs preselected for a large score gap. Under one binary choice per pair, the 59.26% human preference represents 32 wins. An exact two-sided fair-choice test gives p ≈ .2203, different from the reported test. Recover the judge-level aggregation and null before reuse. Preferences on extreme contrasts cannot certify new facts. Test unresolved and contradictory evidence without filtering the middle.

## 785 · [Gu and Krenn v4](https://arxiv.org/pdf/2405.17044v4)

SciMuse extracts concepts from 2.44 million preprints and builds co-occurrence edges over 58 million articles. Under a fixed collaborative proposal prompt in Contribution 3, high-citation, random and titles-only conditions average 2.350, 2.446 and 2.414 out of five. There are 4,451 of 5,280 ratings, with one evaluator per suggestion. Figure 7's supervised model wins top-five precision, while GPT-4o wins ROC area. Random example splits can share evaluators. The human comparison covers just six evaluators. The v4 title updates the catalogue.

Graph structure can constrain candidate generation without improving measured downstream interest. Keep interest, diversity, cost, testability and observed predictive performance distinct. Reject frequency as a hard eligibility rule for new hypotheses. Compare held-out research teams and unseen topics before reusing a preference model.

## 788 · [Parmar et al. v2](https://arxiv.org/pdf/2011.05188v2)

Tables 1–3 test both extraction and incremental prediction conditional on an existing database. The top-30 hit rate rises from 31.139 to 37.367 percent, a 6.228 point change, while the top-one change is just .178 points. Randomly withholding edges cannot establish future discovery. The largest extraction F1 and the largest top-30 gain come from different configurations.

At the printed precisions and recalls in Table 1, pooled F1 for the two comparison rows would be about 53.64 and 45.77 rather than 45.76 and 53.64. Check averaging and row alignment before inferring a swap. Tital should audit the printed aggregation convention, evaluate top-one separately and compare incremental value with structured evidence already present.

## 756 · [Desprez et al. v2](https://arxiv.org/pdf/2305.10472v2)

Tips 2–7 distinguish training-only preprocessing, sequence duplication, class prevalence and shortcut reversal. In Box 4, three-fold predictions flag three injected errors among 300 surveys. The setup assigns survey 101 to B and relabels it C, but the closing description calls its original class C. This worked example cannot establish automatic correction accuracy on naturally disputed labels.

Group by measurement or document family before partitioning. Vary nuisance cues independently of the target in development. Use out-of-fold disagreement for prioritized review with the original assertion preserved, including a check on a random sample of unflagged cases.

## 786 · [Babaei Giglou et al. v1](https://arxiv.org/pdf/2509.26417v1)

Sections 3–4 merge triples by text label, score cross-ontology similarity and impose one-to-one matches plus a threshold. The selected models beat the listed F1 comparators on two of seven tasks. In Tables 2–3 the small biodiversity task has 15 references, 9 proposals and 9 hits, consistent with 60% recall. The prose calls 9 the reference count. Those counts give exactly 75% F1 rather than 74.9. The materials task finds only 32 of 302 references. The indexed PDF matches the sole submission.

Before merging memory aliases, retain both original identifiers, check homonyms and count missed equivalents as well as erroneous merges. Select thresholds on disjoint development tasks and report performance on name-disjoint sources.

## 776 · [Sousa et al. v2](https://arxiv.org/pdf/1905.11391v2)

Sections 2–3 separate mention detection, identity linking and assertion extraction. Ontology ancestry adds a channel absent from the sentence itself. Broad co-occurrence finds candidate pairs while restrictive patterns miss unfamiliar syntax. Table 2 explicitly cautions against ranking the five F scores together since entity types and relation arities differ. A pair missing from a knowledge base can still be true.

Store original character spans separately from entity IDs and inferred classes. Compare exact linking with an adjudicated alias dictionary. Measure failures at each step and preserve unknown polarity until the assertion and its scope have been checked.

## 773 · [Sybrandt and Safro v1](https://arxiv.org/pdf/2002.05637v1)

Sections 3–5 compare a metadata-conditioned generator trained on about 14 million records with general GPT-2 given a title. Zeroing title n-grams in CIDEr reduces literal copying credit. Metadata and stopping conditions still differ. Roughly one in ten generated abstracts contains a p-value, with median .02, despite the absence of corresponding measurements. The ethics discussion in §7 makes factuality a separate open problem.

Generate questions from memory without promoting the generated narrative to an observation. Compare systems with the same metadata, mask title overlap and require separately sourced counts and test definitions for every statistical claim.

## 764 · [Akujuobi et al. v1](https://arxiv.org/pdf/2010.01916v1)

Sections 3–4 model future co-mentions as positive or unlabeled under cumulative graph snapshots. The learned prior depends on a two-component assumption and observed positives may be biased by selective reporting. In Table 2 the unbiased and closed-world variants tie on ranking average precision in all three columns. The middle column favors the nonnegative variant on ranking (.83 versus .81) despite the general superiority claim. The caption and column names disagree.

Keep missing evidence unresolved. Track publication, receipt, withdrawal and review times explicitly. Do not adopt the cumulative graph assumption for active claims. Test biased reporting, withhold future descriptors and distinguish predictions of later publication from experimentally adjudicated outcomes.

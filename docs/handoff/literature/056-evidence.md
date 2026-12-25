# Evaluating generalization and identifying what was observed

The following notes address the extracted main texts and available result tables. They distinguish authors' claims from design implications. No use as independent evaluation data or evidence of scientific approval.

## 589 · [Jagtap v1](https://arxiv.org/pdf/2609.33078v1)

The perspective contrasts Eq. 1's sampled residual with global conservation, symmetry and phase-space constraints. Table 2 distinguishes hard architecture constraints from penalties or numerical corrections. No new comparative trial isolates differentiation from optimization or approximation error. Table 1's exclusion of nonlocal operators needs qualification. A local derivative alone cannot supply a history integral, but a differentiable discretization can itself be differentiated. Checked the indexed text against the stamped v1 PDF, including the references missing from the text rendering.

Test protocol fit, extrapolation, admissible ranges and conserved quantities independently. A small pointwise discrepancy should never override an incompatible accumulated balance or a condition outside the tested domain.

## 758 · [Sybrandt et al. v3](https://arxiv.org/pdf/1702.06176v3)

MOLIERE combines document and vocabulary neighborhoods. Section 2.6 reports removing semantic types because generic parent classes shortcut meaningful paths. Section 4.4 narrows 1,350,484 paths to 9,905 for one example and §4.3 manually interprets selected pairs. Section 5 filters a later network instead of rebuilding earlier representations. Future terms can therefore influence embeddings even after document deletion. The landmark examples have no complete negative denominator.

Check dates of learned representations and vocabularies alongside the cited documents. Test whether two unrelated subjects acquire apparent support solely through broad type labels. Require traceable statements from distinct sources on both sides and record every candidate considered.

## 792 · [Sybrandt et al. v1](https://arxiv.org/pdf/2002.05635v1)

AGATHA separates fast ranking over sentence neighborhoods from explanation of a shortlist. On the common temporal benchmark Table 2 gives ROC area .901 versus .718 for abstract-based MOLIERE. Section 5's additional test selects fast-growing positives and popular types using future data. In Table 1 three types have zero hits at ten. The final row shows precision .17 at 100, inconsistent with §6's twelve hits. Published pairs are an incomplete and popularity-biased proxy for discovery.

Freeze eligibility and popularity at the prediction date. Audit which unknowns were excluded and count false negatives in a sample outside the shortlist. Keep retrieval costs distinct from time spent substantiating shortlisted questions.

## 799 · [Tyagin et al. v1](https://arxiv.org/pdf/2511.05498v1)

HGCR ranks contextual paths and replaces abstracts implicated in low-ranked generated statements. In §3.3 the critic also supplies §4.1.2's error measure. On 106 selected queries, Table 2 shows improvement by this measure for all three model families, but all nine paired changes on Jaccard and the two embedding similarities are negative. Even those similarities compare with future abstracts, not experimental truth. Five expert cases do not resolve the difference. Section 5.5 chose context size using positive paths only.

Keep original and revised explanations with their precise evidence versions. Score newly supported, lost, contradicted and unexamined assertions independently of the correction trigger. An apparent gain from simply deleting difficult claims should remain visible.

## 757 · [Tyagin and Safro v1](https://arxiv.org/pdf/2312.03303v1)

Dyport separates training, test and later importance dates. In Table 4 one fixed predictor's ROC area moves from .886 on text-derived associations to .715 on cross-referenced ones and .579 on unmatched database entries. Unmatched examples lack reliable dates. Table 5's move to a later training snapshot yields only .691 to .695 on the same test year. Figure 6 excludes uncertain answers. Of 5,742 retained decisions, 5,663 were positive on a balanced sample, so .987 recall coexists with near-chance accuracy.

Record denominator, abstentions, date provenance and source kind. Compare an update on identical frozen targets. Keep future importance out of both retrieval and proposal ranking, and count ambiguous identifier expansions as dependent.

## 775 · [Hope et al. v2](https://arxiv.org/pdf/2205.02007v2)

Table 1 splits scientific work into seven activities with different information needs. Section 4.1 contrasts Bridger's similar problems with different methods, hierarchical problem reformulation, uncertainty search and explanations through familiar concepts. The reported greater than 60% useful-and-novel result pertains to retrieved inspirations in a prior ideation study. It does not measure hypothesis truth or autonomous discovery. Section 5 identifies the missing step between publication traces and a person's actual knowledge.

Keep method analogies in an inspiration channel separate from direct and conflicting evidence. Require an explicit mapping from assumptions to the new context and a counterexample before committing a transferred method. Evaluate each retrieval channel by the decision it improves.

## 70 · [Zhang et al. v1](https://arxiv.org/html/2503.22444v1)

The AGS roadmap links scanning, proposals, experiments, communication and feedback. The autonomy section calls the taxonomy five levels but lists 0 through 5. The Table 4 caption explicitly qualifies its ratios as tendencies and Figure 6 marks missing historical data. The paper proposes a scaling hypothesis without demonstrating a fitted discovery law. The extracted HTML retains several table captions without their panels.

Report autonomy by activity, recording who initiated, who ran and who reviewed it. Measure validated findings per cost under equal budgets with duplicate outcomes collapsed. Self-critique and manuscript throughput do not supply independent confirmation.

## 90 · [Jin et al. v1](https://arxiv.org/pdf/2508.19383v1)

Aleks splits domain suggestions from a history-aware analyst and a current-task implementer with its own debugging state. The user supplies the question, corpus and tabular input. Table 1 compares five full runs with single ablations per question. The leaderboard augments a history which already fits, so its apparent redundancy need not transfer to long research. Figure 8 reports leakage at iteration 14 without history. Worse, human inspection invalidated the apparent leaderboard winner in Table 3 (0.9075 vs runner-up 0.7584) for training/test confusion. Table 2's classification matrices even total 2,938 vs 4,524 observations, and switching between weighted F1 and regression changes the target. Table 4 reuses the study data across years. Preserve invalid winners, split membership, objective and correction separately. Recompute metrics independently before learning from a record. No causal estimate of the value of memory from these ablations.

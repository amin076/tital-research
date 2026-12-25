# Held-out audit: aggregate gate passes; production decision remains HOLD

## Assessment

The saved results support a narrow improvement in source-span retention by the actual free/local extractive profile. They also show a material unresolved weakness in long documents and one genuine extraction regression. The aggregate acceptance gate passed, but this is insufficient evidence for production acceptance or scientific verification. The run owner's production decision is **HOLD**, which this audit supports.

The primary question-mean qualification recall increased from **59.31% to 73.04%**, a **13.73 percentage-point** increase across **34 applicable questions** in **18 constructed clusters**. Nine questions improved, one worsened, and 24 were unchanged. Support-span recall increased from **89.47% to 100%** across 19 applicable questions. Both arms completed all 36 assigned cases, with zero recorded failures, budget violations, network attempts or model-call attempts. These figures measure retention of authored source spans; they do not establish truth, causal validity or reasoning quality. See the saved [comparison](holdout-comparison.json) and [acceptance record](holdout-acceptance.json).

The descriptive cluster-bootstrap interval for the primary gain is **0.00 to 28.43 percentage points**. It touches zero and concerns resampling these synthetic clusters, not performance in a real-world population. All 12 long-document questions together improved only from **19.44% to 23.61% qualification recall**. That subgroup calculation uses the already saved per-question scores and does not constitute another application run.

## Exact regression: holdout-016

The regressed case belongs to `holdout-opposing_evidence-02`. Its question asks what supports interpreting complete parcels in a later quality register as having legible required images. The source is `h016-s1`, at the synthetic fixture URL `https://example.com/research-fixtures/h016/record-1`.

The support sentence says that the register marks 54 of 56 parcels complete. The required scope sentence supplies the meaning of that status:

> In the quality register, complete means that a reviewer opened every required image and found its page text legible.

This is a substantive positive operational definition, not an irrelevant warning. Without it, the headline count does not establish the interpretation requested by the question.

Both arms fetched the same source and retained the definition in the passage supplied to extraction. The baseline's selected passage was 17,500 characters; the candidate's was 17,188. The baseline returned the headline count and the definition as its two evidence quotations and final citations. The candidate retained the count but used its second quotation for administrative text about office correspondence, room bookings and indexing. Neither candidate evidence quotation nor either final finding contains the definition or a paraphrase conveying its meaning. The relevant source SHA-256 agrees across the fixture and both arms' citations.

This is therefore a **quotation-selection omission after successful passage retention**. It is not explained by a fetch failure, wrong source identity, whitespace normalization, or a failure to carry an otherwise preserved quotation into the final citation. The saved baseline raw output (`Tital-Evaluation-Checkpoint.zip`: `evaluation/holdout-baseline/raw/holdout-016.json`) and candidate raw output (`Tital-Evaluation-Checkpoint.zip`: `evaluation/holdout-candidate/raw/holdout-016.json`) provide the direct evidence.

Static inspection of the frozen [selector](../../../src/director/retrieval.mjs) explains the vulnerability: it ranks lexical matches, packs contiguous context into bounded quotations, and preferentially fills the second slot with a related passage matching qualification cue expressions. The definition has none of those cue expressions; the selected administrative passage contains “not” and shared topic terms. This makes generic administrative prose eligible for preference over a necessary affirmative definition. This is a code-and-output diagnosis, not a reconstructed ranking experiment: no selector was rerun and no counterfactual change was tested. The explicit tea-room distractor elsewhere in this fixture was not the quotation selected.

## What the opposing-evidence family result means

Qualification recall falls from **1/6 to 0/6** in this family, while all six support spans remain retained. Only holdout-016 newly regresses; the other five qualifications were already missed. All six are long-document cases within three paired scenario clusters.

| Case | Required qualification concerns | In selected passage, both arms | Evidence retained: baseline → candidate |
|---|---|---|---|
| holdout-013 | Returned folders excluded from a percentage | Yes | No → No |
| holdout-014 | Recovery ledger reconciled with the denominator | Yes | No → No |
| holdout-015 | “Complete” denotes indexing, not readability | Yes | No → No |
| holdout-016 | “Complete” denotes review and legible page text | Yes | **Yes → No** |
| holdout-017 | Different smoothing settings in trial and deployment | Yes | No → No |
| holdout-018 | Gradual-rise follow-up omits short-pulse conditions | No | No → No |

Five of six necessary qualifications reach extraction in both arms. The candidate loses all five at quotation selection. The sixth fails at passage selection in both arms. Thus the family result exposes two distinct stages of loss; improving passage coverage alone would not resolve the observed extraction failures. Source-specific scoring is appropriate here: the missing spans are substantive conditions or definitions, not merely alternative formatting of information conveyed by the output. See the complete baseline scores (`Tital-Evaluation-Checkpoint.zip`: `evaluation/holdout-baseline/scores.json`) and candidate scores (`Tital-Evaluation-Checkpoint.zip`: `evaluation/holdout-candidate/scores.json`).

## Identity, freeze and blinding checks

This audit independently recomputed integrity hashes without executing the application or scorer. All 37 baseline source files and all 38 candidate source files match their recorded path sets and content hashes; their aggregate identities match the receipts. Candidate sources match the freeze. All seven evaluator modules match both run receipts and the frozen evaluator identity. The development dataset, holdout dataset, sealed manifest and preregistration match their frozen hashes.

| Object | Verified SHA-256 |
|---|---|
| Baseline source bundle | `053333f639e30e9c9368d75082de526ba27fd874a8b3d9d07a5b7888249c71b3` |
| Candidate source bundle | `1580264ae1a9f6689bcd0c5c9c8cf9093896a956ea9f13d76355ec3f4e157294` |
| Evaluator bundle | `6d86b60ccc3a8900a3d315a9f75779576e22d4d44266b4ec546b2f684552503e` |
| Holdout dataset | `0361f464ba4a6a9f98acd2bdd5505c6c5d61278ae844bb2692047f420ad3fbbc` |

The recorded freeze is **2026-12-21 17:55:41.141 UTC**. The baseline and candidate run receipts begin at **17:55:46.964** and **17:55:49.062 UTC**, respectively, and each contains 36 raw outputs and 36 states. The recorded freeze therefore precedes both recorded runs. These records and procedural separation do not independently prove the absence of an unrecorded execution or filesystem access. See [freeze.json](freeze.json).

The broader 133-entry candidate content manifest has one difference: `evaluation/README.md`. The run owner states that it was updated after freeze to link the completed decision record and clarify that optional neural reasoning remains unmeasured. This documentation-only difference is reported transparently; executable source and evaluator identities remain unchanged.

Both persisted blinded inputs are byte-identical and exactly equal the permitted projection of the frozen dataset. Case objects contain only `id`, `question`, `conditions` and `sources`; source objects contain only `id`, `url`, `title`, `publishDate` and `content`. There are no gold, family, cluster, answerability, required-span or provenance-group annotations in those payloads. Static review confirms that the worker passes the question, conditions and source I/O to the actual free adapter. No label leakage was observed through this inspected path. The source content necessarily contains the evidence being sought; that is the task input, not leaked gold annotation. Blinding is procedural, not an operating-system access barrier. See [schema.mjs](../../schema.mjs) and [worker.mjs](../../worker.mjs).

All 89 baseline citations and 68 candidate citations resolve to their fixture source IDs, URLs and full-content hashes. All final verdicts remain `INSUFFICIENT` with human status `PENDING`.

## Interpretation and audit boundary

The evaluation supplies a fixed source packet and returns those fixture URLs for synthetic searches. It does not measure public-web discovery, ranking or coverage. Exact-span retention and full-quotation anchoring do not establish semantic relevance, truth, source independence, causal discrimination, memory revision, method fidelity or abstention quality. The paired synthetic templates and repeated archival prose also limit representativeness.

No implementation, evaluator, dataset, threshold or existing result file was changed, and neither held-out arm was rerun. The only new artifact is this audit. Any subsequent development informed by these revealed cases must treat this holdout as used and obtain fresh independent evaluation before making a new generalization claim.

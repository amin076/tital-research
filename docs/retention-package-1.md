# Package 1 • Evidence, limitations and counter-observations

24 December 2026. Development work after the negative [fifth decision](../evaluation/scientific-results/round5/README.md). The new local policy is opt-in. There is **no independent acceptance result** for this code.

## What changed

Select `TITAL_LOCAL_EVIDENCE=balanced-v1` in the free, non-neural local adapter. The previous default, context-v1, coverage-v1, live models and frozen evaluation code are unchanged. The director records the policy and uses the existing verified snapshots and bounded peer context. Source order does not supply a vote.

1. [Local retrieval](../src/director/retrieval.mjs) first takes the existing coverage selection. It checks individual source sentences for competing serials in a named series, explicit place mismatches, prospective exercises and navigation. A comparison mentioning both intended and other identifiers can remain. A name alone cannot establish independent corroboration.
2. If an unsuitable sentence contaminated a quotation, the selector can recover a complete original sentence using query terms, shared detail, heading context or local reference to a nearby observation. It never joins disjoint text. A redundant pointer may yield its place to one linked limitation or competing result. A second numerical observation, an additional query term and competing alternatives block that specific substitution.
3. Measurements, spelled-out counts, source lineage and adverse statements can occur in a catalogue. A serial suffix is distinct from a measured quantity. The detector is lexical. Unknown aliases, unusual typography, multiword sites, tense and indirect explanations can defeat it. The tests do not establish meaning, truth or a general ability to resolve identity.
4. A rejected document can contribute zero citations. The actual cycle retained the source revision and returned NO_EVIDENCE when all sources were unsuitable. Extracted claims remain low-confidence, insufficient and pending. The profile may still miss information with two excerpts or when more than two distinct observations compete.

## Evidence from paired local cycles

The [main panel](retention-panel.json) uses 24 questions and four related layouts each. The [contrast panel](retention-contrast.json) has 16 other questions and two layouts each. These are 40 authored topics and 128 layouts, all synthetic and used in development. Each layout requires one observation and one qualification at the correct source. Each also includes a separately labeled irrelevant document. Variants reuse facts and have no independent sampling interpretation.

| Outcome | context-v1 | coverage-v1 | balanced-v1 |
|---|---:|---:|---:|
| Complete in final citations, main | 54/96 | 54/96 | 96/96 |
| Complete in final citations, contrast | 32/32 | 32/32 | 32/32 |
| Complete across both panels | 86/128 | 86/128 | 128/128 |
| Supporting observations retained | 126/128 | 126/128 | 128/128 |
| Qualifications retained | 88/128 | 88/128 | 128/128 |
| Opposition subset, qualification | 27/34 | 27/34 | 34/34 |
| Long subset, qualification | 28/48 | 28/48 | 48/48 |
| Persian subset, complete | 14/22 | 14/22 | 22/22 |
| Labeled irrelevant documents cited | 128/128 | 128/128 | 0/128 |
| Citations containing a required span in the correct source | 182/400 | 182/400 | 256/256 |

Rows overlap. A citation can contain multiple required spans. This precision measure rewards a full labeled span, even if the quote includes other material. We separately checked for the designated irrelevant prose in each case. No candidate citation contained that prose in the final runs. Search and fetch traces and the selected passages were identical across profiles. All 384 assigned cycles completed with structural checks, exact text and source hashes, no model or network calls. Same one-cycle budget, up to three sources, 18,000 selected characters per source and two excerpts of at most 480 characters per source. Neither an abstention nor a valid URL counts as recovery.

## Failure history

* [Controls](retention-panel-controls.json) were recorded before changing extraction. The [initial policy](retention-first.json) scored 92/96, losing the condition in d005, d006, d013 and d014. A question about a possible measurement and a planned experiment resembled observations. On the [contrast examples](retention-first-contrast.json), 30/32 complete and 28 irrelevant documents cited.
* [Second attempt](retention-second.json) achieved 96/96 on the main panel but retained only 30/32 on the contrast set. The omitted qualification in d119 and d120 referred back to a pair of estimates. It also lost five spans across four older examples. Rejecting any sentence mentioning a catalogue, workshop or directory was too broad.
* The third development pass recovered those spans, but d107 and d108 still contained an index entry because the numeric suffix of a hyphenated serial was mistaken for an amount. The final selector distinguishes the two for comparison, preserving the raw text. An early local receipt test ran before the generated JSON files were copied into docs and failed with a missing file. It passed with the recorded reports present.
* [Regression](retention-regression.json) checked the stored passage inputs from the five exposed sets predating round 5. 697/697 spans survived in 288/288 cases. This is an excerpt-only regression. No old research, new independent run or round-five scoring was performed.

## Reproduction

Use new working paths outside the repository. The [worker](../scripts/retention-runner.mjs) sees only questions and synthetic documents, simulates search and fetch, and disables network and model use. The [comparison](../scripts/retention-check.mjs) checks the application evidence and final citations in a separate process. Reports include input, annotation, source and scorer identities plus the failed case IDs. No external model or credentials are required.

```sh
node scripts/retention-check.mjs /tmp/tital-main-out
node scripts/retention-check.mjs /tmp/tital-mixed-out --contrast
node --test test/retention-panel.test.mjs
```

The [regression script](../scripts/retention-regression.mjs) separately accepts a recovered archive root with the matching v13 directories. It checks the archived dataset and receipt digests before reporting results. Do not commit private archives. CI exercises one layout for each of the 40 topics through the real cycle, plus a negative-only cycle and focused safety checks. This package does not change historical gates, approve a finding, authorize an evaluation, or deploy a release.

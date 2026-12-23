# Package 2 • Reading measurements in documents

24 December 2026. **Development result only.** [Round 5](../evaluation/scientific-results/round5/README.md) remains a negative decision. No frozen evaluation data was used for this work. No deployment, paid inference or default change.

## What the director now records

The free, non-neural adapter accepts `TITAL_LOCAL_EVIDENCE=document-v1`. The [director](../src/director/engine.mjs) passes the full text of each verified, distinct snapshot to the [reader](../src/director/document.mjs) before shortening the passage. A snapshot may already have been truncated by an upstream fetcher. The reader cannot recover missing content.

* `run.documentReadings` links the snapshot and source to a reading or a reason for abstaining or falling back. A bound reading stores the source hash, exact half-open UTF-16 offsets and an interpretation separate from the verbatim evidence. The application checks the binding again against the snapshot, evidence and finding. All required excerpts must accompany a single pending claim. A hash verifies byte identity only.
* In supported tables, resolve the sample, conditions, measurement header, unit, cell and a linked bracketed footnote. Record the data row and column, counting from 1. Handle simple pipe tables with separators, single-line quoted CSV and TSV. Decline ambiguous headers, incompatible units, tied rows, missing notes and unsupported comparisons. Do not quote a competing condition for the same sample.
* In prose, use an explicit serial or scoped Markdown heading. Recognize selected English and Persian labels, observed statements, immediate qualifications and explicit reversals. Keep forecasts out of results. For explicit direction questions, retain the original text and distinguish a reported increase, a decrease and no detected change. No detected change supplies no numeric value.
* The [quantity reader](../src/director/quantity.mjs) uses exact decimal arithmetic for 12 measurement categories. It retains the original value, symbol, comparison sign and optional ± magnitude. For example, 250 ms and 0.25 s give the same nominal value. For −10 ± 2 °C the offset applies only to the center, yielding 263.15 ± 2 K. An uncertain or incomplete expression outside the grammar can trigger abstention.
* `run.documentComparisons` references pairs of distinct bound snapshots. It records nominal agreement, disagreement, opposite reported directions, interval overlap or lack of comparability. Unequal recorded conditions or notes block comparison. Equal metadata cannot establish matched protocols. A reported ± range has no assumed confidence level. Independence remains unverified. The comparison adds no approval, vote or causal conclusion.
* Questions about provenance, amendments, validity or conditions and unsupported topics use the [package 1](retention-package-1.md) evidence path. A failed structured value lookup cannot silently turn into a numerical answer. Each excerpt remains at most 480 characters, at most two per snapshot, with a maximum selected passage of 18,000. If three separated source locations cannot fit, the reader abstains.

## Paired development results

[Control](document-control.json) and [final receipts](document-results.json) use identical input, answer and script digests. Every case ran through the actual director with a synthetic search and fetch adapter. The isolated child receives only identifiers, questions and text. It has no answer file as input. Network and model attempts, charges and provider calls were zero. The baseline output digest was reproduced.

| Check | balanced-v1 | document-v1 |
|---|---:|---:|
| All required table spans cited together | 8/48 | 48/48 |
| All required prose spans cited together | 16/24 | 24/24 |
| Same check in long text, a subset of the above | 0/32 | 32/32 |
| No evidence returned for ambiguous or invalid cases | 17/24 | 24/24 |
| Normalized fields correct, all spans together, no designated distractor | unavailable | 72/72 |

The 72 positive layouts reuse 20 questions (12 tables × 4 layouts and 8 prose examples × 3 layouts). The 24 traps are separate. Long documents exceed 18,000 characters, up to 29,490 here. A citation hit alone can include a distractor. The final composite also checks subject, metric, relation, normalized decimal, unit and uncertainty and excludes the specified distractors. All 72 findings retained low confidence, insufficient evidence and pending human review. The development panel is narrow and authored alongside the code. Layouts are correlated. These counts do not estimate performance on unfamiliar scientific documents.

### Preserved failures and corrections

1. The [first attempt](document-first.json) obtained 60/72. Twelve footnote cases included another condition of the same sample. The reader now checks the whole quotation interval for contamination.
2. A supplemental test initially assumed any distant footnote exceeded the budget. A nearby header and row fit one excerpt. The corrected test requires the remote note in the second excerpt and refusal when all three locations are too far apart. Separate failures exposed missing adjacent retractions and loss of a second limitation. Regression tests cover each.
3. A [targeted routing check](document-routing-probe.json) found eight previous layouts returning no evidence. A correction, applicability question or request for measurement conditions needs narrative evidence. After routing by intent, the [96 main](document-regression-main.json) and [32 contrast](document-regression-contrast.json) layouts reproduce the saved package 1 case digests with no citations from the designated irrelevant sources. These 128 layouts cover 40 earlier topics. They are separate from the 96 new cases.

## Reproduce offline

Use new output directories. Each contains synthetic local state, inputs and a report. The complete panel runner writes its receipt before asserting the final gate.

```sh
node scripts/document-check.mjs /tmp/tital-document-check
node scripts/document-regression.mjs /tmp/tital-document-main
node scripts/document-regression.mjs /tmp/tital-document-contrast --contrast
node --test test/document-reading.test.mjs
python3 -m unittest discover -s scripts -p 'test_document_quantity.py'
```

The [tests](../test/document-reading.test.mjs) also exercise qualitative language, altered evidence and three-source persistence. A [Python decimal check](../scripts/test_document_quantity.py) covers 234 arithmetic cases. They are supplemental software checks and do not increase the scientific sample count.

## Remaining limits

This is a bounded rule-based reader. It does not decode scanned pages, merged cells, multi-level headers or figures. A document with a recognized table can suppress prose lookup. Context carried across distant sections, implicit references, unusual qualifiers, free-form units, validity questions and mismatched protocols still need review. Metadata equality is insufficient for combining studies. Keep this path optional pending a separate evaluation on unseen documents. No independent test, human approval or model training was performed.

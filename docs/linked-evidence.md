# Linked prose evidence under a fixed budget

24 December 2026 · Development priority 2 · Synthetic data only

An observation may survive review as a quotation even when its interpretation is unresolved. The opt-in local policy `TITAL_LOCAL_EVIDENCE=document-v2` keeps the observation and a source-grounded qualification together where possible. The default, prior policies, paid paths and structured table reader are unchanged. Release remains on hold.

## Development comparison

The baseline is [214a1f3](https://github.com/amin076/tital-research/commit/214a1f319c7a31a3fcc5a71ea736b582d45472d8). The implementation is [f64099e](https://github.com/amin076/tital-research/commit/f64099e757b8127ae9dc1092f7a254ae985ea951). Source digests, case IDs and failures are in the [receipt](linked-evidence.json). The [compressed traces](linked-evidence.json.xz) contain 324 full cycle outputs and the earlier extraction probe. The three keys are `prior` for document-v1, `next` for the intermediate build and `final` for the revised document-v2.

| Question or control outcome | Prior | Intermediate | Revised |
|---|---:|---:|---:|
| Both required spans cited | 55/102 | 97/102 | 102/102 |
| Primary observation cited | 84/102 | 98/102 | 102/102 |
| Second span cited | 57/102 | 97/102 | 102/102 |
| Correctly empty controls | 1/6 | 6/6 | 6/6 |
| Positive cases with no evidence | 4 | 4 | 0 |
| Cases quoting a labelled irrelevant source, including controls | 59/108 | 0/108 | 0/108 |
| Cases quoting a marked distractor substring | 97/108 | 0/108 | 0/108 |
| Quotes without any target span | 141/255 | 0/143 | 0/148 |

For a hit, the exact case-sensitive source substring and source identity must match a citation in a pending finding. A single contiguous quote may satisfy both spans. Matching any span does not excuse a marked distractor in that quote. The negative metrics use supplied annotations and cannot detect every irrelevant phrase. Empty positive cases remain in the denominator. All findings stayed low confidence, pending review and insufficient for a conclusion. No model calls, attempted model calls, cost or network attempts were recorded.

| Both spans by group | Prior | Intermediate | Revised |
|---|---:|---:|---:|
| Six families, 18 topic groups, four variants each | 43/72 | 72/72 | 72/72 |
| Separately written development questions including Persian | 12/18 | 17/18 | 18/18 |
| Targeted long-section and empty-result diagnostics | 0/12 | 8/12 | 12/12 |
| Any source longer than 18,000 characters | 19/50 | 46/50 | 50/50 |
| Six shared long volumes, three questions each | 16/18 | 18/18 | 18/18 |
| Evidence split across sources | 10/12 | 12/12 | 12/12 |

Only the first three rows partition the 102 positive cases. The six controls belong to the second panel. The last three rows overlap the panels. Questions share templates and some share documents. The same developer authored these materials and observed failures before repair. These counts measure retention on exposed examples. They cannot establish scientific generalization, prevalence or performance on unseen documents.

## What failed and what changed

The baseline lost 63 required spans. Eight belong to four empty positive responses, 16 were absent from selected passages and 39 were present but omitted from excerpts. The separate initial excerpt-only probe missed 14 complements. The first integrated build regressed on d106 by dropping a simultaneous change to the ceiling during a mirror installation. It also left d205, d206, d207 and d211 empty because second-pass indexing lost section context. These intermediate outcomes remain in the archive. Local test setup initially lacked historical receipt files. After recovering them from the same commit, 67 focused tests passed. Both implementation workflows passed with 635 Node and 33 Python tests. The release preflight still returns HOLD.

- Treat short declarative measurements and revisions ending in a number as prose when the new policy is active. Preserve ordinary heading handling in prior policies.
- Rank measured observations and competing or qualifying sentences with query terms, local headings, serials and named sites. Penalize repeats. Reject prospective and navigational language in this route. A nearby timed intervention can supply context but cannot anchor a measurement by itself.
- Reserve bounded contiguous windows for linked evidence before filling the remaining space with the earlier policy. Include a relevant heading in the selected passage when the contiguous span fits its share. Never manufacture a quote across the gap. Keep the original limits of one cycle, three sources, 18,000 UTF-16 units per selected passage and two verbatim quotes of at most 480 units per source.
- Keep structured BOUND and ABSTAIN decisions. An ambiguous table, withdrawal or unresolved unit cannot be turned into a numerical answer through prose fallback. Valid empty outcomes have no findings to map in the development runner. All other outcomes still require their normal fields.

The heuristics depend on wording and section structure. They can miss distant, implicit or mixed prospective and observed statements. A matched pair can still describe incomparable conditions. A heading can guide retrieval without fitting in the citation. No adjudication of truth, causal direction or independence was added here.

## Verification and reproduction

Check saved bytes and recompute the metrics offline. No study is executed.

```sh
python3 scripts/evidence_compare.py check
python3 scripts/test_evidence_compare.py
python3 scripts/test_round6_record.py
node --test test/evidence-linked.test.mjs
```

For a fresh development comparison, use a disposable directory and a detached checkout of the baseline with dependencies installed. Use the current development runner in both checkouts. Its only change handles absent findings for NO_EVIDENCE. The original runner produced the first two main-panel runs, which had no empty outcomes. The receipt records both hashes. The runner receives questions and sources alone. Source identifiers are opaque and the scorer alone reads expected text.

```sh
work=$(mktemp -d)
git worktree add --detach "$work/base" 214a1f319c7a31a3fcc5a71ea736b582d45472d8
cp scripts/retention-runner.mjs "$work/base/scripts/"
ln -s "$PWD/node_modules" "$work/base/node_modules"
python3 scripts/evidence_panel.py "$work/main"
python3 scripts/evidence_transfer.py "$work/transfer"
python3 scripts/evidence_boundaries.py "$work/stage"
for name in main transfer stage
do
  dir="$work/$name"
  node "$work/base/scripts/retention-runner.mjs" "$dir/blind.json" "$dir/prior" document-v1
  node scripts/retention-runner.mjs "$dir/blind.json" "$dir/final" document-v2
done
python3 scripts/evidence_compare.py compare "$work"
```

The original [round 6 decision](../evaluation/scientific-results/round6/README.md) remains closed and failed. The 25 historical missing spans have not been rescored. The next development priority concerns predictive disagreement and omitted hypotheses with explicitly costed measurements.

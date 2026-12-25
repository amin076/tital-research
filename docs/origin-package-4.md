# Package 4 • Evidence independence and shared acquisition

24 December 2026. Synthetic development only. No model call, scientific approval, merge or deployment.

[Control](origin-control.json) met 13 of 27 expectations. The [revised reader](origin-results.json) met all 27 with the same [case definitions](../scripts/origin-check.mjs). The first 14 failures remain visible. The controls are authored examples and cannot quantify independence detection on real publications.

## How the director handles evidence

* [Provenance](../src/director/provenance.mjs) keeps the exact byte hash and version. It additionally detects substantial repeated measurement passages after whitespace normalization. Each such passage needs at least 160 characters, 18 distinct word forms, two distinct numbers and 45% of the body. Case, units, numbers and signs are preserved. Only digests are added. Short boilerplate is insufficient.
* Explicit Persian or English origin metadata supplies untrusted hints. The reader compares DOI spellings, opaque typed accessions, primary URLs and derivation chains through known intermediary sources. Fenced examples and bibliography sections do not supply new origin labels. Named acquisitions can connect otherwise disjoint reviewed pairs. Corrections, inactive intermediaries and contrary judgments can block positive conclusions.
* Exact copies or hints can warn that two documents are dependent. They never certify a shared study or independent replication. Positive independence needs an active operator-reviewed pair in distinct components. Overlapping reviews do not imply an unreviewed third pair. The previous lower-bound semantics remain intact.
* [Review controls](../src/director/research-controls.mjs) expose an optional `inspectLineage` array of 2–20 distinct source/version references in `research_memory`. The response includes paths between selected current versions, at most 64 edges per path with a truncation flag, and a directly reviewed pairwise set. This greedy set is a lower bound. The report does not rewrite past decisions.
* A [director regression](../test/source-origins.test.mjs) initially recommended support from a single citation because an independent pair existed in the wider input. The final audit now checks the actual verifier citations. The strict path still requires reviewed independence. Existing non-strict modes retain their provisional diversity checks for unresolved provenance. Neither provisional status nor a synthetic reviewer grants a real-world approval.
* A new intermediary can quarantine a formerly approved claim and its descendants through existing memory controls. Prior snapshots stay readable and replayable. Old data without copy digests cannot support that check until observed again.

Run `node scripts/origin-check.mjs /tmp/tital-origin-results.json` with a fresh output file, then `node --test test/source-origins.test.mjs test/provenance.test.mjs test/intermediary-memory.test.mjs`. These tests do not establish full detection of paraphrases, partial data overlap, changing identifiers or unlabeled use of the same acquisition. The negative independent decision remains unchanged.

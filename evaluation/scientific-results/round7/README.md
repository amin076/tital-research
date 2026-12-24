# Package 14 · registered candidate · 25 December 2026

**No independent result at registration. Release on hold.** [Protocol](round7-pre-registration.json) · [engineering evidence](functional.json) · [offline readiness at registration](readiness.json) · [preceding negative decision](../round6/README.md).

[Candidate 45290e7](https://github.com/amin076/tital-research/commit/45290e735d2b2c2be935adcf603ee25109a4a945) uses document-v2 and the [documented construction settings](../../../docs/package14-candidate.md). It was registered before any new independent problem set. Engineering results belong to this revision. The ledger commit changes no runtime. The operations command checks the candidate in place, so its receipt says baselineChecked=false. A separate preflight including the original baseline passed.

1. Keep the earlier rounds closed. Require approval for a new separate author. Do not start the author or create a marker from this registration alone.
2. Check out the unmodified baseline from the protocol into a separate directory. In the registered branch checkout with locked dependencies run the first command below. Require baselineChecked=true, registered=true and attempted=false. Any change in the registered inputs requires investigation before authoring.
3. A fresh-context author may receive the public task and structural contracts alone. Keep scores, implementation, earlier questions and developer panels out of that context. Commit the separate author's counts and hashes and a freeze binding the three new datasets, author commitment, protocol, software receipts, baseline, candidate and evaluator before executing. Require a clean remote head and one operator. Keep answers away from the workers.
4. The evaluation command below is conditional on the preceding steps. Use an unused output path. Its exclusive attempt marker is permanent. Record it on the branch immediately. Retain exits, denominators, failures and complete synthetic evidence even after interruption. No retry, refit, case substitution or reuse of an exposed panel.
5. Verify the audit and status against the sealed evidence. Copy the exact status.json and audit.json into this ledger before the candidate check with a results directory. Record the complete independent outcome and a new dated operations receipt separately from the registration snapshot. A positive offline decision cannot authorize release or represent a live provider test.

```sh
node scripts/round7-preflight.mjs "$BASELINE"
# Only after approval and committed independent freeze
node scripts/round7-evaluate.mjs "$BASELINE" "$AUTHOR" "$NEW_OUTPUT"
node scripts/research-ops.mjs candidate "$NEW_OUTPUT"
```

The operational check is read-only and returns 2 on HOLD. [Package 15 boundaries](../../../docs/package14-candidate.md#release-evidence).

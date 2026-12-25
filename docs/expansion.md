# Generating hypotheses after a failed forecast

24 December 2026 · Synthetic development only · Release on hold

[Implementation](https://github.com/amin076/tital-research/commit/a1a819fae3fec1ec7a39e17b0fb1d178d044f2de) · [Case outcomes](expansion-results.json) · [Raw checkpoints](expansion-traces.jsonl.xz) · [Auditor](../scripts/expansion_audit.py)

## Decision rule

The original target-specific protocol stays immutable. A conforming empty fit or rejection of every frozen law opens a separate proposal. A bad receipt, unresolved disagreement or an existing survivor does not authorize expansion. Exhaustion can reflect measurement error or a bad assumption. Operators must review units and calibration before registering a successor.

1. In the [protocol service](../src/director/protocol.mjs), call research_next_observation on a TARGETED_RIVALS_V1 protocol. On exhaustion, induction.expansion contains the reason, prior cost, construction IDs and candidate diagnostics. A valid draft includes a proposal. The application does not spend the extra budget automatically.
2. The [generator](../src/director/expansion.mjs) uses the positive reference and prior development measurements, including the measurement that rejected the old predictions. Consequently that measurement can no longer test the new candidates. The generator forms two-term models and, from four readings onward, three-term models. It combines powers, log and reciprocal terms, soft saturation, bends, and periodic terms. Frequencies and bend locations are derived from measured input positions. It tries both additive and log response scales. All formulae are data, never evaluated source text.
3. Reorthogonalized least squares rejects unstable fits. Require positive finite predictions on the declared grid and compliance with every original tolerance. Rank by maximum approximate error when one construction row is left out, plus mean normalized residual and a small penalty for term count. This uses a fixed basis and a fixed input grid. It is a ranking heuristic. It is not a held-out test. Keep at most eight numerically distinct predictions. Fewer than two alternatives or fewer than two unused checks stops registration.
4. Register the exact proposal through research_register_protocol. The deterministic child ID binds the original protocol and receipt prefix. Parent forecasts, conditions, reference, source partitions, operator review pins, method and tolerances are preserved. Registration and replay regenerate the proposal from earlier records. An edited law, changed budget or substitute experiment cannot be silently accepted.
5. The child gets two separate checks with a ceiling equal to the sum of the two least expensive unused probe costs. It prefers settings that separate competing predictions for the requested targets. If none separates them, it chooses an affordable setting far from prior observations on the log input scale. Record each result through research_record_execution with the exact plan and forecast digests, runtime setting and input lineage. A failed check can eliminate laws but never refit them. Empty support stops immediately. There is no recursive retry loop.
6. The next observation view returns frozen alternatives and a range for each target. A range spans the surviving point predictions. It is not a confidence interval. Before two fresh checks no agreement is reported. After both, a spread within one tolerance is conditional agreement. The scientific status always stays UNVERIFIED.

## What the checks established

The [previous development panel](rival-reasoning.md) had 11 profiles with no survivors after four readings. Only their construction receipts were reused. The meter produced two fresh synthetic responses at previously unused settings per profile. The old target answer line was never read by this procedure. Each case generated eight alternatives. Two to seven survived each pair of checks. Ten cases still had competing predictions and one had conditional agreement. These cases are exposed diagnostics. There is no revised score for their original forecasts.

The new comparison used 60 profiles in ten synthetic families. Twenty-eight kept their initial laws. Of the other 32, two resonance profiles had too few new alternatives. The remaining 30 received a new registration. Eleven of those lost every new candidate, including four localized peaks, four oscillatory cases, two resonance cases and one transition. Twelve retained conflicting forecasts and seven had conditional agreement. No failed or empty case is removed.

| New panel | Original | Expanded with adaptive checks | Expanded with fixed checks |
|---|---:|---:|---:|
| Strict correct targets, full panel | 49/180 | 89/180 | 92/180 |
| Strict correct targets, exhausted subset | 0/96 | 40/96 | 43/96 |
| Mixed predictions, exhausted subset | 0 | 14 | 14 |
| All predictions miss, exhausted subset | 0 | 3 | 6 |
| No predictions, exhausted subset | 96 | 39 | 33 |
| Correct extrapolations, exhausted subset | 0/32 | 15/32 | 18/32 |
| Profiles with all three targets correct, full panel | 4/60 | 13/60 | 12/60 |
| Extra measurement units beyond the common 236 | 0 | 51 | 60 |

Success requires a nonempty set and every remaining prediction within absolute error 0.01. The fixed comparator uses the same frozen hypotheses and an equal two-unit ceiling per registered child. It checks the lowest and highest unused diagnostic settings, in that order. Both stop on an empty set. The adaptive arm used nine fewer measurements and had three fewer correct targets. Neither its superiority nor general scientific transfer follows. Target scores use extra readings and cannot replace earlier decisions. Costs are synthetic units, not money or account usage.

One illustrative bending profile produced a candidate close to y/y0 = 1 + 0.14u + 0.12u² + 0.055u³ where u = x/x0 − 1. Other candidates fitted the same construction readings. Matching an expression in this developer-generated family does not identify a physical mechanism.

## Reproduction

The [meter](../scripts/expansion_panel.py) and [worker](../scripts/expansion-worker.mjs) run in separate processes. Only requested responses cross the boundary. The meter evaluates fresh targets after the adaptive and fixed arms have closed. The compressed file has six JSON lines. Each panel contributes its proposed registrations, first checks, then final records. The first three lines cover the 11 historical prefixes. The remaining lines cover the new 60. The original trace was captured at a1a819f. The subsequent display adds alternatives and ranges, leaving selection, budget and scoring unchanged.

```sh
python3 scripts/expansion_audit.py
python3 scripts/test_expansion_audit.py
node --test test/expansion.test.mjs test/rival-design.test.mjs
python3 scripts/test_round6_record.py
```

To generate separate development traces in a new directory, run `python3 scripts/expansion_panel.py output/expansion-development`. No live API, arbitrary code execution, production deployment or new independent study is involved.

The [closed independent result](../evaluation/scientific-results/round6/README.md) remains failed. A next development study should predeclare how to allocate probes across narrow peaks and oscillatory responses with a fixed comparator and disjoint families. Preserve the current outcomes, including the fixed comparator's lead in correct targets.

# Package 5 • Generating and challenging response laws

24 December 2026. Synthetic development with exposed generators. The [negative independent result](../evaluation/scientific-results/round5/README.md) stands. No blind evaluation, model call, scientific approval, merge or deployment.

## What actually changed

The [induction engine](../src/director/induction.mjs) keeps the existing SPARSE_RESPONSE_V1 forecasts replayable. COMPOSED_RESPONSE_V2 adds dimensionless coordinate and response transforms, at most two fitted coefficients, and bounded variable projection for exponential, oscillatory and rational features. SEGMENTED_RESPONSE_V3 can also estimate the start of a plateau transition in either direction. It needs at least two distinct observations on the sloping segment. The three versions are explicit protocol choices.

Only the fitting receipts enter estimation. Expressions, coefficients and predictions at all settings freeze before any check. Later checks can eliminate models. Each target requires two checks, a nonempty surviving set and a spread no larger than the registered absolute tolerance. The reported midpoint is agreement within that set. A conflicting registered transfer assumption suppresses it. When transfer bounds are requested the summary also requires a sufficient conditional bound. Every result remains UNVERIFIED.

The [protocol](../src/director/protocol.mjs) accepts explicit fitIds. With panelIds instead, the V3 draft chooses three affordable inputs by a quadratic information determinant. It prefers bracketing the reference. No responses are used. Exact IDs are registered before execution. The [recoverable study](../src/director/study.mjs) supports the V3 option, including a synthetic switch instrument. It reserves a setting, restores after interruption, records a receipt, and closes an empty rival set without spending unused budget. The existing study default remains unchanged. A [summary](../src/director/study-report.mjs) can show disagreement and ask for new evidence.

## Results and costs

Each arm uses the same 72 synthetic profiles across 18 families, the same four held responses per profile and the same fixed reference. Two targets per profile are outside the measured range, including after diagnostics. Tolerance is 0.00001 times the reference response. The target for each column is 90%. Every abstention counts as a miss. These correlated outcomes are descriptive.

| Development arm | Readings | Inside /144 | Outside /144 | Total /288 | Abstentions |
| --- | ---: | ---: | ---: | ---: | ---: |
| [V1 original order](law-control.json) | 360 | 32 | 20 | 52 | 236 |
| [V2 original order](law-first.json) | 360 | 134 | 118 | 252 | 36 |
| [V3 original order](law-results.json) | 360 | 134 | 118 | 252 | 36 |
| [V1 reordered](law-design.json) | 360 | 36 | 28 | 64 | 224 |
| [V2 reordered](law-design.json) | 360 | 137 | 126 | 263 | 25 |
| [V3 reordered](law-design.json) | 360 | 137 | 126 | 263 | 25 |
| [V3 with optional diagnostic](law-active.json) | 379 | 142 | 144 | 286 | 2 |

The five-reading arm still fails extrapolation at 87.5%. Reordering helped the threshold profiles. V3 added an interpretable free-knot candidate but gave no net gain over V2 here. In 12 cases distinct functions coincide on the measured interval and diverge below it. Even a perfect fit cannot identify which continuation is correct.

The separate diagnostic arm used 19 extra readings across 72 profiles, a 5.28% increase. It reproduced the recorded five-reading forecast digest before comparison. For each profile the worker checked that the original four forecasts, status and counts of initial and surviving models were unchanged before requesting an extra value. The diagnostic arm met the development targets (98.61% inside, 100% outside, 99.31% overall). No previously correct target regressed and no emitted number missed tolerance on this panel. The two remaining disagreements were target index 1 in threshold profiles 2 and 3. Keep both in the denominator.

## How to reproduce

Use Node 24 and Python 3 with project dependencies installed. Use new destination paths. The scripts create files exclusively. The first three commands intentionally exit 1 on a missed goal after storing the full result. The control and intermediate records identify the source versions at which they were measured.

```sh
python3 scripts/law-development.py SPARSE_RESPONSE_V1 /tmp/tital-control.json
python3 scripts/law-development.py SEGMENTED_RESPONSE_V3 /tmp/tital-fixed.json
python3 scripts/law-design.py /tmp/tital-ordered.json
python3 scripts/law-active.py /tmp/tital-active.json
python3 -m unittest discover -s scripts -p 'test_law_ledgers.py'
node --test test/induction.test.mjs test/study.test.mjs
```

To exercise the local automatic loop with a fresh directory, use the following example.

```sh
lab=$(mktemp -d)
node scripts/science-lab.mjs init-study "$lab/state.sqlite" "$lab" '{"method":"switch","samples":1,"policy":"spacing","regime":"nominal","seed":0,"induction":"SEGMENTED_RESPONSE_V3"}'
node scripts/science-lab.mjs run-study "$lab/state.sqlite" "$lab"
```

The automatic study above uses five readings. The extra arm is separately registered via scaling.induction.diagnostics in V3 with two ordered checks and a disjoint list of probes. Its [Node worker](../scripts/law-active.mjs) sees the settings and the five readings. The [Python instrument](../scripts/law-active.py) supplies just the requested extra reading if needed. All log-midpoints between adjacent declared settings including the reference are possible probes. Probe positions never become fixed knots. The extra action requires disagreement on a target, remaining budget and predictions separated by more than twice the probe tolerance. The target positions cannot be consumed as probes. The runner allows at most one additional observation per profile. It verifies the frozen forecast after JSON restoration and scores against held values outside the worker.

## Limits

The generator, grammar and design choices were visible to the developer. This panel is clean, one-dimensional, positive-valued and uses a fixed reference. A finite search can miss viable expressions, aliases and regime changes. The synthetic controls do not test noisy field measurements or scientific discovery in general. An [explicit counterexample](../test/induction.test.mjs) constructs a smooth omitted function agreeing at every measured setting and the reference, then disagreeing at a held setting. Report the five-reading result and the higher-cost arm separately. Future testing should cover calibration drift, correlated errors, additional input variables and independently authored model classes before considering promotion.

## Numeric replay record

[The first full run](https://github.com/amin076/tital-research/actions/runs/51397222685) passed 594/595 Node tests. A historical test expected a single digest for all JavaScript engines. On the pre-package revision 9be1bec, the two V8 pow modes reproduced both exact digests. The only differing registered prediction in that fixture was 3.5 to the power of minus two, serialized as 0.08163265306122448 or 0.0816326530612245. This changed protocol and receipt identities. The [test](../test/induction.test.mjs) pins the original digest separately for each arithmetic mode. It also checks a single identity for the marked design and rejects a one-step change in its predictions.

New automated V3 studies register BASIC_POWERS_V1. The default power basis uses square root, multiplication and division. The initial marker insertion gave different field order after restore and failed the local workspace check. The settings are now canonicalized before hashing. Manual designs can specify scaling.powerArithmetic with the same value and the default powers. The archived development workers preserve the earlier unmarked protocol for comparison. Keep the original runtime for unmarked archives and for exact reproduction of floating-point fits. Different engines may still differ on other transcendental functions. No receipt or prediction tolerance was relaxed.

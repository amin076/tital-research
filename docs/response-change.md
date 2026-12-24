# Changes in the scope of a learned response

24 December 2026 · Synthetic development only · Release on hold

[Detector](../src/director/response-change.mjs) · [Protocol integration](../src/director/mechanisms.mjs) · [Earlier peak study](peak-search.md) · [New generator](../scripts/change_panel.py) · [Results](change-results.json) · [Audit](../scripts/change_audit.py)

## What changes

Use the [existing observation protocol](shape-search.md) with policy PAIR. For six fresh specimens in a single series and epoch use the following object at scaling.induction.mechanism.peaks.

```json
{"mode":"SIGNAL","profiles":6,"slots":3,"design":"BALANCED","kernels":"MIXED","reuse":"SURVIVORS","revision":"ADAPTIVE"}
```

A scope is a version of the working set of response geometries for a declared instrument and grid. The detector sees only eight fit readings and prior eligible receipts. Remove the trend through the reference in tolerance units and compare directions after allowing a positive gain change. Treat a residual norm below two tolerance units RMS as weak. A possible change needs angular separation of at least 0.32 in sine units, RMS separation of at least 1.9 and at least 1.2 after any single setting is omitted and the trend is re-estimated. These are heuristics for allocating development work. Every prediction still faces the original 0.01 tolerance.

* An initial mismatch suspends earlier templates. The original ledger remains intact. A candidate geometry can enter a second challenge only if it survived two checks on a full search.
* If a new specimen still differs from the old anchor, resembles the candidate and has a survivor after both checks, the engine opens a new scope. It retains only the candidate's validated templates and those earned by the new specimen. If the response returns, the earlier scope can be restored. Ambiguous data withhold transfer.
* The provisional decision is bound to the frozen forecast. The next scope is derived from completed receipts. No hidden labels enter it. Each registration recomputes history, including the version, allowed donors and spent slots. Mistakes, empty outcomes and failed searches remain charged.
* An instrument, lineage, grid, conditions, memory pin or epoch boundary prevents transfer. Only declared metadata can be checked. A review flag identifies pinned premises needing attention. The engine has no permission to modify an approved scientific claim based on a synthetic response.

## First development comparison

Twenty new series of six specimens. Four latent targets per specimen, including one beyond the measured interval. Noise bounds are 0.0025 and 0.0055 in the two halves. There are ten persistent jumps at different positions and two series each for stable, gradual, narrow, single-point corruption and transient conditions. No target answers are generated until all workers terminate. Changes are known only to the synthetic meter and offline scorer. The same developer created the solver and fixtures. No independent evaluation was reopened.

All policies pay 960 initial readings per arm. Full searches cost up to 32,000 peak projections each. Every skipped full search gets twelve light projections. The maximum follow-up cost is two units per specimen. Realized costs vary after early failures. Success requires every surviving prediction to be within the registered tolerance and at least one survivor. Codes in the scorecard retain strict successes, mixed, all wrong and empty sets.

| Policy | Strict / 480 | Before / 120 | After / 120 | Checks | Searches | Failed searches | False / conditional |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Full search | 279 | 87 | 54 | 231 | 120 | 30 | 26 / 281 |
| Earlier signal and reuse | 208 | 70 | 36 | 196 | 60 | 13 | 18 / 211 |
| Fixed first, fourth, sixth | 237 | 90 | 33 | 199 | 60 | 17 | 24 / 244 |
| Responsive timing only | 284 | 92 | 65 | 210 | 60 | 13 | 29 / 293 |
| Responsive timing and quarantine | 284 | 92 | 65 | 210 | 60 | 13 | 29 / 293 |

Only persistent jump series contribute before and after. On this panel, the schedule accounted for the gain. Quarantine reduced borrowed templates from 288 to 205 without changing strict scores. The adaptive path gained 111 targets and lost 35 compared to earlier reuse. Its 57 checks after change exceeded the earlier 51, and incorrect agreements rose from 4 to 11 after a jump. Fewer surviving alternatives can improve the strict score, so a high score alone cannot establish reliability.

The detector raised a first alert at all ten switches. Seven of eight switches with further readings resulted in a revised scope. Two switches occurred on the last specimen and one lacked supporting follow-up results. Both transient excursions led to restoration. Both gradual changes incorrectly triggered a sudden-change revision. No stable or isolated-error series was revised. Preserve those failures.

[Archive 1](change-0.jsonl.xz) · [Archive 2](change-1.jsonl.xz) · [Archive 3](change-2.jsonl.xz) · [Archive 4](change-3.jsonl.xz)

```sh
python3 scripts/change_audit.py
python3 scripts/test_change_audit.py
node --test test/response-change.test.mjs
python3 scripts/test_round6_record.py
```

## Follow-up on different development fixtures

[Second generator](../scripts/change_followup.py) · [Second scorecard](trend-results.json) · [Archive 1](trend-0.jsonl.xz) · [Archive 2](trend-1.jsonl.xz) · [Archive 3](trend-2.jsonl.xz) · [Archive 4](trend-3.jsonl.xz)

The first trial motivated a further opt-in policy. Set revision to TREND in the example above. A failed challenge can leave an old reference in place for several specimens. TREND also compares two successive local steps to the whole displacement from the first specimen of the current version. Both steps must be free of abrupt conflicts. A drift indication requires a cumulative separation of at least 1.85 RMS, 0.22 in sine units and 0.85 under a single omission. Neither local step can reach 80% of that cumulative separation. Low signals and a pending abrupt revision are excluded. A qualifying drift can spend an available nonreserved search and refresh the scope after two checks. Unresolved drift withholds old geometry. A return to prior conditions now also requires two checks before restoration. A single corrupt reading can prompt withholding without authorizing a new version.

The [agenda](../src/director/research-controls.mjs) displays responseReviews for closed review leads. Each includes protocol ID, series, epoch, policy, scope version, prior anchor, digest and any pinned node versions. Inspection is read-only. Review leads can coexist with continued eligibility of an approved scientific premise. No reviewer approval, retraction or automatic rewrite follows from a detector alarm. The version applies to the response bank inside this registered series.

### Outcomes

Another 120 specimens, six persistent jump series, six gradual series and two each of the other controls. This time the jumps moved left, the grids changed and the noise bounds were 0.003 and 0.0065. Do not pool the two studies or infer independent acceptance. Each arm paid another 960 construction readings.

| Policy | Strict / 480 | Before / 72 | After / 72 | Post-switch checks | All checks | Searches | False / conditional |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Full search | 379 | 57 | 61 | 36 | 232 | 120 | 23 / 384 |
| Earlier signal and reuse | 279 | 55 | 33 | 19 | 187 | 60 | 23 / 288 |
| Fixed late | 303 | 61 | 38 | 25 | 189 | 60 | 27 / 315 |
| Adaptive | 322 | 60 | 62 | 35 | 198 | 60 | 26 / 323 |
| Trend | 324 | 60 | 62 | 35 | 200 | 60 | 28 / 328 |

Both responsive methods signalled all six persistent jumps at onset and revised five scopes on the next specimen. One jump occurred on the last observation with no confirmation opportunity. Of six gradual series, the original detector raised abrupt alarms on five and revised one as abrupt. TREND flagged gradual movement in five of six, missed a slow case at series 0, and classified none as abrupt. Two transient shifts were quarantined and then restored. Stable, isolated-corruption and narrow controls did not produce abrupt revisions. The narrow controls cannot establish reliable detection of sub-grid events.

Across all targets, TREND gained 93 and lost 48 relative to earlier signal and reuse. Against ADAPTIVE it gained 23 and lost 21, with no change in post-switch successes. On the 84 profiles with equal realized reading counts for TREND and earlier signal, scores were 251 and 247 out of 336. This is a post-hoc subset. The full comparison used different measurement counts, so the timing gain cannot be attributed solely to better use of memory. TREND used 1,568,822 peak projections versus 3,138,247 with unrestricted search. No production default changed.

### Caution on agreement

The TREND preview includes a separate per-target advice field. It flags unresolved scopes, extrapolation and a combined margin where normalized spread plus worst normalized error on either check exceeds one. The heuristic changes neither forecasts nor acceptance scores. Of 328 conditional agreements, 28 missed strict success. The advisory retained 136 as provisional, of which 12 still failed. The remaining 192 included 176 correct targets. This trade-off does not establish calibration. Do not promote provisional predictions to verified claims. Further work should compare explicit equal reading budgets and test uncertainty against new, unseen departures in the measurement process.

The first boundary unit fixture at a 0.042 increment produced UNCERTAIN under the original detector. The original single expected label was inaccurate. Retain that boundary and the added 0.055 increment as separate tests. No detector threshold or archived answer changed to pass the test.

```sh
python3 scripts/change_audit.py --followup
python3 scripts/test_change_audit.py
node --test test/response-change.test.mjs test/peak-search.test.mjs
```

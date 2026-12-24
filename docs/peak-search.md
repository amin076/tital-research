# Joint peak inference and bounded experimental design

Synthetic development on 24 December 2026. [Solver](../src/director/peak-search.mjs) · [Integration](../src/director/mechanisms.mjs) · [Worker](../scripts/peak-worker.mjs) · [All targets](peak-results.json) · [Verifier](../scripts/peak_audit.py)

## Protocol

Use the existing scaling registration and receipt path described in [shape search](shape-search.md). Under scaling.induction.mechanism choose PAIR and opt in with a peaks field. The following example configures the combined study.

```json
{"mode":"MATCHED","profiles":6,"slots":3,"design":"BALANCED","kernels":"MIXED"}
```

Each topic, series and epoch binds one allocation, fixed instrument, conditions, measurement grid and arithmetic. The ledger reconstructs previous outcomes when the next specimen is registered. Incomplete, incompatible, late, nonconforming or shared-lineage history prevents reuse. A new epoch means a new budget and empty experience. These limits bound a registered series, not an account. Each search consumes one slot even if nothing survives. PAIR alone remains unchanged. No live or default path is enabled.

Each specimen uses eight irregular construction settings, a pool of eight challenge settings and four targets, the last outside the observed range. Reserve at most two one-unit challenges. The worker only receives prefix readings, coordinates and the two values it requests, if any. The center, width, direction of effect, generator, noise and target values are withheld. Plans are written before readings. The Python meter generates latent target values after all workers exit. Noise is deterministic and bounded. Within a panel each policy gets the same value at each setting.

Alongside the full PAIR roster, the search profiles a slope and two amplitudes using orthogonal projection. It scans position and width, then refines separated starting points with a bounded simplex. Gaussian and Lorentzian components may have either sign and unequal widths. MIXED adds both orders of unlike shapes. No class is pruned based on history. Bounds include a minimum separation of 4.6% of the construction span, widths between 4.2% and 33.6%, and at most 32,000 projected settings per extension. A good shape fit cannot establish a unique cause or resolve sub-grid events.

STANDARD uses the earlier target-specific disagreement rule. BALANCED also rewards probes that reduce the largest set of mutually compatible responses even for the least informative possible outcome. Closed tolerance intervals include ties. Choices, cost and forecast hashes remain locked. The second challenge can reject but never refit.

EMPTY searches after an empty PAIR fit while slots remain. SIGNAL uses current fit failure, presence of a peak, trend reversals and remaining resources. HISTORY adds a bounded update from prior checks on specimens with similar reversal counts. MATCHED instead weights earlier checks by similarity of normalized departures from the line through the endpoints. A previous successful rescue, a wasted slot and an unexpected rejection yield different updates. These are engineering heuristics, not learned neural weights. Only independent confirmation on unexposed data could support generalization.

## Observations

Each panel has ten six-specimen series and 480 initial readings per arm. Additional checks are actual costs. Each search count includes empty outcomes. Strict success requires at least one surviving forecast and every survivor within 0.01 of the unseen latent value. False agreement means a conditional agreement that failed this same criterion. A mixed target may pass neither category. The [scorecard](peak-results.json) includes every empty, mixed and wrong target, extrapolation, per-family counts and projection totals.

### First 60 specimens

[Generator](../scripts/peak_panel.py) · [Noise up to 0.002](peaks-0.jsonl.xz) · [Noise up to 0.006](peaks-1.jsonl.xz)

| Policy | Strict / 240 | Two-component subset / 168 | False / agreement | Searches | Checks |
| --- | ---: | ---: | ---: | ---: | ---: |
| PAIR | 76 | 33 | 7 / 82 | 0 | 77 |
| ALWAYS | 162 | 116 | 8 / 160 | 60 | 117 |
| EMPTY | 110 | 64 | 7 / 116 | 14 | 104 |
| SIGNAL | 128 | 79 | 9 / 133 | 30 | 108 |
| HISTORY | 120 | 77 | 10 / 125 | 30 | 108 |
| BALANCED | 120 | 77 | 10 / 125 | 30 | 107 |
| FULL_BALANCED | 163 | 117 | 8 / 161 | 60 | 115 |

Two-component subsets count G, L, O and M here. Narrow events are a separate stress control. The unrestricted balanced extension recovered 33/40 opposite-sign targets versus 0/40 under PAIR. It still missed all 16 mixed-kernel targets. HISTORY gained 11 and lost 19 against SIGNAL at the same slot and reading counts. This first comparison motivated changing the grammar and matching on a different development panel.

### Next 60 specimens

[Generator](../scripts/peak_mixed.py) · [Noise up to 0.003](mixed-0.jsonl.xz) · [Noise up to 0.007](mixed-1.jsonl.xz)

| Policy | Strict / 240 | Two-component subset / 184 | False / agreement | Searches | Checks |
| --- | ---: | ---: | ---: | ---: | ---: |
| FULL_BALANCED | 138 | 105 | 33 / 164 | 60 | 115 |
| MIX_FULL | 155 | 116 | 19 / 157 | 60 | 119 |
| MIX_EMPTY | 97 | 61 | 11 / 106 | 24 | 94 |
| MIX_SIGNAL | 99 | 64 | 13 / 105 | 30 | 96 |
| MIX_HISTORY | 95 | 62 | 14 / 104 | 30 | 93 |
| MIX_MATCHED | 98 | 65 | 13 / 104 | 30 | 96 |

This subset also includes reverse mixed order W. All arms use balanced challenges. Allowing unlike shapes added 38 correct targets and lost 21. Peak trials rose from 789,173 to 1,575,082. The first half improved from 77 to 95, the second fell from 61 to 60. Noise and case mix changed together and cannot be separated. Matching changed six allocations, gaining five targets and losing six against MIX_SIGNAL. Prefer the current-signal control over claims of a memory advantage on these records.

### Third 60 specimens and reuse of successful geometry

[Generator](../scripts/peak_reuse.py) · [First five series](reuse-0.jsonl.xz) · [Last five series](reuse-1.jsonl.xz)

The third panel tests repeated synthetic measurements with fixed, drifting or abruptly changing peak geometry. All observations have bounded noise up to 0.0035. Amplitudes and slope vary across specimens. Each series binds a fresh grid and retains its own experience. Target values, future measurements and change labels never enter the planner.

For this opt-in path use the following configuration inside mechanism.peaks.

```json
{"mode":"SIGNAL","profiles":6,"slots":3,"design":"BALANCED","kernels":"MIXED","reuse":"SURVIVORS"}
```

On a skipped full search, project twelve candidate geometries against the new specimen. GRID uses three fixed widths at two fixed centres and all four kernel orderings. SURVIVORS first considers the latest earlier full searches, taking up to six surviving geometries per specimen and at most twelve distinct geometries in all. Unused positions take the same grid fallback. A source must pass both fresh challenges. Failed, partial or previously borrowed shapes cannot seed a new generation. Amplitude and slope are re-estimated from scratch on the current eight construction points. No previous prediction or coefficient is copied. The registered baseline roster remains intact. All accepted alternatives are frozen and subject to the same two fresh challenges.

| Policy | Strict / 240 | Mixed | Miss | Empty | False / agreement | Full searches | Light projections | Checks |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| MIX_FULL | 182 | 44 | 2 | 12 | 10 / 175 | 60 | 0 | 119 |
| MIX_SIGNAL | 101 | 20 | 3 | 116 | 5 / 98 | 30 | 0 | 82 |
| GRID | 101 | 20 | 3 | 116 | 5 / 98 | 30 | 360 | 82 |
| SURVIVORS | 156 | 25 | 3 | 56 | 5 / 148 | 30 | 360 | 104 |

GRID and SURVIVORS ran the same full searches (789,560 peak projections), 360 light projections and 1,780,008 shared baseline trials each. Prior geometry occupied 192 of 360 light projections on 24 specimens. Reuse gained 55 strict targets and lost zero versus GRID, consuming 22 more follow-up readings. Empty forecasts can terminate a protocol early. The extra readings prevent attribution of the entire gain to memory alone under equal realized measurement cost. On the 48 specimens with equal realized checks, the respective strict totals were 101 and 112 out of 192. That subset is selected after observing outcomes. It is a descriptive diagnostic, not a controlled trial. MIX_FULL used 1,580,426 peak projections and achieved another 26 strict targets over reuse.

| Specimens | GRID | SURVIVORS | MIX_FULL |
| --- | ---: | ---: | ---: |
| Stable geometry | 41 / 96 | 76 / 96 | 81 / 96 |
| Gradual drift | 40 / 72 | 44 / 72 | 55 / 72 |
| Before abrupt change | 10 / 36 | 26 / 36 | 30 / 36 |
| After abrupt change | 10 / 36 | 10 / 36 | 16 / 36 |

The gain concentrates in repeatable series. Do not interpret the total for a changing series as an improvement after a change. The system did not recover extra targets after a switch. Use new development fixtures for prospective change detection and an explicit reserve of search slots for later specimens. Keep false agreements, lost targets and actual reading cost in scope.

## Verification and limitations

The compressed files retain plans, family lists keyed by digest, survivor sets, meter records, history and final answer matrices. The audit checks serialized hashes, rederives series allocations and costs, rechecks prefix and target values, and rebuilds survivors and intervals without running an experiment. The generators and solver are developer-authored and exposed. The previous independent decision remains closed and release is on hold.

```sh
python3 scripts/peak_audit.py
python3 scripts/test_peak_audit.py
node --test test/peak-search.test.mjs test/mechanism-search.test.mjs
python3 scripts/test_round6_record.py
```

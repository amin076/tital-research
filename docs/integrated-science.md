# Scientific director and synthetic worker

See [the cross-domain review](handoff/literature/SYNTHESIS.md) for design decisions, measured limitations and source corrections.

The general director has ten model role contracts. A live call can instantiate an isolated agent for one role. Roles can repeat or be skipped. They do not represent ten resident workers or ten independent votes. Search and fetch are tools. The synthetic worker supplies deterministic responses and never invokes a paid model.

```mermaid
flowchart TD
    A[Question and conditions] --> B[Director and supervisor]
    B --> C[Plan]
    C --> D[Search and fetch tools]
    D --> E[Extract passages and track origin]
    E --> F[Pattern, theory and alternative]
    F --> G[Design a falsifiable test]
    G --> H[Claims, verification and audit]
    H --> I[Reflection and unresolved questions]
    I --> J[Versioned memory and review queue]
    J -->|Eligible recall and corrective tasks| B
    J -->|Optional reviewed premise pins| K[Registered protocol]
    K --> L[Measurement and conformance]
    L --> M[Receipt history and next observation]
    M -->|Budget and admissibility| K
    B --> N[(Firestore or local store)]
    J --> N
    M --> N
    N -->|Synthetic workspace only| O[Immutable full snapshot]
    O -->|Trusted receipt| P[Restore to empty local store]
```

## What runs

- The existing web and CLI paths support general topics. The director selects work, reserves budgets, records interruptions and applies review policy. See [engine](../src/director/engine.mjs), [supervisor](../src/director/supervisor.mjs), [contracts](../src/director/contracts.mjs) and [memory](../src/director/memory.mjs).
- The read-only action `research_agenda` previews the supervisor on a copy, returns experiment plans, held protocols, memory counts and eligible premise pins. It is available via the scientific action registry, HTTP and MCP. The next task is provisional until scheduled.
- To bind prior knowledge, place the returned pin objects in `protocol.memoryBasis` before registration. The topic conditions must match. Approval must already exist at the protocol cutoff. A different review event, superseded version, disallowed scope or invalid dependency stops new use. Existing receipts and failed results survive. Unbound historical protocols have no inferred links. No model may approve its own work.
- The [experimental worker](../src/director/science-cycle.mjs) uses one fixed synthetic circuit, one task per tick and up to three distinct measurements across ticks. This is a preconfigured simulation. It does not convert arbitrary papers into executable methods. General experiments still require registered inputs and reviewed execution. The worker leaves conclusions unverified and cannot release human gates.
- The nominal planner remains available. The optional V3 interval planner compares candidate response ranges after allowing one common gain per candidate across readings. The synthetic lab uses this experimental design. A surviving candidate can still be wrong outside the registered family.

## Recovery drill

Run from the repository root with installed dependencies and Node 24. Use an empty working location.

```sh
node scripts/science-lab.mjs init output/lab.sqlite output/archive
node scripts/science-lab.mjs tick output/lab.sqlite output/archive
node scripts/science-lab.mjs status output/lab.sqlite output/archive
```

Each tick reopens the store. Other commands are pause, resume and backup. Restore with `node scripts/science-lab.mjs restore NEW_LOCAL_STATE SNAPSHOT_GZ TRUSTED_RECEIPT_JSON`. Preserve the trusted receipt separately. A checksum cannot authenticate two jointly replaced files. No cloud overwrite or automatic reset occurs. A lost acknowledgement can leave an extra immutable object. A retry archives current state before more research. Snapshot capacity is 32 MB uncompressed. Firestore retains the existing 7.5 MB atomic write guard. This full snapshot path suits bounded synthetic runs only.

## Deployment boundary

The normal worker and existing timer are unchanged. [Terraform](../infra/science-lab.tf) defaults to no lab resources. If explicitly provisioned, the separate job uses the same worker identity, existing private bucket and research-memory database in Sydney. Namespace isolation is logical, with no new IAM isolation. The timer defaults paused at a five-minute cadence. Initialization requires an explicit science-init invocation before science-tick. Other job arguments are science-status, science-pause, science-resume and science-backup.

The Firestore root is generalDirectors/science-lab-synthetic. Runs are stored under runs with compressed chunks. The writer lease fences stale commits. Snapshot objects under science-lab/science-lab-synthetic are created with a zero-generation precondition. Object creation uses the worker identity. Recovery requires an authorized reader to obtain the trusted receipt and corresponding generation. Storage transport is mocked in CI, Firestore runs under its emulator. No live lab deployment or continuous operation has been verified. The existing web archive has a separate per-run backup path.

## Evidence

[Development results](science-design-results.json) cover 540 synthetic cases per arm. The fixed-cost control fills early stops with the largest remaining setting and spends two measurements per case. It found three wrong unique matches for the interval method and zero for nominal selection. Both selected the correct unique model 242 times. Conflict also occurs when a true response exceeds the assumed calibration range. No inference of general superiority follows. The generator emits all failure rows. The [capability ledger](scientific-capabilities.json) covers the fifteen research packages and outstanding validation.

## Offline policy comparison

The literature review informs two isolated experiments in [screening-replay](../scripts/screening-replay.mjs). Neither changes director decisions. See [the decision record](handoff/literature/001.md).

* Input is a single reviewed scope, explicit review cutoff, eligible candidates and provenance families. Frequency weights fit only prior reviewed labels. Rank before joining held-out labels. Keep deferred IDs and individual contributions. Do not convert a score into a knowledge approval. A shifted label distribution and minority opposition both defeated this approach.
* For discrete predictions, compare immediate pair separation per cost with the least costly subset achieving maximal separation under the budget. This static design uses no outcome labels. Agreement and missing values never count as distinguishing observations. A separately implemented exhaustive oracle matched the optimized search on 256 synthetic designs. Pair separation does not establish that the true mechanism belongs to the candidate set.
* Replay with node scripts/screening-stress.mjs. Preserve candidate ordering, source roots, review cutoff, predicted categories, costs and budget when comparing policies. The focused local run had 100 passes and one skipped Firestore recovery test. No independent acceptance run.

## Preregistered question and budget comparison

A protocol may now include questionDesign with mechanism, assumption, falsifier, failureUpdate and targets, an exhaustive list of {hypothesisId, group}. Use at least two distinct groups. A later group change requires a new protocol ID. This is a structured human commitment, not a semantic check on the hypothesis. The design follows reviews [19](handoff/literature/009.md) and [483](handoff/literature/005.md).

Use research_next_observation with comparePortfolio set to true for an optional read-only comparison. The original single-step output remains intact. The portfolio enumerates subsets of at most 20 registered settings, maximizing distinct cross-group pairs with non-overlapping prediction intervals. Ties favor lower total cost then fewer settings. Shared calibration uses feasible gain bounds. Held-out response values cannot change the hypothesis set. Matching development clusters to artifact identities limits the number of usable settings. The preview never executes a test, changes stored data, grants approval or replaces a stopped plan. Recompute after each measurement. The objective assumes fixed predictions, interval tolerances and no joint discrimination beyond individual pairs. It does not estimate posterior probabilities, detect unregistered mechanisms or establish that any input is experimentally appropriate.

## Inspecting evidence gaps

Use the existing read-only research_memory action with an optional facets list of up to eight {id, phrases} objects. Each requires one to six literal phrases matching a single current claim. Matching preserves letter case and numeric signs. For each facet the response includes totals and up to five versioned pointers in each of four separate queues. Inspect reviewed scientific claims separately from source attribution, conflicts and blocked items. Rejected records and hypotheses are excluded. With includeHistory, resolve pointers against the same response. A lexical match cannot establish support or negation. An empty queue does not establish absence. The action cannot approve, change a protocol or alter the default director ranking.

The [memory reviews](handoff/literature/004.md) motivate active-version gating. The [retrieval reviews](handoff/literature/003.md) motivate separate checks for required branches. Use [arithmetic audit](../scripts/audit-arithmetic.mjs) on a declared, complete set of matching measurements with displayed decimals, a versioned source and locator. Distinguish difference from relative percent and count-weighted means from merely feasible bounds. Stop and reconcile incompatible aggregates before learning from them. Audit outputs remain unverified. See the [numerical checks](handoff/literature/009.md).

## Interpreting failed experiments and a sole survivor

The same comparePortfolio preview reconstructs feedback from the validated ledger. Only conforming development measurements with inputs can narrow nominal candidates. Failed executions, protocol mismatches and missing inputs have independent queues. Only the count of excluded evaluation attempts appears in feedback. A nominal conflict can return the preregistered failureUpdate for review. Compare against shared-gain feasibility before interpreting a conflict. No learned policy or mutation follows. See [feedback review](handoff/literature/013.md).

For a unique nominal scaling survivor the preview also constructs familyWitness. It uses the reference and usable development settings as anchors. Multiplication by a positive continuous factor equal to one on the anchors leaves every observed prediction unchanged. The example, if available, gives a different prediction at an unoccupied level with maximum nearest-anchor log distance. This is an identifiability warning. The alternative may violate physics or fall inside instrument uncertainty. It is not a calibrated estimate or an authorization to take another measurement.

Run node scripts/portfolio-development.mjs and compare the [recorded failures](portfolio-results.json). Each arm uses two observations per case, with the same deterministic fill rule and common final gain-aware assessment. The two registered laws and twelve unregistered curves (a cubic deviation of either sign at each pair of settings) span three gain bounds, three shifts and three noise patterns. On 54 in-family cases each policy had 42 correct unique and 12 conflicts. On 324 outside cases each of nominal, interval and portfolio left 42 wrong unique and detected 282 conflicts. Fixed endpoints left 98 wrong unique. Cost was 756 per arm. The portfolio used one fallback setting in every case because one setting already resolved its closed objective. Nominal used 261 fills, interval 198. No advantage over the adaptive comparators. These are exposed dependent fixtures. No claim of generalization, statistical significance or readiness for deployment.

## Checking what was cited and what was measured

Use the read-only research_memory action with clauses, an array of up to 32 unique, fully scoped statements. Each entry has an id, text, sourceRefs (sourceId and version) and an optional exact pin from research_agenda. Supply an empty source list for an uncited statement. The audit distinguishes an exact current scientific review anywhere in memory, presence of citations and preservation of the supplied statement's reviewed binding. Changing the claim, omitting a complementary reference, padding the set, recycling an earlier approval or withdrawing a source requires renewed review. References outside the recorded set remain in the denominator. The audit only covers supplied statements. It neither extracts all clauses nor establishes semantic entailment or the correctness of the original scientific decision. See the studies [139](handoff/literature/010-retrieval.md), [154 and 185](handoff/literature/016-verification.md) and [200](handoff/literature/013.md).

A scaling protocol can freeze requireRuntimeSetting as true in the scaling object. The normal setting is the request. runtimeSetting in the receipt must report the input actually seen by the calculation, with metric, unit and value. A mismatched reading, or a missing one when required, consumes its budget, retains the discrepancy and contributes no consistency vote. Existing protocols remain readable. The optional comparison preview returns settingCoverage for development inputs, including unrecorded and mismatched attempts. Duplicate physical values do not increase distinctValues. Adaptive plans can leave levels unused. A matching declaration alone cannot authenticate an instrument. The new synthetic circuit worker records its input inside the measurement function with a separate implementation fingerprint. The earlier worker path stays available for exact preexisting v1 fixtures.

This addresses a failure in [study 953](handoff/literature/015-eval.md). It does not check whether a fresh comparison arm was actually run. Test matched baselines independently before reporting method gains. [Study 5](handoff/literature/017.md) further requires separate analysis of moderation and marginal effects. [Study 226](handoff/literature/014-planning.md) motivates resolving every dependent premise under consistent conditions.

## Verifying registered differences

The optional questionDesign.comparisons contains up to 20 named contrasts. Each has an id, baselineId and treatmentId referring to different observations with identical response metric and unit. Scaling protocols must also require recorded runtime settings and use distinct levels. The comparePortfolio preview reconstructs contrastAudit after restart, even at exhausted budget. It counts only conforming development observations with explicit inputs. It never substitutes a historical or held-out result for a missing control. Unplanned repeats and shared inputs require a replication or paired design beyond this single-reading check. For each observed contrast retain the signed treatment minus baseline difference and whether at least two nominal model contrasts can be separated given the registered tolerances. This checks neither power nor causality. It does not reschedule the protocol or approve any result.

Motivated by [92 and 987](handoff/literature/021.md), [54 and 69](handoff/literature/020-automation.md) and [953](handoff/literature/015-eval.md). Never pool distinct strata to adjudicate a claim about their differences. When comparing binary success on identical cases, use auditPairedCounts to check whether rounded marginal percentages can coexist with the directional disagreements. The audit uses integer endpoints including rounding ties. [Study 344](handoff/literature/018-teams.md) illustrates the need for raw paired case IDs. Agreement would still not establish method fidelity.

## Diagnosing evidence lost after retrieval

The read-only [trace](../evaluation/retention-trace.mjs) uses the archived v13 development outputs in the private recovery workspace. Run node evaluation/retention-trace.mjs /path/to/recovery with --replay for paragraph repetition weighting, additionally --secondary or --guarded for the protected variants. Run node scripts/retention-stress.mjs for a synthetic counterexample. The program checks five existing data hashes, one common implementation identity and the 288 assigned cases. Receipt-set digests identify the cached artifacts used, without authenticating their original creation. No new model, network or scoring call is made. [Aggregates and stress failures](retention-trace.json) exclude raw source text.

Keep a separate flag for source selection, passage presence, exact excerpt, anchored evidence and anchored citation. Keep the earliest loss even when a later stage recovers the span. In this archive all 697 required spans appeared in passages. All 26 first losses were at excerpt selection. Of these, 8 were scope and 7 alternative explanations. The other 11 included 2 supporting, 4 limitation, 4 provenance and 1 revision. This does not evaluate scientific truth, memory approval or reasoning. See [444](handoff/literature/022-causal.md), [174](handoff/literature/016-verification.md), [915](handoff/literature/024-forecast.md) and [987](handoff/literature/021.md).

The new localQuotes option uses four-word sequences occurring in more than one paragraph of the same passage to discount repeated phrasing. No gold labels enter selection. The ordinary path remains unchanged. Across 458 documents baseline reproduction was exact. Both designs retain at most two verbatim spans of 480 characters each. In the table, complete means all required excerpts survived on those archived passages. No new end-to-end run was scored.

| Policy | Complete out of 288 | Gained | Lost | Repetition stress out of 24 |
| --- | ---: | ---: | ---: | ---: |
| Existing | 267 | 0 | 0 | 24 |
| Discount both slots | 271 | 7 | 3 | 17 |
| Preserve first quote | 275 | 8 | 0 | 21 |
| Also protect numerical and explicitly qualified second quotes | 270 | 3 | 0 | 24 |

The repetition stress varies placement, copy count and whether repeated language is a measurement or background. It was introduced after inspecting gains, then used for development. All alternatives remain exposed. Preserve the failed settings and test independent contexts and lost, unlabelled facts before considering any change to ordinary use. Ranking improvement cannot grant scientific approval.

## Evidence review before updating memory

[264 and 282](handoff/literature/030-gaps.md) motivate keeping retained, delivered, used and outcome events distinct. The sign audit in scripts/audit-arithmetic.mjs accepts matched binary marginal counts, an explicitly chosen tail and a strict significance threshold. If the matched outcomes are unavailable it bounds all possible pairings. A feasible value cannot prove exchangeability, independence, appropriate multiplicity handling or even correct pairing. No automatic approval follows.

Recalculation from 264, §5.3 and Table 3. With 39/50 successes at baseline, the least attainable one-sided exact tail for 47, 48 and 49 successes respectively is 1/256, 1/512 and 1/1024. For a strict .001 threshold the first two need reconciliation. The third requires the actual pairing. Two-sided, all three need reconciliation. This refers only to the evaluation split. The separate noisy-write results use other cases. Distinguish unsupported significance from absence of measured improvement. The small-data test enumerates all pairings and sign flips through eight tasks.

[641](handoff/literature/027-civil.md) motivates storing an abstract, table and conclusion as separate claims. [491](handoff/literature/029.md) motivates contrasting neutral transformations against changed-truth controls. [35](handoff/literature/028-science.md) explicitly mentions Elicit on p. 5 and reference 112. These examples cannot establish an implementation or current vendor configuration. Keep disagreement available to a reviewer and retain minority losses even when the overall count improves.

## Conditional causal diagnostics

In an optional protocol questionDesign comparison, register adjustment with exposure, outcome, observed, latent, adjust and graphs. Each graph has a distinct id, a written basis and directed edge pairs. The [checker](../src/director/causal-audit.mjs) accepts explicitly hypothesized DAGs, never infers directions from language and never searches the evaluation observations. The adjustment set must be observed and exclude both endpoints. With comparePortfolio enabled each contrast returns adjustmentAudit independently of arm completeness. A measured difference remains descriptive. No system component may use this result as an approval or causal estimate.

The [classical back-door criterion](https://jmlr.csail.mit.edu/papers/volume9/shpitser08a/shpitser08a.pdf) is sufficient for this single-exposure adjustment check. Reject descendants of the exposure and use [ancestral moralization](https://ftp.cs.ucla.edu/pub/stat_ser/ACMBook-published-2022.pdf#page=588) for separation after deleting its outgoing arrows. A separate [path-enumerating test](../test/causal-audit.test.mjs) agreed for all 64 DAGs under one four-node ordering, all 12 ordered exposure/outcome pairs and all four adjustment subsets. Of 3,072 questions, 1,405 met the criterion and 1,667 did not. Relabelings are dependent. This checks the algorithm, not the truth or completeness of its assumed graphs, available overlap, intervention effects or scope of an empirical study.

## Retain existing successes and count recovered failures separately

[346](handoff/literature/033-more.md), [156 and 168](handoff/literature/031-more.md) motivate a paired breakdown. [Descriptive results](retention-changes.json) are produced from the same frozen excerpt inputs as retention-trace.json. Compare the changeAudit field of the three exposed replays. A recovered fraction has denominator equal to previously failed items. Empty denominators are null. Assess each required span even inside a still-incomplete case. A cluster requires every one of its cases and is keyed within split.

The guarded policy preserved 267/267 complete cases but repaired only 3/21 incomplete ones. It recovered 0/7 causal-alternative errors and 0/2 opposing-evidence errors. Unprotected second-slot changes recovered 2/7 and 0/2 respectively. The both-slot policy gained one and lost one opposing case, leaving its aggregate unchanged. No holdout success, semantic understanding or independent sampling is claimed.

### Isolated runtime check

A passing local analysis test is insufficient for a newly imported dependency. The staged import failed on 2037bd7. The package test now checks same-directory module dependencies against the Docker COPY list as well as each module against the build context. Keep the original isolated staged import and actual offline image checks.

## Distinguish comparator assignment from references to it

[28 and 332](handoff/literature/036-more.md) and [429, 439, 472 and 935](handoff/literature/037-methods.md) motivate separate recorded alternatives and comparison-specific failure counts. A method proposed, mentioned or explicitly missing from a document is not the same as an applied method. In the development replay, classify possible assignment descriptions and prefer one unambiguous additional quotation with a common anchor. English lexical cues can be wrong. Do not feed labels, future measurements, or the contents of the selected evaluation outcome into selection.

The two-pass preview uses a frozen first quotation from each other source in the same question to suggest measured contrasts. The returned quote must be an exact substring of its own passage. Agreement on the number and words is a retrieval lead only, never proof of applicability, source independence or agreement. The restricted option only permits this numerical replacement when the second slot appears to be document navigation. It retains the ordinary primary. No changes to the default, paid adapter, or approval policy. On the recovery tree use node evaluation/retention-trace.mjs ROOT --replay with one of the flags below. [Results](excerpt-roles.json) include failures, alongside scripts/retention-stress.mjs and scripts/bridge-stress.mjs. Each pair by family means gained, lost.

| Flag | Complete / 288 | Gained | Lost |
| --- | ---: | ---: | ---: |
| --role | 270 | 6 | 3 |
| --assignment | 272 | 6 | 1 |
| --observed | 273 | 6 | 0 |
| --bridge | 275 | 8 | 0 |
| --bounded | 275 | 8 | 0 |

All five kept 24/24 in the exposed repetition stress. On a further 28 cases (seven constructions, four orders), the unrestricted numerical option included eight irrelevant candidates. It retained the original method in 12 cases versus 24 at baseline. The restricted option returned to 24 with zero such distractors, but missed eight of twelve useful candidates just like baseline. Two slots cannot cover three distant facts. Both numerical variants repaired two opposing-evidence and three causal-alternative cases in the archive. The restricted option left 13 cases and 18 required spans incomplete, including four alternative cases. The aggregate 275 is a tie with --secondary and the individual cases differ. These were sequential development iterations on revealed labels. They do not establish scientific generalization.

### Corrections about research platforms

Catalogue [98, 132 and 170](handoff/literature/038-more.md) distinguish exclusion by a survey, a deployed tool tested in 2023, and inclusion in a comparison table. In 132, Elicit outranks unrestricted Clinfo.ai short answers on ROUGE-L but the order reverses on source-augmented UniEval. The reference review was often accessible during retrieval. Cite the exact criterion, date and availability of reference answers. A retrospective comparison cannot establish current architecture, model choice or scientific autonomy. Do not count overlaps between 170 and 194 as independent replications.

## Freeze a learned hypothesis before the next observation

[28](handoff/literature/036-more.md), [544 and 524](handoff/literature/035-physical.md), [472](handoff/literature/037-methods.md) motivate separate tests for finding a family and fitting it. A single surviving registered curve does not authorize a conclusion. The new optional scaling.discovery value FROZEN_SHAPES_V1 is for V3 with runtime settings and distinct non-reference levels. Register the rule before any measurement. The ordinary portfolio and the original hypotheses do not change.

On the first conforming development reading, use the response and input divided by their fixed references to fit one coefficient for each of linear, logarithmic, reciprocal-affine and power responses. The generated coefficient can take values outside the initial menu. Suppress aliases on the registered grid and invalid, nonpositive or nonfinite predictions. A calibration input ratio within 1e-6 of one yields an unstable-anchor warning. Keep a challenge setting separate from execution. Sort first by number of separated pairs involving a fresh proposal, then spread and cost. This is a conditional development heuristic with no propagation of gain, reference or calibration uncertainty.

In nextObservation(...).discovery the forecastSHA256 binds the registered protocol, first accepted receipt and all candidate predictions. Echo it in every later development receipt. Replaying the ledger recomputes it from the prefix. It guards stale or changed forecasts, and is not trusted proof of chronology or instrument identity. Missing/wrong forecasts and repeated development settings retain costs but cannot score. Evaluation access closes the development extension. A separate future protocol and new data would be required to confirm any surviving form.

Run node scripts/discovery-development.mjs for all 1,242 synthetic runs. [Totals and every sole wrong answer](discovery-development.json) cover 23 curves, three deterministic error patterns, two starts and three policies plus all six ordered pairs for a uniform baseline. Each run costs three readings. This is a new development exercise and does not replace the previous two-reading 324 cases. A correct unique result here means a family label, not recovery of the exact coefficient.

| Subsequent measurements | Unique right on generated families | Unique wrong on generated families | Unique wrong outside all families |
| --- | ---: | ---: | ---: |
| Separation then spread | 47/72 | 4/72 | 4/54 |
| Ascending remaining | 53/72 | 0/72 | 28/54 |
| Descending remaining | 47/72 | 4/72 | 5/54 |
| Uniform enumeration | 294/432 | 16/432 | 74/324 |

The initial fixed menu on the same measurements produced no sole wrong answers in these runs. Expanding it introduces new false identifications. The power and logarithmic families can be hard to distinguish under perturbation even with a fixed reference. Test fixture mismatch retained: a voltage of 1.7 fits input 2 for slope .7, not input 3. At 3 the expected reading is 2.4. The originally failed case now explicitly checks rejection. No policy is approved.

### Source and destination of a learned rule

Catalogue 289 reports transfer reversals between agents. Catalogue 880 distinguishes passage from whole-document retrieval. Keep destination, evaluator, evidence location and exclusions explicit for every comparison. A gain in answer quality can mask coverage loss (863). Preserve source disagreements down to table and sign conventions (506). Execution alone is insufficient to establish a physical law (857).

## Versioned origin coverage at each question facet

The document graph study [793](handoff/literature/045-transfer.md) reports lost query context on drill-down. The Q15 pattern in 795 risks counting a cross product. In research_memory with facets, group matching current claims by their existing review class and count distinct active source versions and conservative dependency components before truncation. Count inactive versions separately. Track overlap between reviewed and conflict groups without joining claim pairs. Prefer pointers adding unseen groups under the existing five-item limit, then preserve ledger order for ties. Show the omitted and represented counts. The group definition includes potential links via other sources. It cannot establish independence or turn a matching phrase into a valid premise. A withdrawal leaves an auditable warning. The production recall ranking is unchanged.

### Transfer reversals

Run node evaluation/transfer-audit.mjs to regenerate [method comparisons](transfer-audit.json) from the earlier synthetic tables. Compare exact rate ratios by integer cross multiplication. Distinguish each tie direction and missing pairs, avoiding a conversion from rank correlation (797). All five strict comparisons of correct unique rates reverse from initial to generated families. The sixth ties at both ends. All five strict comparisons of sole wrong rates also reverse between generated and outside families, with one initial tie. A separate comparison of five excerpt methods has zero reversals across the nine strictly ordered pairs on case versus cluster and case versus span coverage. Check levels as well as ordering (767). An independent Python reconstruction from all 1,242 synthetic rows reproduced both sets of five reversals. These are correlated development results, without an inferential sample of independent methods.

## Propose a missing link for review

[755, 778 and 793](handoff/literature/045-transfer.md) distinguish co-occurrence, a candidate path and experimental evidence. The optional research_memory.bridge input takes left, right, via (one to three candidate intermediates) and context (one to four required phrases). Each term must be distinct without token containment. For example, use voltage and heat with current as a proposed intermediate and dry chamber as shared context. There is no automatic translation, negation resolution or entity linking.

The engine checks direct co-mentions and both sides separately in current, case-sensitive memory. Any direct match including warnings, unresolved side, attribution-only evidence, missing side or truncated reviewed window prevents a proposal. For up to 25 pairs per intermediate, require distinct claim nodes and disjoint conservative source groups. Re-audit both citation sets and retain the exact protocol pins. The first qualifying pair yields a question, alternatives and a test requirement. This supplies no prediction, approval, automatic execution, or novelty or independence guarantee. The separate test protocol must specify its own competing predictions, measurements and conditions. Its existing dependency checks hold the plan when evidence changes. Integration tests cover unchanged storage on read, withdrawal, missing links, duplicate origins, context, direct references and budget overflow.

Batches 046–048. Record result overlap even when citation identifiers differ. Keep forecast cutoffs separate from retrospective labels. A reference-only benchmark still needs a check that independently retrieved material would reach the same evaluator. Compare proposals with equal observation budgets and count exclusions alongside reported outcomes.

Batches 049–052. Audit F1 under specified aggregation before comparing papers (776, 788). With shared averaging weights, concavity of the harmonic mean gives a necessary upper bound. A lower bound follows from H(p,r) ≥ p+r−1 on the unit square. Under unknown aggregation report alternative calculations without inferring a transcription error. Predictions of future co-mentions do not validate a mechanism (764). Keep generated statistics out of observed evidence even if they look plausible (773).

On development cases use a single parameter across all readings under a separately declared instrument bound. The check in evaluation/shape-consistency.mjs inverts each measured interval and intersects coefficient ranges. It records the two measurements defining incompatible extrema. It assumes an exact reference and settings, gives numerical slack, and keeps overlapping descriptions distinct. It is a diagnostic only, never a fit to update frozen forecasts. Run node scripts/discovery-development.mjs | node scripts/shape-audit.mjs for docs/shape-sensitivity.json. Three exposed error bounds, all policies including all six ordered draws, repeated settings across policies. Under the simulator bound .003, 54 of 75 remaining wrong unique answers come from a kink beyond the last observed level. Checking only span retained 342 correct and 51 wrong, versus 270 and 9 for the intersection. The span check was chosen after seeing failures. All 84 previously correct registered cases lost unique status under the coefficient check because the more general descriptions overlap. This prevents using fewer remaining errors alone as a success criterion.

Revision audit. Supply {before,after} under research_memory.revision using the clause schema. Use current version pins for both. Renumbering cannot erase a loss, replacing a statement is a deletion plus an addition, an empty revision cannot improve binding retention. Lost statements still need review even if removing them was justified. The audit neither rewrites memory nor learns from self-ratings. See 2511.05498v1 §§3.3,4.1.2 and Table 2 for the distinction between an optimization signal and a separate assessment.

Equation audit. Use the input member of docs/variational-crosscheck.json on stdin to python3 scripts/equation_audit.py. In the restricted autonomous polynomial class, compare stated acceleration F, derivative of the signed potential V in the integrand (y')²/2 + V(y), and k² P′P for a proposed nonconstant curve obeying y′ = k P(y). Coefficients are ordered by ascending degree, with fractions given as strings. Check roots of P for unreachable finite boundary values by local uniqueness. Other boundary conditions remain unverified. In 2601.01262v1 III.2.2 the three laws are respectively y³+y, −y³−y, y³−y. The audit is conditional on the transcription and derivative of the proposed curve. It does not parse arbitrary mathematical text, solve boundary problems or confirm minimization. Exact substitution prevents a visually similar curve from settling conflicting assumptions.

### A later report may revive an older result

Read 662, 671 and 665 with the [publisher correction](https://www.nature.com/articles/s41586-023-06734-w) to the underlying study. Do not count links to the same study as replications or accept the last publication date as a correction policy. The study and its revised interpretation must remain attributable. Similarly 90 describes a human audit disqualifying the apparent winning score.

Optional research_memory.checkRepeats compares active references for supported claims with *historical* matching statements backed by changed, corrected or retracted source versions, even under another node key. Preserves exact case, signs and numbers, folds whitespace and Unicode canonical equivalents. Reports current possible dependence separately, counts before display truncation and also reports currently eligible scientific claims. Dates and dependence are leads, never a semantic ruling. One source might change without affecting this particular statement.

In the synthetic pulse fixture the primary changes from 22/32 for all circuits to 18/31 on one bench. A cached general lesson loses eligibility. A later survey repeats 22/32 and stays pending. Explicit approval can still make both incompatible reports available. The diagnostic continues to flag the repeat at that point. It cannot catch paraphrases or unrecorded old claims, change the reviewer's decision, or verify novelty. No production deployment.

### A closed inventory of reportable facts

Catalogue 182 separates the supplied context from a smaller set of required statements. The optional research_memory.answerScope accepts independent required and answer arrays of clauses at evaluation only. Supplying no required facts explicitly is permitted. Missing input errors, while empty denominators produce null rates. Recheck all required bindings under current memory. A stale scoring key suppresses rates and raises INVALID_INVENTORY even if the answer omits the stale claim. Keep raw differences. Report exact statement recall, required statements with current matching bindings, all output binding rate and extra statements separately. Even extra claims with valid bindings need review. Matches use normalized wording, not IDs. The caller must independently freeze the key, isolate it from generation and supply the complete clause decomposition. This action cannot verify those conditions. No automatic scientific acceptance.

### Which structural ambiguities matter?

References 415 §3.2.1, 427 Eq. 1, 403 Fig. 3 and 440 §5. A topological ordering makes any loopless directed acyclic adjacency strictly upper triangular, so eigenvalues alone tie all such graphs. This concerns the printed metric before any undocumented transformations. The adjustment audit now returns a comparison of the registered fully observed DAGs. Edges present on one side only are counted separately from reversals. A common skeleton plus identical unshielded colliders defines a Markov equivalence group. Lists are restricted to the submitted rivals, not a search over all graphs. The criterion can disagree even within such a group, e.g. a common cause versus a mediator. For each equivalent pair the endpoints of reversals identify possible single-target distinctions under ideal assumptions, not operational steps or finite-sample promises. Any declared latent node disables that grouping while preserving the earlier conditional adjustment audit. No intervention is executed.

Separate simple-path enumeration checks all same-skeleton pairs over 543 labelled four-node DAGs and yields 185 equivalence classes. The existing 3,072 adjustment queries still agree. The independent implementation does not validate a proposed graph against nature. Reports should preserve both the missing-family problem and metric ambiguity, even when all software tests pass.

## Which outcomes are countable?

Catalogue 496, Table 4 reports 26 percent with a denominator of 20. The new auditRate uses exact integer bounds and allows either midpoint tie convention. It requires the aggregation regime. A multi-run mean cannot be treated as one binary sample. Checked 5,050 small combinations against direct enumeration. Section 5 of 500 also shows why the time-zero starting state and exposure to calibration need their own fields. In 396, correct abstentions can hide refusing all the answerable questions. Use decision coverage with each class-specific error. Neither aggregate success nor provenance alone is a scientific verdict.

## Are the gains from moving the excerpt?

Following the matched-start warning from 500 and the targeted/random comparison in 147, evaluation/excerpt-control.mjs enumerates legal line- and word-aligned windows at the same UTF-16 lengths in the same documents. Starts are independent with replacement and may clip endings. Exact integer mask counts preserve dependence between required spans covered together by a single window. Reproduce with node evaluation/excerpt-control.mjs /path/to/recovery-root. The observer receives only a copy after the choices are fixed.

All 458 baseline selections agree with the archive. Fully random line starts yield an expected 59.26 complete cases, primary fixed 98.16. Lock all unchanged quotations and the primary, randomize only nine changed slots, and the expectation is 267.106 complete cases or 267.024 with word starts, against 267 original and 275 bounded. This tests placement conditional on chosen cases and lengths. It neither removes post-selection bias nor shows generalization. Preserve all 13 remaining incomplete cases. No runtime change or new holdout.

## Multiplicity of explanations

Following 441 §§4.1.4–4.3 and 498 §7.2, patternAudit reruns the same exact portfolio optimizer with one representative per identical forecast vector, gain range and scientific target group. It reports the groups, both coverage counts on that scale, cost, proposed settings and whether the plan changed. It leaves the original estimand and all IDs in place. In a three-pattern example, repeating one response 2–6 times makes the original selector pay two units instead of one for identical coverage of distinct patterns. Opposite groups with identical forecasts remain unresolved. This is sensitivity to representation, not Bayesian inference. Before adopting approximate learning, compare against exact mixtures (441, Eq. 26) and bound possible distinct outcomes by the remaining population (499).

## Does the improvement depend on the scorer?

Reviews 11, 262, 382, 397 and 728 motivate keeping a fixed case roster and rescoring each output under each evaluator. Run node evaluation/crossed-replay.mjs /path/to/recovery-root. It verifies the v13 receipts, freezes both versions of the selected excerpts, isolates inputs and hashes the versioned verdicts with case, reference and output identities. Any absent answer or missing verdict blocks attribution. This describes fixed outputs only. It cannot recover changes in decisions that might have occurred under live feedback.

On the exposed synthetic archive, a deliberately permissive any-hit diagnostic saturates at 288 on both outputs. The actual all-required metric gives 267 then 275, eight gains and zero losses. Comparing the initial permissive score to the later strict score would misleadingly suggest 13 losses. Those 13 are unresolved under both strict readings. See docs/crossed-replay.json. The permissive score has no acceptance role.

## From stage scores to joint coverage

Reviews 41, 779 and 958 motivate auditing the same observations through all stages. jointBounds in scripts/audit-arithmetic.mjs uses the intersection bounds on binary sets without assuming independence. With unknown outcomes the lower limit treats them as failures and the upper treats them as possible passes. Inputs need a declared common roster. Unknown or different cohorts block calculation. Conditional denominators need separate treatment. Verified sharpness on all 512 triples of masks on three cases.

On archived v13 the five marginal counts are 697, 697, 671, 671 and 671. Without links they allow 619–671 spans retained throughout. Matching actual receipts gives 671 and shows where the loss occurred. This is a span result, distinct from 267 whole cases. When describing autonomy, report who supplied the question, method, readings, decision and repair, alongside the evidence connecting them.

## What a score means

Catalogue 21 exposes a scale discrepancy, 781 a change of outcome and horizon, and 716 an incorrect composite that also hides a failed condition. In scripts/measurement_audit.py, quantities compares explicitly aligned subject, metric, cohort, horizon and unit. Keep each source, version, location and precision. Approximate values admit a diagnostic ratio only. Compare a correction as a new pair. The checker cannot establish source independence or infer aliases. objectives separately reports an interval of weighted ratios, arithmetic compatibility, and every required minimum, including zero-weight terms. All checks leave scientific status unverified. On the printed inputs of 716 Figure 4, the exact score is 407/400 and the second condition fails. The regression grid uses 361 synthetic cases with different targets. This is an offline transcription check, with no parameter learning and no change to acceptance.

Protocol members and execution inputs may declare ancestorSHA256s, a sorted list of at most 64 distinct upstream item digests, empty for an original observation. If enabled, declare for both partitions in full. Include known transitive parents. Shared digests, including the observation itself, force a common dependency cluster, which cannot cross partitions. A changed receipt goes to review. Unknown or concealed ancestry cannot be recovered by this check. Legacy records remain readable without a claim of independence. See review 710 on dataset names, unique stimuli and repeated trials.

## Physical constraints and discretization

A declared transformation must act on both the input and the response. Preserve the quantity measured, its domain, numerical scheme and step length. The derivations in literature/078-transfer.md and scripts/symmetry_audit.py give exact development checks. Counting free coefficients with and without a reflection tests whether a constraint was implicit. The oscillator separates phase area, the original energy and a step-dependent quadratic invariant. It would be incorrect to treat these as interchangeable checks on a scientific simulator. Reproduce with `python3 scripts/symmetry_audit.py` and compare to `docs/symmetry-audit.json`.

## Separate the forecast from the name of the law

Section 8 of catalogue 737 motivates crossing the law family and the range of observed inputs. The four-level synthetic roster and original tolerance are unchanged. Reproduce with `node scripts/discovery-development.mjs | node scripts/probe-transfer.mjs`. On an archived stream, the replay verifies the candidate list against the current protocol, fixes every prediction, then joins the omitted setting from other exposed orders in that same deterministic panel. No additional attempt enters the protocol. All 1,242 schedules reuse 69 panels, including duplicate orders, so the rows are not independent.

Of 525 singletons matching the generator family, 36 miss the omitted probe, all extrapolations. Of 135 wrong singletons, 39 hit within tolerance and 96 miss. Even restricted to the exhaustive uniform schedules the counts are 24 misses with the right name and 26 hits with the wrong name. In the full replay, 54 unobserved bends were labelled linear and all 54 missed. The omitted probe is a useful falsifier, yet passing it is insufficient to identify a mechanism. See docs/probe-transfer.json for all discrepancies. No threshold or promotion changed.

## Who returned for the second measurement?

The question raised by reviews 115, 158, 262, 682 and 985 is what can be concluded if only selected observations return. The new [paired audit](../evaluation/follow-up.mjs) retains the roster, separates gains from losses, checks the supplied outcome version and horizon, and calculates sharp logical ranges for missing later verdicts. It refuses missing baselines, duplicate IDs and incompatible comparisons. A zero denominator has no rate. Labels are declarations, not proof that an instrument did not change.

Run `node scripts/follow-up.mjs /path/to/recovery-root` for [the synthetic comparison](follow-up.json). The strict same-archive replay retained 267/267 prior successes and recovered 8/21 earlier failures with 13 still incomplete. Hiding all 21 later results for those failures leaves the same perfect retention, yet anywhere from 267 to 288 total successes is then consistent with the observations. This is an illustration of selective follow-up. It measures no elapsed-time effect. A three-case exhaustive test verifies bounds against every completion of all 216 possible panels.

## Generate equations and freeze a challenge set

Set `scaling.induction` to `{"kind":"SPARSE_RESPONSE_V1","fitIds":["x0","x1","x2"]}` on a V3 scaling protocol with measured settings, positive tolerances and a fixed reference. Supply distinct, available development members named after the observations. Register at least two affordable checks in addition to the three to eight specified fitting inputs. This mode excludes the older single-point generator and uncertain shared gain. Existing protocols retain their previous behavior.

The existing protocol registration, execution and next-observation actions expose [bounded induction](../src/director/induction.mjs). The director proposes real-valued coefficients on products and pairs of dimensionless linear, inverse, logarithmic, root, rational and hinge terms, plus a fitted power. Knots come from the declared grid. Reject ill-conditioned fits, nonpositive outputs and training residuals outside the registered tolerances. A rejected fit only rules out the estimated coefficients. This is neither a search over all functions nor a confidence interval.

Use the returned induction object for the setting and fittedOnIds. After the fit, pin its forecastSHA256 to every new execution. The digest commits to the training receipts, ordered coefficients and numerical forecasts. A wrong condition, version, fitting lineage, setting, cost or evaluation input stops induction. Scoring new observations only eliminates candidates. Identical numerical vectors count once for experimental design, with all underlying explanations retained. Select by separated forecast pairs per cost, preserving the budget for two tests, with log spacing as a tie-breaker. Even a single remaining expression is unverified. Protocols remain subject to exact scientific memory pins and operator review. Test with `node --test test/induction.test.mjs`.

## Durable synthetic series and feedback

Use a new local file and archive directory. This is a finite, opt-in synthetic worker.

```sh
node scripts/science-lab.mjs init-study demo.sqlite vault '{"method":"sensor","samples":10,"regime":"stationary","seed":3,"policy":"feedback"}'
node scripts/science-lab.mjs run-study demo.sqlite vault
node scripts/science-lab.mjs status demo.sqlite vault
```

The CLI also supports tick, pause, resume, backup and restore to a fresh local path with a trusted receipt. An interrupted run-study can restart at the same path. Each of 1–32 specimens has a separate predeclared protocol. One tick reserves a setting, another records a simulated reading. The worker checks the procedure, prior decisions and source bindings on resume. Backup failure retries the pending state. The general worker cannot execute a study. The three fixed adapters are sensor, oscillator and flexure. Only the oscillator uses an ideal physical law. The other two are illustrative response functions. These do not validate real instruments or structural designs.

Each normalized series has a supplied anchor and three fitting measurements followed by two different challenges. The anchor is given to all policies, excluded from measured cost. No challenge result changes the fitted expressions. The last two settings can depend on earlier results. A trial writes a versioned source, an insufficient-evidence claim and a dependent lesson. All start pending. Procedural priorities use only earlier completed trials' probe identities and failure indicators within the same study. They do not import unreviewed assertions into answers. Corrections, withdrawals or rejection of the linked result hold further work. The worker cannot adjudicate an invalidation.

Run `node scripts/study-development.mjs` to reproduce [the development ledger](study-development.json). Spacing uses frozen forecast separation and spacing, coverage breaks ties in favor of less sampled settings, feedback ranks by (failures + 1)/(visits + 2) and reserves the first challenge of every fourth specimen for exploration. A failure means every original expression missed at that probe. Priority is a heuristic. Each comparison checks identical fit receipts and forecast hashes and charges five units per arm. The evaluator sees the scenario. Selection receives no generator parameters. Ten seeds cover all ten possible challenge locations for a narrow simulated bias. Drift moves it after five specimens. Each clean control uses one seed per method.

| Scenario | Specimens per arm | Spacing conflicts | Coverage conflicts | Feedback conflicts |
| --- | ---: | ---: | ---: | ---: |
| Clean | 30 | 0 | 0 | 0 |
| Stationary | 300 | 60 | 60 | 240 |
| Moving | 300 | 60 | 60 | 138 |

There were 9,450 readings across 1,890 trials. In the moving series, feedback found 99 departures missed by coverage and missed 21 found by coverage. It detected only 48 of 150 in the second half. All 1,182 missed detections across arms are indexed in 579 rows. Detecting a departure establishes neither its cause nor the true model. These deterministic series share a design and measurements. There is no independent sample, noisy field validation, transfer between domains or scientific acceptance.

## Responding to stale priorities and retrieving methods

Select `"policy":"adaptive"` at initialization. If a setting that previously rejected every frozen candidate later leaves at least one candidate, the next specimen rebuilds the priority window from the entire contradictory specimen. A null outcome does not trigger it. The reservation records the triggering observations, specimen indices and the full preceding receipt history digest. Old claims are retained. Earlier measurements and rankings are still verified on restart. In noise, one such change can be accidental and discard useful signal.

Run `node scripts/study-development.mjs --adaptive` for [all four arms](study-adaptive.json). This repeats the same controls and checks fit and forecast identity under all four policies. Do not add these repeated rows to the earlier study as independent evidence. Each arm has 630 specimens and 3,150 measurements. Adaptive detected 0/30 clean controls, 240/300 stationary departures and 159/300 moving departures. After the move this was 69/150, up from 48/150. It uniquely detected 36 and lost 15 relative to feedback, with 126 missed by both. Each of the 1,383 misses across policies is indexed. The code has no access to the known movement time when selecting a probe. This deterministic test is favorable to forgetting because it has no random noise.

Run `node scripts/detail-development.mjs /path/to/recovered-archive` for the final exposed selector. This needs the original archived files outside the repository. The script verifies the source set and applies both policies before scoring. See [the comparison with rejected iterations](detail-development.json). Using the same 458 source selections for 288 cases, at most two original substrings per document and 480 characters per substring:

- Archived replay recovered 267 complete cases. The previous bounded policy recovered 275.
- The rejected broad layout heuristic recovered 270, losing five required items. Limiting replacement to opening publication material recovered 278, but also replaced one preface with an unhelpful passage about formatting. Both diagnostic logs are preserved.
- The final specific policy retains the original first quote and protects quantitative or qualified introductions. It rejects competing, hypothetical or layout-only candidates. Three secondary replacements recovered method or scope details. Complete cases reached 278 with no lost required spans. Total excerpt characters changed from 208,045 to 208,024. Ten cases still miss evidence. All 24 repetition controls remained complete. The number-matching stress test still retrieved only four relevant extras across its 28 variations.

This is an optional selector. The exposed scores do not measure accuracy of answers, inference or publication quality. Engineering regression checks verify ledger arithmetic separately in `scripts/test_study_ledgers.py`.

## Read-only synthesis and next questions

The local CLI includes synthesis at the end of `run-study`. To read saved results without taking measurements, writing state or attempting an upload, use:

```sh
node scripts/science-lab.mjs report-study demo.sqlite vault
```

The research agenda exposes the same read-only view. A restored copy regenerates the report from verified protocol records. Incomplete specimens contribute to spent cost but do not contribute conclusions. Repeated panels are grouped by method, conditions, supplied reference and the exact set of input and result measurements with units. The report retains all topic, claim, source, forecast and receipt references. It never treats different panels as independent replications. Exact prediction vectors may differ by rounding and are not by themselves evidence that the models are distinguishable.

A failed challenge provides settings and receipts for a separate calibration check. A joint conflict without a single decisive reading raises a model-class question. Several surviving laws require a setting where at least two prediction intervals are separated beyond floating-point resolution. Otherwise the proposed action is to expand the design. A single candidate is still unverified and gets a proposed new-setting prediction. Follow-ups are ordered for review and cannot execute under an exhausted registration. If a result is withdrawn, rejected or corrected, the report withholds all panels and questions because later decisions could depend on it. The audit trail and costs remain visible.

The exercise validates bounded, recoverable operation with synthetic measurements. It cannot establish open-ended causal discovery, accuracy on a new domain, trustworthy calibration on real data or independent scientific acceptance.

## Contextual extraction in the local cycle

On 24 December, the local extractive profile gained an opt-in two-pass selector. The earlier specific selector was a preview. To use the new path, pass `{TITAL_LOCAL_EVIDENCE:'context-v1'}` to `webAdapter('free', options)` and use the resulting adapter with `cycle`. The option is for non-neural local extraction only. Search and fetch remain separate I/O. The development worker replaces both with synthetic responses, disables external connections and passes no model credentials.

The core first validates each fetched URL, publication date, size and parent. It records snapshots and source corrections in fetch order. The new path buffers the verified snapshots before extraction. Only the first ordinary quote per distinct source body can give other sources vocabulary within the same research question. There is no chaining of suggested replacements. A peer supplies no votes or evidence text. The original source must contain every final quotation. The main quote is retained. A second slot can recover a concrete acquisition, group assignment, competing change, calculation or quantity from complete sentences. The policy abstains on incompatible alternatives. One short source with no direct query match gained a design passage through multiple terms from the same peer. Claims and citations are still reviewed independently.

### Reproduction and results

Use a recovered archive with the five historical v13 directories and matching exposed datasets. Use a new output path outside the repository. Never publish the input snapshots or private working directories.

```sh
node scripts/context-replay.mjs /path/to/recovered-archive /path/to/new-output
node scripts/context-score.mjs /path/to/recovered-archive /path/to/new-output
node scripts/retention-stress.mjs
node --test test/contextual-evidence.test.mjs
```

The [ledger](context-development.json) records source, worker, scorer and split digests, plus each gain and loss. The worker sees a stripped fixture without expected answers. The scorer separately checks prior raw receipt digests, identical search and fetch traces, identical selected passages, unchanged primary excerpts, excerpt budgets, grounding, review status and exact matches in final citations. The questions were used during development. Hiding the labels from the worker does not make this an independent test.

| Exposed set | Previous specific preview | New run through citations |
| --- | ---: | ---: |
| Development | 32/36 | 36/36 |
| First holdout | 36/36 | 36/36 |
| Second | 70/72 | 72/72 |
| Third | 70/72 | 72/72 |
| Fourth | 70/72 | 72/72 |

The older archived pipeline retained 267 complete cases. Compared with the 278-case preview, 11 source selections changed in 10 cases, recovering 15 required spans without losing any. All 697 required spans reached citations. Total excerpt characters fell from 208,024 to 207,255. The excerpt count rose from 781 to 782 within the same maximum of two 480-character spans per document and the same 18,000-character passage cap. All 458 synthetic fetches and 576 search calls were local. No network or model attempts. The 53 sources without required-span annotations contributed 52 quotes under either policy. There is no label for their relevance, so these counts do not establish precision.

### Failures kept visible

An early contextual selector displaced a reported appendix measurement and a warning about an uncalibrated scan in two synthetic telescope counterexamples. The revised guards preserve both. The corresponding test also checks negative results and withdrawals. An initial duplicate-count test counted only duplicate text, missing repeated URLs across two searches. The assertion now independently accounts for both. Repetition controls retained both readings in 24/24 cases. The matched-number stress test retained the original method in 24 cases, kept four relevant extras and selected no irrelevant candidate. Two slots can still omit a third fact.

The English lexical rules cannot resolve general meaning, common acquisition or causal validity. Extracted claims stayed low confidence, insufficient and pending human review. No acceptance threshold, historical failure, live profile default or deployment changed.

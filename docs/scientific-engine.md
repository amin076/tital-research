# Scientific research engine: implemented controls and evaluation boundaries

This change extends the existing Tital director, specialist roles, evidence workflow, stores and budget accounting. It is not a replacement project. The exact starting point is commit `4d2c0412a1e49bc8c2d47312fe29840f803d0b4f` (the previous retention-evaluation PR). Production main is a separate version.

## Architecture

1. A persisted director selects unresolved questions and bounded corrective work. Provider reservations, restart recovery, pause, admission review and retry delays remain authoritative.
2. Retrieval selects exact source passages within the existing 18,000-character context and two 480-character quotation limits. Definitions, scope, quantitative contrasts and contrary evidence must share that same budget.
3. The provenance registry gives each source a stable URL identity and immutable content/date/origin revisions. Different hosts are not a declaration of independence. Known copies and shared study/data origins are grouped conservatively. Positive independence requires an operator review bound to current source versions.
4. Claims, hypotheses and lessons form a versioned dependency graph. Changed source content, correction/retraction notices, newly recognized shared origin, revised assessments and rejected observations propagate review requirements through descendants.
5. Only current, reviewed and dependency-valid memory enters factual recall. Equivalent observations from another run retain their individual receipts without creating a new scientific version. Repetition cannot clear a rejection or correction. Legacy approvals lacking versioned dependencies require renewed review before the first planning call.
6. The supervisor records procedural feedback separately from scientific lessons. Repeated unproductive work causes a persisted cooldown. A failed request or missing evidence never becomes proof that a hypothesis is false. A corrective run records candidate findings and waits for review of their relationship to its original target.
7. Immutable experimental protocols register methods, implementation identity, conditions, units, numerical predictions, independent data partitions, availability dates and budgets. Successful execution is checked separately from conformance and numerical agreement. Every execution remains scientifically `UNVERIFIED`.

The model is not permitted to approve its own factual memory. Self-management means choosing, resuming, recording and proposing corrections within the existing review and budget boundaries. Runtime learning changes reviewed memory and procedural scheduling; it does not train language-model weights or rewrite deployed application code.

The free/local path retains every distinct accepted quotation up to the core's existing eight-finding limit. With the normal three-source and two-excerpt budget this allows all six excerpts to reach the report. Equivalent quotations are matched only after NFC and whitespace normalization, and retain every source citation; case-sensitive scientific units remain distinct. The model-generated claim contract still allows at most three claims. This reporting correction adds no source, extraction, context or model-call allowance.

Continuation uses the same conservative quotation identity. Similar wording and equal numerical values cannot erase a changed unit, condition or negation. Earlier lossy novelty fingerprints are not used as authoritative duplicates; full historical claim text remains available, and the new bounded excerpt history has an explicit format version. Near paraphrases can therefore receive another examination instead of being silently suppressed.

## Source and memory lifecycle

An observation has a source ID and version. A finding refers to those exact versions; a derived hypothesis or lesson also refers to exact parent memory versions. Original observations and operator decisions are retained.

When a source changes, its dependent nodes become `NEEDS_REVIEW`. They immediately leave trusted recall, even if the new document produces no extractable quotation. A bounded `MEMORY_CORRECTION` task retains the original research conditions. Replaying the same notice or repeatedly asking for the next task does not create duplicate tasks.

A correction is not a declaration that the original scientific claim is false. The next run may provide candidate replacement findings. An operator must evaluate their relationship to the original claim, propose the revised memory version with its evidence/dependencies, and review that exact version. A stale positive approval cannot revive old knowledge. Negative review of an older observation remains possible and quarantines affected newer memory for review.

Historical report approval and current reuse eligibility are different fields. Reports show `currentValidity` from current source/dependency state while preserving the original `humanStatus` and review history.

Lineage reviews are also versioned judgments. The latest explicit review for an exact source-version pair supersedes the earlier judgment while preserving every receipt. Changing a reviewed relationship in either direction invalidates the dependent interpretation and its descendants. An independence assertion cannot override identical content, explicit common-origin hints or a conflicting current dependency path.

Each proposed memory version captures its lineage basis, and each approval captures the basis actually reviewed. A pending, never-approved, non-quarantined proposal whose relationships were unknown may complete its first lineage review before its first approval. This exception cannot clear an earlier rejection, quarantine or superseded review. Equivalent content replay does not adopt a new lineage basis; repairing an invalidated interpretation requires a genuinely revised proposal and review.

Review scope is explicit. Ordinary `SCIENTIFIC_CLAIM` approval retains the configured reviewed-independence requirement. The optional `SOURCE_PROVENANCE` scope permits an operator-reviewed attributed-source account, including a statement that two reports share one origin. It does not certify independent corroboration. Such approval still requires active exact source versions, resolved applicable lineage, valid dependencies and a current reviewable memory version. Scope, captured/current basis and basis match accompany recall. The reviewed-origin count is conservative: zero means unresolved, one means explicitly reviewed shared origin, and two is a lower bound established by a reviewed independent pair, not a census of every source's origin.

That restricted scope follows every mandatory dependency. A derived claim or lesson cannot gain unrestricted scientific approval from a source-provenance-only premise. It can instead receive explicit source-provenance review and retain that restriction in recall. Old unscoped descendants are excluded and queued for review; changing a parent's review scope cannot resurrect their earlier approvals. The effective inherited scope is reported separately from the immutable scope originally recorded on each review.

## Controls

The private REST and MCP interfaces share the existing authenticated administrator boundary. Shared-report guests cannot access topic-wide memory or scientific controls. Existing report sharing remains available.

The table below describes the authenticated HTTP MCP transport and REST actions. The local stdio MCP transport also exposes read-only memory and registered next-observation inspection. Its run reports use the same current-validity annotation, preserving historical approval without implying that retracted evidence is reusable. Scientific mutations remain on authenticated HTTP MCP/REST or the explicit-operator CLI path; enabling legacy stdio editing does not create scientific approval tools.

| MCP tool | REST action | Purpose |
|---|---|---|
| `research_memory` | `/api/memory` | Current validity, source versions, correction queue and optional complete history |
| `research_source_notice` | `/api/source_notice` | Record an identified correction/retraction with exact source version |
| `research_lineage_review` | `/api/lineage_review` | Review shared or independent origins against current versions |
| `research_memory_revision` | `/api/memory_revision` | Propose a replacement version; does not approve it |
| `research_memory_review` | `/api/memory_review` | Review a specified memory version |
| `research_autonomy` | `/api/autonomy` | Enable/pause a topic manager and set bounded control settings |
| `research_plan_next` | `/api/plan_next` | Explain and persist next work without a provider call |
| `research_continue` | `/api/continue` | Execute up to 20 bounded cycles for one enabled topic |
| `research_register_protocol` | `/api/register_protocol` | Register conditions, methods, predictions and data partitions |
| `research_record_execution` | `/api/record_execution` | Record a receipt and check metadata; does not execute arbitrary code |
| `research_next_observation` | `/api/next_observation` | Select a registered discriminating numerical observation per declared cost |

Schemas are strict and exposed by MCP. Mutations use exact version numbers and event IDs where relevant. Repeated identical events are idempotent; reused event IDs with different scientific content fail.

The web report panel displays memory/version counts, pending review, manager status and the next task. Administrators can enable/pause the manager, run one free-profile cycle and read the complete history. The existing report review interface displays historical approval separately from current validity; attributed-source scope is labeled separately from independent corroboration. Specialized lineage, scoped approval and memory-revision operations are available through the API/MCP/CLI. The web's existing Approve button retains ordinary scientific approval; it does not silently choose attributed-source approval.

CLI control example (use a real topic ID returned by the existing `topic` command):

```sh
node src/director/cli.mjs science state.sqlite research_memory '{"topicId":"CO-...","includeHistory":true}'
node src/director/cli.mjs science state.sqlite research_autonomy '{"topicId":"CO-...","enabled":true,"paused":false}' operator
node src/director/cli.mjs science state.sqlite research_plan_next '{"topicId":"CO-..."}'
```

Enabling a manager stores intent; it does not create a new background process. The existing worker or a requested continuation cycle must run. `watch` can drive the existing worker; live mode retains the explicit paid-call opt-in. This development round runs only synthetic I/O and makes no paid model call or production deployment.

## Protocol boundaries

The planner ranks unmeasured contrasts among hypotheses consistent with every conforming development attempt that identifies input data. It returns the development attempt IDs and compatible hypothesis IDs for audit. A single remaining prediction or a conflict among all predictions requires review. These states do not confirm or refute a scientific explanation. Evaluation values never constrain the set. Successful observation IDs still count as measured and all recorded attempts consume budget. Re-register a new protocol for different assumptions or corrected inputs.

Selection experiments can pass a fitted template profile to selectExcerpts. Build it only from trusted, independent prior clusters. The default local adapter does not fit or load one. Exposed replay showed no benefit across rounds.

The protocol registry rejects overlapping development/evaluation IDs, clusters and exact artifact hashes. Execution receipts check method identity, implementation hash, conditions, metric/unit, data version/partition, future information and fitting outside development. Attempts, including failed ones, consume their recorded budget. Restored receipts, derived assessments, event histories and accumulated costs are revalidated before reads or writes.

The implementation can detect mismatched registered metadata. It cannot infer that an externally supplied implementation hash truthfully describes the claimed method, or that a measurement is scientifically valid. Such results remain `UNVERIFIED`, including when the numerical prediction agrees.

Next-observation selection uses the number of registered hypothesis pairs separated by more than twice the tolerance, divided by declared cost. This is an explicit bounded heuristic, not a calibrated probability or general expected information gain.

## Research decisions and acceptance

The recovered research contains a catalogue of 1,000 distinct arXiv records with recorded reading-depth or exclusion labels and 186 unique structured source reviews. Fifty-one source identities overlap. The recorded depths do not claim full-paper reading or reproduction, and these artifacts do not establish that 1,000 applications or repositories were tested. The research plan has 15 development packages. Their implementation and validation limits are tracked individually in `scientific-capabilities.json`; an independent local audit resolves all 75 research references to 64 existing ledger identities.

The first 72 retention cases and the two subsequent 72-case rounds are now exposed development/regression data. Both subsequent acceptance attempts failed; their frozen applications, assigned denominators and raw results remain preserved. In the latest failed round, required-span auditing found 172 annotated spans, 167 surviving passage/candidate construction and only 117 selected and cited. This identifies pair selection as the main measured retrieval loss in that exposed set. It is a development diagnosis, not evidence of fresh acceptance.

A separate author prepares each new set of 72 questions and 18 event-contract scenarios without seeing the new implementation. Application/scorer, data identities and acceptance thresholds must be frozen before opening it. Source-retention scoring runs the actual free/local profile with synthetic search/fetch and no model, network, cloud, or paid fallback. The behavior runner tests actual JSON and SQLite restoration. The failed round's lineage and memory behavior defects have a separately recorded development repair; only a fresh run can establish the next acceptance outcome.

An exact quotation establishes anchoring, not a correct scientific inference. Retention rates are not answer accuracy. Passing an engineering test does not validate financial returns, bridge damage detection, causal mechanisms or arbitrary scientific reasoning.

The final report must retain both passes and failures, source/dataset/evaluator identities, all assigned cases and costs, and any unresolved deployment gate. Do not merge or deploy solely because a source-retention number improves.

## Reproduction

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm test
node evaluation/run.mjs --repo . --dataset /path/to/holdout.json --out /new/output-directory
node evaluation/behavior.mjs --repo . --dataset /path/to/engine-behavior-holdout.json --out /new/behavior-output-directory
```

Full emulator coverage uses the existing `scripts/test-director.sh` workflow. A clean local run without the emulator explicitly skips its four existing cloud tests. The GitHub workflow can run those against an emulator and validate the staged runtime image; this is separate from production execution.

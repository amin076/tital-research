# Tital Research director

Use Node 24 from the repository root. The existing scheduler, provenance checks, SQLite history, claim review and retry policy run every cycle. The general CLI uses no ticker, filings, market feed or financial provider. It retains the internal company ID field for storage compatibility. Never mix a legacy database with a general one.

## Reproduce an offline cycle

```sh
npm ci --ignore-scripts
npm test
npm run director -- init output/science.sqlite FIXTURE
npm run director -- topic output/science.sqlite Circuits "Does doubling resistance halve current?" "Hold resistor terminal voltage fixed"
npm run director -- gate output/science.sqlite on
npm run director -- tick output/science.sqlite
npm run director -- status output/science.sqlite
```

The fixture always describes a synthetic circuit, even if another topic is typed. Its two documents come from one simulated family. Expect an inconclusive result and pending review. No provider traffic. For the following commands use the printed IDs. Each command is prefixed with `npm run director --`. DB denotes your SQLite file.

| Command | Purpose |
|---|---|
| `dossier DB TOPIC` and `run DB RUN` | Inspect gaps, hypotheses, lesson candidates and the full provenance of an attempt |
| `gap DB TOPIC "Question" "Why" 5` | Queue a question, with importance 1–5 |
| `prioritize DB TOPIC GAP 4` | Change importance without bypassing retry backoff |
| `hypothesis DB TOPIC '{"statement":"Current halves","prediction":"50% decrease","falsifier":"Different ratio","question":"What ratio is measured at fixed voltage?","author":"Amin"}'` | Register a falsifiable human hypothesis and its own test |
| `measurement DB TOPIC GAP '{"initial":4,"final":2,"tolerance":0.01,"actor":"Amin","source":"Bench log"}'` | Register a held-out final/initial ratio and absolute ratio tolerance for this question |
| `gate DB on` or `gate DB off` | Require human release of newly generated tasks. Existing pending tasks still need a decision |
| `decide DB TOPIC GAP APPROVE "Amin" "In scope"` | Approve or REJECT a proposed follow-up |
| `review DB RUN CLAIM REJECT "Amin" "Check terminal voltage"` | Record feedback. Only supported claims allow APPROVE |
| `lesson DB TOPIC RUN APPROVE "Amin" "Repeatable method"` | Approve or REJECT a proposed lesson |
| `recall DB TOPIC "current ratio"` | Show the context retrieved for planning |
| `watch DB 300` | Poll every 300 seconds while the process runs. Work is due-date driven |
| `pause DB`, `resume DB`, `topic-pause DB TOPIC`, `topic-resume DB TOPIC` | Control subsequent ticks |

## How the director adapts

Planning gets up to five approved supported findings ranked by normalized term overlap, five latest approved method lessons and three recent reviewer corrections in the topic. These are hints and never new evidence. Rejecting a finding withdraws the cycle's lesson and schedules a challenge. Strategy selection explores then scores novelty and human feedback. This is retrieval and policy adaptation. It does not update model weights or demonstrate improved accuracy. Validate improvement on held-out questions against frozen memory before claiming a gain.

The planner issues separate primary and counterevidence searches. The extractor must quote dated page snapshots. Pattern discovery records confounders. An operator hypothesis can replace the primary theorist. A competing explanation is optional. A designer checks conditions and distinguishability. Verification and citation audit are separate model calls. A numeric disagreement can block support. The director queues gaps for later ticks and allows human claim review. Search, inference and review roles share a model by default. Model agreement cannot establish truth or source independence. Test designs are proposals. No model-generated experiments or code execute. Measurement checks apply only to the registered ratio, not arbitrary equations.

## Live configuration

Use TITAL_GEMINI_MODEL and PARALLEL_API_KEY. For local developer access only, set TITAL_MODEL_BACKEND=developer and GEMINI_API_KEY. Cloud runs use Vertex ADC. Use a fresh database. Topic details, evidence and memory may leave the machine. Use public, non-sensitive research inputs. Keep the database private. Reviewer names are local audit labels, not authenticated identities.

```sh
npm run director -- init output/live.sqlite LIVE --enable-paid-calls '{"tasksPerTick":1,"maxSources":2,"dailyCalls":40}'
npm run director -- budget output/live.sqlite '{"dailyTokens":200000,"taskTokens":100000,"dailyUnits":500}'
```

Add a topic and run one tick before enabling watch. Use `configure DB '{"dailyCalls":30}'` for call limits. UTC daily counters are per database. Weighted units are internal quotas. Optional `prices DB JSON` accepts positive integers dailyMicros, perMillionTokensMicros, searchMicros and fetchMicros in millionths of a single currency. Set conservative maximum prices for both input and output including any pricing tiers. Without these settings no currency cap is applied. A UTF-8 allowance plus output and framing is reserved before inference and reconciled to provider totals. Unknown outcomes retain their reservation. Cost is an estimate, not an invoice or hard provider guarantee. Check provider-side limits too.

The local SQLite writer serializes one tick at a time. Review between ticks. If a worker crashes, restart with the same path. Keep backups and monitor database growth. Source dates, ambiguous quotes and invalid outputs can block progress. The CLI does not migrate, deploy or stop legacy cloud services.

## Google Cloud deployment contract

Use the same director and image for local and production work. The cloud command
`general` sets production mode, forces Vertex credentials, routes storage to
`firestore:research`, and skips all legacy market scheduling. Existing jobs
keep their original routing unless explicitly switched. Set TITAL_DIRECTOR=general
on the general job for scheduled ticks and TITAL_WORKSPACE to a stable workspace
identifier. Its value defaults to research. Set DATABASE=research-memory,
GOOGLE_CLOUD_PROJECT (or PROJECT_ID), GOOGLE_CLOUD_LOCATION (defaults to global),
and a Vertex-supported Gemini model ID in TITAL_GEMINI_MODEL. Use the job's
service identity with Firestore read/write access scoped to the database,
Vertex prediction access, and access to the specific Parallel secret. Enable the
Vertex API and inject PARALLEL_API_KEY from Secret Manager. Never use the
developer key on the job. Set an execution timeout sufficient for a full tick,
a single worker and zero job retries. The existing financial deployment script
is not an activation command for general research.

The image accepts these arguments after its entrypoint. A new demo workspace
must be used for fixtures. Commands never overwrite an existing store.

```sh
general init FIXTURE
general topic Circuits "Does current halve?" "Fixed terminal voltage"
general tick
general status
```

Local administrative commands can use `firestore:NAME` in place of DB with
Application Default Credentials. Reviewers need trusted CLI access. Production
refuses local file storage. For a new live workspace use `general init LIVE --enable-paid-calls`
with explicit task limits, then configure budgets before adding research.
No automatic migration of legacy records or SQLite data occurs.

The generalDirectors collection is isolated from director/current, publicMarket
and legacy history. Each workspace holds a transactionally fenced five-minute
lease. Each checkpoint updates the owner and stores compressed state and run
chunks with content digests. A second writer backs off. A crashed worker leaves
its reservations intact. The next tick after lease expiry archives the interrupted
attempt. Run IDs are accessible through the topic dossier and 'run' command.
Limit compressed changes per transaction to 7.5 MB and uncompressed records
to 32 MB. Monitor Firestore reads, writes and size. The model budget does not
include database charges. Read-only local HTTP endpoints remain file-based.

## Validation and integration tests

A new Google ADK LlmAgent and isolated InMemoryRunner execute each model role.
The transport permits a single generation per reservation. Ten role contracts
and two Parallel contracts use strict Zod validation before scientific review.
Parallel supports MCP in production and REST in development. A separate stdio entrypoint exposes a local MCP
server. Failed schema checks retain billed usage and cannot advance to findings.
Use `bash scripts/test-director.sh` with Java 21 to run the full suite including
the pinned local Firestore emulator. Vertex and Parallel HTTP responses are
mocked. No cloud credentials or paid calls are needed.

## MCP and release

Run `node src/director/mcp.mjs DB` over stdio with one trusted database path.
The default tools are research_status, research_questions, research_recall,
research_run, research_memory and research_next_observation. Run reports preserve
historical approvals and separately expose current memory validity. The two
scientific inspection tools are read-only; scoped approval and lineage mutations
use authenticated HTTP MCP/REST or the explicit-operator CLI. See the
[scientific-engine guide](scientific-engine.md) for version and scope semantics.
Enabling TITAL_MCP_EDIT=1 permits research_topic and
research_hypothesis. TITAL_MCP_EXECUTE=1 permits research_tick and can spend
money on a live store. Leave both off for untrusted clients. Human approval
and budget changes remain outside the model's tool list.

The director uses the official Parallel MCP endpoint for production web_search
and web_fetch. TITAL_SEARCH_TRANSPORT can be mcp or rest. Supply PARALLEL_API_KEY
through the worker secret environment or explicitly enable TITAL_PUBLIC_SEARCH=1
for public topics only. Probes use a fixed public physics query, request at
most two documents and one Vertex plan. Search and retrieval share the
existing budget guard in regular cycles. Probes run separately during release.
The job's general-bootstrap command creates a paused LIVE workspace only if
missing. Subsequent releases preserve its state. Confirm limits, provider
access and the approved topic before resuming recurring work. A failure of
a live probe is reported separately after deploying the general image.

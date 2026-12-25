# Tital Research

The existing research director now accepts general scientific topics. Start with the [general director guide](docs/general-director.md). New CLI databases use the general workflow and no financial data adapters. The financial pilot, historical examples, and cloud deployment remain separate. Live general research has been tested with mocked providers only.

## Scientific memory and corrective research

The general director now connects immutable source revisions, source-origin review, versioned knowledge dependencies, bounded corrective scheduling and registered experimental protocols. Source changes remove affected knowledge from trusted recall while preserving its history. Exact quoted findings retain their citations and scientific unit distinctions. Pause, rejected tasks, review requirements and budgets remain authoritative after restoration.

See the [scientific-engine guide](docs/scientific-engine.md) for the existing web panel, REST/MCP/CLI controls and reproduction commands, and the [15-package capability matrix](docs/scientific-capabilities.json) for implemented controls versus unmeasured scientific claims. Source-retention evaluation and state-transition tests are separate; neither establishes scientific truth or real-world research quality. Enabling the manager stores a setting and requires the existing worker or an explicit continuation cycle to execute work.

The [dated development checkpoint](docs/scientific-engine-results-2026-12-22.md) preserves both failed fresh retrieval attempts and the latest functional/behavior receipts. Retrieval acceptance is still blocked; this draft does not enable deployment or paid calls.

## Legacy financial pilot

An evidence-governed research prototype extracted from the design and selected code of [Tital](https://github.com/amin076/tital). First application: fundamental financial research. The original film-production repository is not modified.

**Status:** offline manual and autonomous workflows and guardrails tested; live adapter implemented but NOT executed against Gemini/Parallel in the build environment. No actual investment conclusions or performance claims. The fixture has entirely fictional data. Not a production platform or trading system.

## Autonomous Research Director (new in v0.2)

The director turns an operator-managed watchlist into a persistent research program. It schedules the most important due knowledge gaps across companies, uses the existing evidence pipeline, challenges claims, preserves provisional knowledge and asks a reflection agent for additional unknowns and falsifiable hypotheses. Hypotheses receive their own adversarial research task. It measures new document/claim discovery to adjust source strategy over time; it does **not** retrain itself, publish autonomous final conclusions or trade.

Quick demonstration (no credentials or dependencies, entirely fictional data):

```sh
npm test
npm run demo:director -- output/example-director.json
npm run director -- status output/example-director.json
```

The demo runs three simulated dates for three invented companies. It persists results, generates a new knowledge gap and hypothesis from contradictory evidence, schedules a hypothesis test on the next simulated day, and retains the counterevidence. Choose a new output filename for each demonstration.

For new research databases use the [general workflow](docs/general-director.md). For existing financial databases, the director CLI requires explicit TITAL_ENABLE_MARKETS=yes to run a tick. Existing scheduled deployments and standalone workflows are unchanged.

A private read-only local API lets Tital or a later dashboard inspect status, company dossiers, and findings. Set `TITAL_RESEARCH_API_TOKEN` to a randomly generated secret of at least 32 characters, then run `npm run director:api -- output/research.json 8787`. It binds only to `127.0.0.1`; use a bearer token for `/v1/status`, `/v1/companies/{id}`, `/v1/runs` and `/v1/runs/{id}`. No cloud deployment is included.

**Architecture, algorithms, known limitations and staged GCP deployment plan:** [docs/autonomous-architecture.md](docs/autonomous-architecture.md).

## What it does

```
Research objective → questions → human review → source discovery → human review
→ exact-source extraction + quote validation → human review
→ claims → independent semantic challenge → human review
→ deterministic provenance audit → report
```

The application owns IDs, state, review decisions, links, and source hashes. AI roles propose questions, sources, excerpts, claims and challenge results; a deterministic reporter publishes only approved claims. The fixture is a scripted simulation, not an LLM test or a substitute for a human.

### Upstream reuse

The bootstrap script imports only the 18 source modules and upstream license needed by the live integration from Tital commit `666cbd93f7db15882ce88379fff67375df2d47aa`. It copies selected files into `vendor/tital` and records their origin; it does not copy film/script/scene/shot/visual code. The live search calls the actual `discoverSourcesWithParallelMcp` service. Claim generation calls the original `generateClaims` service with a new financial model caller, reusing its schema checks and evidence-reference mapping. Original ADK runtime error handling and JSON parsing are reused. The upstream ResearchQuestion schema retains its legacy `filmBriefId` field as a compatibility alias for the new research project ID. The extraction implementation is deliberately replaced: the program requests content from Parallel's Extract API and validates an exact quote against the retrieved document before recording evidence. Review decisions and audit in the new core are newly implemented for finance; they are not represented as the original Tital code.

## Quick offline demo (no dependencies or credentials)

Requires Node.js 22 or newer. From this folder:

```sh
npm test
npm run demo
```

The report and complete provenance state are written under `output/`. The fixture demonstrates one supported reported revenue claim and one rejected volume explanation. Open `examples/demo-report.html` for the pre-generated visual report. No network or paid model call is made by this demo.

## Live research (integration not yet verified)

Prerequisites: Git, Node.js 22+, network access, a Google Cloud project with Vertex AI and access to the configured Gemini model, Google ADC, and a Parallel API key. The existing Tital MCP integration is reused for search; it may have its own access/auth requirements. Do not commit credentials. Parallel and Vertex may charge for calls. Review provider terms and data retention before using commercial or confidential datasets.

```sh
npm run bootstrap
npm install
```

If a local Tital clone already contains the pinned commit, `npm run bootstrap -- C:\\Physics\\tital` can copy it without downloading from GitHub. The bootstrap itself still invokes a local Git fetch. On Windows PowerShell, configure:

```powershell
$env:GOOGLE_CLOUD_PROJECT = 'YOUR_PROJECT_ID'
$env:GOOGLE_CLOUD_LOCATION = 'global'
$env:GOOGLE_GENAI_USE_VERTEXAI = 'true'
$env:PARALLEL_API_KEY = 'YOUR_KEY'
gcloud auth application-default login
gcloud auth application-default set-quota-project YOUR_PROJECT_ID
```

Run from the project root (example company, not a recommendation):

```powershell
npm run live -- init output/bhp.json BHP 'Investigate recent reported operating and financial drivers using primary and independent evidence' 2026-12-16
npm run live -- step output/bhp.json
```

At each review gate inspect the complete local JSON file. Explicitly review every pending record by its printed ID, for example:

```powershell
npm run live -- review output/bhp.json RQ-REPLACE_WITH_REAL_ID APPROVE Amin 'Relevant and falsifiable'
npm run live -- continue output/bhp.json
npm run live -- step output/bhp.json
```

Repeat review and step until `COMPLETE`. Use `REJECT` with a reason when appropriate. Contradicted, mixed or insufficient claims cannot be approved. A complete run with all claims rejected is allowed and reported. Source retrieval deliberately fails on missing publication date, URL mismatch, inconsistent metadata, oversized document or missing verbatim evidence. To recover from such a failure, retain the failed state and start a new run with a narrower objective/source selection (no automatic repair in this version). Export:

```powershell
npm run live -- report output/bhp.json output/bhp-report.md
```

One operator/process must control each legacy standalone financial state file; that path has no concurrent-writer locking. The general director's stores have their own locking and transaction controls. The legacy as-of date filters source publication dates, not historical versions. Historical evaluation requires a versioned point-in-time dataset. The full-text snapshots are stored locally; check licensing and retention obligations. `output/` and `vendor/` are git-ignored. Model configuration comes from the pinned upstream model constant, not the ChatGPT model used to author code.

## Legacy financial pilot: acceptance and limits

- Exact HTTPS URL and content snapshot are required before evidence is created.
- A SHA-256 digest is calculated over retrieved text and checked during the final audit. This is integrity checking, not signature verification or proof of publication time.
- Quoted text must exist in the snapshot after whitespace normalization. This does not guarantee the model's interpretation is accurate.
- All claim references must resolve to approved evidence from the same question; the verifier may identify contradictory evidence from the entire approved evidence set for that question.
- Human approval is a distinct explicit workflow action; fixture automation is labelled and the live CLI rejects fixture state.
- Publication dates are validated; sources dated after the research cutoff are excluded. A date alone is not proof the current version existed at that date.
- Structural audit is separate from semantic verification. No claim of factual truth, profitability or independent source certification is made.

**Not implemented:** quantitative/statistical hypothesis discovery and out-of-sample testing, commercial feeds/OpenBB, automated document versioning, source-family independence scoring, multiuser auth, transactional production database (local durable JSON exists), hosted React interface, model evaluation on real labelled financial claims, production deployment, and live API integration testing. The model-based challenger is advisory; it is not a genuinely independent data source.

## Files

- `src/core.mjs`: state machine, governance, deterministic validation and audit
- `src/live.ts`: ADK agents, original Tital search and claim services, Parallel extraction adapter and CLI
- `src/fixture.mjs`: labelled fictional documents and deterministic test adapter
- `src/demo.mjs`: offline demonstration
- `scripts/bootstrap.mjs`: pinned upstream extraction
- `test/core.test.mjs`: automated offline tests
- `examples/`: pre-generated demo and test output

Parallel integration reference: https://docs.parallel.ai/extract/extract-quickstart

Upstream Tital code is Apache-2.0 licensed; bootstrap preserves its license and NOTICE if present. Newly authored files are provided for Amin's review; no additional public release or licensing decision is assumed.

## Offline evidence-retention evaluation

The versioned evaluation suite runs the actual free/local research workflow on synthetic source packets with network and model calls blocked. It records document selection, exact quotes, final proposed findings, failures, budgets and persisted state. See [evaluation/README.md](evaluation/README.md) for the 72-question development/holdout design, reproducible commands and measurement limits. These scores measure evidence retention; they do not certify scientific truth or live-model research quality.

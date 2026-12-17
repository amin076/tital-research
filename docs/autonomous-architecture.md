# Tital Research Director — architecture and production roadmap

## Mission and boundary

The director operates a continuously refreshed research portfolio. It is not a chat prompt that has to be re-entered for each company and it does not trade, decide investments, or retrain or modify its own model/code. It improves the **research memory and acquisition policy**: new grounded documents, claims with provenance, uncertainty, unanswered questions, tests of hypotheses and observed research yield. Original Tital manual review remains available. The director's final claim approval remains a human action; automated question/source/evidence admission is explicitly labelled as policy, not a human reviewer.

## Implemented local flow (v0.2)

```mermaid
flowchart TD
    O[Operator: company universe and call limits] --> M[(Durable company research memory)]
    T[Clock / tick / watch] --> D[Research Director]
    M --> D
    D --> Q[Due gaps: priority and fair scheduling]
    Q --> S[Source strategy: primary / challenge / comparative]
    S --> W[Existing Tital evidence pipeline]
    W --> A[Exact snapshot / quote / hash audit]
    A --> V[Claim challenger plus hypothesis test]
    V --> P[Provisional findings: human review pending]
    V --> R[Reflection on uncertainty and missing evidence]
    R --> H[Bounded new gaps and falsifiable hypotheses]
    H --> M
    P --> M
    P --> U[Explicit human claim review]
    M --> I[Private read-only integration API]
    I --> C[Tital Studio or other research clients]
```

### Memory model

- Company identity: exchange/market + ticker, name, enable/disable flag; not an unambiguous global security identifier yet.
- Gap: exact research question, origin (baseline, operator, reflection, hypothesis), priority, uncertainty/coverage state, reason, references to parent run and claim IDs, due date, attempts, failures and run history.
- Run: strategy, stage, UTC as-of date, charged **logical adapter invocation** count, source URLs, original retrieved document content and SHA-256, literal excerpts, interpretations, proposed claims, counterevidence, verifier decision, audit, and human review. Document content is untrusted input.
- Knowledge item: normalized claim string plus all observed verdicts and run/claim IDs. Conflicting assessments remain visible, rather than replacing old ones. Normalization is exact-ish string matching, not full semantic entity resolution.
- Hypothesis: statement, prediction, falsifier, source claim IDs, test gap, assessment history. The test re-searches counterevidence and verifies the hypothesis itself; the result is tentative, not causal/statistical proof. A mix of support and contradiction remains MIXED.
- Research strategy: attempts, novel document hashes, novel normalized claim strings and failures, by strategy and company. Explore all three strategies before favoring high observed novelty per attempt; hypotheses are searched adversarially. Novelty is not a truth or quality score.

### Operational behavior

Each new company starts with five broad knowledge gaps. After each grounded run, the reflection adapter sees the current findings and references, known gaps/hypotheses, and recent knowledge. It proposes genuinely useful missing questions and falsifiable hypotheses. The application validates the schema and IDs; it never lets the model set limits, create arbitrary companies, execute code or approve final claims. A hypothesis is only admitted if its own test task can be scheduled. Repeated normalized questions, hypotheses, claims and document hashes do not create new memory entries. Duplicate document snapshots are still retained as run provenance.

The scheduler selects the oldest-served active company then highest-priority due question. Priority incorporates importance, uncertainty, waiting time, hypothesis tests and retry penalty. Partial/conflicted tasks are reconsidered sooner than provisionally supported ones. A supported claim is not proof that a broad topic is complete: even the PROVISIONAL state is scheduled for refresh. Two supporting hostnames are only a rough diversity heuristic. Freshness uses UTC date; a current retrieved document with a historical publication date is not proof of point-in-time version availability.

Default controls: 120 adapter calls per UTC day, 48 per task, 3 tasks per tick, 3 selected sources, 100 companies, 40 gaps and 20 hypotheses per company, 3 proposed items of each reflection type, 200 stored runs. Configure as appropriate, including much lower live caps for first validation. Budget reservations are durably saved **before** calling an adapter; failed invocations count. They are not dollar/token ceilings: a search adapter can execute multiple model and MCP/provider requests. Model/provider timeouts, actual token/cost tracking, cloud quotas and spending controls are required before a paid always-on rollout.

A single process owns the local state lock while making progress; snapshots are atomically replaced and fsynced. If a worker crashes, verify it has stopped before removing the stale lock. An interrupted attempt is archived and its reservations retained; it is not silently replayed. Subsequent ticks retry after backoff. The local state is a bounded developer prototype; it rewrites the entire JSON snapshot and retains source text. Keep under a private ignored directory. Storage limit stops new runs, not deletion. Back up the state and use a proper database/object store for long-running research. Pause takes effect between ticks; it does not cancel an in-flight provider request.

## Planned GCP deployment (not provisioned)

Keep the research service separate from Tital Studio, with an interface that Studio or any other authorized client can consume. For the first deployment, use a separate service account, private API, and isolated research data. Reuse an existing Google Cloud project only if its IAM, quotas and budgets can be segregated; otherwise use a dedicated project.

```mermaid
flowchart TD
  UI[Tital Studio / research dashboard] -->|authorized REST| API[Private Cloud Run API]
  SCH[Cloud Scheduler] -->|authenticated schedule| RD[Director job/service]
  API --> DB[(Firestore: companies / gaps / hypotheses / runs)]
  RD --> DB
  RD --> QT[Cloud Tasks: capped queue]
  QT --> WK[Cloud Run workers / jobs]
  WK --> AI[Vertex AI and search/data adapters]
  WK --> OBJ[(Cloud Storage: dated evidence snapshots)]
  WK --> DB
  WK --> SEC[Secret Manager]
  WK --> OBS[Cloud Logging / monitoring / budgets]
  RD --> OBS
  API --> OBJ
```

Migration sequence:
1. Validate real adapter dependencies, pinned original Tital modules, authentication, actual source search/extraction/verification and structured reflection on **one** publicly listed company. Confirm precise date/period/currency and licensed public-source access. Use explicit paid-call permission and small quotas.
2. Split the state into transactional Firestore entities (`companies`, `gaps`, `hypotheses`, `runs`, `callReservations`, `knowledge`, `reviewEvents`); key document snapshots in Cloud Storage by content hash with retention and licensing rules. Stable identifiers for data providers and securities; separate tenant boundaries. Migrate single-writer local store to atomic job claim/lease with fencing tokens, idempotent reservations and retryable stage artifacts. Use queue idempotency keys and transactional compare-and-set; never rely on in-memory lock across replicas.
3. Add provider timeouts, per-request token accounting, dollar spend guardrails, daily budget enforcement, quotas, cancellation, dead-letter handling, tracing, alerts, snapshot backup/retention, IAM/ADC, secret rotation, private access, rate limiting, API request auditing and human identity from verified auth (local reviewer strings are not authentication).
4. Deploy API and scheduled director as independently scalable services. Use authenticated scheduler invocations and time-bounded workers. Test failure recovery, overlapping invocations, data retention and eligibility. Add a watchlist/filing-event ingestion adapter and use qualified material changes to trigger refresh; the current version polls due questions only.
5. Add a financial research data layer with official filings/regulators, company investor relations, corporate actions, sector indicators, market data with licensed point-in-time feeds and structured units/periods. Then add quantitative hypothesis tests (preregistered criteria, sample and controls, time-split validation, multiple-testing controls and documented failure cases). Do not conflate a language model verdict with backtest or statistical evidence.
6. Evaluate on labelled real claims, independent human reviewers, precision/recall, citation accuracy, contradictory evidence detection, cost per useful novel finding, coverage, latency, and time to detect material events. Test against adversarial source text and prompt injection. Only expand from 1 to 5 to 20+ companies after evaluating reliability and cost. No broker/trading integration is proposed.

### Interface

The local read-only API provides `GET /healthz`, `GET /v1/status`, `GET /v1/companies/{id}`, `GET /v1/runs`, `GET /v1/runs/{id}`. The last route exposes findings and citation excerpts, not original full source documents. All non-health routes require a bearer token; loopback only. Maintain a versioned REST contract for Studio. Future authenticated write endpoints: add companies, request research, trigger refresh, review claims and pause/resume. Use workload IAM and verified reviewer identities in the cloud. MCP can be a thin optional facade over that API; it should not own the research state.

## Explicit limitations

- Offline fixture and Node tests are not a live Gemini/Parallel or external financial data test. Model logic has not been evaluated on real data. The live challenger is a separate task/role using the same configured model, not a genuinely independent model or evidence source.
- Reflection discovers additional questions/hypotheses, not every possible unknown. Source completeness, factual correctness, semantic deduplication, publisher independence, current financial data and hypothesis causality are not guaranteed. The strategy reward measures textual novelty and can be gamed by noisy data. It does not learn model weights or improve factual accuracy by itself.
- Whole-store local persistence, single writer, heuristic hostname selection, logical call caps, source archival, basic localhost read-only token API, operator-entered review labels. No hosted frontend, automatic external filing event ingestion, transactional cloud state, secret provisioning, scheduler/queue infrastructure, real financial evaluations or production deployment yet.

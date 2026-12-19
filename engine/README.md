# Titan research engine • one bounded cycle

This experimental package has no dependency on market code, tickers, filings, or the deployed scheduler. Use Node 24. Inside engine run `npm ci --ignore-scripts` and `npm test`. Tests need no credentials. A model role means a separate task, output schema and routing decision. Ten roles currently produce eleven model requests when the second search returns new documents.

## Boundaries

* The host supplies a question, an isolation scope, a model registry, a search tool, an optional trusted measurement function and a memory store. The model cannot execute code or choose endpoints. A measurement function must be a fixed, reviewed method. Never execute instructions or code from the plan.
* The model gateway selects a provider per role. Gemini Developer API, OpenAI Chat Completions, Anthropic Messages and a loopback OpenAI-compatible endpoint have HTTP adapters. Gemini here is separate from existing Vertex deployment. HTTP fixtures do not establish service availability. Raw usage metadata is preserved when supplied. Missing values are unknown. No billing reconciliation, price limits or provider failover yet.
* MCP handles external tools, independently of model selection. The optional Parallel adapter accepts structured results or JSON text containing URLs and excerpts. Check actual response formats and authentication before enabling. Search excerpts are leads. Verify original documents before publication. Unknown source families never count as independent. Host-supplied mappings must account for shared data and republication.
* SQLite persists completed runs and failed-attempt logs locally. Recall is scoped to an exact topic and scope. Only approved lessons enter future planning. Earlier gaps and measurements remain untrusted context. Keep this file private. Remote models receive supplied data and recalled context. Never share confidential records without permission.

## Wiring for a controlled trial
With a pre-authenticated MCP client and a trusted origin resolver, the host can use the following JavaScript from this directory. Supply credentials externally. This example would make billable requests.

```js
import {research} from './engine.mjs';
import {provider} from './providers.mjs';
import {parallel} from './tools.mjs';
import {openMemory} from './memory.mjs';
export async function trial({client, originFor, model, critic, scope, topic, dbPath, measure}) {
  const memory=openMemory(dbPath);
  try {
    return await research({topic,scope,memory,
      models:{default:provider(model),critic:provider(critic)},
      tools:{...parallel(client,originFor),measure}});
  } finally { memory.close() }
}
```

## Acceptance gates

1. **Research quality first.** Planner scopes the question. Search strategist proposes diverse queries. Extractor validates verbatim quotations. Pattern analyst identifies confounding. Primary and rival theorists run concurrently without seeing each other's answers. Designer specifies a discriminating test. Critic initiates counter-search. Judge considers fresh observations. Reflector proposes a new question and a lesson. Results remain provisional at best. Current tests cover scripted pendulum research and numerical quadrature. Before sign-off add original-document capture, claim-level entailment checks, semantic rival detection, quantitative uncertainty and reproducibility checks. Validate live calls and usage with a held-out benchmark across domains. Compare approved lessons against a frozen baseline before expanding recall.
2. **Autonomy later.** Add a separate priority policy with novelty, evidence value, expected cost, stop rules and human override. The reflector currently proposes work without launching another cycle.
3. **Continuous operation later.** Require durable queues, leases, recovery, per-project budgets, observability, cancellation, privacy and rollback before scheduling.
4. **Domain adapters.** Keep finance sources, terminology, market-specific measurements and data licenses outside the engine. No production migration until the engine passes the earlier gates.

## Phase one experiment • December 2026

Eight deterministic specialists now complement the ten model roles. They group host-declared provenance, compare structured assertions, compute sample statistics, flag causal limitations, run a host-registered experiment, request reproduction by a different method, index evidence and previous work, and inspect cycle quality. They are functions, not eight more model requests. The retry limit permits one additional rival on a duplicate. A scientific claim never becomes final.

The host can provide claims(evidence envelope), measure, replicate, tolerance and predictions. Predictions are fixed before measurement and matched to numerical results in the same unit. Use a common absolute tolerance only for quantities sharing a scale. Missing metadata is not evidence of independence. Different method labels do not establish independent replication. Sample standard error assumes independent identically distributed observations. Causal review flags limitations without estimating an intervention effect. Conflicts flag a contested result without rewriting the original model output.

### Reproduction

Run npm test and node bench/score.mjs. The latter reads archived local generations without network access. To rerun inference, use a separate installation of node-llama-cpp 3.22.4. Export LLAMA_MODULE pointing to its dist/index.js as a file URL and CASES containing the JSON from bench/cases.json. Run node bench/local.mjs MODEL.gguf OUT.json or node bench/downstream.mjs MODEL.gguf OUT.json. Use Qwen2.5-0.5B-Instruct Q4_K_M GGUF with SHA256 74a4da8c9fdbcd15bd1f6d01d621410d31c6fc00986f5eb687824e7b93d7a9db. CPU, temperature zero, schema-constrained JSON. The baseline preceded the duplicate retry. In downstream tests the four later roles receive controlled inputs separately. ASSIGNED=1 fixes each prediction. LOCKED=1 together with ASSIGNED also fixes the hypothesis statement and registers its quantitative target. No generation quality credit for supplied fields.

The first three attempts stopped on duplicate rivals. Each of the three isolated judgements rejected both alternatives. Exactly one label out of two was correct per case. These three deliberately simple synthetic cases are diagnostics, not a representative estimate. Retrieval returns fixed texts regardless of query. Grammar restricts quote and id selection. There is no live web search, external replication or cloud billing. Token counts are local inference meter readings for archived outputs.

The prediction-assigned trial still rejected duplicate statements in mechanics and geometry. Circuits reached reflection but had only one synthetic origin and remained insufficient. In an additional mechanics run both statements and predictions were supplied. The judge rejected both. The independent numerical check compared 4/2 with 2 and 4, flagged disagreement on the primary and returned CONTESTED. This validates a guard on an incorrect answer, not autonomous discovery. Archived results span these development iterations. Across 66 requests the local meter counted 14,524 input and 3,589 output tokens.

Production acceptance remains blocked. Evaluate a larger model on unseen, counterbalanced cases, independently curated corpora and withheld measurements. Require correct alternative discrimination, abstention on missing data and independently reproducible experiments before any scheduling.

### Comparing predictions before measurement

Both theorists must supply a numeric `ratio` (final divided by initial for the same observable and intervention) or null when unavailable. The engine retries a duplicate once if the call budget permits. The designer must return a boolean `discriminates`. A negative assessment stops the cycle, including for qualitative predictions. Model-supplied ratios and design assessments can be wrong. They do not establish logical independence or replace trusted measurements. When the host registers numeric predictions, their acceptance intervals (each ± tools.tolerance in the registered unit) must be disjoint. Evidence provenance is checked separately. Archived results predate these schema changes.

### Live Gemini benchmark

With Node 24, Python 3 and GEMINI_API_KEY supplied externally, run `node bench/gemini.mjs 2 /tmp/circuits.json` from engine. Index 0 is mechanics, 1 geometry and 2 circuits. Each run makes up to 12 billable model requests using the Flash alias. Check the recorded version before comparing runs. Inputs are synthetic and share one origin. Inspect final ratios and judge labels separately from the evidence status. Failed attempts can leave partial traces.

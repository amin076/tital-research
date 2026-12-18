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

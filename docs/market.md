# Australian equities dashboard

The main release builds the Cloud Run job, checks the existing fixture archive and publishes the Firebase Hosting page. The market path runs separately from the synthetic director. No financial data is written into director/current. The old fixture is still scheduled.

Run bash scripts/activate-market.sh once as project owner after release. Review the script before use. It enables APIs, grants the worker a single predict permission, creates a read-only rule for one public summary in the named database only if no other rules exist, and invokes the job. This can incur Vertex, Firestore and Cloud Run charges. Never paste keys or tokens. To stop new predictions remove the marketGeminiPredict role binding from research-worker. To halt all background runs pause research-v2-cycle.

The dashboard loads an embedded SEC snapshot if the public feed is unavailable. Run node src/market.mjs before a release to update that fallback. It contains the most recent comparable annual IFRS USD 20-F available in each Company Facts response, not a live share price. An issuer may have newer disclosures elsewhere. Compare year ends before comparing companies. SEC is a filing distributor, not an independent corroboration of issuer claims.

The worker checks fresh data every six hours with analysis or hourly with no model result. One Firestore reservation per UTC day protects a single batch request, including failed model requests. No second call on identical analysed facts. Gemini receives ticker and annual numeric observations only via the global endpoint. The dashboard refreshes on demand or every five minutes while visible. Research questions marked preset are written in advance. Model output is an untested hypothesis with a proposed check. No claim is automatically approved.

For diagnosis filter Cloud Run logs by jsonPayload.mode="market". FILINGS_ONLY means no confirmed analysis. REFRESH_FAILED preserves prior data. NOT_DUE means the cached snapshot is still within its refresh interval. An ANALYSED result can reuse prior output. Use generated, checked and the filing accession to distinguish them.

## Hypothesis checks

The three first hypotheses are mapped by exact text hash to human-specified tests. New model responses specify a metric and direction. The numeric test evaluates only that prediction. Additional observations come from matching IFRS USD facts in the same annual 20-F, aligned by filing date, accession, CIK and both annual periods. These are held out from the original generation prompt but not independent of the issuer. When direct retrieval fails the worker keeps the retrieval timestamp and uses a matching saved evidence set. A mismatched accession or conflicting values cannot support a claim.

The operating expense sensitivity subtracts the net impairment change as a scenario, not an audited profit reconciliation. The input test compares materials and expenses per revenue dollar, not unit prices. Working capital includes the signed cash-flow adjustments for inventories, receivables and payables. The residual equals the change in operating cash flow minus the change in profit minus those adjustments and the change in D&A add-backs. The full-coverage test is deliberately stricter than a partial contribution.

All checks passing or failing gives SUPPORTED or REJECTED for those predictions only. Otherwise MIXED or INSUFFICIENT is returned. Revisions and next questions are rule-derived and do not initiate unrestricted web searches. The public summary keeps the six most recent distinct review batches. No changes to private fixture state or the one-reservation-per-day model cap.

## Autonomous continuation

The market worker makes up to two sequential decisions per tick. It re-ranks after every result so a newly raised question competes with older questions. No extra model request is made. A follow-up can run even while SEC retrieval is cooling down. A successful Firestore conditional write persists the queue alongside its evidence. A concurrent loser cannot overwrite the winner.

A rule translates each review into a narrower, measurable subquestion. The original question is retained in origin. This is not a free-form web search. A missing or incompatible filing blocks the research branch. Missing required metrics produce an unresolved result, never zero. A branch ends after two steps, when its condition closes, or when another source is required. Reaching the limit does not answer outstanding questions.

Priority is round(abs(delta profit) / max(1, abs(prior profit)) × 100) capped at 40, plus rounded failed share × 40, plus five per decision waited capped at 20, minus ten for a second step. Ties use task ID. These are heuristic scheduling weights, not probabilities. Score components and decision order are visible on the dashboard. No user writes are exposed. A future operator control should be private, authenticated and auditable.

A stable digest of companies, reviews and follow-up observations prevents the same data from restarting the queue. A changed digest replaces the current program. Individual follow-up runs are retained for the current data version only. Earlier years are drawn from the same annual filing as the two-year comparison. The tax adjustment is not a cash tax payment. Residuals are arithmetic diagnostics, not established causal contributions.

## Public data sources

The job refreshes ASX listing metadata, RBA cash rate, ABS monthly CPI, Treasury ten-year yield, BLS CPI-U and Federal Reserve exchange rates plus IMF copper and Brent via FRED. Observation dates differ from retrieval times. An HTTP error preserves prior observations and labels them saved. These series provide market context only. Fiscal benchmarks require twelve distinct months per year. Do not count SEC distribution as separate verification of issuer disclosures. RIO is a group comparison and the Australian listed entity differs from the UK filer.

Annual data uses SEC Company Facts and filings metadata uses SEC submissions. Requests run sequentially and stop on a 403 or 429. Archive snapshots from the official SEC nightly ZIP files are collected daily at 09:23 UTC in GitHub Actions. A separate publishing job writes annual.json only on the market-data branch. Cloud Run accepts this secondary delivery for up to 48 hours, checks the issuer, accession, annual windows and date, then prefers the latest comparable filing per issuer. The fallback retains original timestamps. New notices are links and dates only. No automatic loading of full 6-K reports or of ASX announcement text.

Yahoo Finance and Bloomberg are outbound quote links and optional single-instrument CSV comparisons in browser memory. No subscription, redistribution or public data licence is assumed. The import does not update cloud research. Do not store vendor credentials in this repository.

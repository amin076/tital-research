# Australian equities dashboard

The main release builds the Cloud Run job, checks the existing fixture archive and publishes the Firebase Hosting page. The market path runs separately from the synthetic director. No financial data is written into director/current. The old fixture is still scheduled.

Run bash scripts/activate-market.sh once as project owner after release. Review the script before use. It enables APIs, grants the worker a single predict permission, creates a read-only rule for one public summary in the named database only if no other rules exist, and invokes the job. This can incur Vertex, Firestore and Cloud Run charges. Never paste keys or tokens. To stop new predictions remove the marketGeminiPredict role binding from research-worker. To halt all background runs pause research-v2-cycle.

The dashboard loads an embedded SEC snapshot if the public feed is unavailable. Run node src/market.mjs before a release to update that fallback. It contains the most recent comparable annual IFRS USD 20-F available in each Company Facts response, not a live share price. An issuer may have newer disclosures elsewhere. Compare year ends before comparing companies. SEC is a filing distributor, not an independent corroboration of issuer claims.

The worker checks fresh data every six hours with analysis or hourly with no model result. One Firestore reservation per UTC day protects a single batch request, including failed model requests. No second call on identical analysed facts. Gemini receives ticker and annual numeric observations only via the global endpoint. The dashboard refreshes on demand or every five minutes while visible. Research questions marked preset are written in advance. Model output is an untested hypothesis with a proposed check. No claim is automatically approved.

For diagnosis filter Cloud Run logs by jsonPayload.mode="market". FILINGS_ONLY means no confirmed analysis. REFRESH_FAILED preserves prior data. NOT_DUE means the cached snapshot is still within its refresh interval. An ANALYSED result can reuse prior output. Use generated, checked and the filing accession to distinguish them.

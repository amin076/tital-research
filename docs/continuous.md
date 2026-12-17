# Continuous research on one host

Use Node 24 on a local persistent volume. The .sqlite suffix selects the new backend. Existing JSON stores retain their original lock and capacity behavior. Do not rename a JSON file or share a database over network storage.

    npm run director -- init output/research.sqlite FIXTURE
    npm run director -- add output/research.sqlite Example DEMO SYNTHETIC
    npm run director -- watch output/research.sqlite 300

Between cycles the operator may add a gap, pause or review a claim using the existing CLI. Use the run ID from the company dossier for older reviews. The API supports the same database. Stop all writers before copying a backup. Keep state outside source control.

For an optional Linux supervisor, install the checkout at /opt/tital-research and provide Node 24 on the system service PATH. The deploy timer starts one tick after boot and five minutes after each exit. Use either the timer or watch. Before enabling the timer provision a fixture database using the commands above and place it at /var/lib/tital-director/research.sqlite with private permissions under the service's StateDirectory. The service template targets fixtures only. Verify ownership, journal output, free space and timer behavior on the target host. No units are installed by the tests.

## Failure model

A SQLite transaction in the sibling .writer file excludes other writers during provider calls. Never remove this file during operation. The OS releases ownership on exit. A separate database commits budget reservations and results. A restart marks interrupted attempts and defers their retry. A provider may still have processed an interrupted request. There is no distributed lease or exactly-once billing guarantee.

Each new cycle loads at most five recent runs plus interrupted work, reserving room under maxRuns for the cycle. All historical runs remain addressable. maxRuns should exceed tasksPerTick. Disk usage, observations and the company state grow over time. The API list is unpaginated. Monitor storage and review backlog. The scheduler checks due work and idles when paused, out of budget or up to date.

## Evidence and open risks

Baseline 36590ea had 38 passing offline tests. The continuous tests reopen storage on 205 simulated days, revisit the first review, and terminate a separate process at provider dispatch. These measure recovery and retention, not model quality or uptime. Run npm test and both demos. After bootstrap and dependency installation, run node --import tsx scripts/check-adapter.mjs to check the pinned upstream import and claim mapping without provider traffic.

Human rejection now removes that observation from the active knowledge assessment. Previous hypothesis assessments, strategy rewards and pre-upgrade JSON reviews are not retroactively recomputed. New observations can reopen an issue. Claim keys preserve financial punctuation but do not infer semantic equivalence.

The BHP test uses two manually transcribed disclosures from one issuer. It checks scope, date, range and units. It is not independent corroboration, autonomous extraction or a historical backtest. Before live use, test model and extraction responses, record actual charges, enforce provider limits and validate source lineage. Evaluate discovery against blinded missing facts and contradictions, scoring correct new gaps, unsupported suggestions, resolved gaps per dollar and repeated errors against a fixed baseline.

## Review-driven follow-up

Rejection now reopens directly dependent questions and marks hypotheses for a fresh test. The old assessments remain visible. Only new assessments determine the new verdict. This does not propagate through arbitrary indirect dependencies. Review triggers respect pauses and failure cooldowns. Each run records its selection score, prior state, due date and review trigger.

Coverage is evaluated separately for each claim. Supporting citations from the same host, nested hosts, identical documents or repeated excerpts cannot alone earn provisional coverage. Distinct publications are still unverified. Ownership, translations and paraphrased syndication require additional lineage checks.

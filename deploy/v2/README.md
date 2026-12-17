# Research pilot on Google Cloud

Use an authenticated Cloud Shell checkout of this revision. Inspect the Terraform plan output and use a project administrator with permissions to manage project IAM, Firebase, services and billing budgets. Accept the Firebase terms in the console if this account has never done so. The bootstrap requires Bash, Terraform 1.10–1.x, Node 22+, jq, OpenSSL and gcloud. It checks project ID, expected number, billing and application default credentials before changes.

    bash scripts/bootstrap-cloud.sh

Choose an alert recipient, the three-letter billing currency and a positive monthly alert amount. DEPLOY creates billable resources. Budget mail at 50%, 80% and 100% is advisory. No automatic financial cutoff exists. Review Monitoring and Billing delivery, quotas and retention. The worker uses at most one task per invocation, 60 logical calls per UTC day, one CPU and 512 MiB. The timer fires every five minutes even when research is idle. The container contains only synthetic fixtures. It cannot call Gemini or Parallel.

## Ownership and rollout

The existing project, existing billing link and versioned private state bucket stay outside Terraform. State can contain operational email and identifiers. Keep it private. Terraform provisions the named database, private archives, secret metadata, registry, isolated job, signed identity exchange, scheduler, Firebase site, monitoring and budget. A random integrity key goes directly to Secret Manager version 1 outside Terraform. Preserve that version to verify existing memory. Never overwrite it or commit credentials. Deletion and replacement plans are rejected. Existing resources with colliding names should be inspected and imported explicitly. Do not destroy or recreate data to solve a conflict.

The initial run stages the registry and secret, builds a digest, applies the paused environment and tests init, tick, signed memory read, probe upload and public demo revision. Then it enables and dispatches the timer and checks for a new successful execution. Only then is the legacy tital-cycle timer paused. The old bucket and history remain unchanged. No old SQLite data is migrated. New Firestore memory starts separately. The demo is illustrative and never reads private research. The worker stores current compressed memory and atomic history references in Firestore and immutable per-run JSON in the private bucket. The size guard fails closed at 850000 compressed bytes. It does not yet support paid providers, live human review of archived cloud runs or unlimited retention.

After successful bootstrap, merge the reviewed PR into main. Only the named release workflow on main can exchange GitHub OIDC tokens. It tests, builds, deploys by digest and checks the worker before publishing Firebase Hosting. A worker smoke failure attempts a rollback. A hosting failure requires a release retry. Use manual workflow dispatch to retry the same revision. Changes to IAM or Terraform require an administrator to rerun bootstrap. CI validates plans offline and cannot grant itself extra project permissions. Do not run bootstrap concurrently with a release.

## Verification and pause

    bash scripts/verify.sh
    gcloud scheduler jobs pause research-v2-cycle --project=tital-research-234612f6c9 --location=australia-southeast1
    gcloud scheduler jobs resume research-v2-cycle --project=tital-research-234612f6c9 --location=australia-southeast1

Pausing does not cancel in-flight jobs or eliminate storage charges. The absence alert can fire during an intentional pause. If bootstrap fails, inspect both timers before retrying. Run the same command from the same revision after correcting billing, IAM propagation or API errors. Never rerun the old project creation script.

Bootstrap builds the seven-file runtime context with regional Cloud Build. The default build identity needs permission to write to the research repository and read the staging bucket. A failed submission stops deployment. GitHub releases still build directly on the GitHub runner.

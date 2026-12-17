# Isolated Google Cloud fixture pilot

Run from an authenticated Cloud Shell checkout. Use a new project and a billing account you are authorized to link. This creates billable infrastructure in Sydney. No model, API key, public endpoint or upstream film project is used.

    gcloud billing accounts list --filter=open=true
    export P=tital-research-$(openssl rand -hex 5)
    echo "$P"
    bash deploy/gcp/provision.sh "$P" BILLING_ACCOUNT_ID

Keep the printed project ID. After linking, retry the same project with just the first argument if IAM propagation delays the build. If linking alone failed, link the printed project in Billing first. The script checks project labels and bucket ownership. The job uses a bucket-scoped identity. Scheduler receives invocation access only to the job. The build uses the default compute identity with run.builder. Review inherited permissions in your organization.

    gcloud scheduler jobs pause tital-cycle --location=australia-southeast1 --project="$P"
    gcloud run jobs executions list --job=tital-director --region=australia-southeast1 --project="$P"
    gcloud logging read 'resource.type="cloud_run_job" AND resource.labels.job_name="tital-director"' --project="$P" --limit=20
    gcloud scheduler jobs resume tital-cycle --location=australia-southeast1 --project="$P"

Pause before maintenance. Wait for active executions to finish. Pausing stops scheduled runs but retained storage and images can still incur costs. Check logs for successful job completion and increasing total when work is due. A successful scheduler dispatch alone does not prove that a job completed.

Every five minutes a fresh container checks due work. Idle cycles log status. A generation precondition protects snapshot replacement. The pilot supports a single 64 MiB SQLite snapshot and synthetic data only. Overlapping, failed or oversized writes leave the previous committed object intact. Do not use this write model with paid providers. Live workloads need transactional reservations, worker leases, bounded costs and separate document storage.

Run npm test and bash deploy/gcp/check.sh before deployment. The shell check stubs gcloud and tests the packaged import and failed-tick path. It cannot prove IAM or real service availability.

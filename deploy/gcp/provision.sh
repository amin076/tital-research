#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
project=${1:?Supply a dedicated tital-research project ID}
account=${2:-}
region=australia-southeast1
job=tital-director
schedule=tital-cycle
[[ $project =~ ^tital-research-[a-z0-9]{5,14}$ ]] || exit 2
bucket=$project-state
worker=director-worker@$project.iam.gserviceaccount.com
caller=director-clock@$project.iam.gserviceaccount.com
gc(){ gcloud --quiet --project="$project" "$@"; }
if [[ -n $account ]]; then
  [[ $account =~ ^[A-Z0-9]{6}-[A-Z0-9]{6}-[A-Z0-9]{6}$ ]] || exit 2
  gcloud projects create "$project" --name="Tital Research" --labels=app=tital-research
  gcloud billing projects link "$project" --billing-account="$account"
fi
[[ $(gc projects describe "$project" --format='value(labels.app)') == tital-research ]]
[[ $(gc billing projects describe "$project" --format='value(billingEnabled)') =~ ^(True|true)$ ]]
gc services enable run.googleapis.com cloudscheduler.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com iam.googleapis.com storage.googleapis.com compute.googleapis.com logging.googleapis.com
number=$(gc projects describe "$project" --format='value(projectNumber)')
[[ $number =~ ^[0-9]+$ ]]
for sa in director-worker director-clock; do
  gc iam service-accounts describe "$sa@$project.iam.gserviceaccount.com" >/dev/null 2>&1 || gc iam service-accounts create "$sa"
done
if ! gc storage buckets describe "gs://$bucket" >/dev/null 2>&1; then
  gc storage buckets create "gs://$bucket" --location="$region" --uniform-bucket-level-access --public-access-prevention
fi
[[ $(gc storage buckets describe "gs://$bucket" --format='value(projectNumber)' --raw) == "$number" ]]
gc storage buckets add-iam-policy-binding "gs://$bucket" --member="serviceAccount:$worker" --role=roles/storage.objectUser
gc projects add-iam-policy-binding "$project" --member="serviceAccount:$number-compute@developer.gserviceaccount.com" --role=roles/run.builder --condition=None >/dev/null
context=$(mktemp -d)
trap 'rm -rf "$context"' EXIT
cp deploy/gcp/Dockerfile "$context/"
mkdir -p "$context/src/director"
cp src/core.mjs "$context/src/"
cp src/director/{cloud,model,engine,sqlite,fixture,coverage}.mjs "$context/src/director/"
gc run jobs deploy "$job" --source="$context" --region="$region" --service-account="$worker" --set-env-vars="STATE_BUCKET=$bucket" --tasks=1 --parallelism=1 --max-retries=0 --task-timeout=180s --cpu=1 --memory=512Mi
gc run jobs add-iam-policy-binding "$job" --region="$region" --member="serviceAccount:$caller" --role=roles/run.invoker
execute(){ gc run jobs execute "$job" --region="$region" --args="$1" --wait; }
if ! gc storage objects describe "gs://$bucket/fixture.sqlite" >/dev/null 2>&1; then
  execute init
fi
execute tick
execute status
action=create
gc scheduler jobs describe "$schedule" --location="$region" >/dev/null 2>&1 && action=update
gc scheduler jobs "$action" http "$schedule" --location="$region" --schedule='*/5 * * * *' --time-zone=Etc/UTC \
  --uri="https://run.googleapis.com/v2/projects/$project/locations/$region/jobs/$job:run" \
  --http-method=POST --oauth-service-account-email="$caller" --message-body='{}' --max-retry-attempts=0
gc scheduler jobs describe "$schedule" --location="$region" --format='table(name,state,schedule)'

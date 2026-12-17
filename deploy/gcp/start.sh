#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
command -v gcloud >/dev/null
accounts=$(gcloud billing accounts list --filter='open=true' --format='value(name)')
[[ -n $accounts ]] || { echo 'No accessible open billing account.'; exit 1; }
mapfile -t ids < <(sed 's|^billingAccounts/||' <<< "$accounts")
echo 'Choose an existing billing account in this session only.'
select billing in "${ids[@]}"; do
  if [[ -n $billing ]]; then break; fi
done
[[ -n ${billing:-} ]] || exit 1
project=tital-research-$(openssl rand -hex 5)
echo "Project $project in Sydney. Cloud Build, storage, images, logs and scheduled compute can incur usage charges."
echo 'Synthetic data only. Check every five minutes. No paid model calls. No fixed billing cap.'
read -r -p 'Type DEPLOY to provision: ' confirmation
[[ $confirmation == DEPLOY ]] || exit 1
echo "Save this project ID: $project"
bash deploy/gcp/provision.sh "$project" "$billing"
echo "Inspect executions at https://console.cloud.google.com/run/jobs/details/australia-southeast1/tital-director/executions?project=$project"

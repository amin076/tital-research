#!/usr/bin/env bash
set -euo pipefail
umask 077
cd "$(dirname "$0")/.."
P=tital-research-234612f6c9
R=australia-southeast1
B=$P-tfstate-v2
mode=${1:-install}
[[ $mode == install || $mode == --resume ]] || exit 2
gc(){ gcloud --quiet --project="$P" "$@"; }
for c in gcloud curl jq openssl node; do command -v "$c" >/dev/null || { echo "Missing $c"; exit 1; }; done
tf_bin=$(bash scripts/terraform-bin.sh)
echo "Terraform 1.12.2: $tf_bin"
number=$(gc projects describe "$P" --format='value(projectNumber)')
[[ "$number" == 891170111945 ]] || { echo "STOP: verify numeric project identifier before WIF setup: $number"; exit 1; }
[[ $(gc billing projects describe "$P" --format='value(billingEnabled)') =~ ^(True|true)$ ]] || { echo 'Billing unavailable'; exit 1; }
gc auth application-default print-access-token >/dev/null || { echo 'Configure application-default credentials in Cloud Shell first'; exit 1; }
if [[ $mode == --resume ]]; then
  TF_VAR_image=$(gc run jobs describe research-v2 --region="$R" --format=json |
    jq -er '.spec.template.spec.template.spec.containers[0].image // .template.template.containers[0].image')
  [[ $TF_VAR_image == "australia-southeast1-docker.pkg.dev/$P/research/director@"* && ${TF_VAR_image##*@} =~ ^sha256:[a-f0-9]{64}$ ]] ||
    { echo 'Could not verify existing image digest. No changes made.'; exit 1; }
  echo "Reusing existing research-v2 image: $TF_VAR_image"
fi
echo "Existing project $P in Sydney. Synthetic traffic only. Hosting publishes a demo. Cloud services incur charges."
echo "This installs main-branch GitHub deployment access, an email alert and a five-minute timer."
read -rp 'Operations email: ' TF_VAR_email
read -rp 'Billing currency code (e.g. AUD): ' TF_VAR_currency
read -rp 'Monthly alert amount in that currency (integer, not a spending cap): ' TF_VAR_budget
[[ $TF_VAR_email == *@*.* && $TF_VAR_currency =~ ^[A-Z]{3}$ && $TF_VAR_budget =~ ^[1-9][0-9]*$ ]] || { echo 'Invalid inputs'; exit 1; }
export TF_VAR_email TF_VAR_currency TF_VAR_budget
echo 'After verification the existing tital-cycle schedule, if active, will be paused. Old data is retained.'
read -rp 'Type DEPLOY to apply: ' confirm
[[ $confirm == DEPLOY ]] || { echo 'Cancelled'; exit 1; }
gc services enable serviceusage.googleapis.com cloudresourcemanager.googleapis.com storage.googleapis.com
if ! gc storage buckets describe "gs://$B" >/dev/null 2>&1; then
 gc storage buckets create "gs://$B" --location="$R" --uniform-bucket-level-access --public-access-prevention
fi
[[ $(gc storage buckets describe "gs://$B" --raw --format='value(projectNumber)') == "$number" ]]
gc storage buckets update "gs://$B" --versioning --public-access-prevention --uniform-bucket-level-access
tf(){ "$tf_bin" -chdir=infra "$@"; }
tf init -input=false -reconfigure -backend-config="bucket=$B" -backend-config=prefix=v2
tf validate
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
apply(){
 tf plan -input=false -lock-timeout=120s -out="$tmp/plan" "$@"
 tf show -json "$tmp/plan" > "$tmp/review.json"
 jq -es 'length==1 and (.[0]|(.format_version|startswith("1.")) and .errored==false and
    ((.resource_changes//[])|type=="array") and all(.resource_changes[]?; (.change.actions|type=="array" and length>0)))' "$tmp/review.json" >/dev/null 2>&1 ||
    { echo 'Invalid Terraform plan JSON. Apply stopped before checking deletions.' >&2; exit 1; }
 jq -e 'all(.resource_changes[]?; (.change.actions|index("delete"))==null)' "$tmp/review.json" >/dev/null ||
    { echo 'Deletion or replacement blocked' >&2; exit 1; }
 tf apply -input=false -lock-timeout=120s "$tmp/plan"
}
# Check real budget access before any new build.
apply -target=google_billing_budget.monthly
if [[ $mode == install ]]; then
apply -target=google_artifact_registry_repository.images -target=google_secret_manager_secret.integrity
versions=$(gc secrets versions list research-integrity --format='value(name)')
if [[ -z $versions ]]; then
 openssl rand -hex 32 | gc secrets versions add research-integrity --data-file=-
fi
[[ $(gc secrets versions describe 1 --secret=research-integrity --format='value(state)') == ENABLED ]]
TF_VAR_image=$(bash scripts/release.sh cloud-build)
fi
export TF_VAR_image
export TF_VAR_paused=true
apply
# Re-running bootstrap also updates the digest because Terraform ignores CD image changes.
if [[ $mode == install ]]; then
  gc run jobs update research-v2 --region="$R" --image="$TF_VAR_image"
fi
bash scripts/release.sh init
export TF_VAR_paused=false
apply
[[ $(gc scheduler jobs describe research-v2-cycle --location="$R" --format='value(state)') == ENABLED ]]
PREVIOUS_EXECUTION=$(gc run jobs executions list --job=research-v2 --region="$R" --limit=1 --format="value(metadata.name)")
export PREVIOUS_EXECUTION
gc scheduler jobs run research-v2-cycle --location="$R"
echo "Dispatch requested. Checking results."
bash scripts/verify.sh
legacy=$(gc scheduler jobs list --location="$R" --format=json | jq -r '.[]|select(.name|endswith("/jobs/tital-cycle"))|.state')
if [[ $legacy == ENABLED ]]; then
 gc scheduler jobs pause tital-cycle --location="$R"
fi

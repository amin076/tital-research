#!/usr/bin/env bash
# One-time operator activation. Never run with xtrace.
set +x
set -euo pipefail
P=tital-research-234612f6c9
R=australia-southeast1
S=tital-api
URL=https://tital-api-891170111945.australia-southeast1.run.app
gc(){ gcloud --project="$P" "$@"; }
grant(){
 gc run services add-iam-policy-binding "$S" --region="$R" \
   --member="serviceAccount:research-cd@$P.iam.gserviceaccount.com" \
   --role=roles/run.developer --quiet >/dev/null
 echo "GitHub Actions deployment enabled for $S"
}
check(){
 curl -fsS --retry 4 "$URL/health" | grep -q '"service":"tital"'
 [[ $(curl -sS -o /dev/null -w '%{http_code}' -H 'Content-Type: application/json' -d '{}' "$URL/api/status") == 401 ]]
}
services=$(gc run services list --region="$R" --format='value(metadata.name)')
if grep -Fxq "$S" <<<"$services"; then
  check
  grant
  echo 'Existing service preserved. Use Firebase Authentication.'
  exit 0
fi
image=$(gc run jobs describe research-v2 --region="$R" --format='value(spec.template.spec.template.spec.containers[0].image)')
[[ $image == "$R-docker.pkg.dev/$P/research/director@sha256:"* ]] || { echo 'No verified worker image';exit 1; }
gc run deploy "$S" --image="$image" --region="$R" --service-account="research-worker@$P.iam.gserviceaccount.com" \
 --command=node --args=src/director/web-api.mjs --memory=1Gi --cpu=1 --timeout=1800s --concurrency=12 --min-instances=0 --max-instances=1 \
 --set-env-vars="PROJECT_ID=$P,DATABASE=research-memory,TITAL_GEMINI_MODEL=gemini-3.5-flash" \
 --no-invoker-iam-check --quiet
check
grant
echo 'Use Firebase email sign-in at https://tital-research-234612f6c9-ui.web.app/'

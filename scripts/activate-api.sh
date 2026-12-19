#!/usr/bin/env bash
# One-time operator activation. Never run with xtrace.
set +x
set -euo pipefail
P=tital-research-234612f6c9
R=australia-southeast1
S=tital-api
URL=https://tital-api-891170111945.australia-southeast1.run.app
gc(){ gcloud --project="$P" "$@"; }
image=$(gc run jobs describe research-v2 --region="$R" --format='value(spec.template.spec.template.spec.containers[0].image)')
[[ $image == "$R-docker.pkg.dev/$P/research/director@sha256:"* ]] || { echo 'No verified worker image';exit 1; }
code=$(openssl rand -hex 32)
digest=$(printf %s "$code"|sha256sum|cut -d' ' -f1)
gc run deploy "$S" --image="$image" --region="$R" --service-account="research-worker@$P.iam.gserviceaccount.com" \
 --command=node --args=src/director/web-api.mjs --memory=1Gi --cpu=1 --timeout=1800s --concurrency=12 --min-instances=0 --max-instances=1 \
 --set-env-vars="PROJECT_ID=$P,DATABASE=research-memory,TITAL_GEMINI_MODEL=gemini-3.5-flash,TITAL_ACCESS_SHA256=$digest" \
 --no-invoker-iam-check --quiet
echo 'Owner access code (keep private, never send in chat, rerunning rotates the code):'
printf '%s\n' "$code"
curl -fsS --retry 4 "$URL/health"
[[ $(curl -sS -o /dev/null -w '%{http_code}' -H 'Content-Type: application/json' -d '{}' "$URL/api/status") == 401 ]]
printf 'header = "Authorization: Bearer %s"\n' "$code" | curl -fsS --config - -H 'Content-Type: application/json' -d '{}' "$URL/api/status" >/dev/null
echo 'Protected API and Firestore verified.'
echo https://tital-research-234612f6c9-ui.web.app/

#!/usr/bin/env bash
set -euo pipefail
P=tital-research-234612f6c9
R=australia-southeast1
gc(){ gcloud --project="$P" "$@"; }
[[ $(gc scheduler jobs describe research-v2-cycle --location="$R" --format='value(state)') == ENABLED ]]
for i in {1..36}; do
  state=$(gc run jobs executions list --job=research-v2 --region="$R" --limit=1 --format=json)
  name=$(jq -r '.[0].metadata.name' <<<"$state")
  if [[ $name != "${PREVIOUS_EXECUTION:-}" ]] && jq -e '.[0].status.succeededCount==1' <<<"$state" >/dev/null; then
    echo "Successful execution $name"
    curl -fsS "https://$P-ui.web.app/" | grep -F 'data-revision=' >/dev/null
    echo 'Hosting reachable. Check Monitoring email delivery and billing alerts.'
    exit 0
  fi
  sleep 5
done
echo 'No new successful execution. Inspect Cloud Run logs.' >&2
exit 1

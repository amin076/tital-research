#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
export TRACE="$tmp/actions" PATH="$tmp:$PATH"
cat > "$tmp/stub" <<'STUB'
#!/usr/bin/env bash
name=$(basename "$0")
echo "$name $*" >> "$TRACE"
case "$name $*" in
  gcloud*"projects describe"*billingEnabled*) echo True;;
  gcloud*"projects describe"*|gcloud*"storage buckets describe"*) echo 891170111945;;
  gcloud*"secrets versions list"*) echo 1;;
  gcloud*"secrets versions describe"*) echo ENABLED;;
  gcloud*"--args=smoke"*) [[ $SCENARIO != fail ]] || exit 25;;
  gcloud*"scheduler jobs list"*) echo '[{"name":"x/jobs/tital-cycle","state":"ENABLED"}]';;
  gcloud*"scheduler jobs describe"*) echo ENABLED;;
  gcloud*"executions list"*json*) echo '[{"metadata":{"name":"after"},"status":{"succeededCount":1}}]';;
  gcloud*"executions list"*) echo before;;
  terraform*" show "*)
    if [[ $SCENARIO == delete ]]; then echo '{"resource_changes":[{"change":{"actions":["delete","create"]}}]}'; else echo '{"resource_changes":[]}'; fi;;
  docker*"inspect"*) echo australia-southeast1-docker.pkg.dev/tital-research-234612f6c9/research/director@sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa;;
  git*) echo abcdef;;
  curl*) echo 'data-revision="abcdef"';;
esac
STUB
chmod +x "$tmp/stub"
for name in terraform gcloud docker git node curl; do ln -s "$tmp/stub" "$tmp/$name"; done
for SCENARIO in delete fail ready; do
  export SCENARIO
  : > "$TRACE"
  rc=0
  bash scripts/bootstrap-cloud.sh <<< $'test@example.org\nAUD\n10\nDEPLOY' || rc=$?
  case "$SCENARIO" in
    delete) [[ $rc != 0 ]]; if grep -q ' apply ' "$TRACE"; then exit 1; fi;;
    fail) [[ $rc != 0 ]]; if grep -Eq 'scheduler jobs (pause|run)' "$TRACE"; then exit 1; fi;;
    ready) [[ $rc == 0 ]]; grep -q 'scheduler jobs run research-v2-cycle' "$TRACE";;
  esac
done

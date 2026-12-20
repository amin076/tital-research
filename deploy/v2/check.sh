#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
# Check the exact COPY inputs, not a brittle count of staged files.
export MANIFEST="$tmp/manifest"
awk '/^COPY /{for(i=2;i<NF;i++)print $i}' deploy/v2/Dockerfile > "$MANIFEST"
echo Dockerfile >> "$MANIFEST"
sort -u -o "$MANIFEST" "$MANIFEST"
export TRACE="$tmp/actions" PATH="$tmp:$PATH"
cat > "$tmp/stub" <<'STUB'
#!/usr/bin/env bash
name=$(basename "$0")
echo "$name $*" >> "$TRACE"
case "$name $*" in
  gcloud*"projects describe"*billingEnabled*) echo True;;
  gcloud*"projects describe"*|gcloud*"storage buckets describe"*) echo 891170111945;;
  gcloud*"run jobs describe"*)
    echo '{"spec":{"template":{"spec":{"template":{"spec":{"containers":[{"image":"australia-southeast1-docker.pkg.dev/tital-research-234612f6c9/research/director@sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"}]}}}}}}';;
  terraform*" apply "*) [[ $SCENARIO != quota ]] || exit 42;;
  gcloud*"builds submit"*)
    diff -u "$MANIFEST" <(cd "$5" && find . -type f -printf '%P\n' | sort) || exit 17
    [[ -f "$5/src/director/diagnostics.mjs" ]] || exit 17
    [[ $SCENARIO != network ]] || exit 18;;
  gcloud*"artifacts docker images describe"*) echo sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa;;
  gcloud*"secrets versions list"*) echo 1;;
  gcloud*"secrets versions describe"*) echo ENABLED;;
  gcloud*"--args=smoke"*) [[ $SCENARIO != fail ]] || exit 25;;
  gcloud*"scheduler jobs list"*) echo '[{"name":"x/jobs/tital-cycle","state":"ENABLED"}]';;
  gcloud*"scheduler jobs describe"*) echo ENABLED;;
  gcloud*"executions list"*json*) echo '[{"metadata":{"name":"after"},"status":{"succeededCount":1}}]';;
  gcloud*"executions list"*) echo before;;
  terraform*"version -json"*) echo '{"terraform_version":"1.12.2"}';;
  terraform*" show "*)
    if [[ $SCENARIO == malformed ]]; then echo 'Follow the instructions to install terraform'; exit 0; fi
    if [[ $SCENARIO == delete ]]; then echo '{"format_version":"1.2","errored":false,"resource_changes":[{"change":{"actions":["delete","create"]}}]}'; else echo '{"format_version":"1.2","errored":false,"resource_changes":[]}'; fi;;
  docker*"inspect"*) echo australia-southeast1-docker.pkg.dev/tital-research-234612f6c9/research/director@sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa;;
  git*) echo abcdef;;
  curl*) echo 'data-revision="abcdef"';;
esac
STUB
chmod +x "$tmp/stub"
for name in terraform gcloud docker git node curl; do ln -s "$tmp/stub" "$tmp/$name"; done
for SCENARIO in malformed delete quota network fail ready resume; do
  export SCENARIO
  : > "$TRACE"
  rc=0
  mode=install
  if [[ $SCENARIO == resume ]]; then mode=--resume; fi
  bash scripts/bootstrap-cloud.sh "$mode" <<< $'test@example.org\nAUD\n10\nDEPLOY' 2>"$tmp/error" || rc=$?
  case "$SCENARIO" in
    malformed) [[ $rc != 0 ]]; grep -q 'Invalid Terraform plan JSON' "$tmp/error"; if grep -q ' apply ' "$TRACE"; then exit 1; fi;;
    delete) [[ $rc != 0 ]]; grep -q 'Deletion or replacement blocked' "$tmp/error"; if grep -q ' apply ' "$TRACE"; then exit 1; fi;;
    quota) [[ $rc == 42 ]]; if grep -Eq 'builds submit|scheduler jobs run' "$TRACE"; then exit 1; fi;;
    resume) [[ $rc == 0 ]]; grep -q 'scheduler jobs run' "$TRACE"; if grep -Eq 'builds submit|run jobs update|secrets versions add' "$TRACE"; then exit 1; fi;;
    network) [[ $rc != 0 ]]; if grep -Eq 'run jobs update|scheduler jobs run|artifacts docker images describe' "$TRACE"; then exit 1; fi;;
    fail) [[ $rc != 0 ]]; if grep -Eq 'scheduler jobs (pause|run)' "$TRACE"; then exit 1; fi;;
    ready) [[ $rc == 0 ]]; grep -q "builds submit" "$TRACE"; if grep -q "docker push" "$TRACE"; then exit 1; fi; grep -q 'scheduler jobs run research-v2-cycle' "$TRACE";;
  esac
done

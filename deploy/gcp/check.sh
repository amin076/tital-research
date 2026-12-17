#!/usr/bin/env bash
# Offline exercise of the script's resource wiring and failure boundaries.
set -euo pipefail
cd "$(dirname "$0")/../.."
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
export PATH="$tmp:$PATH" TRACE="$tmp/trace"
cat > "$tmp/gcloud" <<'STUB'
#!/usr/bin/env bash
echo "$*" >> "$TRACE"
case "$*" in
  *"billing accounts list"*) echo billingAccounts/AAAAAA-BBBBBB-CCCCCC;;
  *labels.app*) echo tital-research;;
  *billingEnabled*) echo True;;
  *projectNumber*) echo 123456789;;
  *"storage objects describe"*) exit 1;;
  *"scheduler jobs describe"*"--format="*) ;;
  *"storage buckets describe"*|*"scheduler jobs describe"*|*"service-accounts describe"*) exit 1;;
  *"jobs deploy"*)
    for arg in "$@"; do
      if [[ $arg == --source=* ]]; then
        cd "${arg#*=}"
        node --input-type=module -e "import './src/director/cloud.mjs'" || exit 1
      fi
    done;;
  *"--args=tick"*) exit "${FAIL_TICK:-0}";;
esac
STUB
chmod +x "$tmp/gcloud"
bash deploy/gcp/provision.sh tital-research-demo01
grep -q 'scheduler jobs create http' "$TRACE"
grep -q -- '--args=status' "$TRACE"
: > "$TRACE"
if FAIL_TICK=1 bash deploy/gcp/provision.sh tital-research-demo01; then exit 1; fi
! grep -q 'scheduler jobs create' "$TRACE" || exit 1
printf '1\nDEPLOY\n' | bash deploy/gcp/start.sh
grep -q 'billing projects link .*--billing-account=AAAAAA-BBBBBB-CCCCCC' "$TRACE"
grep -q -- '--args=init' "$TRACE"
echo 'Offline provisioning checks passed'

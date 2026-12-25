#!/usr/bin/env bash
# Interactive operator entry point for a pinned, disposable checkout.
set -euo pipefail
umask 077
cd "$(dirname "$0")/.."
for cmd in git node npm gcloud python3; do command -v "$cmd" >/dev/null; done
[[ $# == 1 || ( $# == 2 && $2 == --resume-reader ) ]] || exit 2
[[ $1 =~ ^[a-f0-9]{40}$ && $(git rev-parse HEAD) == "$1" ]]
shift
[[ -z $(git status --porcelain --untracked-files=all) ]]
[[ -t 0 ]] || { echo 'Open an interactive Cloud Shell terminal.'; exit 2; }
unset NODE_OPTIONS NODE_PATH
[[ -z ${CLOUDSDK_AUTH_IMPERSONATE_SERVICE_ACCOUNT:-} ]] || { echo 'Use your personal Cloud Shell session.'; exit 2; }
# Cloud Shell usually provides nvm. Select a supported runtime inside this subshell only.
if ! node --input-type=module -e "import 'node:sqlite';" >/dev/null 2>&1; then
  [[ -s "$HOME/.nvm/nvm.sh" ]] || { echo 'Use Node 24.'; exit 2; }
  set +u
  . "$HOME/.nvm/nvm.sh" --no-use
  nvm use 24 || { echo 'Use Node 24.'; exit 2; }
  set -u
fi
npm ci --omit=dev --ignore-scripts --no-audit --no-fund --loglevel=error
git diff --exit-code --quiet HEAD
python3 -I -S -B scripts/cloud_memory_operator.py "$@"

#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
P=tital-research-234612f6c9
R=australia-southeast1
HOST=$R-docker.pkg.dev
IMAGE=$HOST/$P/research/director
job=research-v2
gc(){ gcloud --project="$P" --quiet "$@"; }
build(){
  gc auth configure-docker "$HOST" >&2
  local tag="$IMAGE:$(git rev-parse --short=12 HEAD)-$(date +%s)"
  docker build --platform linux/amd64 -t "$tag" -f deploy/v2/Dockerfile . >&2
  docker push "$tag" >&2
  docker inspect --format='{{index .RepoDigests 0}}' "$tag"
}
runjob(){
  gc run jobs execute "$job" --region="$R" --args="$1" --wait
}
publish(){
  node scripts/hosting.mjs
  curl --fail --silent --show-error --retry 6 --retry-all-errors --max-time 20 "https://$P-ui.web.app/?release=$(git rev-parse HEAD)" | grep -F "data-revision=\"$(git rev-parse HEAD)\"" >/dev/null
}
case "${1:-}" in
 build) build ;;
 init) runjob init; runjob tick; runjob smoke; publish ;;
 release)
   next=$(build)
   [[ $next == "$IMAGE"@sha256:* ]]
   old=$(gc run jobs describe "$job" --region="$R" --format='value(spec.template.spec.template.spec.containers[0].image)')
   [[ $old == "$IMAGE"@sha256:* ]] || { echo 'Cannot verify previous digest'; exit 1; }
   gc run jobs update "$job" --region="$R" --image="$next"
   if ! runjob smoke; then
     gc run jobs update "$job" --region="$R" --image="$old"
     exit 1
   fi
   publish ;;
 *) exit 2 ;;
esac

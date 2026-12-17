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
cloud_build() (
  set -euo pipefail
  context=$(mktemp -d)
  trap 'rm -rf "$context"' EXIT
  # Stage only the runtime allowlist, never Terraform state or credentials.
  mkdir -p "$context/src/director"
  cp deploy/v2/Dockerfile "$context/Dockerfile"
  cp src/core.mjs "$context/src/"
  cp src/director/{firestore,model,engine,coverage,fixture}.mjs "$context/src/director/"
  tag="$IMAGE:$(git rev-parse --short=12 HEAD)-$(date +%s)-$RANDOM"
  echo "Building remotely in $R: $tag" >&2
  gc builds submit "$context" --region="$R" --tag="$tag" --timeout=900s >&2
  for delay in 0 3 8; do
    sleep "$delay"
    if digest=$(gc artifacts docker images describe "$tag" --format='value(image_summary.digest)') &&
       [[ $digest =~ ^sha256:[0-9a-f]{64}$ ]]; then
      echo "$IMAGE@$digest"
      exit 0
    fi
  done
  echo "Cannot verify registry digest for $tag. Deployment stopped." >&2
  exit 1
)
runjob(){
  gc run jobs execute "$job" --region="$R" --args="$1" --wait
}
publish(){
  node scripts/hosting.mjs
  curl --fail --silent --show-error --retry 6 --retry-all-errors --max-time 20 "https://$P-ui.web.app/?release=$(git rev-parse HEAD)" | grep -F "data-revision=\"$(git rev-parse HEAD)\"" >/dev/null
}
case "${1:-}" in
 cloud-build) cloud_build ;;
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

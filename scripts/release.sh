#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
P=tital-research-234612f6c9
R=australia-southeast1
HOST=$R-docker.pkg.dev
IMAGE=$HOST/$P/research/director
job=research-v2
gc(){ gcloud --project="$P" --quiet "$@"; }
api_release(){
  local image=$1 services old_api url
  url=https://tital-api-891170111945.australia-southeast1.run.app
  services=$(gc run services list --region="$R" --format='value(metadata.name)')
  if ! grep -Fxq tital-api <<<"$services"; then
    echo '::warning::tital-api missing. Owner must run scripts/activate-api.sh once.'
    return 2
  fi
  [[ $image == "$IMAGE"@sha256:* ]] || return 1
  old_api=$(gc run services describe tital-api --region="$R" --format='value(spec.template.spec.containers[0].image)')
  [[ $old_api == "$IMAGE"@sha256:* ]] || { echo 'Unexpected API image'; return 1; }
  if [[ $old_api != "$image" ]]; then
    gc run services update tital-api --region="$R" --image="$image" --quiet
  fi
  if curl -fsS --retry 4 "$url/health" | grep -q '"service":"tital"' &&
     [[ $(curl -sS -o /dev/null -w '%{http_code}' -H 'Content-Type: application/json' -d '{}' "$url/api/status") == 401 ]]; then
    echo 'PASS API health and unauthenticated request rejection'
  else
    if [[ $old_api != "$image" ]]; then gc run services update tital-api --region="$R" --image="$old_api" --quiet; fi
    return 1
  fi
}
build(){
  gc auth configure-docker "$HOST" >&2
  local tag="$IMAGE:$(git rev-parse --short=12 HEAD)-$(date +%s)"
  docker build --platform linux/amd64 -t "$tag" -f deploy/v2/Dockerfile . >&2
  docker push "$tag" >&2
  docker inspect --format='{{index .RepoDigests 0}}' "$tag"
}
stage(){
  local context=$1
  # Stage only the runtime allowlist, never Terraform state or credentials.
  mkdir -p "$context/src/director"
  mkdir -p "$context/web"
  cp package.json package-lock.json "$context/"
  cp web/market.json "$context/web/"
  cp deploy/v2/Dockerfile "$context/Dockerfile"
  cp src/core.mjs src/market.mjs src/evidence.mjs src/priority.mjs src/feeds.mjs src/sources.mjs "$context/src/"
  cp src/director/{firestore,model,engine,coverage,fixture,agents,contracts,topics,general,research-store,store,sqlite,cli,science-cycle,study,study-report,experience,science-fixture,parallel-mcp,mcp,session,specialists,live-check,web-api,diagnostics,modes,retrieval,provenance,memory,supervisor,protocol,induction,rivals,expansion,mechanisms,peak-search,response-change,response-confidence,transfer,quantity,document,causal-audit,research-controls,probe}.mjs "$context/src/director/"
  cp src/director/backtest.py "$context/src/director/"
  chmod 0644 "$context/src/director/backtest.py"
  chmod 0755 "$context/src" "$context/src/director"
  chmod 0644 "$context/Dockerfile" "$context/src/"*.mjs "$context/src/director/"*.mjs
}
check_image() (
  set -euo pipefail
  umask 077
  context=$(mktemp -d)
  trap 'rm -rf "$context"' EXIT
  stage "$context"
  [[ $(stat -c %a "$context/src/director/firestore.mjs") == 644 ]]
  # Reproduce the old restricted archive, including a negative control.
  chmod 0600 "$context/src/director/"*.mjs "$context/src/core.mjs"
  chmod 0700 "$context/src" "$context/src/director"
  sed '/^RUN chmod /d; /^RUN node /d' "$context/Dockerfile" | docker build -f - -t research-before "$context"
  if docker run --rm --network none research-before init > "$context/pre.log" 2>&1; then
    echo 'Expected old image to fail'; exit 1
  fi
  grep -F "EACCES: permission denied, open '/app/src/director/firestore.mjs'" "$context/pre.log"
  rm "$context/pre.log"
  docker build -t research-after "$context"
  docker run --rm --network none --entrypoint node research-after --input-type=module -e "
    import {accessSync,constants} from 'node:fs';
    if(process.getuid()===0) throw Error('unexpected root');
    await import('./src/director/firestore.mjs');
    await import('./src/director/agents.mjs');
    await import('./src/director/research-store.mjs');
    try {accessSync('./src/director/firestore.mjs',constants.W_OK);throw Error('writable source')} catch(e){if(e.code!=='EACCES')throw e}
    console.log('Runtime import OK, source not writable, uid='+process.getuid())"
  # Scripts are read-only test drivers, outside the allowlisted image.
  docker run --rm --network none --read-only --tmpfs /tmp:rw,nosuid,size=64m \
    -e TITAL_PILOT_PROFILE=document-v2 -e TITAL_PILOT_IMAGE_TEST=yes \
    --mount "type=bind,src=$PWD/scripts/candidate-check.mjs,dst=/app/scripts/candidate-check.mjs,readonly" \
    --mount "type=bind,src=$PWD/scripts/round7-forecast.mjs,dst=/app/scripts/round7-forecast.mjs,readonly" \
    --entrypoint node research-after scripts/candidate-check.mjs
)
cloud_build() (
  set -euo pipefail
  context=$(mktemp -d)
  trap 'rm -rf "$context"' EXIT
  stage "$context"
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
  if curl -fsS --max-time 15 "https://$P-ui.web.app/__/firebase/init.json" | jq -e --arg p "$P" '.projectId==$p and (.apiKey|length>0)' >/dev/null; then
    echo "Firebase web configuration present"
  else echo "::warning::Register Firebase web application for email login"; fi
  local rev page delay
  rev=$(git rev-parse HEAD)
  for delay in 0 3 6 10 15 20 30 40; do
    sleep "$delay"
    if page=$(curl --fail --silent --show-error --max-time 20 -H 'Cache-Control: no-cache' "https://$P-ui.web.app/?release=$rev&probe=$RANDOM") &&
       grep -F "data-revision=\"$rev\"" <<<"$page" >/dev/null; then
      echo "Verified Firebase Hosting revision $rev"
      return 0
    fi
  done
  echo "Hosting revision $rev not visible after publication" >&2
  return 1
}
# Keep manual releases and every commit-message shortcut behind the same
# decision as the unprivileged Actions job. Never infer consent from a prefix.
case "${1:-}" in
 release|hosting) node scripts/release-gate.mjs ;;
esac
case "${1:-}" in
 check-image) check_image ;;
 cloud-build) cloud_build ;;
 build) build ;;
 init) runjob init; runjob tick; runjob smoke; publish ;;
 hosting) publish ;;
 release)
   if [[ ${GITHUB_EVENT_NAME:-} == push && $(git log -1 --format=%s) == readiness:* ]]; then
     node scripts/readiness.mjs
     runjob general,status >/dev/null
     runjob vertex-probe
     runjob parallel-probe
     echo "Existing director and provider checks completed"
     exit 0
   fi
   if [[ ${GITHUB_EVENT_NAME:-} == push && $(git log -1 --format=%s) == delivery:* ]]; then
     node scripts/readiness.mjs
     current=$(gc run jobs describe "$job" --region="$R" --format='value(spec.template.spec.template.spec.containers[0].image)')
     api_release "$current"
     exit 0
   fi
   # UI-only pushes publish Firebase without replacing the worker or invoking paid probes.
   if [[ ${GITHUB_EVENT_NAME:-} == push && $(git log -1 --format=%s) == ui:* ]]; then
     publish
     exit 0
   fi
   next=$(build)
   [[ $next == "$IMAGE"@sha256:* ]]
   if [[ ${GITHUB_EVENT_NAME:-} == push && $(git log -1 --format=%s) == profiles:* ]]; then
     # Deploy web research only. No model probes or live research.
     api_release "$next"
     publish
     exit 0
   fi
   old=$(gc run jobs describe "$job" --region="$R" --format='value(spec.template.spec.template.spec.containers[0].image)')
   [[ $old == "$IMAGE"@sha256:* ]] || { echo 'Cannot verify previous digest'; exit 1; }
   gc run jobs update "$job" --region="$R" --image="$next"
   if ! runjob general-bootstrap; then
     gc run jobs update "$job" --region="$R" --image="$old"
     exit 1
   fi
   gc run jobs update "$job" --region="$R" --update-env-vars="TITAL_DIRECTOR=general,TITAL_GEMINI_MODEL=gemini-3.5-flash,TITAL_SEARCH_TRANSPORT=mcp" --task-timeout=900s
   runjob general,status
   echo "Tital general deployment verified: $next"
   failed=0
   for service in vertex parallel; do
     if runjob "$service-probe"; then echo "PASS $service"; else echo "FAIL $service"; failed=1; fi
   done
   if [[ $(git log -1 --format=%s) == integration:* ]]; then
     log=$(mktemp)
     if runjob live-check >"$log" 2>&1; then
       echo "PASS real research and MCP readback"
     else
       tail -6 "$log"
       execution=$(grep -oE 'research-v2-[[:alnum:]]{5}' "$log" |tail -1 || true)
       if [[ -n $execution ]]; then
         code=$(gc run jobs executions tasks list --execution="$execution" --region="$R" --format='value(lastAttemptResult.exitCode)' 2>/dev/null || true)
         if [[ -z $code ]]; then
           code=$(curl -fsS -H "Authorization: Bearer $(gc auth print-access-token)" "https://run.googleapis.com/v2/projects/$P/locations/$R/jobs/$job/executions/$execution/tasks" |jq -r '.tasks[0].lastAttemptResult.exitCode // 1')
         fi
         stages=(init start plan search fetch extract pattern theory alternative design claims verify audit reflect recall)
         if [[ $code =~ ^(2[0-9]|3[0-4])$ ]];then echo "Last research stage: ${stages[code-20]}";fi
       fi
       exit 1
     fi
     rm -f "$log"
   fi
   if [[ "$failed" == 0 ]]; then
     node scripts/email-auth.mjs || echo "::warning::Check Firebase email authentication in console"
     runjob backup-web
     echo 'PASS web archive backup'
     api_release "$next"
     publish
   fi
   exit "$failed" ;;
 *) exit 2 ;;
esac

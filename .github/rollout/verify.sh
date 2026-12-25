#!/usr/bin/env bash
set -euo pipefail
# Operator-approved production software upgrade. This is not scientific acceptance.
base=7cb1bfeb205c16a23adf9649c590fc2985cc4671
candidate=fabe7c91fc0b1b750744b5a1e11af4c7c716ae8d
repo=amin076/tital-research
test "$GITHUB_WORKFLOW_REF" = "$repo/.github/workflows/release.yml@refs/heads/main"
test "$GITHUB_REPOSITORY_ID" = 1499053432
test "$GITHUB_REF" = refs/heads/main
test "$GITHUB_EVENT_NAME" = push
test "$GITHUB_RUN_ATTEMPT" = 1
test "$(jq -r '.before' "$GITHUB_EVENT_PATH")" = "$base"
test "$(git show -s --format=%P HEAD)" = "$base"
test "$(git rev-parse HEAD)" = "$GITHUB_SHA"
test "$(git show -s --format=%s HEAD)" = "operator-upgrade: verify and deploy the tested linux-amd64 manifest"
test "$(git show -s --format=%P "$base")" = "817ed1cffddb4d1cf801d41d6fd13b1e7e7bacc8 $candidate"
git diff --exit-code --quiet "$base" HEAD -- . ':(exclude).github'
git diff --exit-code --quiet "$base" HEAD -- .github ':(exclude).github/workflows/release.yml' ':(exclude).github/rollout'
git diff --exit-code --quiet HEAD
test "$(git ls-remote https://github.com/$repo.git refs/heads/main | cut -f1)" = "$GITHUB_SHA"
echo "Verified the exact merge and identical application, build, dependencies, tests and infrastructure."

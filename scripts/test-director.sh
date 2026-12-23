#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
python3 -m unittest discover -s scripts -p 'test_*.py'
python3 scripts/literature-progress.py > /dev/null
tmp=$(mktemp -d)
cleanup(){
  if [[ -n ${pid:-} ]]; then kill "$pid" 2>/dev/null || true; fi
  rm -rf "$tmp"
}
trap cleanup EXIT
jar=${TITAL_EMULATOR_JAR:-$tmp/firestore.jar}
if [[ ! -f "$jar" ]]; then
  curl --fail --silent --show-error --location 'https://storage.googleapis.com/firebase-preview-drop/emulator/cloud-firestore-emulator-v1.19.8.jar' -o "$tmp/firestore.jar"
  jar=$tmp/firestore.jar
fi
echo "9d43599ed6151199e8d604dc87fac51218e49e5f3a48519b1ae560bbe5e3382d  $jar" | sha256sum -c -
export GOOGLE_CLOUD_PROJECT=demo-tital DATABASE=research-memory FIRESTORE_EMULATOR_HOST=127.0.0.1:8791
export NO_PROXY=127.0.0.1,localhost no_proxy=127.0.0.1,localhost
java -jar "$jar" --host 127.0.0.1 --port 8791 >"$tmp/server.log" 2>&1 &
pid=$!
for i in {1..60}; do
  if grep -q 'Dev App Server is now running' "$tmp/server.log"; then break; fi
  sleep .5
done
grep -q 'Dev App Server is now running' "$tmp/server.log" || { cat "$tmp/server.log"; exit 1; }
npm test

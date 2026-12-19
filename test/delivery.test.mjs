import {test} from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
const body=readFileSync('scripts/release.sh','utf8').split('build(){')[0].replace('cd "$(dirname "$0")/.."','')
const mock=`
gc(){
 case "$*" in
 "run services list"*) echo "$SERVICE" ;;
 "run services describe"*) echo "$IMAGE@sha256:previous" ;;
 "run services update"*) echo "$*" >&2 ;;
 *) exit 9;;
 esac
}
curl(){ if [[ $* == */health ]]; then echo '{"service":"tital"}';else echo "$STATUS";fi; }
api_release "$IMAGE@sha256:next"
`
function run(SERVICE,STATUS='401'){
 return spawnSync('bash',['-c',body+mock],{encoding:'utf8',env:{PATH:process.env.PATH,SERVICE,STATUS}})
}
test('API release updates image only, retains authentication and rolls back on failed checks',()=>{
 const ok=run('tital-api')
 assert.equal(ok.status,0,ok.stderr)
 assert.match(ok.stderr,/--image=.*:next/)
 assert.doesNotMatch(ok.stderr,/env-vars|iam-policy|invoker/)
 const bad=run('tital-api','200')
 assert.equal(bad.status,1)
 assert.match(bad.stderr,/--image=.*:previous/)
 const missing=run('another')
 assert.equal(missing.status,2)
 assert.equal(missing.stderr,'')
})
test('owner activation keeps existing credentials and limits grant to tital-api',()=>{
 const r=spawnSync('bash',['-c',`
 gcloud(){ if [[ $* == *"services list"* ]];then echo tital-api;else echo "$*" >&2;fi; }
 curl(){ if [[ $* == */health ]];then echo '{"service":"tital"}';else echo 401;fi; }
 source scripts/activate-api.sh`],{encoding:'utf8'})
 assert.equal(r.status,0,r.stderr)
 assert.match(r.stderr,/add-iam-policy-binding tital-api .*research-cd@.*--role=roles\/run.developer/)
 assert.doesNotMatch(r.stderr,/run deploy|projects add-iam/)
})

#!/usr/bin/env bash
# One-time owner setup. Does not grant admin permissions to CI or expose director state.
set -euo pipefail
P=tital-research-234612f6c9
R=australia-southeast1
role=marketGeminiPredict
worker=research-worker@$P.iam.gserviceaccount.com
gc(){ gcloud --quiet --project="$P" "$@"; }
gc services enable firebaserules.googleapis.com aiplatform.googleapis.com
if ! gc iam roles describe "$role" >/dev/null 2>&1; then
 gc iam roles create "$role" --title='Market Gemini predict only' --permissions=aiplatform.endpoints.predict --stage=GA
fi
[[ $(gc iam roles describe "$role" --format='value(includedPermissions)') == aiplatform.endpoints.predict ]] || { echo 'Unexpected custom role'; exit 1; }
gc projects add-iam-policy-binding "$P" --member="serviceAccount:$worker" --role="projects/$P/roles/$role" --condition=None >/dev/null
python3 - <<'PY'
import json,subprocess,urllib.request,urllib.error
p='projects/tital-research-234612f6c9'
release=p+'/releases/cloud.firestore/research-memory'
token=subprocess.check_output(['gcloud','auth','print-access-token'],text=True).strip()
def api(path,data=None):
 req=urllib.request.Request('https://firebaserules.googleapis.com/v1/'+path,headers={'Authorization':'Bearer '+token,'Content-Type':'application/json','x-goog-user-project':p.split('/')[1]},data=None if data is None else json.dumps(data).encode())
 with urllib.request.urlopen(req,timeout=30) as r:return json.load(r)
rule="""rules_version = '2';
service cloud.firestore {
 match /databases/{database}/documents {
  match /publicMarket/latest {
   allow get: if database == 'research-memory' && resource.data.keys().hasOnly(['snapshot']);
  }
 }
}"""
try:current=api(release)
except urllib.error.HTTPError as err:
 if err.code!=404:raise
 current=None
if current:
 existing=api(current['rulesetName'])['source']['files']
 if len(existing)!=1 or existing[0]['content']!=rule:raise SystemExit('Existing rules differ. Stopped without replacing them.')
else:
 new=api(p+'/rulesets',{'attachment_point':'firestore.googleapis.com/projects/891170111945/databases/research-memory','source':{'files':[{'name':'firestore.rules','content':rule}]}})
 api(p+'/releases',{'name':release,'rulesetName':new['name']})
print('Dashboard rule installed')
PY
for i in 1 2 3; do
  if gc run jobs execute research-v2 --region="$R" --args=market --wait; then break; fi
  if [[ $i == 3 ]]; then exit 1; fi
  sleep 12
done
python3 - <<'PY'
import json,urllib.request,urllib.error,time
url='https://firestore.googleapis.com/v1/projects/tital-research-234612f6c9/databases/research-memory/documents/'
for i in range(15):
 try:
  with urllib.request.urlopen(url+'publicMarket/latest',timeout=10) as r:s=json.load(r)
  break
 except urllib.error.HTTPError as e:
  if e.code not in (403,404) or i==14:raise
  time.sleep(5)
try:
 with urllib.request.urlopen(url+'director/current',timeout=10):raise SystemExit('Unexpected public access to internal state')
except urllib.error.HTTPError as e:
 if e.code!=403:raise
d=json.loads(s['fields']['snapshot']['stringValue'])
print('SEC',d['checked'],[x['ticker'] for x in d['companies']])
print('Gemini',d.get('model'),len(d.get('analysis',[])),'hypotheses')
print('https://tital-research-234612f6c9-ui.web.app')
if not d.get('analysis'):raise SystemExit('Market feed online, model result not confirmed. Check worker logs and IAM propagation.')
PY

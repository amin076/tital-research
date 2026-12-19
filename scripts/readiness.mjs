import {execFileSync} from 'node:child_process'
const project='tital-research-234612f6c9'
const token=execFileSync('gcloud',['auth','print-access-token'],{encoding:'utf8'}).trim()
const permissions=['run.services.create','run.services.update','run.services.setIamPolicy','firebaserules.releases.update','cloudscheduler.jobs.update','datastore.entities.create','run.services.update','run.jobs.runWithOverrides']
const r=await fetch('https://cloudresourcemanager.googleapis.com/v1/projects/'+project+':testIamPermissions',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({permissions:[...new Set(permissions)]})})
console.log('Deployment permissions',r.status,r.ok?(await r.json()).permissions??[]:'unknown')

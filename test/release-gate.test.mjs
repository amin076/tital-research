import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync,writeFileSync,symlinkSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {permitsRelease} from '../scripts/release-gate.mjs';

function scratch(t){
  const dir=mkdtempSync(join(tmpdir(),'tital-release-test-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  return dir;
}

test('a release requires a complete affirmative decision bound to this runtime',()=>{
  const source='a'.repeat(64);
  const decision={status:'READY',registered:true,committedAuthor:true,frozen:true,
    attempted:true,scientificReviewReady:true,releaseAuthorized:true,blockers:[],sourceSHA256:source};
  assert.equal(permitsRelease(decision,source),true);
  for(const key of Object.keys(decision)){
    const partial={...decision};
    delete partial[key];
    assert.equal(permitsRelease(partial,source),false,key);
  }
  for(const patch of [{status:'HOLD'},{releaseAuthorized:'true'},{scientificReviewReady:1},
    {blockers:['LIVE_INTEGRATION_UNVERIFIED']},{blockers:['OPERATOR_RELEASE_REQUIRED']},
    {sourceSHA256:'b'.repeat(64)}])
    assert.equal(permitsRelease({...decision,...patch},source),false);
  assert.equal(permitsRelease({status:'OPERATOR_REPORTED_RESTORE'},source),false);
});

test('offline job reports HOLD and cannot be authorized via environment or input file',t=>{
  const output=join(scratch(t),'decision.txt');
  const env={PATH:process.env.PATH,GITHUB_OUTPUT:output,RELEASE_AUTHORIZED:'true'};
  const run=(...args)=>spawnSync(process.execPath,['scripts/release-gate.mjs',...args],{env,encoding:'utf8'});
  const result=run('--github-output');
  assert.equal(result.status,0,result.stderr);
  assert.equal(readFileSync(output,'utf8'),'authorized=false\n');
  assert.match(result.stdout,/"status":"HOLD"/);
  assert.notEqual(run('--github-output',output).status,0);
  assert.equal(readFileSync(output,'utf8'),'authorized=false\n');
});

test('only the main release job can request cloud credentials after a positive decision',()=>{
  const workflow=readFileSync('.github/workflows/release.yml','utf8');
  const [before,deploy]=workflow.split('\n  deploy:\n');
  assert.doesNotMatch(before,/id-token: write|google-github-actions\/auth/);
  assert.match(before,/authorized: \$\{\{ steps\.candidate\.outputs\.authorized \}\}/);
  assert.match(before,/id: candidate\n +run: node scripts\/release-gate\.mjs --github-output\n?$/);
  assert.match(deploy,/^ +needs: test\n +if: github\.ref == 'refs\/heads\/main' && needs\.test\.outputs\.authorized == 'true'\n/);
  assert.match(deploy,/id-token: write/);
  assert.match(deploy,/bash scripts\/release\.sh release/);
});

test('local release, hosting and paid shortcuts stop before any external command',t=>{
  const dir=scratch(t);
  // Only the gate can run under Node. Record any other action even if its
  // caller swallows the exit status. No ambient cloud or registry tools.
  const spy=join(dir,'external');
  writeFileSync(spy,'#!/bin/bash\necho "external: $0" >&2\nexit 87\n',{mode:0o700});
  for(const cmd of ['gcloud','docker','curl','jq'])symlinkSync(spy,join(dir,cmd));
  symlinkSync('/usr/bin/dirname',join(dir,'dirname'));
  writeFileSync(join(dir,'git'),'#!/bin/bash\necho "$SUBJECT"\n',{mode:0o700});
  writeFileSync(join(dir,'node'),'#!/bin/bash\n[[ $1 == scripts/release-gate.mjs ]] || exec external\nexec "$REAL_NODE" "$@"\n',{mode:0o700});
  for(const prefix of ['readiness','delivery','profiles','integration','ui','ordinary','dispatch','hosting']){
    const env={PATH:dir,REAL_NODE:process.execPath,SUBJECT:prefix+': fixture',
      GITHUB_EVENT_NAME:prefix==='dispatch'?'workflow_dispatch':'push'};
    const result=spawnSync('/bin/bash',['scripts/release.sh',prefix==='hosting'?'hosting':'release'],
      {env,encoding:'utf8',timeout:15000});
    assert.equal(result.status,2,prefix+' '+result.stderr);
    assert.doesNotMatch(result.stderr,/external:/);
    assert.equal(JSON.parse(result.stdout).authorized,false);
  }
});

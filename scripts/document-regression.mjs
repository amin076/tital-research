// Replay package 1 through the real document policy, leaving the existing
// control receipts, test data, runner and scoring code unchanged.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {sourceIdentity} from '../evaluation/identity.mjs';
import {panel} from './retention-panel.mjs';
import {challenges} from './retention-challenges.mjs';
import {compare} from './retention-check.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const target=resolve(process.argv[2]);
const contrast=process.argv.includes('--contrast');
const previous=JSON.parse(readFileSync(join(root,'docs',contrast?'retention-contrast.json':'retention-panel.json')));
const cases=contrast?challenges():panel();
const policy='document-v1';
const before=await sourceIdentity(root);
mkdirSync(target);
const path=join(target,'input.json');
writeFileSync(path,JSON.stringify(cases.map(({id,question,sources})=>({id,question,sources}))),{flag:'wx',mode:0o600});
const run=spawnSync(process.execPath,[join(root,'scripts/retention-runner.mjs'),path,join(target,policy),policy],
  {env:{PATH:process.env.PATH},stdio:'inherit'});
assert.equal(run.status,0);
assert.deepEqual(await sourceIdentity(root),before);
const report=compare(target,[policy]);
for(const key of ['inputSHA256','annotationsSHA256','panelSHA256','runnerSHA256','scorerSHA256'])
  assert.equal(report[key],previous[key],key);
const row=report.arms[policy],baseline=previous.arms['balanced-v1'];
const result={scope:'Package 1 synthetic development regression for document-v1',contrast,topics:report.topics,
  node:report.node,inputSHA256:report.inputSHA256,sourceSHA256:before.repositorySourceSHA256,
  balancedCasesSHA256:baseline.casesSHA256,documentCasesSHA256:row.casesSHA256,all:row.all,
  failed:row.failed,negatives:row.negatives};
writeFileSync(join(target,'report.json'),JSON.stringify(result,null,2)+'\n',{flag:'wx'});
assert.deepEqual(row.failed,[]);
assert.deepEqual(row.negatives,[]);
assert.equal(row.casesSHA256,baseline.casesSHA256);

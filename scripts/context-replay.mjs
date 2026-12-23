// Offline development diagnostic on the existing five exposed splits only.
// Run with two paths: recovered archive root, and a NEW temporary directory.
// The worker sees the original blinded fixtures. Gold stays in this process.
import {spawnSync} from 'node:child_process';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {validateDataset,blindDataset} from '../evaluation/schema.mjs';
import {sha256,sourceIdentity} from '../evaluation/identity.mjs';
const archive=resolve(process.argv[2]),out=resolve(process.argv[3]);
const repo=fileURLToPath(new URL('../',import.meta.url));
const read=p=>JSON.parse(readFileSync(p));
const pinned=read(join(repo,'docs/detail-development.json')).specific.inputs;
const identity=await sourceIdentity(repo);
const worker=join(repo,'evaluation/worker.mjs');
const stamp={source:identity.repositorySourceSHA256,worker:sha256(readFileSync(worker)),node:process.version};
mkdirSync(out);
writeFileSync(join(out,'identity.json'),JSON.stringify(stamp));
for(const [suffix,split] of [['dev','development'],['old','holdout'],['two','sealed'],['three','sealed-round3'],['four','sealed-round4']]){
  const prior=join(archive,'v13-'+suffix);
  const bytes=['old','dev'].includes(suffix)?
    gunzipSync(readFileSync(join(repo,'evaluation','fixtures',split+'.json.gz'))):
    readFileSync(join(archive,'evaluation',split,'holdout.json'));
  assert.equal(sha256(bytes),pinned[split].datasetSHA256);
  const dataset=validateDataset(JSON.parse(bytes));
  const input=blindDataset(dataset);
  assert.deepEqual(input,blindDataset(read(join(prior,'blinded-input.json'))));
  const target=join(out,split);
  mkdirSync(target);
  const path=join(target,'input.json');
  writeFileSync(path,JSON.stringify(input),{mode:0o600});
  const run=spawnSync(process.execPath,[worker,'--context-v1','--repo',repo,'--input',path,'--out',target],
    {env:{PATH:process.env.PATH},encoding:'utf8',stdio:['ignore','ignore','inherit']});
  assert.equal(run.status,0);
  const result=read(join(target,'worker-receipt.json'));
  assert.equal(result.receipts.length,dataset.cases.length);
  assert.equal(result.modelCallAttempts+result.networkAttempts,0);
  console.log(split,result.assigned,'complete');
}
assert.equal((await sourceIdentity(repo)).repositorySourceSHA256,stamp.source);

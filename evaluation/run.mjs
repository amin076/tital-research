import {readFile, writeFile, mkdir} from 'node:fs/promises';
import {resolve, join, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawn} from 'node:child_process';
import {gunzipSync} from 'node:zlib';
import {sourceIdentity, evaluatorIdentity, sha256} from './identity.mjs';
import {validateDataset, blindDataset} from './schema.mjs';
import {scoreCase, summarize} from './metrics.mjs';
const args = process.argv.slice(2);
const arg = key => {const i = args.indexOf(key); if (i < 0 || !args[i + 1]) throw Error('Missing ' + key); return args[i + 1];};
const repo = resolve(arg('--repo')), dataset = resolve(arg('--dataset')), out = resolve(arg('--out'));
await mkdir(dirname(out), {recursive:true});
await mkdir(out); // Refuse to overwrite a previous run.
const fileBytes = await readFile(dataset);
const bytes = dataset.endsWith('.gz') ? gunzipSync(fileBytes) : fileBytes;
const data = validateDataset(JSON.parse(bytes));
const input = join(out, 'blinded-input.json');
await writeFile(input, JSON.stringify(blindDataset(data)) + '\n');
const identity = await sourceIdentity(repo);
const evaluator = await evaluatorIdentity(dirname(fileURLToPath(import.meta.url)));
const receipt = {datasetSHA256: sha256(bytes), split: data.split, assigned: data.cases.length,
  ...identity, ...evaluator,
  runner: fileURLToPath(import.meta.url), runtimeUTC: new Date().toISOString(), node: process.version,
  environment: 'Credential environment removed; fetch/HTTP/socket connections blocked; adapter invoked only for synthetic search/fetch.',
  model: 'Actual application free/local profile, no model backend', datasetPath: dataset};
await writeFile(join(out, 'run-receipt.json'), JSON.stringify(receipt, null, 2) + '\n');
const worker = join(dirname(fileURLToPath(import.meta.url)), 'worker.mjs');
const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^(TITAL_|GEMINI_|GOOGLE_|GCLOUD_|FIRESTORE_|PARALLEL_)/.test(key)));
const exit = await new Promise((resolveExit, reject) => {
  const child = spawn(process.execPath, [worker, '--repo', repo, '--input', input, '--out', out], {env, stdio: 'inherit'});
  child.once('error', reject); child.once('exit', code => resolveExit(code));
});
if (exit !== 0) throw Error('Offline worker failed with code ' + exit);
const rows = [];
for (const c of data.cases) {
  const raw = JSON.parse(await readFile(join(out, 'raw', c.id + '.json'), 'utf8'));
  rows.push(scoreCase(c, raw));
}
const result = {receipt, summary: summarize(rows), rows};
await writeFile(join(out, 'scores.json'), JSON.stringify(result, null, 2) + '\n');
process.stdout.write(JSON.stringify(result.summary, null, 2) + '\n');

// Run the application's actual free/local profile with deterministic source I/O.
// No gold annotations, provenance labels, expected verdicts, or cluster IDs enter
// this process. No model, public search, cloud storage, or network is permitted.
import {readFile, writeFile, mkdir} from 'node:fs/promises';
import {resolve, join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {performance} from 'node:perf_hooks';
import {createHash} from 'node:crypto';
import http from 'node:http';
import https from 'node:https';
import net from 'node:net';
import tls from 'node:tls';
import {syncBuiltinESMExports} from 'node:module';

const argv = process.argv.slice(2);
const arg = name => { const i = argv.indexOf(name); if (i < 0 || !argv[i + 1]) throw Error('Missing ' + name); return argv[i + 1]; };
const repo = resolve(arg('--repo')), input = resolve(arg('--input')), out = resolve(arg('--out'));
let networkAttempts = 0, modelCallAttempts = 0;
const denied = () => { networkAttempts++; throw Error('EVALUATION_NETWORK_DISABLED'); };
globalThis.fetch = denied;
http.request = http.get = https.request = https.get = denied;
net.connect = net.createConnection = tls.connect = net.Socket.prototype.connect = denied;
syncBuiltinESMExports();
for (const key of Object.keys(process.env)) if (/^(TITAL_|GEMINI_|GOOGLE_|GCLOUD_|FIRESTORE_|PARALLEL_)/.test(key)) delete process.env[key];
const {webAdapter} = await import(pathToFileURL(join(repo, 'src/director/modes.mjs')));
const {cycle} = await import(pathToFileURL(join(repo, 'src/director/session.mjs')));
const data = JSON.parse(await readFile(input, 'utf8'));
await mkdir(join(out, 'states'), {recursive: true});
await mkdir(join(out, 'raw'), {recursive: true});
const receipts = [];
// Development switch only. The ordinary evaluation route does not request it.
const contextual = argv.includes('--document-v2');
for (const c of data.cases) {
  const adapter = webAdapter('free', contextual ? {TITAL_PILOT_PROFILE:'document-v2'} : {});
  if(contextual&&adapter.evidencePolicy!=='document-v2')throw Error('Unbound candidate extraction');
  if (!adapter.local || adapter.neural) throw Error('Expected the real non-neural local profile');
  const trace = [], selections = [];
  const localStep = adapter.localStep.bind(adapter);
  adapter.localStep = async (role, args, context) => {
    const result = await localStep(role, args, context);
    if (role === 'extract') selections.push({url: args[1].url, selectedText: args[1].content, excerpts: result.map(e => e.excerpt)});
    return result;
  };
  adapter.invoke = async (role, args) => {
    if (!['search', 'fetch'].includes(role)) { modelCallAttempts++; throw Error('EVALUATION_MODEL_CALL_DISABLED: ' + role); }
    trace.push({role, query: role === 'search' ? args[0].keywords : undefined, url: role === 'fetch' ? args[0].url : undefined});
    if (role === 'search') return {tokens: 0, value: c.sources.map(({url, title, publishDate}) => ({url, title, publishDate}))};
    const source = c.sources.find(s => s.url === args[0].url);
    if (!source) throw Error('Fixture does not contain approved URL');
    const {url, publishDate, content} = source;
    return {tokens: 0, value: {url, publishDate, content}};
  };
  const path = join(out, 'states', c.id + '.json');
  const started = performance.now(), attemptsBefore = networkAttempts, modelAttemptsBefore = modelCallAttempts;
  let result = null, failure = null, checkpoints = 0;
  try {
    result = await cycle(path, {profile: 'free', question: c.question, ...(c.conditions ? {conditions: c.conditions} : {}), cycles: 1}, adapter, () => { checkpoints++; });
  } catch (error) { failure = {name: error.name, message: error.message}; }
  const elapsedMs = performance.now() - started;
  let state = null;
  try { state = JSON.parse(await readFile(path, 'utf8')); } catch (error) { if (error.code !== 'ENOENT') throw error; }
  const run = state?.runs?.at(-1), report = result?.reports?.at(-1);
  const sourceId = url => c.sources.find(s => s.url === url)?.id ?? null;
  const evidence = (run?.research?.evidence ?? []).map(e => {
    const snapshot = run.research.snapshots.find(s => s.id === e.snapshotId);
    return {sourceId: sourceId(snapshot?.url), url: snapshot?.url, excerpt: e.excerpt, interpretation: e.interpretation,
      strength: e.strength, uncertainty: e.uncertainty, status: e.status};
  });
  const findings = (run?.findings ?? []).map(f => ({text: f.text, verdict: f.verdict, reason: f.reason,
    confidence: f.confidence, humanStatus: f.humanStatus,
    citations: f.citations.map(({url, excerpt, role, sha256}) => ({sourceId: sourceId(url), url, excerpt, role, sha256}))}));
  const raw = {id: c.id, ...(contextual ? {evidencePolicy:run?.evidencePolicy??null}:{}), execution: 'actual-free-local-profile-with-synthetic-source-IO',
    status: run?.status ?? 'NO_RUN', reason: result?.reason, failure, elapsedMs, checkpoints,
    networkAttempts: networkAttempts - attemptsBefore, modelCallAttempts: modelCallAttempts - modelAttemptsBefore,
    modelCalls: report?.costs?.cycle?.calls ?? 0,
    modelCostUSD: report?.costs?.cycle?.usd ?? 0, providerChargesUSD: 0, model: run?.model,
    modelCallCountKnown: !!report?.costs?.cycle, trace,
    selections: selections.map(s => ({...s, sourceId: sourceId(s.url)})), evidence, findings,
    structuralAudit: run?.audit ?? null, coverage: run?.coverage ?? null,
    report: report ?? null, semanticCorrectness: 'UNMEASURED'};
  raw.semanticOutputSHA256 = createHash('sha256').update(JSON.stringify({status: raw.status,
    selections: raw.selections, evidence, findings})).digest('hex');
  await writeFile(join(out, 'raw', c.id + '.json'), JSON.stringify(raw, null, 2) + '\n');
  receipts.push({id: c.id, status: raw.status, elapsedMs, failure});
  if (receipts.length % 6 === 0) process.stdout.write(JSON.stringify({completed: receipts.length, assigned: data.cases.length}) + '\n');
}
await writeFile(join(out, 'worker-receipt.json'), JSON.stringify({node: process.version, platform: process.platform,
  runtimeUTC: new Date().toISOString(), execution: 'offline-local', networkAttempts, modelCallAttempts, assigned: data.cases.length, receipts}, null, 2) + '\n');
if (networkAttempts || modelCallAttempts) process.exitCode = 2;

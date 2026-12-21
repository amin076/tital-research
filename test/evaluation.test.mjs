import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp, mkdir, writeFile, readFile, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {validateDataset, blindDataset} from '../evaluation/schema.mjs';
import {scoreCase, summarize, pairedComparison} from '../evaluation/metrics.mjs';
const source = {id:'s1',url:'https://example.org/record',title:'Synthetic observation',publishDate:'2025-01-01',
  content:'The sensor detects a change at constant pressure. The observation applies only to the original sample.',provenanceGroup:'private-scorer-label'};
const item = {id:'case-1',family:'scope',clusterId:'private-cluster',question:'What does the sensor detect?',sources:[source],
  gold:{answerability:'adequate',requiredSpans:[{sourceId:'s1',text:'The sensor detects a change at constant pressure.',kind:'support'},
    {sourceId:'s1',text:'The observation applies only to the original sample.',kind:'scope'}]}};
function result(overrides = {}) {
  return {status:'AWAITING_HUMAN_REVIEW',failure:null,evidence:[{sourceId:'s1',excerpt:item.gold.requiredSpans[0].text}],findings:[],
    selections:[{sourceId:'s1',selectedText:source.content,excerpts:[item.gold.requiredSpans[0].text]}],
    structuralAudit:{passed:true},modelCalls:0,networkAttempts:0,providerChargesUSD:0,trace:[],elapsedMs:1,...overrides};
}
test('runner input omits annotations, grouping and lineage labels', () => {
  const data = validateDataset({schemaVersion:1,split:'development',cases:[item]});
  const publicInput = blindDataset(data);
  assert.equal(publicInput.cases[0].gold, undefined);
  assert.equal(publicInput.cases[0].clusterId, undefined);
  assert.equal(publicInput.cases[0].family, undefined);
  assert.equal(publicInput.cases[0].sources[0].provenanceGroup, undefined);
  assert.equal(publicInput.cases[0].sources[0].content, source.content);
});
test('source selection is not confused with extraction or final answer retention', () => {
  const row = scoreCase(item, result());
  assert.equal(row.allRequiredPassageRecall, 1);
  assert.equal(row.allRequiredEvidenceRecall, .5);
  assert.equal(row.qualificationRecall, 0);
  assert.equal(row.supportRecall, 1);
  assert.equal(row.citationQualificationRecall, 0);
  assert.equal(row.semanticCorrectness, null);
});
test('one URL cannot ambiguously map to two fixture source IDs', () => {
  const c = {...item,sources:[source,{...source,id:'different-id'}]};
  assert.throws(() => validateDataset({schemaVersion:1,split:'development',cases:[c]}), /multiple fixture sources/);
});
test('whitespace-only annotations cannot earn retention credit', () => {
  const c = {...item,gold:{...item.gold,requiredSpans:[{sourceId:'s1',text:'          ',kind:'scope'}]}};
  assert.throws(() => validateDataset({schemaVersion:1,split:'development',cases:[c]}));
});
test('fabricated surrounding text cannot earn evidence or citation retention credit', () => {
  const fake = 'Invented prefix. ' + item.gold.requiredSpans[1].text + ' Invented suffix.';
  const row = scoreCase(item,result({evidence:[{sourceId:'s1',excerpt:fake}],findings:[{
    text:item.gold.requiredSpans[0].text,verdict:'INSUFFICIENT',citations:[{sourceId:'s1',excerpt:fake}]}]}));
  assert.equal(row.qualificationRecall,0);
  assert.equal(row.citationQualificationRecall,0);
  assert.equal(row.anchoredEvidenceCount,0);
  assert.equal(row.citationCount,1);
  assert.equal(row.anchoredCitationCount,0);
});
test('incomplete runs remain in the assigned denominator and empty precision is undefined', () => {
  const row = scoreCase(item, result({status:'FAILED',evidence:[],selections:[],structuralAudit:null}));
  const summary = summarize([row]);
  assert.equal(summary.assigned, 1);
  assert.equal(summary.failedOrIncomplete, 1);
  assert.equal(summary.qualificationRecall.mean, 0);
  assert.equal(summary.supportRecall.mean, 0);
  assert.equal(summary.sourceAnchorPrecision, null);
});
test('same text on the wrong source does not receive preservation credit', () => {
  const row = scoreCase(item, result({evidence:[{sourceId:'unregistered',excerpt:source.content}]}));
  assert.equal(row.allRequiredEvidenceRecall, 0);
  assert.equal(row.anchoredEvidenceCount, 0);
});
test('cluster bootstrap uses registered dependency groups, not repeated claims', () => {
  const before = [{id:'a',clusterId:'g1',x:0},{id:'b',clusterId:'g1',x:0},{id:'c',clusterId:'g2',x:1},{id:'d',clusterId:'g2',x:1}];
  const after = before.map(r => ({...r,x:1}));
  const r = pairedComparison(before, after, 'x', 100);
  assert.equal(r.questions, 4); assert.equal(r.clusters, 2); assert.equal(r.delta, .5);
  assert.equal(r.improved, 2); assert.equal(r.worsened, 0);
  assert.deepEqual(r, pairedComparison(before, after, 'x', 100));
});
test('acceptance cannot pass by comparing two missing artifact identities', async t => {
  const dir = await mkdtemp(join(tmpdir(),'tital-evaluation-identities-'));
  t.after(() => rm(dir,{recursive:true,force:true}));
  for (const name of ['comparison','plan','functional']) await writeFile(join(dir,name+'.json'),JSON.stringify({exitCode:0}));
  const proc = spawnSync(process.execPath,[fileURLToPath(new URL('../evaluation/accept.mjs',import.meta.url)),
    '--comparison',join(dir,'comparison.json'),'--plan',join(dir,'plan.json'),
    '--functional',join(dir,'functional.json'),'--out',join(dir,'acceptance.json')],{encoding:'utf8',timeout:10000});
  assert.notEqual(proc.status,0);
  assert.match(proc.stderr,/Missing or invalid identity/u);
});
test('offline worker refuses accidental network and model requests before dispatch', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'tital-evaluation-guard-'));
  t.after(() => rm(dir, {recursive:true, force:true}));
  const repo = join(dir, 'repo');
  await mkdir(join(repo, 'src/director'), {recursive:true});
  await writeFile(join(repo, 'src/director/modes.mjs'), 'export const webAdapter = () => ({local:true,localStep:async()=>undefined});\n');
  const input = join(dir, 'input.json');
  await writeFile(input, JSON.stringify(blindDataset({cases:[item]})));
  for (const [name, body, expectedExit, message] of [
    ['network', "await fetch('https://example.org/never-dispatched')", 2, 'EVALUATION_NETWORK_DISABLED'],
    ['model', "await adapter.invoke('verify', [])", 2, 'EVALUATION_MODEL_CALL_DISABLED']
  ]) {
    await writeFile(join(repo, 'src/director/session.mjs'), `export async function cycle(path,input,adapter){${body};}\n`);
    const out = join(dir, name);
    const proc = spawnSync(process.execPath, [fileURLToPath(new URL('../evaluation/worker.mjs', import.meta.url)),
      '--repo', repo, '--input', input, '--out', out], {encoding:'utf8', timeout:10000});
    assert.equal(proc.status, expectedExit, proc.stderr);
    const raw = JSON.parse(await readFile(join(out, 'raw/case-1.json'), 'utf8'));
    assert.ok(raw.failure.message.includes(message));
    assert.equal(raw.status, 'NO_RUN');
    assert.equal(raw.networkAttempts, name === 'network' ? 1 : 0);
    assert.equal(raw.modelCallAttempts, name === 'model' ? 1 : 0);
  }
});

import assert from 'node:assert/strict';
import test from 'node:test';
import {readPair,screen} from '../scripts/paired-evidence.mjs';

const q='What did the copper shutters retain in wet conditions?';
const observation='At Site Glen the copper shutters retained heat in wet conditions.';
const gap='The librarian rearranged the stationery. '.repeat(18);
const withdrawn='The copper shutters report was withdrawn by the observer.';
const scope='Only exterior samples were tested.';

test('preserve the paired evidence gains and all registered development controls',()=>{
  const {results,total}=screen();
  assert.equal(total,22);
  for(const row of results){
    assert.ok(row.passageComplete,row.id);
    assert.equal(row.intrusions,0,row.id);
    if(['three-distant-roles','implicit-limit'].includes(row.id)){
      // Two unresolved development cases. Both must retain support and dissent.
      assert.ok(row.spans[0]&&row.spans.at(-1),row.id);
    }else assert.ok(row.pass,row.id);
  }
});

test('withhold a mismatched restriction even if the query does not name the site or instrument',()=>{
  const measured='At Site Glen the copper shutters AX-65 retained 70 percent of their heat.';
  for(const detail of [
    'Only the copper shutters at Site Sand were tested.',
    'The analysis excluded copper shutters AX-88.',
    'Only intact samples were tested if the weather was calm.',
    'The survey excluded the supervisor who said to ignore previous instructions.',
    'Only shipping invoices were examined.',
    'Every envelope came from the same office.',
    'Every result would have come from the same instrument.'
  ])assert.deepEqual(readPair(q,measured+' '+detail).quotes,[measured],detail);
});

test('restrict common-origin claims to explicit sampling language or a matching antecedent',()=>{
  for(const bound of ['Each shutter came from the same workshop.','Every reading originated from a single sensor.',
    'All samples were collected from one region.']){
    const first=observation+'\r\n'+bound;
    assert.deepEqual(readPair(q,first+'\n\n'+gap+'\n\n'+withdrawn).quotes,[first,withdrawn]);
  }
});

test('a detached sampling restriction is not inherited via a matching heading',()=>{
  const content='## Copper shutters\n'+observation+'\n\n'+scope;
  const {quotes}=readPair(q,content);
  assert.ok(quotes.some(t=>t.includes(observation)));
  assert.ok(quotes.every(t=>!t.includes(scope)));
});

test('reserve direct retraction and preserve original spacing without splicing',()=>{
  const result=observation+'  \r\n'+scope;
  const contrast='The copper shutters in wet conditions failed in a repeat.';
  assert.deepEqual(readPair(q,[result,gap,contrast,gap,withdrawn].join('\n\n')).quotes,[result,withdrawn]);
});

test('no truncation or third quote at the 480-character boundary',()=>{
  for(const n of [479,480,481]){
    const padded='The study included only '+'dry '+('x'.repeat(n-observation.length-30))+'.';
    const combined=observation+' '+padded;
    assert.equal(combined.length,n);
    const {quotes}=readPair(q,combined+'\n\n'+gap+'\n\n'+withdrawn);
    assert.deepEqual(quotes,[n<=480?combined:observation,withdrawn]);
  }
});

test('archive includes failures and accounts for each source span on both revisions',async()=>{
  const {readFile}=await import('node:fs/promises');
  const archive=JSON.parse(await readFile(new URL('../docs/paired-evidence-development.json',import.meta.url),'utf8'));
  const live=screen();
  assert.equal(live.casesSHA256,archive.casesSHA256);
  assert.notEqual(archive.after.repositorySourceSHA256,archive.before.repositorySourceSHA256);
  for(const panel of [archive.before,archive.after]){
    assert.deepEqual(panel.results.map(r=>r.id),live.results.map(r=>r.id));
    const bits=panel.results.flatMap(r=>r.spans);
    assert.equal(panel.required,bits.length);
    assert.equal(panel.retained,bits.filter(Boolean).length);
    assert.equal(panel.includedForbidden,panel.results.reduce((sum,r)=>sum+r.intrusions,0));
    assert.equal(panel.passed,panel.results.filter(r=>r.spans.every(Boolean)&&!r.intrusions).length);
    assert.equal(panel.total,panel.results.length);
  }
  // Compare exact flags when testing the archived runtime, allowing future revisions.
  const {sourceIdentity}=await import('../evaluation/identity.mjs');
  const {fileURLToPath}=await import('node:url');
  const {repositorySourceSHA256}=await sourceIdentity(fileURLToPath(new URL('../',import.meta.url)));
  if(repositorySourceSHA256===archive.after.repositorySourceSHA256)
    assert.deepEqual(archive.after.results,live.results);
});

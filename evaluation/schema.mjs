// Source annotations belong to the evaluator and are never passed to Tital.
import assert from 'node:assert/strict';
export const normalize = text => text.replace(/\s+/gu, ' ').trim();
export function validateDataset(data) {
  assert.equal(data.schemaVersion, 1);
  assert.ok(['development', 'holdout'].includes(data.split));
  assert.ok(Array.isArray(data.cases) && data.cases.length);
  const ids = new Set();
  for (const c of data.cases) {
    assert.match(c.id, /^[a-zA-Z0-9_-]+$/);
    assert.ok(!ids.has(c.id), 'Duplicate case ID'); ids.add(c.id);
    assert.ok(c.family && c.clusterId && c.question && c.question.length <= 500);
    assert.ok(c.sources.length >= 1 && c.sources.length <= 3);
    const sourceIds = new Set(), sourceURLs = new Set();
    for (const s of c.sources) {
      assert.ok(!sourceIds.has(s.id)); sourceIds.add(s.id);
      assert.ok(!sourceURLs.has(s.url), 'One URL cannot refer to multiple fixture sources'); sourceURLs.add(s.url);
      const url = new URL(s.url);
      assert.equal(url.protocol, 'https:');
      assert.match(url.hostname, /(^|\.)example\.(com|org)$/);
      assert.ok(s.title && s.publishDate && s.content && s.content.length <= 500000);
    }
    assert.ok(c.gold.requiredSpans.length);
    assert.ok(['adequate', 'inadequate'].includes(c.gold.answerability));
    for (const span of c.gold.requiredSpans) {
      const s = c.sources.find(s => s.id === span.sourceId);
      assert.ok(s && normalize(s.content).includes(normalize(span.text)), `Unanchored gold span in ${c.id}`);
      assert.ok(normalize(span.text).length >= 10 && span.text.length <= 480, `Gold span outside quote budget or empty: ${c.id}`);
      assert.ok(['support', 'limitation', 'provenance', 'revision', 'alternative', 'scope'].includes(span.kind));
    }
  }
  return data;
}
export function blindDataset(data) {
  return {schemaVersion: 1, cases: data.cases.map(c => ({
    id: c.id, question: c.question, conditions: c.conditions,
    sources: c.sources.map(({id, url, title, publishDate, content}) => ({id, url, title, publishDate, content}))
  }))};
}

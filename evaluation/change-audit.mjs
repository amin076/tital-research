// A descriptive paired breakdown. Never feed evaluation labels to the selector.
// Missing denominators stay undefined (JSON null), even for perfect retention.
import assert from 'node:assert/strict';
function flows(pairs){
  const table={kept:0,gained:0,lost:0,missedBoth:0};
  for(const {before,after} of pairs){
    assert.equal(typeof before,'boolean');assert.equal(typeof after,'boolean');
    table[before?(after?'kept':'lost'):(after?'gained':'missedBoth')]++;
  }
  const {kept,gained,lost,missedBoth}=table;
  return {count:pairs.length,...table,retainedFraction:kept+lost?kept/(kept+lost):null,
    recoveredFraction:gained+missedBoth?gained/(gained+missedBoth):null};
}
function groups(rows,key,compute){
  const by=new Map();
  for(const row of rows){
    const id=key(row);
    assert.ok(typeof id==='string'&&id.trim());
    if(!by.has(id))by.set(id,[]);
    by.get(id).push(row);
  }
  return Object.fromEntries([...by].map(([k,v])=>[k,compute(v)]));
}
function summarize(rows){
  const spans=rows.flatMap(r=>r.hits);
  const clusters=groups(rows,r=>JSON.stringify([r.split,r.clusterId]),items=>({
    before:items.every(i=>i.before),after:items.every(i=>i.after)
  }));
  return {cases:flows(rows),clusters:flows(Object.values(clusters)),spans:flows(spans),
    lostSpansInIncompletePairs:rows.filter(r=>!r.before&&!r.after)
      .reduce((n,r)=>n+r.hits.filter(s=>s.before&&!s.after).length,0)};
}
export function auditChanges(rows){
  assert.ok(rows.length>0);
  const identities=new Set(),families=new Map();
  for(const row of rows){
    for(const k of ['id','split','clusterId','family'])assert.ok(typeof row[k]==='string'&&row[k].trim());
    const key=JSON.stringify([row.split,row.id]);
    assert.ok(!identities.has(key));identities.add(key);
    const group=JSON.stringify([row.split,row.clusterId]);
    if(families.has(group))assert.equal(families.get(group),row.family);
    families.set(group,row.family);
    assert.equal(row.baselineDifferences,0,'baseline mismatch');
    assert.ok(row.hits.length);
    for(const flag of ['before','after'])assert.equal(row[flag],row.hits.every(s=>s[flag]));
  }
  return {scope:'Paired exposed excerpt coverage. A cluster passes only when all its cases pass. Split-local cluster labels do not prove independence.',
    all:summarize(rows),byFamily:groups(rows,r=>r.family,summarize),
    byKind:groups(rows.flatMap(r=>r.hits),s=>s.kind,flows)};
}

// node scripts/discovery-development.mjs | node scripts/probe-transfer.mjs
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {setup,read,preview} from './discovery-development.mjs';
import {freezeProbe,scoreProbe} from '../evaluation/probe-transfer.mjs';

const raw=JSON.parse(readFileSync(0,'utf8'));
const hash=s=>createHash('sha256').update(s).digest('hex');
const file=path=>hash(readFileSync(new URL(path,import.meta.url)));
assert.equal(file('./discovery-development.mjs'),raw.implementationSHA256);
assert.equal(raw.cases.length,1242);
const {spec}=setup().protocols.records[0];
const {reference,levels}=spec.scaling;
const byX=new Map(levels.map(m=>[m.x,m.observationId]));
const tolerance=spec.observations[0].tolerance;
assert.ok(spec.observations.every(m=>m.tolerance===tolerance));
const report={
 scope:'Exposed synthetic probes. Each omitted value is already recorded in other orders of the same deterministic fixture. No additional protocol attempt. All schedules share targets. Do not treat them as independent or use for acceptance.',
 generator:raw.implementationSHA256,ledger:hash(JSON.stringify(raw.cases)),
 scorer:file('../evaluation/probe-transfer.mjs'),replay:file('./probe-transfer.mjs'),
 tolerance,counts:{},bySchedule:{},disagreements:[]};

function freeze(measurements,ids) {
  const state=setup();
  const {x,value}=measurements[0];
  read(state,byX.get(x),value);
  const first=preview(state);
  for (const m of measurements.slice(1)) read(state,byX.get(m.x),m.value);
  const post=preview(state);
  assert.equal(post.forecastSHA256,first.forecastSHA256);
  assert.deepEqual(ids,[...post.registered,...post.remaining]);
  const predictions=new Map([...spec.hypotheses,...first.candidates].map(h=>
    [h.id,new Map(levels.map(l=>[l.x,h.predictions[l.observationId]]))]));
  return freezeProbe({referenceX:reference.x,levels:[...byX.keys()],readings:measurements,
    survivors:ids,predictions,tolerance});
}
const frozen=raw.cases.map(({measurements,ids})=>freeze(measurements,ids));
report.frozenProbes=hash(JSON.stringify(frozen));

// Join by the generator variables only after all decisions have been frozen.
// Noise is deterministic by setting in this fixture. Reject discordant repeats.
const key=({name,tag,noise})=>JSON.stringify([name,tag,noise]);
const panels=new Map();
for(const row of raw.cases){
  const k=key(row);
  if(!panels.has(k))panels.set(k,new Map());
  const values=panels.get(k);
  for(const {x,value} of row.measurements){
    if(values.has(x))assert.equal(values.get(x),value);
    values.set(x,value);
  }
}
report.syntheticPanels=panels.size;
for(const values of panels.values())assert.equal(values.size,levels.length);
function count(t,cell){
  const v=t[cell]??={total:0,none:0,multiple:0,missing:0,rightHit:0,rightMiss:0,wrongHit:0,wrongMiss:0};
  v.total++;
  return v;
}
for(const [i,row] of raw.cases.entries()){
  const p=frozen[i],value=panels.get(key(row)).get(p.x);
  const result=scoreProbe(p,{x:p.x,value,truth:row.name});
  const cell=row.group+'/'+p.position;
  const schedule=row.policy.startsWith('uniform-')?'uniform':row.policy;
  const c=count(report.counts,cell),s=count(report.bySchedule,schedule+'/'+cell);
  const label=result.status==='SCORED'?(result.identityCorrect?'right':'wrong')+(result.forecastWithinTolerance?'Hit':'Miss'):
    ({MULTIPLE:'multiple',NONE:'none',MISSING_READING:'missing'})[result.status];
  assert.ok(Object.hasOwn(c,label));
  c[label]++;s[label]++;
  if(result.status==='SCORED' && (!result.identityCorrect||!result.forecastWithinTolerance)){
    report.disagreements.push({i,cell,policy:row.policy,truth:row.name,selected:p.id,x:p.x,
      expected:p.prediction,reading:value,error:result.absoluteError,label,sha256:p.sha256});
  }
}
console.log(JSON.stringify(report,null,1));

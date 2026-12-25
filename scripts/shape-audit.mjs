// Read a saved discovery-development.mjs JSON stream. The candidate
// feasibility decision never sees generator labels or policy names.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {checkShapes} from '../evaluation/shape-consistency.mjs';
import {setup} from './discovery-development.mjs';

const raw=JSON.parse(readFileSync(0,'utf8'));
const hash=path=>createHash('sha256').update(readFileSync(new URL(path,import.meta.url))).digest('hex');
assert.equal(raw.implementationSHA256,hash('./discovery-development.mjs'));
const {spec}=setup().protocols.records[0];
const {reference,levels}=spec.scaling;
const map=new Map(levels.map(l=>[l.x,l.observationId]));
const out={scope:'Exposed development sensitivity. Primary bound .003 is supplied by the synthetic generator. .001 is misspecified and .006 conservative. A diagnostic can only flag previous unique answers. No new promotions. Overlapping descriptions counted conservatively. Additional span check chosen AFTER inspecting errors, includes reference. Span alone and intersection reported.',
   implementationSHA256:raw.implementationSHA256,auditSHA256:hash('../evaluation/shape-consistency.mjs'),totals:{},residualFailures:[]};
assert.equal(raw.cases.length,1242);
for(const bound of [.001,.003,.006])for(const [index,row] of raw.cases.entries()){
  const {measurements,ids}=row;
  assert.equal(measurements.length,3);
  const registered=spec.hypotheses.map(h=>({id:h.id,predictions:measurements.map(m=>h.predictions[map.get(m.x)])}));
  const v=checkShapes({reference,measurements,bound,registered});
  assert.ok(v.possible);
  const keep=ids.length===1&&v.possible.length===1&&v.possible[0]===ids[0];
  const {group,name,policy,tag,noise,first}=row;
  const groupTotals=(out.totals[bound]??={})[group]??={total:0,noFit:0,multiple:0,previousRight:0,previousWrong:0,keptRight:0,keptWrong:0,coveredRight:0,coveredWrong:0,spanOnlyRight:0,spanOnlyWrong:0};
  groupTotals.total++;
  if(!v.possible.length)groupTotals.noFit++;
  if(v.possible.length>1)groupTotals.multiple++;
  if(ids.length===1){
    const right=ids[0]===name;
    const observed=[reference.x,...measurements.map(m=>m.x)],planned=[reference.x,...levels.map(l=>l.x)];
    const covered=Math.min(...observed)<=Math.min(...planned)&&Math.max(...observed)>=Math.max(...planned);
    if(covered)groupTotals[right?'spanOnlyRight':'spanOnlyWrong']++;
    if(covered&&keep)groupTotals[right?'coveredRight':'coveredWrong']++;
    groupTotals[right?'previousRight':'previousWrong']++;
    if(keep)groupTotals[right?'keptRight':'keptWrong']++;
    if(keep&&!right)out.residualFailures.push({index,bound,covered,group,name,tag,noise,first,policy,ids});
  }
}
console.log(JSON.stringify(out,null,1));

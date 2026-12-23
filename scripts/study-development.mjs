// Exhaustive band locations on an exposed synthetic design. No production data.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {initStudy,inspectStudy,advanceStudy} from '../src/director/study.mjs';

const methods=['sensor','flexure','oscillator'];
const regimes=['nominal','stationary','drift'];
const adaptive=process.argv.includes('--adaptive');
const policies=['spacing','coverage','feedback'];
if(adaptive)policies.push('adaptive');
const hash=x=>createHash('sha256').update(x).digest('hex');
const file=p=>hash(readFileSync(new URL(p,import.meta.url)));
const result={scope:'Exposed deterministic synthetic series. One run per scenario. Columns share the same specimens, setup and costs. A challenge conflict detects an injected departure, not its mechanism. Rows and settings are dependent. No scientific acceptance.',
  study:file('../src/director/study.mjs'),induction:file('../src/director/induction.mjs'),
  protocol:file('../src/director/protocol.mjs'),scorer:file('./study-development.mjs'),
  stepsPerTrial:5,fit:3,probes:2,methods,policies,totals:{},failures:[],pairs:[]};
if(adaptive)result.adaptation={resetsUsed:0,pairs:{},lost:[],gained:[]};
const samples=10,now=Date.parse('2026-01-01T00:00:00Z');
function run(settings){
  const state=initStudy(settings,now);
  let clock=now;
  for(let k=0;k<samples*10;k++){
    const batch=inspectStudy(state);
    assert.equal(batch.phase,k%2?'MEASURE':'PLAN');
    advanceStudy(state,batch,++clock);
  }
  const batch=inspectStudy(state);
  assert.equal(batch.phase,'COMPLETE');
  assert.equal(batch.cost,samples*5);
  return state.companies.map(c=>{
    const p=c.protocols.records[0];
    const r=c.study.outcome.result;
    assert.ok(r.initial>0&&r.checks.length===2);
    assert.ok(c.scientificMemory.nodes.every(n=>!n.reviews.length));
    return {resets:c.study.choices[3].resets??[],fit:hash(JSON.stringify(p.attempts.slice(0,3).map(a=>a.receipt))),status:r.status,
      forecast:r.forecastSHA256,settings:r.checks.map(x=>x.observationId),cost:p.cost};
  });
}
for(const regime of regimes)for(const method of methods){
  for(let seed=0;seed<(regime==='nominal'?1:10);seed++){
    const runs=policies.map(policy=>run({method,regime,seed,policy,samples}));
    for(let index=0;index<samples;index++){
      const series=runs.map(rows=>rows[index]),expected=regime!=='nominal';
      assert.ok(series.every(row=>row.fit===series[0].fit&&row.forecast===series[0].forecast&&row.cost===5));
      const hits=series.map(r=>r.status==='CONFLICT');
      const stage=index<samples/2?'early':'late';
      for(const [j,policy] of policies.entries()){
        const group=(result.totals[regime]??={});
        const row=(group[policy]??={trials:0,cost:0,conflicts:0,early:0,late:0,single:0,ambiguous:0});
        row.trials++;row.cost+=5;
        if(hits[j]){row.conflicts++;row[stage]++;}
        if(series[j].status==='SINGLE_UNVERIFIED')row.single++;
        if(series[j].status==='AMBIGUOUS')row.ambiguous++;
      }
      if(adaptive){
        const a=result.adaptation;
        if(series[3].resets.some(r=>r.index===index-1))a.resetsUsed++;
        const pair=a.pairs[regime]??={both:0,neither:0,feedbackOnly:0,adaptiveOnly:0};
        pair[hits[2]?(hits[3]?'both':'feedbackOnly'):(hits[3]?'adaptiveOnly':'neither')]++;
        if(hits[2]!==hits[3])a[hits[3]===expected?'gained':'lost'].push([regime,method,seed,index]);
      }
      const failed=policies.filter((_,j)=>hits[j]!==expected);
      if(failed.length)result.failures.push([regime,method,seed,index,failed.join('+')]);
      const cells=result.pairs.find(p=>p.regime===regime)??{regime,both:0,neither:0,coverageOnly:0,feedbackOnly:0};
      if(!result.pairs.includes(cells))result.pairs.push(cells);
      cells[hits[1]?(hits[2]?'both':'coverageOnly'):(hits[2]?'feedbackOnly':'neither')]++;
    }
  }
  console.error(method,regime,'done');
}
result.failureOrder=['regime','method','seed','specimenIndex','policies missing the departure or flagging a nominal trial'];
console.log(JSON.stringify(result,null,1));

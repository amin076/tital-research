import {test} from 'node:test';
import assert from 'node:assert/strict';
import {rankScreening,replay,nextMeasurement} from '../scripts/screening-replay.mjs';
const row=(id,text)=>({id,text,root:id,scope:'bench'});
const label=(id,text,include)=>({...row(id,text),include,status:'reviewed',at:1});
const input={scope:'bench',cutoff:2,reviewed:[label('r','load torque',true),label('s','invoice',false)],
  candidates:[row('a','invoice'),row('b','torque'),row('c','load torque')]};
const gold={relevant:['b','c'],opposing:['b']};
test('reviewed tokens help recall but hide the opposing minority at one slot',()=>{
  const result=replay(input,gold,2);
  assert.equal(result.original.recall,.5);
  assert.equal(result.reranked.recall,1);
  assert.deepEqual(result.deferred,['a']);
  const shifted={...input,candidates:input.candidates.slice(1)};
  const r=replay(shifted,gold,1);
  assert.equal(r.original.opposingRecall,1);
  assert.equal(r.reranked.opposingRecall,0);
  assert.deepEqual(r.deferred,['b']);
});
test('cold start never invents relevance',()=>{
  for(const reviewed of [[],input.reviewed.slice(0,1)]) {
    const result=rankScreening({...input,reviewed});
    assert.equal(result.mode,'input-order');
    assert.deepEqual(result.ranked.map(r=>r.id),['a','b','c']);
  }
});
test('copies within a family cannot amplify learned weights',()=>{
  const copy={...input.reviewed[0],id:'another'};
  assert.deepEqual(rankScreening({...input,reviewed:[...input.reviewed,copy]}),rankScreening(input));
});
test('reject leakage, unreviewed labels, scope mismatch and duplicates',()=>{
  for(const change of [{at:3},{status:'pending'},{scope:'other'},{root:'b'},{id:'b'},{include:1}])
    assert.throws(()=>rankScreening({...input,reviewed:[{...input.reviewed[0],...change}]}));
  assert.throws(()=>rankScreening({...input,candidates:[{...input.candidates[0],include:false}]}));
});
test('unseen vocabulary stays neutral and unit case survives',()=>{
  const r=rankScreening({...input,reviewed:[label('r','MPa',true),label('s','mPa',false)],
    candidates:[row('z','ناشناخته'),row('x','mPa'),row('y','MPa')]});
  assert.deepEqual(r.ranked.map(x=>x.id),['y','z','x']);
});
const H=['linear','curved','delay','threshold','plateau'];
const P=[{id:'costly',cost:6,predictions:Object.fromEntries(H.map(h=>[h,h]))},
  {id:'cheap',cost:1,predictions:{linear:'up',curved:'down',delay:null,threshold:'down'}}];
test('budgeted discrimination across five hypotheses preserves unknowns',()=>{
  assert.deepEqual(nextMeasurement(H,P,6),{id:'cheap',cost:1,pairs:2,unknown:2});
  assert.equal(nextMeasurement(H,P,0),null);
  assert.equal(nextMeasurement(H,P.slice(0,1),6).pairs,10);
});
test('agreement is uninformative and invalid plans fail closed',()=>{
  assert.equal(nextMeasurement(H,[{id:'flat',cost:1,predictions:{linear:'same',delay:'same'}}],2),null);
  for(const change of [{cost:0},{predictions:{ghost:'up'}}])
    assert.throws(()=>nextMeasurement(H,[{...P[1],...change}],1));
});
import {planMeasurements} from '../scripts/screening-replay.mjs';
import {stress} from '../scripts/screening-stress.mjs';
test('full-budget search beats greedy and preserves observed regressions',()=>{
  const {result,greedy,exact}=stress();
  assert.equal(greedy.pairs,6);
  assert.deepEqual(exact,{ids:['complete'],cost:2,pairs:10,unresolved:0});
  assert.equal(result['aligned-2'].reranked.losses,48);
  assert.equal(result['shifted-2'].reranked.hits,0);
  for(const row of Object.values(result['aligned-5'])) assert.equal(row.hits,240);
});
test('duplicate partitions add no information, complementary ones combine',()=>{
  const h=['a','b','c','d'];
  const x={id:'x',cost:1,predictions:{a:'0',b:'0',c:'1',d:'1'}};
  const y={id:'y',cost:1,predictions:{a:'0',b:'1',c:'0',d:'1'}};
  const clone={...x,id:'z'};
  assert.deepEqual(planMeasurements(h,[x,clone,y],2),{ids:['x','y'],cost:2,pairs:6,unresolved:0});
  assert.equal(planMeasurements(h,[x,clone],2).unresolved,2);
  assert.equal(planMeasurements(h,[x,y],0).unresolved,6);
  assert.throws(()=>planMeasurements(h,Array(17).fill(x),1));
});
test('small plans match independent enumeration with unknowns and overlapping outcomes',()=>{
  let state=19;
  const draw=n=>{state=(Math.imul(1664525,state)+1013904223)>>>0;return (state>>>8)%n;};
  for(let i=0;i<256;i++){
    const budget=draw(8);
    const options=Array.from({length:1+draw(6)},(_,j)=>({
      id:String(j),cost:1+draw(4),
      predictions:Object.fromEntries(H.map(h=>[h,[null,'fall','flat','rise'][draw(4)]]))
    }));
    let expected=0,atCost=0;
    for(let subset=0;subset<2**options.length;subset++){
      const chosen=options.filter((_,j)=>subset&(1<<j));
      const cost=chosen.reduce((s,x)=>s+x.cost,0);
      if(cost>budget) continue;
      let pairs=0;
      for(const a of H) for(const b of H) if(a<b && chosen.some(({predictions:p})=>
        p[a]!==null&&p[b]!==null&&p[a]!==p[b])) pairs++;
      if(pairs>expected || (pairs===expected&&cost<atCost)){ expected=pairs;atCost=cost; }
    }
    const actual=planMeasurements(H,options,budget);
    assert.deepEqual([actual.pairs,actual.cost],[expected,atCost]);
  }
});
import {triage} from '../scripts/screening-replay.mjs';
test('preserve minority inclusion, missing votes and unanimous false negatives',()=>{
  const ids=['a','b','c','d'];
  const r=triage(ids,[{name:'one',votes:{a:false,b:false,c:false,d:null}},
    {name:'two',votes:{a:false,b:false,c:false,d:false}},
    {name:'three',votes:{a:true,c:false}}]);
  assert.deepEqual(r.map(x=>x.id),ids);
  assert.deepEqual(r.map(x=>x.action),['screen','resolve','defer-for-audit','resolve']);
  assert.deepEqual(r[0].include,['three']);
  assert.deepEqual(r[1].unknown,['three']);
});
test('reject non-boolean decisions, unknown candidates and duplicate panels',()=>{
  const p={name:'one',votes:{a:true}};
  assert.throws(()=>triage(['a'],[p,p]));
  assert.throws(()=>triage(['b'],[p]));
  assert.throws(()=>triage(['a'],[{...p,votes:{a:'false'}}]));
});

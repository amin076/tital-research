import {test} from 'node:test';
import assert from 'node:assert/strict';
import {followUp} from '../evaluation/follow-up.mjs';

function panel(pairs) {
  const rows=pairs.map(([before,after],i)=>({before,after,id:String(i),windowId:'same horizon'}));
  return {rows,eligible:rows.map(r=>r.id),beforeVersion:'strict',afterVersion:'strict',windowId:'same horizon'};
}
test('sharp bounds agree with enumerated completions on 216 possible three-item panels',()=>{
  for(let j=0;j<216;j++){
    const pairs=[1,6,36].map(i=>Math.floor(j/i)%6).map(k=>[k>=3,[true,false,null][k%3]]);
    const b=followUp(panel(pairs)).bounds;
    const choices=Array.from({length:8},(_,bits)=>{
      const x=pairs.map(([a,c],k)=>[Number(a),Number(c??!!(bits&1<<k))]);
      const count=f=>x.filter(([a,c])=>f(a,c)).length;
      return {retentionGivenPass:count((a,c)=>a&&c),recoveryGivenFailure:count((a,c)=>!a&&c),
        passedTwice:count((a,c)=>a&&c),later:count((a,c)=>c),net:count((a,c)=>c)-count(a=>a)};
    });
    for(const [metric,q] of Object.entries(b)){
      const values=choices.map(r=>r[metric]);
      assert.equal(q.low,Math.min(...values));assert.equal(q.high,Math.max(...values));
      if(!q.total)assert.equal(q.proportions,null);
    }
  }
});
test('attrition and same-total changes stay visible',()=>{
  const a=followUp(panel([[true,true],[false,false]]));
  const b=followUp(panel([[true,false],[false,true]]));
  assert.deepEqual(a.bounds.later,b.bounds.later);
  assert.equal(b.cells.lost,1);assert.equal(a.cells.lost,0);
  const c=followUp(panel([[true,true],[false,null]]));
  assert.equal(c.status,'PARTIAL');
  assert.deepEqual(c.bounds.retentionGivenPass.proportions,[1,1]);
  assert.deepEqual(c.bounds.later.proportions,[.5,1]);
  assert.equal(followUp(panel([])).bounds.later.proportions,null);
});
test('different outcomes, horizons or incomplete rosters cannot claim retention',()=>{
  const p=panel([[true,true]]);
  assert.equal(followUp({...p,afterVersion:'any'}).bounds,null);
  assert.equal(followUp({...p,windowId:'later'}).bounds,null);
  for(const change of [{eligible:[]},{rows:[]},{eligible:['0','0']},{rows:p.rows.concat(p.rows)},
    {rows:[{...p.rows[0],after:undefined}]},{rows:[{...p.rows[0],before:null}]}])
    assert.throws(()=>followUp({...p,...change}));
});

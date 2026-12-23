import {test} from 'node:test';
import assert from 'node:assert/strict';
import {crossedReplay} from '../evaluation/crossed-replay.mjs';

const roster=[{id:'a',reference:{v:1}}];
const judges=[0,1].map(i=>({version:'v'+i,score:(a,r)=>a[i]===r.v}));
test('all 16 verdict patterns give the same joint difference by either route',()=>{
  for(let n=0;n<16;n++){
    const [a,b,c,d]=[1,2,4,8].map(mask=>Number(!!(mask&n)));
    const r=crossedReplay(roster,[{id:'a',before:[a,b],after:[c,d]}],judges);
    assert.deepEqual(r.netCases,{outputAtFirst:c-a,outputAtSecond:d-b,judgeAtBefore:b-a,
      judgeAtAfter:d-c,interaction:d-b-c+a,joint:d-a});
    assert.equal(r.status,'CROSSED');
  }
});
test('a missing row, output or abstention blocks a clean attribution',()=>{
  for(const rows of [[],[{id:'a',before:[1,0]}],[{id:'a',before:[1,0],after:[1,1]}]]){
    const r=crossedReplay(roster,rows,[judges[0],{version:'v2',score:()=>null}]);
    assert.equal(r.status,'CONFOUNDED');assert.equal(r.netCases,null);
    assert.deepEqual(r.missing,['a']);assert.equal(r.cells[3].unknown,1);
  }
});
test('judge isolation and evidence identity even for equal pass counts',()=>{
  const rows=[{id:'a',before:[1,1],after:[1,1]}];
  const mutate={version:'temp',score:(a,r)=>{a[1]=0;r.v=4;return false}};
  const run=()=>crossedReplay(roster,rows,[mutate,judges[1]]);
  const r=run();
  assert.equal(r.cells[1].passed,1);assert.equal(rows[0].before[1],1);
  assert.equal(roster[0].reference.v,1);
  rows[0].after.push(2);
  assert.notEqual(run().receiptSHA256,r.receiptSHA256);
});
test('ambiguous identities and malformed decisions are rejected',()=>{
  const a={id:'a',before:[0,1]};
  for(const rows of [[a,a],[{id:'extra'}]])assert.throws(()=>crossedReplay(roster,rows,judges));
  assert.throws(()=>crossedReplay(roster.concat(roster),[],judges));
  assert.throws(()=>crossedReplay(roster,[],[judges[0],judges[0]]));
  assert.throws(()=>crossedReplay(roster,[a],[judges[0],{version:'z',score:()=>1}]));
});

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {crosscheck} from '../src/evidence.mjs';
const c={years:[{end:'2025-12-31',values:[100]}]};
test('issuer revenue must be current and comparable',()=>{
 const annual={status:'OK',end:'2025-12-31',revenue:100};
 const result=o=>crosscheck(c,{annual:{...annual,...o}}).reconciliation;
 assert.equal(result({}),'MATCH');
 assert.equal(result({revenue:99}),'CONFLICT');
 assert.equal(result({status:'STALE'}),'UNVERIFIED');
 assert.equal(result({end:'2024-12-31'}),'UNVERIFIED');
});
test('notice test excludes later sessions and requires five prior observations',()=>{
 const asx={status:'OK',items:[['event']]};
 const prices={status:'OK',items:[['after',1,900],['event',12,20],...Array(5).fill(['before',10,10])]};
 assert.deepEqual(crosscheck(c,{prices,asx}).activity,{date:'event',ratio:2,above:true,change:100*(12/10-1)});
 prices.items.pop();
 assert.equal(crosscheck(c,{prices,asx}).activity,undefined);
});

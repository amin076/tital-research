import {test} from 'node:test';
import assert from 'node:assert/strict';
import {auditAdjustment} from '../src/director/causal-audit.mjs';

const scenario=(edges,adjust=[])=>({exposure:'x',outcome:'y',observed:['x','y','c','z'],latent:['u'],
  adjust,graphs:[{id:'candidate',basis:'Synthetic rival',edges}]});
test('hidden common cause, collider, descendant of collider and mediator have different implications',()=>{
  const edges=[['u','x'],['u','c'],['y','c'],['c','z']];
  const check=(e,z)=>auditAdjustment(scenario(e,z)).results[0];
  assert.equal(check(edges,[]).meetsCriterion,true);
  for(const set of [['c'],['z']])assert.equal(check(edges,set).openBackdoor,true);
  assert.equal(check([['u','x'],['u','y']],['c','z']).openBackdoor,true);
  assert.deepEqual(check([['x','c'],['c','y']],['c']).adjustedDescendants,['c']);
  assert.equal(check([['c','x'],['c','y']],['c']).meetsCriterion,true);
});
test('ambiguous, cyclic, duplicate or undeclared causal inputs cannot enter the audit',()=>{
 const base=scenario([['x','y'],['c','y']]);
 for(const edit of [d=>d.adjust=['u'],d=>d.adjust=['x'],d=>d.observed.push('u'),d=>d.outcome='x',
   d=>d.graphs.push({...d.graphs[0],id:'copy',edges:[...d.graphs[0].edges].reverse()}),
   d=>d.graphs[0].edges.push(['y','x']),d=>d.graphs[0].edges.push(['c','y']),
   d=>d.graphs[0].edges.push(['x','?','c']),d=>d.graphs[0].edges.push(['x','missing']),
   d=>d.graphs[0].confidence=1,d=>d.graphs[0].basis=' ']){
   const d=structuredClone(base);edit(d);assert.throws(()=>auditAdjustment(d));
 }
});

// Independent oracle. Enumerate simple paths entering the exposure.
// A non-collider blocks when adjusted. A collider blocks unless either
// it or a descendant is adjusted. This uses no moralization.
function oracle(v,e,x,y,z){
 const edge=(a,b)=>e.some(([s,t])=>s===a&&t===b);
 function reaches(a,targets){
   return v.some(b=>edge(a,b)&&(targets.includes(b)||reaches(b,targets)));
 }
 if(reaches(x,z))return false;
 function active(path){
   const a=path.at(-2),b=path.at(-1);
   if(b===y)return true;
   return v.some(c=>{
     if(path.includes(c)||!(edge(b,c)||edge(c,b)))return false;
     if(b===x){if(!edge(c,x))return false;}
     else if(edge(a,b)&&edge(c,b)){if(!z.includes(b)&&!reaches(b,z))return false;}
     else if(z.includes(b))return false;
     return active([...path,c]);
   });
 }
 return !active([x]);
}
test('exhaustive back-door comparison on four-node ordered DAGs for every exposure, outcome and subset',()=>{
 const v=['a','b','c','d'],pool=v.flatMap((a,i)=>v.slice(i+1).map(b=>[a,b]));
 let n=0,passed=0;
 for(let mask=0;mask<64;mask++){
   const edges=pool.filter((e,i)=>mask&(1<<i));
   for(const exposure of v)for(const outcome of v)if(exposure!==outcome)
   for(let set=0;set<4;set++){
     const adjust=v.filter(a=>a!==exposure&&a!==outcome).filter((a,i)=>set&(1<<i));
     const result=auditAdjustment({...scenario(edges,adjust),observed:v,exposure,outcome});
     const expected=oracle(v,edges,exposure,outcome,adjust);
     assert.equal(result.results[0].meetsCriterion,expected,JSON.stringify({edges,exposure,outcome,adjust}));
     n++;passed+=Number(expected);
   }
 }
 assert.equal(n,3072);assert.ok(passed>0&&passed<n);
 console.log('Synthetic queries',n,'criterion met',passed,'criterion not met',n-passed);
});

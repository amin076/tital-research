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

test('a common cause and a mediator are observationally equivalent but disagree about adjustment',()=>{
 const d={...scenario([],['c']),latent:[],graphs:[
  {id:'fork',basis:'upstream',edges:[['c','y'],['c','x']]},
  {id:'chain',basis:'downstream',edges:[['x','c'],['c','y']]},
  {id:'collider',basis:'common response',edges:[['x','c'],['y','c']]}]};
 const {comparison}=auditAdjustment(d);
 assert.deepEqual(comparison.classes,[['fork','chain'],['collider']]);
 const [a,b]=comparison.pairs;
 assert.ok(a.markovEquivalent&&a.adjustmentDisagrees);
 assert.deepEqual(a.examplesInFirstDirection,[['c','x']]);
 assert.deepEqual(a.possibleSingleTargets,['c','x']);
 assert.ok(b.sameSkeleton&&!b.markovEquivalent);
 assert.deepEqual(b.possibleSingleTargets,[]);
 assert.equal(auditAdjustment({...d,latent:['u']}).comparison.pairs,null);
});

// Independent oracle: enumerate all active simple paths for each
// conditioning set. A dummy exposure x with a sole incoming edge from
// the first endpoint permits reuse of the separate path oracle above.
test('all 543 four-node DAGs partition into 185 classes using independent path enumeration',()=>{
 const v=['a','b','c','d'],pairs=v.flatMap((a,i)=>v.slice(i+1).map(b=>[a,b]));
 const classes=new Map(),bySkeleton=new Map();
 let count=0;
 for(let code=0;code<3**pairs.length;code++){
   const edges=pairs.flatMap(([a,b],i)=>{
     const trit=Math.floor(code/3**i)%3;
     return trit?[trit===1?[a,b]:[b,a]]:[];
   });
   const remaining=new Set(v);
   while(remaining.size){
     const root=[...remaining].find(x=>!edges.some(([a,b])=>b===x&&remaining.has(a)));
     if(!root)break;
     remaining.delete(root);
   }
   if(remaining.size)continue;
   count++;
   const signature=pairs.flatMap(([a,b])=>[0,1,2,3].map(bits=>{
     const adjust=v.filter(x=>x!==a&&x!==b).filter((_,i)=>bits&(1<<i));
     return +oracle([...v,'dummy'],[...edges,[a,'dummy']],'dummy',b,adjust);
   })).join('');
   const graph={id:String(code),basis:'exhaustive synthetic graph',edges};
   if(!classes.has(signature))classes.set(signature,graph);
   const skeleton=pairs.map(([x,y])=>Number(edges.some(([a,b])=>(a===x&&b===y)||(a===y&&b===x)))).join('');
   if(!bySkeleton.has(skeleton))bySkeleton.set(skeleton,[]);
   const group=bySkeleton.get(skeleton);
   for(const other of group){
     const result=auditAdjustment({observed:v,latent:[],exposure:'a',outcome:'b',adjust:[],
       graphs:[other.graph,graph]});
     const [p]=result.comparison.pairs;
     assert.equal(p.markovEquivalent,signature===other.signature);
     assert.equal(p.onlyFirst+p.onlySecond,0);
     assert.ok(p.reversals>0);
   }
   group.push({signature,graph});
 }
 assert.equal(count,543);
 assert.equal(classes.size,185);
 assert.equal(bySkeleton.size,64);
});

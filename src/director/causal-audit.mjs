// A conservative sufficient criterion for a single exposure's total effect.
// Each graph is an explicit assumption. There is no inference from names,
// text, fitted outcomes or votes. This module never estimates an effect.
import {z} from 'zod';

const id=z.string().trim().min(1).max(100);
export const adjustmentDesign=z.strictObject({
  exposure:id,outcome:id,observed:z.array(id).min(2).max(32),latent:z.array(id).max(32),
  adjust:z.array(id).max(30),
  graphs:z.array(z.strictObject({id,basis:z.string().trim().min(1).max(500),
    edges:z.array(z.tuple([id,id])).max(256)})).min(1).max(8)
});
const unique=xs=>new Set(xs).size===xs.length;
const links=nodes=>new Map([...nodes].map(v=>[v,new Set()]));
function reachable(starts,adj,skip=new Set()){
  const seen=new Set(starts);
  for(const v of seen)for(const w of adj.get(v))if(!skip.has(w))seen.add(w);
  return seen;
}
function checkGraph({exposure:x,outcome:y,adjust},nodes,{id,edges}){
  const children=links(nodes),parents=links(nodes);
  for(const [a,b] of edges){
    if(!nodes.has(a)||!nodes.has(b)||a===b||children.get(a).has(b))throw Error('Invalid or repeated causal edge');
    children.get(a).add(b);
    if(a!==x)parents.get(b).add(a); // remove exposure's outgoing edges
  }
  const visited=new Set(),active=new Set();
  function visit(a){
    if(active.has(a))throw Error('Causal graph must be acyclic');
    if(visited.has(a))return;
    active.add(a);
    for(const b of children.get(a))visit(b);
    active.delete(a);visited.add(a);
  }
  for(const node of nodes)visit(node);
  const descendants=reachable([x],children);
  const forbidden=adjust.filter(a=>descendants.has(a));
  // d-separation via ancestral reduction and moralization. A conditioned
  // collider (or descendant of it) can open a previously blocked path.
  const ancestors=reachable([x,y,...adjust],parents);
  const moral=links(ancestors);
  for(const v of ancestors){
    const family=[v,...parents.get(v)];
    for(const a of family)for(const b of family)if(a!==b)moral.get(a).add(b);
  }
  const open=reachable([x],moral,new Set(adjust)).has(y);
  return {id,adjustedDescendants:forbidden,openBackdoor:open,
    meetsCriterion:!open&&forbidden.length===0};
}

export function auditAdjustment(input){
  const d=adjustmentDesign.parse(input);
  const {exposure,outcome,observed,latent,adjust,graphs}=d;
  if(!unique([...observed,...latent])||!unique([exposure,outcome,...adjust])||
     ![exposure,outcome,...adjust].every(node=>observed.includes(node))||
     !unique(graphs.map(g=>g.id)))throw Error('Invalid causal variables or graph identities');
  const signatures=graphs.map(g=>JSON.stringify(g.edges.map(e=>JSON.stringify(e)).sort()));
  if(!unique(signatures))throw Error('Repeated causal graph under another label');
  const nodes=new Set([...observed,...latent]);
  const results=graphs.map(g=>checkGraph(d,nodes,g));
  const passing=results.filter(g=>g.meetsCriterion).length;
  return {exposure,outcome,adjust,results,status:passing===graphs.length?'CRITERION_MET_IN_LISTED_GRAPHS':
    passing===0?'CRITERION_NOT_MET':'DEPENDS_ON_GRAPH',scientificStatus:'UNVERIFIED',
    scope:'Single-exposure back-door criterion under registered DAG assumptions. No graph validation, measurement check, overlap test, effect estimate or causal verdict. Failure does not imply nonidentifiability.'};
}

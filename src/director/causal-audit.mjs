// A conservative sufficient criterion for a single exposure's total effect.
// Each graph is an explicit assumption. There is no inference from names,
// text, fitted outcomes or votes. This module never estimates an effect.
import {z} from 'zod';

const id=z.string().trim().min(1).max(100);
const price=z.int().min(1).max(1000000);
const option=z.strictObject({variable:id,cost:price});
const search=z.strictObject({covariates:z.array(option).max(10),measurementBudget:price,
  interventions:z.array(option).max(12),interventionBudget:price});
export const adjustmentDesign=z.strictObject({
  exposure:id,outcome:id,observed:z.array(id).min(2).max(32),latent:z.array(id).max(32),
  adjust:z.array(id).max(30),search:search.optional(),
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
  const comparison=compareGraphs(d,results);
  const proposals=d.search?explore(d,nodes,comparison):null;
  return {exposure,outcome,adjust,results,comparison,...(proposals?{proposals}:{}),status:passing===graphs.length?'CRITERION_MET_IN_LISTED_GRAPHS':
    passing===0?'CRITERION_NOT_MET':'DEPENDS_ON_GRAPH',scientificStatus:'UNVERIFIED',
    scope:'Single-exposure back-door criterion under registered DAG assumptions. No graph validation, measurement check, overlap test, effect estimate or causal verdict. Failure does not imply nonidentifiability.'};
}

// Assumptions are already checked for cycles and undeclared nodes above.
// Compare fully observed DAGs by skeleton and unshielded colliders. Using
// a spectrum of directed adjacency would tie every DAG of this size.
function compareGraphs({graphs,observed,latent},results){
  if(latent.length)return {status:'LATENT_VARIABLES',classes:null,pairs:null};
  const ids=new Map(observed.map((v,i)=>[v,i]));
  const classes=new Map();
  const structures=graphs.map(({id,edges})=>{
    const parents=observed.map(()=>[]), arrows=new Map(), colliders=[];
    const key=(a,b)=>Math.min(a,b)*observed.length+Math.max(a,b);
    for(const [u,v] of edges){
      const a=ids.get(u),b=ids.get(v);
      arrows.set(key(a,b),[a,b]);
      parents[b].push(a);
    }
    for(const [b,ps] of parents.entries()){
      ps.sort((a,c)=>a-c);
      for(const [j,a] of ps.entries())for(const c of ps.slice(j+1))
        if(!arrows.has(key(a,c)))colliders.push([a,b,c]);
    }
    const skeleton=JSON.stringify([...arrows.keys()].sort((x,y)=>x-y));
    const signature=JSON.stringify([skeleton,colliders]);
    if(!classes.has(signature))classes.set(signature,[]);
    classes.get(signature).push(id);
    return {id,arrows,skeleton,signature};
  });
  const pairs=[];
  for(const [i,g] of structures.entries())for(let j=i+1;j<structures.length;j++){
    const h=structures[j],equivalent=g.signature===h.signature;
    const reversed=[];
    let onlyFirst=0,onlySecond=0;
    for(const [key,[a,b]] of g.arrows){
      if(!h.arrows.has(key))onlyFirst++;
      else if(h.arrows.get(key)[0]===b)reversed.push([observed[a],observed[b]]);
    }
    for(const k of h.arrows.keys())if(!g.arrows.has(k))onlySecond++;
    pairs.push({graphs:[g.id,h.id],sameSkeleton:g.skeleton===h.skeleton,
      markovEquivalent:equivalent,onlyFirst,onlySecond,reversals:reversed.length,
      examplesInFirstDirection:reversed.slice(0,4),
      possibleSingleTargets:equivalent?[...new Set(reversed.flat())].sort():[],
      adjustmentDisagrees:results[i].meetsCriterion!==results[j].meetsCriterion});
  }
  return {status:'LISTED_FULLY_OBSERVED_DAGS',classes:[...classes.values()],pairs,
    scope:'Within listed DAGs only. Markov equivalence concerns graphical conditional independences. Potential distinguishing targets assume observational data and a known single-target intervention in the ideal model. No finite-sample power, feasibility, recommendation or authorization.'};
}

// Two separate optimization problems. Observing a covariate is distinct
// from assigning it. No outcome values are used in either search.
function* subsets(items,limit){
  for(let mask=0;mask<2**items.length;mask++){
    const selected=items.filter((_,i)=>mask&(1<<i));
    const cost=selected.reduce((a,v)=>a+v.cost,0);
    if(cost<=limit)yield {variables:selected.map(v=>v.variable).sort(),cost};
  }
}
function cheaper(a,b){
  return a.cost-b.cost||a.variables.length-b.variables.length||
    (JSON.stringify(a.variables)===JSON.stringify(b.variables)?0:JSON.stringify(a.variables)<JSON.stringify(b.variables)?-1:1);
}

function explore(d,nodes,comparison){
  const {covariates,measurementBudget,interventions,interventionBudget}=d.search;
  for(const items of [covariates,interventions]){
    if(!unique(items.map(i=>i.variable))||items.some(i=>!d.observed.includes(i.variable)))
      throw Error('Need distinct observed candidates');
  }
  if(covariates.some(i=>[d.exposure,d.outcome].includes(i.variable)))
    throw Error('Cannot adjust for exposure or outcome');
  let best=null,tried=0,feasible=0;
  const graphWise=d.graphs.map(g=>({id:g.id,best:null}));
  for(const set of subsets(covariates,measurementBudget)){
    tried++;
    const trial={...d,adjust:set.variables};
    let accepted=0;
    for(const [i,g] of d.graphs.entries()){
      if(checkGraph(trial,nodes,g).meetsCriterion){
        accepted++;
        const row=graphWise[i];
        if(!row.best||cheaper(set,row.best)<0)row.best=set;
      }
    }
    if(accepted===d.graphs.length){
      feasible++;
      if(!best||cheaper(set,best)<0)best=set;
    }
  }
  const adjustment={best,graphWise,tried,feasible,status:best?'SHARED_SET':'NO_SHARED_SET_IN_BUDGET'};
  const experiment=designInterventions(comparison,interventions,interventionBudget);
  return {adjustment,experiment,scientificStatus:'UNVERIFIED',authorized:false,
    scope:'Search over registered options only. Each target means a separate ideal single-node intervention. No effect estimate, data collection, sample-size or feasibility claim.'};
}

// For observationally equivalent fully observed DAGs a single perfect
// intervention removes incoming arrows. A reversed edge incident to its
// target therefore changes the manipulated skeleton. Other pairs are
// already structurally distinct and earn no intervention credit.
function designInterventions(comparison,options,budget){
  if(!comparison.pairs)return {status:'LATENT_REQUIRES_REVIEW',best:null};
  const pairs=comparison.pairs.filter(p=>p.markovEquivalent);
  if(!pairs.length)return {status:'NO_EQUIVALENT_PAIR',best:null};
  let best=null,tried=0;
  for(const set of subsets(options,budget)){
    tried++;
    const separated=pairs.filter(p=>p.possibleSingleTargets.some(v=>set.variables.includes(v)));
    const disagreements=separated.filter(p=>p.adjustmentDisagrees).length;
    const row={...set,covered:separated.length,disagreements};
    if(!best||row.covered>best.covered||row.covered===best.covered&&
       (row.disagreements>best.disagreements||row.disagreements===best.disagreements&&cheaper(row,best)<0))best=row;
  }
  const witnesses=pairs.map(p=>({graphs:p.graphs,
    targets:best.variables.filter(v=>p.possibleSingleTargets.includes(v))}));
  return {tried,status:best.covered===pairs.length?'ALL_PAIRS_SEPARABLE':best.covered?'PARTIAL':'UNRESOLVED',
    best,witnesses,unresolved:witnesses.filter(w=>!w.targets.length).map(w=>w.graphs)};
}

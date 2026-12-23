import {test} from 'node:test';
import assert from 'node:assert/strict';
import {auditAdjustment} from '../src/director/causal-audit.mjs';

const opt=(variable,cost=1)=>({variable,cost});
const graph=(id,edges)=>({id,basis:'Synthetic assumptions '+id,edges});
const base=()=>({exposure:'x',outcome:'y',observed:['x','y','a','b'],latent:[],adjust:[],
  graphs:[graph('chain',[['x','a'],['a','y']]),graph('fork',[['a','x'],['a','y']])],
  search:{covariates:[opt('a'),opt('b')],measurementBudget:2,
    interventions:[opt('a',2),opt('x'),opt('b')],interventionBudget:2}});
test('two equivalent explanations require different adjustments and one affordable intervention',()=>{
  const d=base(),result=auditAdjustment(d);
  const {adjustment:a,experiment:e}=result.proposals;
  assert.equal(a.best,null);
  assert.deepEqual(a.graphWise.map(g=>g.best.variables),[[],['a']]);
  assert.deepEqual(e.best,{variables:['x'],cost:1,covered:1,disagreements:1});
  assert.deepEqual(e.unresolved,[]);
  assert.equal(result.proposals.authorized,false);
  assert.deepEqual(auditAdjustment(JSON.parse(JSON.stringify(d))),result);
});
test('choose a shared blocker by cost across rivals, withhold latent intervention claims',()=>{
  const d=base();
  const common=[['a','x'],['b','a'],['b','y']];
  d.graphs=[graph('common',common),graph('plus',[...common,['x','y']])];
  d.search.covariates=[opt('a',2),opt('b')];
  assert.deepEqual(auditAdjustment(d).proposals.adjustment.best,{variables:['b'],cost:1});
  d.latent=['hidden'];
  d.graphs.push(graph('latent',[['hidden','x'],['hidden','y']]));
  const p=auditAdjustment(d).proposals;
  assert.equal(p.adjustment.best,null);
  assert.equal(p.experiment.status,'LATENT_REQUIRES_REVIEW');
  for(const name of ['x','hidden','missing','a']){
    const invalid=structuredClone(d);invalid.search.covariates.push(opt(name));
    assert.throws(()=>auditAdjustment(invalid));
  }
});

// Independent oracle. Strip incoming edges after each assignment and
// compare resulting skeletons for all orientations of a rooted path.
test('optimal coverage matches exhaustive single-target sequences for every budget',()=>{
  const v=['x','a','b','y'],d=base();
  d.graphs=v.map((root,j)=>graph(root,v.slice(1).map((b,i)=>i<j?[b,v[i]]:[v[i],b])));
  let trials=0;
  for(let mask=0;mask<16;mask++)for(let budget=1;budget<=6;budget++){
    const opts=v.map((s,i)=>opt(s,1+i%3)).filter((_,i)=>mask&(1<<i));
    Object.assign(d.search,{interventionBudget:budget,interventions:opts});
    const {best,unresolved}=auditAdjustment(d).proposals.experiment;
    const signature=(g,seq)=>JSON.stringify(seq.map(({variable})=>g.edges.filter(e=>e[1]!==variable)
      .map(e=>[...e].sort()).sort()));
    let max=0,minCost=0;
    function check(used,cost){
      const signatures=d.graphs.map(g=>signature(g,used));
      const count=signatures.reduce((s,sig,i)=>s+signatures.slice(i+1).filter(v=>v!==sig).length,0);
      if(count>max||count===max&&cost<minCost){max=count;minCost=cost;}
      for(const o of opts)if(!used.includes(o)&&cost+o.cost<=budget)check([...used,o],cost+o.cost);
    }
    check([],0);
    assert.deepEqual([best.covered,best.cost,unresolved.length],[max,minCost,6-max]);
    trials++;
  }
  assert.equal(trials,96);
});

// Development only. Eligibility and provenance must be resolved upstream.
// No inferred score is a label or a permission to write into memory.
import {compare} from './evidence-replay.mjs';

function key(value) {
  if(typeof value !== 'string' || !value.trim() || value!==value.trim()) throw Error('invalid key');
  return value;
}
function terms(text) {
  const words=key(text).normalize('NFC').match(/[\p{L}\p{M}\p{N}]+/gu);
  if(!words) throw Error('empty document');
  return new Set(words);
}

// One document-frequency contribution per source family and class.
// Mixed families contribute to both classes, never a majority verdict.
export function rankScreening({reviewed,candidates,scope,cutoff}) {
  key(scope);
  if(!Number.isSafeInteger(cutoff)||cutoff<0) throw Error('invalid cutoff');
  const seen=new Set(), trainingRoots=new Set(), groups=[new Map(),new Map()];
  function identify(row) {
    key(row.id); key(row.root);
    if(row.scope!==scope || seen.has(row.id)) throw Error('scope or duplicate');
    seen.add(row.id);
  }
  for(const row of reviewed) {
    identify(row);
    if(typeof row.include!=='boolean'||row.status!=='reviewed'||
      !Number.isSafeInteger(row.at)||row.at<0||row.at>cutoff) throw Error('invalid review');
    trainingRoots.add(row.root);
    const bucket=groups[Number(row.include)];
    if(!bucket.has(row.root)) bucket.set(row.root,new Set());
    for(const word of terms(row.text)) bucket.get(row.root).add(word);
  }
  const counts=groups.map(bucket=>{
    const count=new Map();
    for(const words of bucket.values()) for(const word of words)
      count.set(word,(count.get(word)??0)+1);
    return count;
  });
  const ready=groups.every(g=>g.size>0);
  const ranked=candidates.map(row=>{
    identify(row);
    if(trainingRoots.has(row.root)||'include' in row) throw Error('holdout leakage');
    const words=terms(row.text);
    const contributions=[];
    if(ready) for(const term of words) {
      if(!counts.some(m=>m.has(term))) continue;
      const [neg,pos]=counts.map((m,i)=>((m.get(term)??0)+1)/(groups[i].size+2));
      if(pos!==neg) contributions.push({term,weight:Math.log(pos/neg)});
    }
    const score=contributions.reduce((s,c)=>s+c.weight,0)/Math.sqrt(words.size);
    return {id:row.id,score,contributions};
  });
  return {mode:ready?'reviewed-frequency':'input-order',ranked:ranked.sort((a,b)=>b.score-a.score)};
}

// Gold is joined only after ranking. Every candidate is accounted for.
export function replay(input,{relevant,opposing},limit) {
  const {mode,ranked}=rankScreening(input);
  const roots=Object.fromEntries(input.candidates.map(r=>[r.id,r.root]));
  const baseline=input.candidates.map(r=>r.id);
  const learned=ranked.map(r=>r.id);
  const score=channels=>compare({channels,roots,relevant,opposing,limit});
  const {baseline:original,fusion,diverse}=score([baseline,learned]);
  const reranked=score([learned]).baseline;
  const selected=new Set(reranked.ids);
  return {mode,original,reranked,fusion,diverse,ranked,deferred:learned.filter(id=>!selected.has(id))};
}

// Maximise expected pairs separated per unit of measurement cost.
// Deterministic categorical predictions only. Missing predictions do not
// separate a pair. A tie or zero information never resolves a hypothesis.
export function nextMeasurement(hypotheses,proposals,budget) {
  const ids=new Set(hypotheses.map(key));
  if(ids.size!==hypotheses.length||ids.size<2||!Number.isSafeInteger(budget)||budget<0)
    throw Error('invalid design');
  let best=null;
  const seen=new Set();
  for(const {id,cost,predictions} of proposals) {
    if(seen.has(key(id))||!Number.isSafeInteger(cost)||cost<=0) throw Error('invalid proposal');
    seen.add(id);
    const bins=new Map();
    let pairs=0, known=0;
    for(const [h,outcome] of Object.entries(predictions)) {
      if(!ids.has(h)) throw Error('unknown hypothesis');
      if(outcome===null) continue;
      const n=bins.get(key(outcome))??0;
      pairs+=known-n; known++;
      bins.set(outcome,n+1);
    }
    if(cost<=budget && pairs>0 && (!best || pairs/cost>best.pairs/best.cost))
      best={id,cost,pairs,unknown:ids.size-known};
  }
  return best;
}

// Exact static plan for small sets. Each unordered pair counts once across
// measurements. This is a candidate experiment, never proof of causation.
export function planMeasurements(hypotheses,proposals,budget) {
  if(hypotheses.length>32||proposals.length>16) throw Error('exact search capacity');
  nextMeasurement(hypotheses,proposals,budget);
  const options=proposals.map(({id,cost,predictions})=>{
    let mask=0n;
    for(let i=0;i<hypotheses.length;i++) for(let j=0;j<i;j++){
      const a=hypotheses[i],b=hypotheses[j];
      mask<<=1n;
      if(Object.hasOwn(predictions,a)&&Object.hasOwn(predictions,b)&&
        predictions[a]!=null && predictions[b]!=null && predictions[a]!==predictions[b]) mask|=1n;
    }
    return {id,cost,mask};
  });
  let best={ids:[],cost:0,pairs:0};
  function search(index,ids,cost,mask){
    const pairs=mask.toString(2).replaceAll('0','').length;
    if(pairs>best.pairs || (pairs===best.pairs&&cost<best.cost)) best={ids,cost,pairs};
    for(let j=index;j<options.length;j++){
      const o=options[j], merged=mask|o.mask;
      if(merged!==mask&&o.cost<=budget-cost) search(j+1,[...ids,o.id],cost+o.cost,merged);
    }
  }
  search(0,[],0,0n);
  return {...best,unresolved:hypotheses.length*(hypotheses.length-1)/2-best.pairs};
}

// Advisory screening only. Omitted votes are unknown. An entire panel can
// be wrong, so unanimous negatives remain visible to subsequent audits.
export function triage(ids,panels) {
  const corpus=new Set(ids.map(key));
  if(corpus.size!==ids.length||!panels.length) throw Error('invalid corpus or panel');
  const names=new Set();
  for(const {name,votes} of panels){
    if(names.has(key(name))||!votes||Array.isArray(votes)||typeof votes!=='object')
      throw Error('invalid panel');
    names.add(name);
    for(const [id,decision] of Object.entries(votes))
      if(!corpus.has(id)||![true,false,null].includes(decision)) throw Error('invalid decision');
  }
  return ids.map(id=>{
    const include=[],exclude=[],unknown=[];
    for(const {name,votes} of panels){
      const v=Object.hasOwn(votes,id)?votes[id]:null;
      (v===true?include:v===false?exclude:unknown).push(name);
    }
    const action=include.length?'screen':unknown.length?'resolve':'defer-for-audit';
    return {id,action,include,exclude,unknown};
  });
}

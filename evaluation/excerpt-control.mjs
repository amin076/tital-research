// Exact finite randomization baseline conditional on documents and quote
// lengths. No labels enter extraction or the distribution of eligible starts.
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {auditExposed} from './retention-trace.mjs';

const norm=x=>x.replace(/\s+/gu,' ').trim();
const add=(map,k,n)=>map.set(k,(map.get(k)??0n)+n);
function windows(text,width,unit){
  const starts=[];
  for(const m of text.matchAll(unit==='word'?/(?<!\S)\S/gu:/^[^\S\r\n]*\S/gmu)){
    const from=m.index+m[0].length-1;
    if(from+width>text.length)break;
    // Do not bisect a surrogate pair at the end.
    if(!/[\uDC00-\uDFFF]/u.test(text[from+width]??''))starts.push(from);
  }
  return starts;
}

export function controlCase({targets,documents},{unit,retain}){
  assert.ok(['word','line'].includes(unit)&&[true,false,'stable'].includes(retain));
  assert.ok(targets.length>0&&targets.length<=16);
  const required=targets.map(t=>norm(t.text));
  assert.ok(required.every(Boolean));
  const all=(1<<targets.length)-1;
  let observed=0,original=0,randomSlots=0,degenerate=0;
  let masses=new Map([[0,1n]]);
  for(const {text,id,before,after,same} of documents){
    assert.ok(same&&after.length<=2&&before.length<=2);
    const match=q=>{
      const value=norm(q);
      return targets.reduce((mask,t,i)=>t.sourceId===id&&value.includes(required[i])?mask|(1<<i):mask,0);
    };
    const fixed=before.length?after.findIndex(q=>q.includes(before[0])):-1;
    assert.ok(!before.length||fixed>=0);
    for(const q of before)original|=match(q);
    for(const [index,q] of after.entries()){
      assert.ok(q.length>0&&q.length<=480&&text.includes(q));
      const actual=match(q);
      observed|=actual;
      const counts=new Map();
      if((retain&&index===fixed)||(retain==='stable'&&before.includes(q)))counts.set(actual,1n);
      else {
        const starts=windows(text,q.length,unit);
        // A document with no admissible position stays fixed.
        if(!starts.length){counts.set(actual,1n);degenerate++}
        else{
          randomSlots++;
          for(const i of starts)add(counts,match(text.slice(i,i+q.length)),1n);
        }
      }
      // Keep the joint hit mask. Multiplying marginal hit probabilities
      // would wrongly assume independent coverage of clauses in one quote.
      const next=new Map();
      for(const [old,n] of masses)for(const [bits,k] of counts)add(next,old|bits,n*k);
      masses=next;
    }
  }
  const total=[...masses.values()].reduce((a,b)=>a+b,0n),pass=masses.get(all)??0n;
  return {before:original===all,after:observed===all,pass:String(pass),total:String(total),
    probability:Number(pass)/Number(total),randomSlots,degenerate};
}

export function controlReport(root,select){
  const rows=[];
  const {inputs,implementation,replay}=auditExposed(root,select,'bounded',row=>rows.push(row));
  assert.equal(replay.baselineDifferences,0);
  const conditions=[];
  for(const unit of ['line','word'])for(const retain of [true,false,'stable']){
    const cases=rows.map(row=>controlCase(row,{unit,retain}));
    assert.equal(cases.filter(r=>r.before).length,replay.beforeComplete);
    assert.equal(cases.filter(r=>r.after).length,replay.afterComplete);
    const sum=f=>cases.reduce((s,c)=>s+f(c),0);
    const expectedComplete=sum(c=>c.probability);
    const expectedGains=sum(c=>c.before?0:c.probability);
    const expectedLosses=sum(c=>c.before?1-c.probability:0);
    assert.ok(Math.abs(expectedComplete-replay.beforeComplete-expectedGains+expectedLosses)<1e-8);
    conditions.push({unit,retain,expectedComplete,expectedGains,expectedLosses,
      expectedAmongBoundedGains:sum(c=>!c.before&&c.after?c.probability:0),
      impossible:sum(c=>Number(c.pass==='0')),guaranteed:sum(c=>Number(c.pass===c.total)),
      randomSlots:sum(c=>c.randomSlots),degenerate:sum(c=>c.degenerate)});
  }
  return {scope:'Exposed v13 synthetic excerpts. Conditional random starts with replacement per slot, same source, same UTF-16 length. Overlap and clipped endings allowed. Retain locks the bounded quote containing the old primary. Stable also locks exact unchanged quotes. Counts are expectations, not new trials or significance tests.',
    inputs,implementation,cases:rows.length,documents:replay.documents,
    original:replay.beforeComplete,bounded:replay.afterComplete,gains:replay.gains,losses:replay.losses,conditions};
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const {localQuotes}=await import('../src/director/modes.mjs');
  console.log(JSON.stringify(controlReport(resolve(process.argv[2]),localQuotes),null,2));
}

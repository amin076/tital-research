// Descriptive only. Never infer the probability of a reversal from Spearman rho.
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';

function rate(value){
  if (value == null) return null;
  if (!Array.isArray(value) || value.length!==2 || !value.every(Number.isSafeInteger) ||
      value[0]<0 || value[1]<value[0]) throw new TypeError('expected [successes, trials]');
  return value[1] ? value.map(BigInt) : null;
}

function order(a,b){
  if (!a || !b) return null;
  const d=a[0]*b[1]-b[0]*a[1];
  return d<0n ? -1 : d>0n ? 1 : 0;
}

// Values must use the same direction in both environments. The declared roster
// includes methods absent from both inputs, to make missing comparisons visible.
export function transfer(roster,source,target){
  if (!Array.isArray(roster) || !roster.every(k=>typeof k==='string' && k.trim()) ||
      new Set(roster).size!==roster.length) throw new Error('invalid roster');
  const prepare=m=>{
    if (!m || typeof m!=='object' || Array.isArray(m) ||
        Object.keys(m).some(k=>!roster.includes(k))) throw new Error('unknown method or invalid results');
    return roster.map(k=>rate(Object.hasOwn(m,k)?m[k]:null));
  };
  const a=prepare(source),b=prepare(target);
  const counts={same:0,reversed:0,tieSource:0,tieTarget:0,tieBoth:0,unavailable:0};
  const pairs=[];
  for (let i=0;i<roster.length;i++) for(let j=i+1;j<roster.length;j++){
    const before=order(a[i],a[j]),after=order(b[i],b[j]);
    const status=before===null||after===null?'unavailable':
      !before?(!after?'tieBoth':'tieSource'):!after?'tieTarget':
      before===after?'same':'reversed';
    counts[status]++;
    pairs.push({methods:[roster[i],roster[j]],before,after,status});
  }
  const strict=counts.same+counts.reversed;
  return {counts,strict,total:pairs.length,strictReversalRate:strict?counts.reversed/strict:null,pairs};
}

export function report(totals,variants){
  const policy=Object.keys(totals),excerpts=Object.keys(variants);
  function design(group,metric){
    return Object.fromEntries(policy.map(p=>{
      const r=totals[p][group];
      if (!r || r.cost!==3*r.count ||
          r.correctUnique+r.wrongUnique+r.ambiguous+r.none!==r.count) throw new Error('unmatched budget or count');
      return [p,[r[metric],r.count]];
    }));
  }
  const memory=metric=>Object.fromEntries(excerpts.map(p=>{
    const r=variants[p].counts[metric];
    if (r.count!==r.kept+r.gained+r.lost+r.missedBoth) throw new Error('unmatched denominator');
    return [p,[r.kept+r.gained,r.count]];
  }));
  const compare=(names,from,to)=>({source:from,target:to,...transfer(names,from,to)});
  return {
    scope:'Retrospective exposed synthetic cases. Policies share inputs. Uniform averages six ordered continuations per start. No independence, release or generalization claim.',
    correctUniqueInSetToGenerated:compare(policy,design('in-set','correctUnique'),design('generated','correctUnique')),
    wrongUniqueGeneratedToOutside:compare(policy,design('generated','wrongUnique'),design('outside','wrongUnique')),
    completeCaseToCluster:compare(excerpts,memory('cases'),memory('clusters')),
    completeCaseToSpan:compare(excerpts,memory('cases'),memory('spans'))
  };
}
if (process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const read=name=>JSON.parse(readFileSync(new URL('../docs/'+name+'.json',import.meta.url),'utf8'));
  console.log(JSON.stringify(report(read('discovery-development').totals,read('excerpt-roles').variants),null,2));
}

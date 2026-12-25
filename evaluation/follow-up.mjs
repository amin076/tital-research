// Matched synthetic comparisons. A missing later result is never a failure.
// The caller must supply fixed eligibility, outcome and observation window.
const valid=x=>typeof x==='string' && !!x.trim();
const range=(lo,hi,total)=>({low:lo,high:hi,total,
  proportions:total?[lo/total,hi/total]:null});

export function followUp({beforeVersion,afterVersion,windowId,eligible,rows}){
  if (![beforeVersion,afterVersion,windowId].every(valid) ||
      !Array.isArray(eligible) || !Array.from(eligible).every(valid) ||
      new Set(eligible).size!==eligible.length || !Array.isArray(rows)) throw Error('invalid follow-up roster');
  const index=new Map(eligible.map(id=>[id,null]));
  for(const r of rows){
    if (!r || index.get(r.id)!==null || typeof r.before!=='boolean' ||
      (typeof r.after!=='boolean' && r.after!==null) || !valid(r.windowId))
      throw Error('missing baseline, invalid verdict or unmatched row');
    index.set(r.id,r);
  }
  if(index.size!==rows.length)throw Error('incomplete baseline roster');
  const a={both:0,lost:0,gained:0,neither:0,unknownAfterPass:0,unknownAfterFail:0};
  let changedWindow=0;
  for(const {before,after,windowId:label} of index.values()){
    if(label!==windowId)changedWindow++;
    if(after===null)a[before?'unknownAfterPass':'unknownAfterFail']++;
    else if(before)a[after?'both':'lost']++;
    else a[after?'gained':'neither']++;
  }
  const n=eligible.length;
  const scope={scientificStatus:'UNVERIFIED',beforeVersion,afterVersion,windowId,total:n,changedWindow};
  if(beforeVersion!==afterVersion||changedWindow)
    return {...scope,status:'INCOMPARABLE',bounds:null};
  const {both,lost,gained,unknownAfterPass:u,unknownAfterFail:v}=a;
  const passed=both+lost+u;
  return {...scope,status:!n?'EMPTY':u+v?'PARTIAL':'PAIRED',cells:a,
    bounds:{
      retentionGivenPass:range(both,both+u,passed),
      recoveryGivenFailure:range(gained,gained+v,n-passed),
      passedTwice:range(both,both+u,n),
      later:range(both+gained,both+gained+u+v,n),
      net:range(gained-lost-u,gained-lost+v,n)
    }};
}

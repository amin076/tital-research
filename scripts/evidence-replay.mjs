// Offline comparison only. Each input list must already be scoped and eligible.
// A shared provenance root counts once for coverage, never as a vote for truth.
export function compare({channels, roots, relevant, opposing, limit}) {
  if (!Number.isSafeInteger(limit) || limit < 1 || !Array.isArray(channels) || !channels.length ||
      !roots || typeof roots !== 'object') throw Error('invalid replay');
  const check = list => {
    if (!Array.isArray(list) || new Set(list).size !== list.length ||
        list.some(id => typeof id !== 'string' || !id.trim() || !Object.hasOwn(roots,id) ||
          typeof roots[id] !== 'string' || !roots[id].trim())) throw Error('duplicate or unresolved identity');
  };
  [...channels,relevant,opposing].forEach(check);
  if (!relevant.length || opposing.some(id=>!relevant.includes(id))) throw Error('invalid gold set');
  const score = new Map();
  for (const channel of channels) channel.forEach((id,i)=>score.set(id,(score.get(id)??0)+1/(61+i)));
  const fused = [...score.keys()].sort((a,b)=>score.get(b)-score.get(a));
  const sources = new Set(), first=[], rest=[];
  for (const id of fused) {
    (sources.has(roots[id]) ? rest : first).push(id);
    sources.add(roots[id]);
  }
  function report(order) {
    const ids = order.slice(0,limit), hits=ids.filter(id=>relevant.includes(id));
    return {ids, precision:ids.length?hits.length/ids.length:null, recall:hits.length/relevant.length,
      opposingRecall:opposing.length?opposing.filter(id=>ids.includes(id)).length/opposing.length:null,
      relevantRoots:new Set(hits.map(id=>roots[id])).size, missed:relevant.filter(id=>!ids.includes(id))};
  }
  return {baseline:report(channels[0]), fusion:report(fused), diverse:report(first.concat(rest))};
}

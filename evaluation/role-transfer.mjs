// Synthetic development experiment only. No fitted terms enter the application.
const words=text=>new Set(text.toLowerCase().match(/\p{L}{3,}/gu)??[]);
const norm=s=>s.replace(/\s+/gu,' ').trim();
const segmenter=new Intl.Segmenter('en',{granularity:'sentence'});
export function fitRoleProfile(training) {
  const counts=new Map(), groups=new Set();
  for(const {round,cases} of training)for(const c of cases){
    const id=round+'/'+c.clusterId;
    groups.add(id);
    for(const source of c.sources){
      const labels=c.gold.requiredSpans.filter(r=>r.sourceId===source.id).map(r=>norm(r.text));
      if(!labels.length)continue;
      for(const line of source.content.split(/\r?\n/u)){
        for(const {segment} of segmenter.segment(line)){
          const text=norm(segment);
          if(text.length<10)continue;
          const role=labels.some(label=>text.includes(label)||label.includes(text))?'positive':'background';
          for(const word of words(text)){
            if(!counts.has(word))counts.set(word,{positive:new Set(),background:new Set(),all:new Set()});
            counts.get(word)[role].add(id);
            counts.get(word).all.add(id);
          }
        }
      }
    }
  }
  const odds=n=>Math.log((1+n)/(1+groups.size-n));
  const weights=new Map();
  for(const [word,bins] of counts)if(bins.all.size>=5)
    weights.set(word,odds(bins.positive.size)-odds(bins.background.size));
  return {coverage(text){
    const known=[...words(text)].filter(word=>weights.has(word));
    const total=known.reduce((sum,word)=>sum+weights.get(word),0);
    return known.length&&total/known.length < -1 ? 1 : 0;
  }};
}

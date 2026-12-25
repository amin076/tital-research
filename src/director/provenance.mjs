import {createHash} from 'node:crypto';

const digest = value => createHash('sha256').update(value).digest('hex');
const clone = value => structuredClone(value);
const kinds = new Set(['study','dataset','document','report','other']);
const hashPattern = /^[a-f0-9]{64}$/u;
const text = (value, label, max=2048) => {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > max) throw Error('Invalid '+label);
  return value.trim();
};
const when = now => {
  if (typeof now !== 'number' || !Number.isFinite(now)) throw Error('Invalid provenance time');
  return new Date(now).toISOString();
};
const date = value => {
  if (value == null) return null;
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/u.test(value) ||
      !Number.isFinite(Date.parse(value)) || new Date(value).toISOString().slice(0,10)!==value) throw Error('Invalid publication date');
  return value;
};
const same = (a,b) => JSON.stringify(a) === JSON.stringify(b);
const sourceKey = url => 'SOURCE-'+digest(url).slice(0,32);
const refKey = ref => `${ref.sourceId}@${ref.version}`;
const pairKey = (a,b) => [refKey(a),refKey(b)].sort().join('|');

// A review revises a judgment about exact source versions. Preserve every
// receipt, but do not let an obsolete judgment remain an active graph edge.
function effectiveReviews(value) {
  const pairs=new Map();
  for(const review of value.relations)for(let a=0;a<review.sourceRefs.length;a++)for(let b=a+1;b<review.sourceRefs.length;b++){
    const sourceRefs=[review.sourceRefs[a],review.sourceRefs[b]].sort((x,y)=>refKey(x).localeCompare(refKey(y)));
    pairs.set(pairKey(...sourceRefs),{sourceRefs,relation:review.relation,originId:review.originId??null,reviewEventId:review.eventId});
  }
  return pairs;
}

/** Source identity normalization removes only tracking parameters and fragments. */
export function canonicalSourceUrl(value) {
  const url = new URL(text(value,'source URL',4096));
  if (url.protocol!=='https:' || url.username || url.password) throw Error('HTTPS source without credentials required');
  url.hash='';
  for (const key of [...url.searchParams.keys()]) if (/^(?:utm_|fbclid$|gclid$)/iu.test(key)) url.searchParams.delete(key);
  url.searchParams.sort();
  return url.href;
}

function empty() { return {schemaVersion:1,sources:[],observations:[],relations:[],notices:[]}; }
function registry(company) {
  if (!company || typeof company!=='object' || Array.isArray(company)) throw Error('Invalid topic');
  return company.provenance ?? empty();
}
function sourceById(value,id) { const source=value.sources.find(x=>x.id===id); if(!source)throw Error('Unknown provenance source');return source; }
function versionOf(value,ref) {
  if(!ref || !Number.isInteger(ref.version) || ref.version<1)throw Error('Invalid source version');
  const source=sourceById(value,text(ref.sourceId,'source ID',100));
  const version=source.versions.find(x=>x.version===ref.version);
  if(!version)throw Error('Unknown source version');
  return {source,version};
}
function actorReview(input) {
  const actor=text(input.actor,'review actor',100), reason=text(input.reason,'review reason',2000);
  if(/director-policy|automated|language model/iu.test(actor))throw Error('Explicit operator review required');
  return {actor,reason};
}
function originClaim(origin, basis='provided source metadata') {
  if(!origin || typeof origin!=='object' || !kinds.has(origin.kind))throw Error('Invalid source origin');
  const id=text(origin.id,'origin identifier',2048).normalize('NFC');
  return {kind:origin.kind,id,basis:text(origin.basis??basis,'origin basis',2000),trust:'SOURCE_HINT'};
}

// Only explicit opening metadata can assert lineage. Neither a bibliography
// nor an example is provenance metadata. Retain the original matched line.
const bibliography=/^\s*(?:#{1,6}\s*)?(?:references|bibliography|works cited|منابع|مراجع|فهرست منابع)\s*[:：]?\s*$/iu;
function opening(content){
  const lines=[];
  let fence=null;
  for(const line of content.split(/\r?\n/u)){
    const mark=/^\s*(~~~|\x60\x60\x60)/u.exec(line)?.[1];
    if(mark){fence=fence===mark?null:fence??mark;continue;}
    if(fence)continue;
    if(bibliography.test(line))break;
    lines.push(line);
  }
  return lines;
}
function originHints(content,provided,legacy=false){
  const found=[];
  if(provided!=null){
    const values=Array.isArray(provided)?provided:[provided];
    if(values.length>32)throw Error('Too many source origin hints');
    for(const value of values)found.push(originClaim(value));
  }
  const start=content.slice(0,6000);
  const lines=legacy?start.split(/\r?\n/u):opening(start);
  for(const line of lines){
    if(!legacy&&line.length>2000)continue;
    const match=/^\s*(?:[-*]\s*)?(Original (?:study|source|report)|Source of record|Derived from|Study (?:ID|DOI)|Dataset (?:ID|DOI)|Data origin)\s*:\s*(.{1,2048})\s*$/iu.exec(line)||
      (!legacy&&/^\s*(?:[-*]\s*)?(شناسه[ٔ‌ی]*\s+(?:مطالعه|پژوهش|مجموعه[ ‌]داده|داده)|منشأ داده|منبع اصلی|برگرفته از|گزارش اصلی)\s*[:：]\s*(.{1,1900})\s*$/u.exec(line));
    if(!match)continue;
    const label=match[1].toLowerCase(),raw=match[2].trim();
    const kind=/dataset|data origin|داده/u.test(label)?'dataset':/study|مطالعه|پژوهش/u.test(label)?'study':/report|گزارش/u.test(label)?'report':'document';
    let id=raw;
    try{if(/^https:\/\//iu.test(raw))id=canonicalSourceUrl(raw);}catch{continue;}
    found.push(originClaim({kind,id,basis:match[0].trim()}));
  }
  return [...new Map(found.map(x=>[x.kind+':'+x.id,x])).values()].sort((a,b)=>(a.kind+':'+a.id).localeCompare(b.kind+':'+b.id));
}

function originKey(kind,raw){
  const token=raw.normalize('NFC').trim();
  const doi=/^(?:(?:doi:\s*)|(?:https?:\/\/(?:dx\.)?doi\.org\/))?(10\.\d{4,9}\/[^\s?#]+)$/iu.exec(token);
  if(doi)return 'doi:'+doi[1].toLowerCase();
  if(/^https:\/\//iu.test(token)){
    try{return 'url:'+canonicalSourceUrl(token);}catch{ /* Opaque identifier. */ }
  }
  // Preserve type and case for opaque accessions.
  return 'id:'+kind+':'+token;
}

// A substantial repeated measurement block warrants review. Short phrases,
// prose without readings and isolated methods snippets create no such edge.
// Preserve case, digits, signs and units. Store only hashes, never extra text.
function copySignals(content){
  const body=opening(content).join('\n'),signals=new Set();
  const normalize=s=>s.normalize('NFC').trim().replace(/\s+/gu,' ');
  const whole=normalize(body);
  for(const candidate of [whole,...body.split(/\n[ \t]*\n/u).map(normalize)]){
    if(candidate.length<160||candidate.length<whole.length*.45)continue;
    if(new Set(candidate.match(/\p{N}+(?:[.٫]\p{N}+)?/gu)??[]).size<2)continue;
    if(new Set(candidate.match(/\p{L}+/gu)??[]).size<18)continue;
    signals.add(digest(candidate));
  }
  return [...signals].sort();
}

/** Validates stored sidecars without silently repairing malformed history. */
export function validateProvenance(company) {
  const value=registry(company);
  if(value.schemaVersion!==1 || !['sources','observations','relations','notices'].every(k=>Array.isArray(value[k])))throw Error('Invalid provenance registry');
  const ids=new Set();
  for(const source of value.sources){
    if(source.url!==canonicalSourceUrl(source.url)||source.id!==sourceKey(source.url) || ids.has(source.id) || !Array.isArray(source.versions) || !source.versions.length || source.latestVersion!==source.versions.length)throw Error('Invalid source revision history');
    ids.add(source.id);
    for(const [i,v] of source.versions.entries()){
      if(v.version!==i+1 || !hashPattern.test(v.sha256) || !Array.isArray(v.originHints) || !Number.isFinite(Date.parse(v.observedAt)))throw Error('Invalid source revision');
      date(v.publishDate);
      if(v.copySignals!==undefined&&(!Array.isArray(v.copySignals)||v.copySignals.length>3||
        !v.copySignals.every(x=>hashPattern.test(x))||new Set(v.copySignals).size!==v.copySignals.length))
        throw Error('Invalid copy signals');
      text(v.snapshotId,'stored snapshot ID',200);if(v.runId!=null)text(v.runId,'stored run ID',200);
      for(const hint of v.originHints){if(hint.trust!=='SOURCE_HINT')throw Error('Invalid origin hint');originClaim(hint);}
    }
  }
  const operations=new Set();
  for(const row of value.observations){
    text(row.eventId,'stored source observation ID',500);
    if(operations.has(row.eventId)||!hashPattern.test(row.fingerprint)||!Number.isFinite(Date.parse(row.observedAt)))throw Error('Invalid source observation');
    operations.add(row.eventId);const {source,version}=versionOf(value,row);
    text(row.snapshotId,'stored observation snapshot ID',200);if(row.runId!=null)text(row.runId,'stored observation run ID',200);
    const expected=digest(JSON.stringify({url:source.url,sha256:version.sha256,publishDate:version.publishDate,hints:version.originHints,...(version.copySignals?{copySignals:version.copySignals}:{}),snapshotId:row.snapshotId,runId:row.runId}));
    if(row.fingerprint!==expected)throw Error('Stored source observation does not match its revision');
  }
  const relationIds=new Set();
  for(const row of value.relations){
    text(row.eventId,'stored lineage review ID',500);
    if(relationIds.has(row.eventId)||!['SHARED_ORIGIN','INDEPENDENT'].includes(row.relation)||!Array.isArray(row.sourceRefs)||row.sourceRefs.length<2||!Number.isFinite(Date.parse(row.at)))throw Error('Invalid lineage review');
    relationIds.add(row.eventId);actorReview(row);
    if(row.relation==='SHARED_ORIGIN')text(row.originId,'stored reviewed origin',2048);
    if(new Set(row.sourceRefs.map(x=>x.sourceId)).size!==row.sourceRefs.length)throw Error('Repeated lineage source');
    row.sourceRefs.forEach(ref=>versionOf(value,ref));
  }
  const noticeIds=new Set();
  for(const row of value.notices){
    text(row.eventId,'stored source notice ID',500);
    if(noticeIds.has(row.eventId)||!['CORRECTION','RETRACTION'].includes(row.kind)||!Number.isFinite(Date.parse(row.at)))throw Error('Invalid source notice');
    noticeIds.add(row.eventId);versionOf(value,row);actorReview(row);
  }
  return {valid:true,sources:value.sources.length,versions:value.sources.reduce((n,s)=>n+s.versions.length,0)};
}

/** Ingest an exact snapshot. Automatic changes quarantine; they never refute a claim. */
export function observeSource(company,snapshot,{runId=null,origin=null,eventId=null}={},now=Date.now()) {
  validateProvenance(company);
  if(!snapshot || typeof snapshot!=='object')throw Error('Invalid snapshot');
  const url=canonicalSourceUrl(snapshot.url), content=text(snapshot.content,'source content',500000);
  // Hash the exact supplied bytes, including leading/trailing whitespace.
  const sha256=digest(snapshot.content);
  if(snapshot.sha256!=null && snapshot.sha256!==sha256)throw Error('Source content hash mismatch');
  const snapshotId=text(snapshot.id,'snapshot ID',200), publishDate=date(snapshot.publishDate), at=when(now);
  if(runId!=null)runId=text(runId,'run ID',200);
  const operation=text(eventId??`snapshot:${runId??''}:${snapshotId}`,'observation event ID',500);
  const value=clone(registry(company));
  const prior=value.observations.find(x=>x.eventId===operation);
  // A retry must use the extraction rules of its original observation.
  const legacy=!!prior&&versionOf(value,prior).version.copySignals===undefined;
  const hints=originHints(content,origin,legacy);
  const blocks=legacy?[]:copySignals(content);
  // Do not manufacture a revision solely to store an empty signal list on
  // an unchanged legacy document. New evidence of dependence is a change.
  const old=!prior&&value.sources.find(x=>x.url===url)?.versions.at(-1);
  const unchanged=old&&old.copySignals===undefined&&!blocks.length&&old.sha256===sha256&&
    old.publishDate===publishDate&&same(old.originHints,hints)&&same(originHints(content,origin,true),hints);
  const signals=legacy||unchanged?{}:{copySignals:blocks};
  const fingerprint=digest(JSON.stringify({url,sha256,publishDate,hints,...signals,snapshotId,runId}));
  if(prior){
    if(prior.fingerprint!==fingerprint)throw Error('Source observation event reused with different content');
    const {source}=versionOf(value,prior);
    return {sourceId:prior.sourceId,version:prior.version,snapshotId,changed:false,replayed:true,stale:source.latestVersion!==prior.version,previousVersion:prior.previousVersion};
  }
  let source=value.sources.find(x=>x.url===url);
  if(!source){source={id:sourceKey(url),url,latestVersion:0,versions:[]};value.sources.push(source);}
  const previous=source.versions.at(-1), changed=!!previous && (previous.sha256!==sha256||previous.publishDate!==publishDate||!same(previous.originHints,hints)||!same(previous.copySignals,signals.copySignals));
  if(!previous||changed){
    source.latestVersion++;
    source.versions.push({version:source.latestVersion,sha256,publishDate,observedAt:at,snapshotId,runId,originHints:hints,...signals});
  }
  const receipt={eventId:operation,fingerprint,sourceId:source.id,version:source.latestVersion,snapshotId,runId,observedAt:at,previousVersion:previous?.version??null};
  value.observations.push(receipt);
  validateProvenance({provenance:value});company.provenance=value;
  return {sourceId:source.id,version:source.latestVersion,snapshotId,changed,replayed:false,stale:false,previousVersion:previous?.version??null};
}

export function sourceVersionStatus(company,ref) {
  const value=registry(company);const {source,version}=versionOf(value,ref);
  const reasons=[];
  if(source.latestVersion!==ref.version)reasons.push('SOURCE_VERSION_SUPERSEDED');
  if(!version.publishDate)reasons.push('SOURCE_PUBLICATION_DATE_UNKNOWN');
  const notices=value.notices.filter(x=>x.sourceId===ref.sourceId&&x.version===ref.version);
  reasons.push(...notices.map(x=>'SOURCE_'+x.kind+'_NOTICE'));
  return {active:reasons.length===0,reasons,url:source.url,sha256:version.sha256,latestVersion:source.latestVersion,notices:clone(notices)};
}

export function reviewSourceLineage(company,input,now=Date.now()) {
  validateProvenance(company);
  const {actor,reason}=actorReview(input), at=when(now);
  if(!['SHARED_ORIGIN','INDEPENDENT'].includes(input.relation)||!Array.isArray(input.sourceIds)||input.sourceIds.length<2||input.sourceIds.length>32||new Set(input.sourceIds).size!==input.sourceIds.length)throw Error('Invalid lineage review sources');
  const value=clone(registry(company));
  const sourceRefs=input.sourceIds.map(sourceId=>{
    const version=Array.isArray(input.expectedVersions)?input.expectedVersions.find(x=>x.sourceId===sourceId)?.version:input.expectedVersions?.[sourceId];
    const {source}=versionOf(value,{sourceId,version});
    if(version!==source.latestVersion || !sourceVersionStatus({provenance:value},{sourceId,version}).active)throw Error('Stale source lineage review');
    return {sourceId,version};
  }).sort((a,b)=>a.sourceId.localeCompare(b.sourceId));
  const originId=input.relation==='SHARED_ORIGIN'?text(input.originId,'reviewed origin',2048):null;
  const data={relation:input.relation,sourceRefs,originId,actor,reason};
  const eventId=text(input.eventId??'lineage:'+digest(JSON.stringify(data)),'lineage event ID',500);
  const prior=value.relations.find(x=>x.eventId===eventId);
  if(prior){if(!same(data,((({eventId,at,...rest})=>rest)(prior))))throw Error('Lineage event reused');return {...clone(prior),replayed:true};}
  const row={eventId,...data,at};value.relations.push(row);
  validateProvenance({provenance:value});company.provenance=value;return clone(row);
}

export function sourceNotice(company,input,now=Date.now()) {
  validateProvenance(company);
  const value=clone(registry(company));versionOf(value,input);
  if(!['CORRECTION','RETRACTION'].includes(input.kind))throw Error('Invalid source notice kind');
  const data={sourceId:input.sourceId,version:input.version,kind:input.kind,...actorReview(input)};
  const eventId=text(input.eventId??'notice:'+digest(JSON.stringify(data)),'notice event ID',500), at=when(now);
  const prior=value.notices.find(x=>x.eventId===eventId);
  if(prior){if(!same(data,((({eventId,at,...rest})=>rest)(prior))))throw Error('Source notice event reused');return {...clone(prior),replayed:true};}
  const row={eventId,...data,at};value.notices.push(row);
  validateProvenance({provenance:value});company.provenance=value;return clone(row);
}

function lineageComponents(value,{reviewedOnly=false,edges}={}) {
  const parents=new Map(value.sources.map(source=>[source.id,source.id]));
  const find=id=>{while(parents.get(id)!==id){parents.set(id,parents.get(parents.get(id)));id=parents.get(id);}return id;};
  const join=(a,b,reason,reviewEventId)=>{
    if(a===b)return;
    const x=find(a),y=find(b);
    if(x!==y)parents.set(y,x);
    if(edges)edges.push({sourceIds:[a,b],reason,...(reviewEventId?{reviewEventId}:{})});
  };
  const seen=new Map();
  function link(key,id,reason,eventId){
    if(seen.has(key))join(seen.get(key),id,reason,eventId);
    else seen.set(key,id);
  }
  const sources=[...value.sources].sort((a,b)=>a.id.localeCompare(b.id));
  // A derivation can name the primary document's own URL. It need not
  // contain an additional self-referential metadata label.
  if(!reviewedOnly)for(const source of sources)link(originKey('document',source.url),source.id,'COMMON_SOURCE_IDENTIFIER');
  for(const source of reviewedOnly?[]:sources){
    const version=source.versions.at(-1);
    link('hash:'+version.sha256,source.id,'IDENTICAL_CONTENT');
    for(const signal of version.copySignals??[])link('body:'+signal,source.id,'REPEATED_MEASUREMENT_BLOCK');
    for(const hint of version.originHints){
      const key=originKey(hint.kind,hint.id);
      link(key,source.id,key.startsWith('url:')?'EXPLICIT_ORIGIN_URL':key.startsWith('doi:')?'COMMON_DOI':'SHARED_EXPLICIT_ORIGIN_HINT');
    }
  }
  for(const review of effectiveReviews(value).values()){
    if(review.relation!=='SHARED_ORIGIN'||!review.sourceRefs.every(ref=>sourceById(value,ref.sourceId).latestVersion===ref.version))continue;
    // Inactive intermediaries can warn of dependence but cannot certify it.
    if(reviewedOnly&&!review.sourceRefs.every(ref=>sourceVersionStatus({provenance:value},ref).active))continue;
    const [a,b]=review.sourceRefs;
    join(a.sourceId,b.sourceId,'REVIEWED_SHARED_ORIGIN',review.reviewEventId);
    // Disjoint pairs reviewed against one acquisition count once. Never
    // promote a source hint to operator-reviewed attribution.
    const key=originKey('review',review.originId);
    link('review:'+key,a.sourceId,'SAME_REVIEWED_ACQUISITION',review.reviewEventId);
    if(!reviewedOnly&&key.startsWith('doi:'))link(key,a.sourceId,'REVIEWED_ORIGIN_HINT_MATCH',review.reviewEventId);
  }
  return new Map(value.sources.map(source=>[source.id,find(source.id)]));
}

/** Conservative dependency components include known intermediary sources. */
export function sourceDependenceGroups(company) {
  validateProvenance(company);const components=lineageComponents(registry(company)), groups=new Map();
  for(const [id,component] of components){if(!groups.has(component))groups.set(component,[]);groups.get(component).push(id);}
  return [...groups.values()].map(sourceIds=>({sourceIds:sourceIds.sort(),interpretation:'Conservative dependency group, not proof of independent studies'}));
}

/** Group dependence conservatively. Distinct hosts and distinct IDs do not prove independence. */
export function sourceIndependence(company,citations) {
  validateProvenance(company);
  if(!Array.isArray(citations)||citations.length>128)throw Error('Invalid source comparison');
  const value=registry(company), selected=[], knownComponents=lineageComponents(value), effective=effectiveReviews(value);
  for(const citation of citations){
    const url=canonicalSourceUrl(citation.url??citation.sourceUrl), sha256=citation.sha256??citation.sourceHash;
    if(!hashPattern.test(sha256??''))throw Error('Source comparison requires content hash');
    const source=value.sources.find(x=>x.url===url);
    let version=citation.sourceRef?source?.versions.find(x=>x.version===citation.sourceRef.version&&x.sha256===sha256):source?.versions.findLast(x=>x.sha256===sha256);
    if(citation.sourceRef && (!version||citation.sourceRef.sourceId!==source?.id))throw Error('Citation source reference mismatch');
    const item={sourceId:source?.id??sourceKey(url),url,sha256,version:version?.version??null,hints:version?.originHints??[],active:version?sourceVersionStatus(company,{sourceId:source.id,version:version.version}).active:false};
    if(!selected.some(x=>x.sourceId===item.sourceId&&x.version===item.version&&x.sha256===sha256))selected.push(item);
  }
  const parent=selected.map((_,i)=>i), reasons=[];
  const find=i=>{while(parent[i]!==i)i=parent[i];return i;};
  const join=(a,b,reason)=>{const x=find(a),y=find(b);if(x!==y)parent[y]=x;reasons.push({sourceIds:[selected[a].sourceId,selected[b].sourceId],reason});};
  const reviewed=(a,b,relation)=>{const review=effective.get(pairKey(a,b));return review?.relation===relation?review:null;};
  for(let a=0;a<selected.length;a++)for(let b=a+1;b<selected.length;b++){
    const x=selected[a],y=selected[b];
    if(x.sourceId===y.sourceId)join(a,b,'SAME_CANONICAL_SOURCE');
    else if(x.sha256===y.sha256)join(a,b,'IDENTICAL_CONTENT');
    else if(x.hints.some(h=>y.hints.some(k=>h.kind===k.kind&&h.id===k.id)))join(a,b,'SHARED_EXPLICIT_ORIGIN_HINT');
    else if(reviewed(x,y,'SHARED_ORIGIN'))join(a,b,'REVIEWED_SHARED_ORIGIN');
    else if(knownComponents.has(x.sourceId)&&knownComponents.get(x.sourceId)===knownComponents.get(y.sourceId))join(a,b,'KNOWN_SOURCE_LINEAGE_COMPONENT');
  }
  const components=new Map();
  selected.forEach((x,i)=>{const key=find(i);if(!components.has(key))components.set(key,[]);components.get(key).push(x);});
  const groups=[...components.values()].map(items=>({sourceIds:[...new Set(items.map(x=>x.sourceId))],sourceRefs:items.filter(x=>x.version!=null).map(x=>({sourceId:x.sourceId,version:x.version})),urls:items.map(x=>x.url),reasons:reasons.filter(r=>r.sourceIds.every(id=>items.some(x=>x.sourceId===id))).map(r=>r.reason)}));
  const independentPairs=[];
  for(let a=0;a<groups.length;a++)for(let b=a+1;b<groups.length;b++){
    const pair=selected.filter(x=>groups[a].sourceIds.includes(x.sourceId)).flatMap(x=>selected.filter(y=>groups[b].sourceIds.includes(y.sourceId)).map(y=>({x,y,review:reviewed(x,y,'INDEPENDENT')}))).find(x=>x.review&&x.x.active&&x.y.active);
    if(pair)independentPairs.push({groups:[a,b],reviewEventId:pair.review.reviewEventId});
  }
  const selectedComponents=new Set(selected.map(x=>knownComponents.get(x.sourceId)));
  const conflictingReviewedRelations=[...effective.values()].filter(review=>review.relation==='INDEPENDENT'&&
    review.sourceRefs.every(ref=>sourceById(value,ref.sourceId).latestVersion===ref.version)&&
    selectedComponents.has(knownComponents.get(review.sourceRefs[0].sourceId))&&
    knownComponents.get(review.sourceRefs[0].sourceId)===knownComponents.get(review.sourceRefs[1].sourceId));
  const inactive=selected.some(x=>!x.active), independent=!inactive&&!conflictingReviewedRelations.length&&independentPairs.length>0;
  const reviewedComponents=lineageComponents(value,{reviewedOnly:true});
  const reviewedSharedOrigin=!inactive&&!conflictingReviewedRelations.length&&new Set(selected.map(x=>x.sourceId)).size>1&&
    selected.every(x=>reviewedComponents.get(x.sourceId)===reviewedComponents.get(selected[0].sourceId));
  return {status:inactive||conflictingReviewedRelations.length?'NEEDS_REVIEW':independent?'REVIEWED_INDEPENDENT':groups.length<selected.length?'DEPENDENT':'UNKNOWN',groups,
    sourceCount:selected.length,provisionalGroupCount:groups.length,reviewedIndependentGroupCount:independent?2:0,
    independentPairs,sufficientIndependentEvidence:independent,reviewedIndependentGroupCountIsLowerBound:true,
    reviewedSharedOrigin,reviewedEffectiveSourceGroupCount:independent?2:reviewedSharedOrigin?1:0,
    conflictingReviewedRelations:clone(conflictingReviewedRelations),
    reason:inactive?'Missing, superseded or corrected source version':conflictingReviewedRelations.length?'Reviewed independence conflicts with a current dependency path':independent?'At least one version-bound operator-reviewed independent pair':reviewedSharedOrigin?'Explicitly reviewed shared provenance; one origin, not independent corroboration':'Host diversity and unreviewed origin hints do not establish independent observations'};
}

// Read-only, version-bound explanation. Show conservative paths through
// known intermediaries. A path is a reason to inspect, never an approval.
export function inspectSourceLineage(company,refs){
  validateProvenance(company);
  if(!Array.isArray(refs)||refs.length<2||refs.length>20||new Set(refs.map(r=>r.sourceId)).size!==refs.length)
    throw Error('Select 2 to 20 distinct sources');
  const value=registry(company);
  const selected=refs.map(({sourceId,version})=>({sourceId,version})).sort((a,b)=>a.sourceId.localeCompare(b.sourceId));
  const citations=selected.map(ref=>{
    const {source,version}=versionOf(value,ref);
    return {url:source.url,sha256:version.sha256,sourceRef:ref};
  });
  const assessment=sourceIndependence(company,citations);
  const edges=[],components=lineageComponents(value,{edges});
  const activeRefs=new Map(value.sources.map(s=>[s.id,{sourceId:s.id,version:s.latestVersion}]));
  const graph=new Map(value.sources.map(s=>[s.id,[]]));
  for(const edge of edges){
    const [a,b]=edge.sourceIds;
    graph.get(a).push({to:b,edge});graph.get(b).push({to:a,edge});
  }
  const paths=[];
  const current=selected.filter(r=>activeRefs.get(r.sourceId).version===r.version);
  // One connecting path to a representative per selected component.
  const roots=new Map();
  for(const {sourceId:id} of current){
    const key=components.get(id);
    if(!roots.has(key)){roots.set(key,id);continue;}
    const target=roots.get(key),queue=[id],back=new Map([[id,null]]);
    for(let i=0;i<queue.length&&!back.has(target);i++)for(const {to,edge} of graph.get(queue[i])){
      if(back.has(to))continue;
      back.set(to,{from:queue[i],edge});queue.push(to);
    }
    const steps=[];
    for(let here=target;here!==id;){
      const {from,edge}=back.get(here);
      steps.push({sourceRefs:[activeRefs.get(here),activeRefs.get(from)],reason:edge.reason,
        ...(edge.reviewEventId?{reviewEventId:edge.reviewEventId}:{})});
      here=from;
    }
    paths.push({from:target,to:id,steps:steps.slice(0,64),truncated:steps.length>64});
  }
  // Greedy lower bound with a direct current independent review for every
  // pair. Try each start. Unknown pairs do not inherit a neighbor's review.
  const reviews=effectiveReviews(value);
  let pairwiseWitness=[];
  if(assessment.sufficientIndependentEvidence)for(const seed of selected){
    const set=[seed];
    for(const ref of selected)if(set.every(a=>components.get(a.sourceId)!==components.get(ref.sourceId)&&
      reviews.get(pairKey(a,ref))?.relation==='INDEPENDENT'))set.push(ref);
    if(set.length>pairwiseWitness.length)pairwiseWitness=set;
  }
  return clone({assessment,paths,pairwiseWitness,
    scope:'Conservative dependency paths for latest versions only. Pairwise witness is a lower bound with direct reviewed pairs. Neither textual reuse nor host diversity proves acquisition history.'});
}

const basisMeaning = basis => ({schemaVersion:1,sourceRefs:basis.sourceRefs,groups:basis.groups,
  reviewedRelations:basis.reviewedRelations.map(({reviewEventId,...relation})=>relation),
  sufficientIndependentEvidence:basis.sufficientIndependentEvidence,reviewedSharedOrigin:basis.reviewedSharedOrigin,
  reviewedEffectiveSourceGroupCount:basis.reviewedEffectiveSourceGroupCount});

/** Explain duplicate groups without asserting a reviewed common origin. */
export function lineageReviewGroups(company,refs) {
  validateProvenance(company);
  const value=registry(company);
  const citations=refs.map(ref=>{
    const {source,version}=versionOf(value,ref);
    return {url:source.url,sha256:version.sha256,sourceRef:ref};
  });
  const assessment=sourceIndependence(company,citations);
  return assessment.groups.filter(group=>group.sourceIds.length>1).map(group=>({
    sourceRefs:clone(group.sourceRefs),reasons:[...new Set(group.reasons)],
    origin:sourceLineageBasis(company,group.sourceRefs).reviewedSharedOrigin?'REVIEWED_SHARED':'UNRESOLVED',
    exactCopies:assessment.status==='DEPENDENT'&&group.sourceRefs.length===group.sourceIds.length&&
      new Set(group.sourceRefs.map(ref=>versionOf(value,ref).version.sha256)).size===1,
    independentCorroboration:false
  }));
}

/** Immutable interpretation snapshot. Equivalent review receipts do not change its meaning. */
export function sourceLineageBasis(company,refs) {
  validateProvenance(company);
  if(!Array.isArray(refs)||refs.length>128)throw Error('Invalid lineage basis references');
  const value=registry(company), sourceRefs=[...new Map(refs.map(ref=>{
    versionOf(value,ref);return [refKey(ref),{sourceId:ref.sourceId,version:ref.version}];
  })).values()].sort((a,b)=>refKey(a).localeCompare(refKey(b)));
  const citations=sourceRefs.map(ref=>{const {source,version}=versionOf(value,ref);return {url:source.url,sha256:version.sha256,sourceRef:ref};});
  const assessment=sourceIndependence(company,citations), components=lineageComponents(value), selected=new Set(sourceRefs.map(refKey));
  const selectedComponents=new Set(sourceRefs.map(ref=>components.get(ref.sourceId)));
  const reviewedRelations=[...effectiveReviews(value).values()].filter(review=>
    review.sourceRefs.every(ref=>selected.has(refKey(ref))) || new Set(sourceRefs.map(ref=>ref.sourceId)).size>1&&review.relation==='SHARED_ORIGIN'&&
    review.sourceRefs.every(ref=>sourceById(value,ref.sourceId).latestVersion===ref.version)&&
    selectedComponents.has(components.get(review.sourceRefs[0].sourceId)))
    .sort((a,b)=>pairKey(...a.sourceRefs).localeCompare(pairKey(...b.sourceRefs)));
  const groups=assessment.groups.map(group=>[...group.sourceIds].sort()).sort((a,b)=>a.join('|').localeCompare(b.join('|')));
  const basis={schemaVersion:1,sourceRefs,groups,reviewedRelations:clone(reviewedRelations),
    sufficientIndependentEvidence:assessment.sufficientIndependentEvidence,reviewedSharedOrigin:assessment.reviewedSharedOrigin,
    reviewedEffectiveSourceGroupCount:assessment.reviewedEffectiveSourceGroupCount};
  return {...basis,fingerprint:digest(JSON.stringify(basisMeaning(basis)))};
}

/** Historical snapshots refer to preserved reviews, never rewritten current judgments. */
export function validateSourceLineageBasis(company,basis,refs) {
  const value=registry(company);
  if(!basis||basis.schemaVersion!==1||!Array.isArray(basis.sourceRefs)||!Array.isArray(basis.groups)||!Array.isArray(basis.reviewedRelations)||
    typeof basis.sufficientIndependentEvidence!=='boolean'||typeof basis.reviewedSharedOrigin!=='boolean'||
    ![0,1,2].includes(basis.reviewedEffectiveSourceGroupCount)||!hashPattern.test(basis.fingerprint??''))throw Error('Invalid lineage basis');
  const keys=new Set();for(const ref of basis.sourceRefs){versionOf(value,ref);if(keys.has(refKey(ref)))throw Error('Duplicate lineage basis source');keys.add(refKey(ref));}
  if(refs&&(![...new Set(refs.map(refKey))].every(key=>keys.has(key))||keys.size!==new Set(refs.map(refKey)).size))throw Error('Lineage basis source mismatch');
  const ids=new Set(basis.sourceRefs.map(ref=>ref.sourceId)),grouped=new Set();
  for(const group of basis.groups){if(!Array.isArray(group)||!group.length)throw Error('Invalid lineage basis group');for(const id of group){if(!ids.has(id)||grouped.has(id))throw Error('Invalid lineage basis membership');grouped.add(id);}}
  if(grouped.size!==ids.size)throw Error('Incomplete lineage basis groups');
  const pairs=new Set();
  for(const relation of basis.reviewedRelations){
    if(!Array.isArray(relation.sourceRefs)||relation.sourceRefs.length!==2)throw Error('Invalid lineage basis relation');
    relation.sourceRefs.forEach(ref=>versionOf(value,ref));const key=pairKey(...relation.sourceRefs);
    if(pairs.has(key)||relation.sourceRefs[0].sourceId===relation.sourceRefs[1].sourceId)throw Error('Duplicate lineage basis relation');pairs.add(key);
    const review=value.relations.find(row=>row.eventId===relation.reviewEventId);
    if(!review||review.relation!==relation.relation||(review.originId??null)!==relation.originId||
      !relation.sourceRefs.every(ref=>review.sourceRefs.some(other=>refKey(other)===refKey(ref))))throw Error('Lineage basis review mismatch');
  }
  if(basis.reviewedSharedOrigin&&(basis.groups.length!==1||ids.size<2||!basis.reviewedRelations.some(row=>row.relation==='SHARED_ORIGIN'))||
    basis.sufficientIndependentEvidence&&(basis.groups.length<2||!basis.reviewedRelations.some(row=>row.relation==='INDEPENDENT'))||
    basis.reviewedEffectiveSourceGroupCount!==(basis.sufficientIndependentEvidence?2:basis.reviewedSharedOrigin?1:0)||
    basis.fingerprint!==digest(JSON.stringify(basisMeaning(basis))))throw Error('Lineage basis assessment mismatch');
  return true;
}

export const provenanceReferenceKey = refKey;

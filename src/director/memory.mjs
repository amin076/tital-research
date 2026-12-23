import {isDeepStrictEqual} from 'node:util';
import {createHash} from 'node:crypto';
import {sourceDependenceGroups,lineageReviewGroups,observeSource,sourceNotice,sourceVersionStatus,validateProvenance,canonicalSourceUrl,provenanceReferenceKey,reviewSourceLineage,sourceLineageBasis,validateSourceLineageBasis} from './provenance.mjs';

const clone = value => structuredClone(value);
const digest = value => createHash('sha256').update(value).digest('hex');
const text = (value,label,max=5000) => {
  if(typeof value!=='string'||!value.trim()||value.trim().length>max)throw Error('Invalid '+label);
  return value.trim();
};
const at = now => {if(typeof now!=='number'||!Number.isFinite(now))throw Error('Invalid memory time');return new Date(now).toISOString();};
const claimKey = value => value.normalize('NFC').trim().replace(/\s+/gu,' ');
const kinds = new Set(['claim','hypothesis','lesson']);
const statuses = new Set(['PENDING','NEEDS_REVIEW']);
const verdicts = new Set(['SUPPORTED','CONTRADICTED','MIXED','INSUFFICIENT','UNTESTED']);
const reviewScopes = new Set(['SCIENTIFIC_CLAIM','SOURCE_PROVENANCE']);
const empty = () => ({schemaVersion:1,nodes:[],operations:[],events:[],migration:null});
const stateOf = company => company.scientificMemory??empty();
const nodeOf = (memory,id) => {const node=memory.nodes.find(x=>x.id===id);if(!node)throw Error('Unknown memory node');return node;};
const versionOf = (node,version=node.currentVersion) => {const row=node.versions.find(x=>x.version===version);if(!row)throw Error('Unknown memory version');return row;};
const statusOf = (node,version=node.currentVersion) => {
  const record=versionOf(node,version), review=node.reviews.findLast(x=>x.version===version);
  return review?(review.decision==='APPROVE'?'APPROVED':'REJECTED'):record.status;
};
const memoryId = (kind,key) => 'MEMORY-'+digest(kind+':'+key).slice(0,32);
const uniqueRefs = rows => [...new Map(rows.map(x=>[provenanceReferenceKey(x),{sourceId:x.sourceId,version:x.version}])).values()].sort((a,b)=>provenanceReferenceKey(a).localeCompare(provenanceReferenceKey(b)));
const dependencyKey = row => `${row.nodeId}@${row.version}`;
const hypothesisFields = ['prediction','falsifier','question'];
function hypothesisSpec(value,kind) {
  if(value===undefined)return undefined;
  if(kind!=='hypothesis'||!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).some(key=>!hypothesisFields.includes(key)))throw Error('Invalid hypothesis specification');
  const entries=hypothesisFields.filter(key=>Object.hasOwn(value,key)).map(key=>[key,text(value[key],'hypothesis '+key)]);
  return entries.length?Object.fromEntries(entries):undefined;
}
const scientificContent = record => ({text:record.text,verdict:record.verdict,sourceRefs:record.sourceRefs,dependsOn:record.dependsOn,
  ...(record.hypothesisSpec?{hypothesisSpec:record.hypothesisSpec}:{})});

// An observation identifies the version written, never the moving node head.
// Receipts are reproducible from earlier operation ledgers and are scoped to
// a topic. They carry no review authority.
function writeReceipt(company,op){
  const record=versionOf(nodeOf(stateOf(company),op.nodeId),op.version);
  const key={eventId:op.eventId,nodeId:op.nodeId,version:op.version};
  return {...key,digest:digest(JSON.stringify({topic:company.id??null,...key,at:op.at,
    fingerprint:op.fingerprint,record,revision:op.revision??null}))};
}
function verifyWrite(company,receipt,nodeId,version){
  const op=stateOf(company).operations.find(row=>row.eventId===receipt?.eventId);
  if(!op||op.nodeId!==nodeId||op.version!==version||!isDeepStrictEqual(receipt,writeReceipt(company,op)))
    throw Error('Memory write receipt mismatch');
  return op;
}
function writeResult(company,node,op,replayed,equivalent=false){
  return {nodeId:node.id,version:op.version,currentVersion:node.currentVersion,status:statusOf(node),
    observedStatus:statusOf(node,op.version),historical:op.version!==node.currentVersion,
    writeReceipt:writeReceipt(company,op),replayed,...(equivalent?{equivalent:true}:{})};
}
function changeFields(before,after){
  const old=scientificContent(before),next=scientificContent(after);
  return [...new Set([...Object.keys(old),...Object.keys(next)])].filter(k=>!isDeepStrictEqual(old[k],next[k]));
}
function revisionDetails(node,baseVersion,actor,reason){
  const base=versionOf(node,baseVersion);
  const reviewer=text(actor,'revision actor',100);
  if(/director-policy|automated|language model/iu.test(reviewer))throw Error('Explicit operator revision required');
  return {baseVersion,baseDigest:digest(JSON.stringify(base)),actor:reviewer,reason:text(reason,'revision reason',2000)};
}
function finishWrite(company,node,op,revision){
  if(revision){
    op.revision=revision;
    op.revisionDigest=writeReceipt(company,op).digest;
  }
  stateOf(company).operations.push(op);
  bind(company,node);
  return op;
}

function sourceProblems(company,refs) {
  const reasons=[];
  for(const ref of refs){
    const source=sourceVersionStatus(company,ref);
    reasons.push(...source.reasons.map(reason=>reason+':'+provenanceReferenceKey(ref)));
  }
  return reasons;
}
// A lesson may inherit an already reviewed origin alongside unrelated citations.
// Never infer independence or extend the parent's review to additional copies.
function inheritedGroups(company,refs,current,parents) {
  if(current.groups.length<2||!parents.length)return false;
  return current.groups.filter(group=>group.length>1).every(group=>{
    const subset=refs.filter(ref=>group.includes(ref.sourceId));
    const groupBasis=sourceLineageBasis(company,subset);
    if(!groupBasis.reviewedSharedOrigin)return false;
    return parents.some(({nodeId,version})=>{
      const parent=nodeOf(stateOf(company),nodeId);
      if(parent.currentVersion!==version||statusOf(parent)!=='APPROVED')return false;
      const basis=storedLineageBasis(parent,version);
      return basis?.reviewedSharedOrigin&&basis.sourceRefs.length===subset.length&&
        basis.fingerprint===groupBasis.fingerprint;
    });
  });
}
function lineageProblems(company,refs,basis,{initialResolution=false,parents=[],reviewScope}={}) {
  if(new Set(refs.map(ref=>ref.sourceId)).size<2)return [];
  const current=sourceLineageBasis(company,refs),reasons=[];
  if(!basis)reasons.push('SOURCE_LINEAGE_BASIS_NOT_RECORDED');
  else if(basis.fingerprint!==current.fingerprint&&!initialResolution)reasons.push('SOURCE_LINEAGE_BASIS_CHANGED');
  if(current.groups.length<new Set(refs.map(ref=>ref.sourceId)).size&&!current.sufficientIndependentEvidence&&
    !(current.reviewedSharedOrigin&&(basis?.reviewedSharedOrigin||initialResolution))&&
    !inheritedGroups(company,refs,current,parents)){
    // Reporting the same document at multiple URLs requires explicit narrow
    // approval. No scientific review, inferred origin or extra vote follows.
    const groups=reviewScope==='SOURCE_PROVENANCE'&&basis?.fingerprint===current.fingerprint&&
      !current.reviewedRelations.length?lineageReviewGroups(company,refs):[];
    if(!groups.length||!groups.every(group=>group.exactCopies))reasons.push('SOURCE_LINEAGE_UNRESOLVED');
  }
  return reasons;
}
function storedLineageBasis(node,version=node.currentVersion) {
  return node.reviews.findLast(review=>review.version===version&&review.decision==='APPROVE')?.lineageBasis??versionOf(node,version).lineageBasis??null;
}
function firstLineageResolution(node) {
  const record=versionOf(node),basis=record.lineageBasis;
  return statusOf(node)==='PENDING'&&record.status==='PENDING'&&!record.reasons.length&&
    !node.reviews.some(review=>review.version===node.currentVersion)&&basis&&
    !basis.reviewedRelations.length&&basis.groups.length===new Set(record.sourceRefs.map(ref=>ref.sourceId)).size;
}
// Scope follows exact historical dependency versions. An attributed account
// cannot acquire scientific authority by passing through an unscoped lesson.
// Keep the restriction after a rejection; rejection is not a wider approval.
function scopeDetails(company,node,version=node.currentVersion,cache=new Map()) {
  const key=node.id+'@'+version;if(cache.has(key))return cache.get(key);
  const approval=node.reviews.findLast(review=>review.version===version&&review.decision==='APPROVE');
  const restricted=versionOf(node,version).dependsOn.filter(ref=>
    scopeDetails(company,nodeOf(stateOf(company),ref.nodeId),ref.version,cache).effectiveReviewScope==='SOURCE_PROVENANCE');
  const result={effectiveReviewScope:approval?.reviewScope==='SOURCE_PROVENANCE'||restricted.length?'SOURCE_PROVENANCE':'SCIENTIFIC_CLAIM',
    scopeRestrictedDependencies:clone(restricted)};
  cache.set(key,result);return result;
}
function scopeProblems(company,node,version,reviewScope,cache=new Map()) {
  if(reviewScope==='SOURCE_PROVENANCE')return [];
  return scopeDetails(company,node,version,cache).scopeRestrictedDependencies.map(ref=>
    'DEPENDENCY_REVIEW_SCOPE_REQUIRED:SOURCE_PROVENANCE:'+dependencyKey(ref));
}
function lineageDetails(company,node,version=node.currentVersion) {
  const record=versionOf(node,version),lineageBasis=storedLineageBasis(node,version),currentLineageBasis=sourceLineageBasis(company,record.sourceRefs);
  return {lineageBasis:clone(lineageBasis),currentLineageBasis,
    lineageBasisMatchesCurrent:new Set(record.sourceRefs.map(ref=>ref.sourceId)).size<2||lineageBasis?.fingerprint===currentLineageBasis.fingerprint,
    initialLineageResolutionAvailable:version===node.currentVersion&&!!firstLineageResolution(node),
    effectiveSourceGroupCount:currentLineageBasis.groups.length,reviewedEffectiveSourceGroupCount:currentLineageBasis.reviewedEffectiveSourceGroupCount,
    sufficientIndependentEvidence:currentLineageBasis.sufficientIndependentEvidence,
    reviewScope:node.reviews.findLast(review=>review.version===version)?.reviewScope??null,...scopeDetails(company,node,version)};
}
function conflictingObservations(company,node,record) {
  if(node.kind!=='claim'||record.verdict!=='SUPPORTED')return [];
  const conflict=node.versions.some(previous=>['CONTRADICTED','MIXED'].includes(previous.verdict)&&previous.sourceRefs.length&&
    statusOf(node,previous.version)!=='REJECTED'&&sourceProblems(company,previous.sourceRefs).length===0);
  return conflict?['CONFLICTING_ACTIVE_OBSERVATIONS']:[];
}
function bindingRows(company,node) {
  const rows=node.kind==='claim'?company.knowledge:node.kind==='hypothesis'?company.hypotheses:company.lessons;
  return (rows??[]).filter(row=>row.memoryNodeId===node.id || (node.kind==='claim'?claimKey(row.text??'')===node.key:
    node.kind==='hypothesis'?row.id===node.key:(row.id??`${row.runId}:${claimKey(row.text??'')}`)===node.key));
}
function bind(company,node) {
  const current=versionOf(node), status=statusOf(node);
  for(const row of bindingRows(company,node)){
    row.memoryNodeId=node.id;row.memoryVersion=node.currentVersion;
    row.memoryReviewRequired=status==='NEEDS_REVIEW';
    row.memoryReviewReasons=status==='NEEDS_REVIEW'?[...current.reasons]:[];
    if(status==='NEEDS_REVIEW')row.status='NEEDS_REVIEW';
    else if(status==='REJECTED')row.status='REJECTED';
    else if(status==='APPROVED'&&row.status==='NEEDS_REVIEW')row.status=node.kind==='claim'?'PROVISIONAL':node.kind==='lesson'?'APPROVED':'UNTESTED';
  }
}
function appendVersion(memory,node,data,now,eventType='RECORDED') {
  const version={...clone(data),version:node.currentVersion+1,createdAt:at(now)};
  node.versions.push(version);node.currentVersion=version.version;
  memory.events.push({type:eventType,nodeId:node.id,version:version.version,at:version.createdAt,reasons:[...version.reasons]});
  return version;
}

/** Check every persisted historical edge; malformed or cyclic history is rejected. */
export function validateMemory(company) {
  validateProvenance(company);
  const memory=stateOf(company);
  if(memory.schemaVersion!==1||!['nodes','operations','events'].every(k=>Array.isArray(memory[k])))throw Error('Invalid scientific memory');
  const ids=new Set(), reviewIds=new Set();
  for(const node of memory.nodes){
    if(!kinds.has(node.kind)||node.id!==memoryId(node.kind,text(node.key,'memory key'))||ids.has(node.id)||!Array.isArray(node.versions)||!node.versions.length||node.currentVersion!==node.versions.length||!Array.isArray(node.reviews))throw Error('Invalid memory node history');
    ids.add(node.id);
    for(const [i,v] of node.versions.entries()){
      if(v.version!==i+1||!statuses.has(v.status)||!verdicts.has(v.verdict)||!Array.isArray(v.sourceRefs)||!Array.isArray(v.dependsOn)||!Array.isArray(v.reasons)||!Number.isFinite(Date.parse(v.createdAt)))throw Error('Invalid memory version');
      text(v.text,'memory text');
      const spec=hypothesisSpec(v.hypothesisSpec,node.kind);
      if(v.hypothesisSpec!==undefined&&JSON.stringify(spec)!==JSON.stringify(v.hypothesisSpec))throw Error('Invalid stored hypothesis specification');
      if(!v.origin||typeof v.origin!=='object'||typeof v.origin.legacy!=='boolean')throw Error('Invalid memory origin');
      for(const field of ['runId','claimId'])if(v.origin[field]!=null)text(v.origin[field],'stored '+field,200);
      if(!v.reasons.every(x=>typeof x==='string'&&x.length>0&&x.length<=2500))throw Error('Invalid memory reason');
      if(new Set(v.sourceRefs.map(provenanceReferenceKey)).size!==v.sourceRefs.length||new Set(v.dependsOn.map(dependencyKey)).size!==v.dependsOn.length)throw Error('Duplicate memory dependency');
      v.sourceRefs.forEach(ref=>sourceVersionStatus(company,ref));
      if(v.lineageBasis!==undefined)validateSourceLineageBasis(company,v.lineageBasis,v.sourceRefs);
    }
    const reviews=new Set();
    for(const review of node.reviews){
      text(review.eventId,'stored review ID',500);
      if(reviews.has(review.eventId)||reviewIds.has(review.eventId)||!['APPROVE','REJECT'].includes(review.decision)||!Number.isInteger(review.version)||review.version<1||!Number.isFinite(Date.parse(review.at)))throw Error('Invalid memory review');
      reviews.add(review.eventId);reviewIds.add(review.eventId);versionOf(node,review.version);text(review.actor,'review actor',100);text(review.reason,'review reason',2000);
      if(/director-policy|automated|language model/iu.test(review.actor))throw Error('Invalid automated memory approval');
      if(review.reviewScope!==undefined&&!reviewScopes.has(review.reviewScope))throw Error('Invalid memory review scope');
      if(review.lineageBasis!==undefined){if(review.decision!=='APPROVE')throw Error('Unexpected rejected-review lineage basis');validateSourceLineageBasis(company,review.lineageBasis,versionOf(node,review.version).sourceRefs);}
    }
  }
  const done=new Set(), visiting=new Set();
  function visit(node,version){
    const key=node.id+'@'+version;
    if(visiting.has(key))throw Error('Cyclic memory history');
    if(done.has(key))return;
    visiting.add(key);
    for(const ref of versionOf(node,version).dependsOn){
      if(!Number.isInteger(ref.version)||ref.version<1)throw Error('Missing historical dependency version');
      const parent=nodeOf(memory,ref.nodeId);versionOf(parent,ref.version);visit(parent,ref.version);
    }
    visiting.delete(key);done.add(key);
  }
  for(const node of memory.nodes)for(const version of node.versions)visit(node,version.version);
  const operations=new Set();
  for(const op of memory.operations){
    text(op.eventId,'stored memory event ID',500);
    if(operations.has(op.eventId)||!/^[a-f0-9]{64}$/u.test(op.fingerprint)||!Number.isInteger(op.version)||op.version<1||!Number.isFinite(Date.parse(op.at)))throw Error('Invalid memory operation ledger');
    operations.add(op.eventId);const node=nodeOf(memory,op.nodeId), version=versionOf(node,op.version);
    const origin=op.origin??version.origin;
    if(!origin||typeof origin!=='object'||Array.isArray(origin)||typeof origin.legacy!=='boolean'||Object.keys(origin).some(key=>!['runId','claimId','legacy'].includes(key)))throw Error('Invalid observation origin');
    for(const field of ['runId','claimId'])if(origin[field]!=null)text(origin[field],'observation '+field,200);
    const expected=digest(JSON.stringify({kind:node.kind,key:node.key,text:version.text,verdict:version.verdict,sourceRefs:version.sourceRefs,dependsOn:version.dependsOn,origin,
      ...(version.hypothesisSpec?{hypothesisSpec:version.hypothesisSpec}:{})}));
    if(expected!==op.fingerprint)throw Error('Stored memory operation does not match its version');
    if(op.revision!==undefined||op.revisionDigest!==undefined){
      const r=op.revision;
      if(!r||!Number.isSafeInteger(r.baseVersion)||![r.baseVersion,r.baseVersion+1].includes(op.version)||
        !isDeepStrictEqual(r,revisionDetails(node,r.baseVersion,r.actor,r.reason))||
        op.revisionDigest!==writeReceipt(company,op).digest)throw Error('Stored memory revision does not match its receipt');
    }
    if(op.lineageBasisFingerprint!==undefined&&op.lineageBasisFingerprint!==version.lineageBasis?.fingerprint)throw Error('Stored memory lineage basis does not match its operation');
  }
  for(const node of memory.nodes)for(const review of node.reviews){
    if(review.writeReceipt!==undefined)verifyWrite(company,review.writeReceipt,node.id,review.version);
  }
  for(const row of [...company.lessons??[],...company.hypotheses??[]]){
    if(row.memoryReceipt===undefined)continue;
    const op=verifyWrite(company,row.memoryReceipt,row.memoryNodeId,row.memoryReceipt?.version);
    const node=nodeOf(memory,row.memoryNodeId);
    const origin=op.origin??versionOf(node,op.version).origin;
    if(node.kind==='claim'||origin.runId!==(node.kind==='lesson'?row.runId:row.originRunId))
      throw Error('Derived memory observation mismatch');
  }
  return {valid:true,nodes:memory.nodes.length,versions:memory.nodes.reduce((n,x)=>n+x.versions.length,0)};
}

function migrateDraft(company,now) {
  if(company.scientificMemory){
    const missing=stateOf(company).nodes.filter(node=>new Set(versionOf(node).sourceRefs.map(ref=>ref.sourceId)).size>1&&!storedLineageBasis(node)).map(node=>node.id);
    if(missing.length)invalidate(company,missing,'SOURCE_LINEAGE_BASIS_NOT_RECORDED',now);
    const cache=new Map(),scopeMismatch=stateOf(company).nodes.filter(node=>statusOf(node)==='APPROVED'&&
      scopeProblems(company,node,node.currentVersion,node.reviews.findLast(review=>review.version===node.currentVersion)?.reviewScope,cache).length).map(node=>node.id);
    if(scopeMismatch.length)invalidate(company,scopeMismatch,'DEPENDENCY_REVIEW_SCOPE_REQUIRED:SOURCE_PROVENANCE',now);
    return;
  }
  const memory=company.scientificMemory=empty();
  for(const kind of kinds){
    const rows=kind==='claim'?company.knowledge:kind==='hypothesis'?company.hypotheses:company.lessons;
    for(const row of rows??[]){
      const value=kind==='hypothesis'?row.statement:row.text;
      if(typeof value!=='string'||!value.trim())continue;
      const key=kind==='claim'?claimKey(value):kind==='hypothesis'?row.id:(row.id??`${row.runId}:${claimKey(value)}`);
      if(typeof key!=='string'||!key.trim())continue;
      const id=memoryId(kind,key);if(memory.nodes.some(x=>x.id===id))continue;
      const node={id,kind,key,currentVersion:0,versions:[],reviews:[]};memory.nodes.push(node);
      appendVersion(memory,node,{text:text(value,'legacy memory text'),verdict:kind==='hypothesis'?'UNTESTED':'INSUFFICIENT',status:'NEEDS_REVIEW',
        sourceRefs:[],dependsOn:[],origin:{runId:row.runId??row.originRunId??null,claimId:null,legacy:true},reasons:['LEGACY_DEPENDENCIES_REQUIRE_REVIEW'],previousStatus:row.status??null},now,'LEGACY_MIGRATED');
      bind(company,node);
    }
  }
  memory.migration={at:at(now),legacyNodes:memory.nodes.length,policy:'Preserve old records; old approval without versioned provenance is not automatically trusted.'};
}

function transact(company,fn,now) {
  if(!company||typeof company!=='object'||Array.isArray(company))throw Error('Invalid memory topic');
  validateMemory(company);at(now);
  const draft=clone(company);migrateDraft(draft,now);
  const result=fn(draft);
  validateMemory(draft);
  // Keep existing arrays/objects alive: the director holds references to gaps,
  // hypotheses and knowledge while a run is in progress.
  company.provenance=draft.provenance??company.provenance;
  company.scientificMemory=draft.scientificMemory;
  for(const field of ['knowledge','hypotheses','lessons']){
    const rows=company[field]??[], next=draft[field]??[];
    for(let i=0;i<rows.length;i++)for(const key of ['memoryNodeId','memoryVersion','memoryReviewRequired','memoryReviewReasons','memoryReceipt']){
      if(Object.hasOwn(next[i]??{},key))rows[i][key]=clone(next[i][key]);
    }
    for(let i=0;i<rows.length;i++)if(next[i]?.status!==rows[i].status&&next[i]?.memoryNodeId)rows[i].status=next[i].status;
  }
  return result;
}

export function migrateMemory(company,now=Date.now()) {return transact(company,draft=>({migrated:!company.scientificMemory,...clone(draft.scientificMemory.migration)}),now);}

function invalidate(company,initial,reason,now) {
  const memory=stateOf(company), queue=[...new Set(initial)], seen=new Set();
  while(queue.length){
    const id=queue.shift();if(seen.has(id))continue;seen.add(id);
    const node=nodeOf(memory,id), current=versionOf(node);
    for(const child of memory.nodes)if(versionOf(child).dependsOn.some(ref=>ref.nodeId===id))queue.push(child.id);
    if(statusOf(node)==='REJECTED')continue;
    if(current.status==='NEEDS_REVIEW'&&current.reasons.includes(reason)&&!node.reviews.some(x=>x.version===node.currentVersion))continue;
    const {version,createdAt,...copy}=current;
    appendVersion(memory,node,{...copy,status:'NEEDS_REVIEW',reasons:[...new Set([...copy.reasons,reason])]},now,'INVALIDATED');bind(company,node);
  }
  return [...seen];
}
function observeDraft(company,run,now) {
  if(!run||typeof run.id!=='string'||!Array.isArray(run.research?.snapshots))throw Error('Run snapshots required');
  const sources=[], invalidated=new Set();
  for(const snapshot of run.research.snapshots){
    const priorLineage=lineageSignatures(company);
    const receipt=observeSource(company,snapshot,{runId:run.id,origin:snapshot.origin??null},now);sources.push(receipt);
    if(receipt.changed){
      const affected=stateOf(company).nodes.filter(node=>versionOf(node).sourceRefs.some(ref=>ref.sourceId===receipt.sourceId&&ref.version!==receipt.version)).map(x=>x.id);
      const reason='SOURCE_VERSION_CHANGED:'+receipt.sourceId+'@'+receipt.version;
      invalidate(company,affected,reason,now).forEach(id=>invalidated.add(id));
    }
    const newLineage=lineageSignatures(company);
    const affected=[...newLineage].filter(([nodeId,basis])=>priorLineage.has(nodeId)&&priorLineage.get(nodeId)!==basis&&!invalidated.has(nodeId)).map(([id])=>id);
    if(affected.length)invalidate(company,affected,'SOURCE_LINEAGE_DISCOVERED:'+receipt.sourceId+'@'+receipt.version,now).forEach(id=>invalidated.add(id));
  }
  return {sources,invalidatedNodeIds:[...invalidated]};
}
export function observeRunSources(company,run,now=Date.now()) {return transact(company,draft=>observeDraft(draft,run,now),now);}

function recordDraft(company,input,now,revision) {
  if(!input||!kinds.has(input.kind))throw Error('Invalid memory kind');
  const memory=stateOf(company), kind=input.kind, value=text(input.text,'memory text'),key=text(input.key??claimKey(value),'memory key');
  const verdict=input.verdict??(kind==='hypothesis'?'UNTESTED':'INSUFFICIENT');if(!verdicts.has(verdict))throw Error('Invalid memory verdict');
  if(!Array.isArray(input.sourceRefs??[])||!Array.isArray(input.dependsOn??[]))throw Error('Invalid memory references');
  const dependsOn=(input.dependsOn??[]).map(ref=>{
    const node=nodeOf(memory,text(typeof ref==='string'?ref:ref.nodeId,'dependency ID',100));
    const version=typeof ref==='string'?node.currentVersion:ref.version??node.currentVersion;
    versionOf(node,version);return {nodeId:node.id,version};
  });
  const own=(input.sourceRefs??[]).map(ref=>{sourceVersionStatus(company,ref);return {sourceId:ref.sourceId,version:ref.version};});
  const sourceRefs=uniqueRefs([...own,...dependsOn.flatMap(ref=>versionOf(nodeOf(memory,ref.nodeId),ref.version).sourceRefs)]);
  const dependencies=[...new Map(dependsOn.map(ref=>[dependencyKey(ref),ref])).values()].sort((a,b)=>dependencyKey(a).localeCompare(dependencyKey(b)));
  const nodeId=memoryId(kind,key);
  if(dependencies.some(ref=>ref.nodeId===nodeId))throw Error('Memory cannot depend on itself');
  const origin={runId:input.runId??null,claimId:input.claimId??null,legacy:false};
  for(const field of ['runId','claimId'])if(origin[field]!=null)origin[field]=text(origin[field],field,200);
  const lineageBasis=sourceLineageBasis(company,sourceRefs);
  const reasons=[...sourceProblems(company,sourceRefs),...lineageProblems(company,sourceRefs,lineageBasis,{parents:kind==='lesson'?dependencies:[]})];
  for(const ref of dependencies){const parent=nodeOf(memory,ref.nodeId);if(parent.currentVersion!==ref.version||statusOf(parent)==='NEEDS_REVIEW'||statusOf(parent)==='REJECTED')reasons.push('DEPENDENCY_REQUIRES_REVIEW:'+dependencyKey(ref));}
  if(!sourceRefs.length)reasons.push('NO_VERSIONED_SOURCE_EVIDENCE');
  const specification=hypothesisSpec(input.hypothesisSpec,kind);
  const data={text:value,verdict,sourceRefs,dependsOn:dependencies,origin,...(specification?{hypothesisSpec:specification}:{})};
  const fingerprint=digest(JSON.stringify({kind,key,...data}));
  const eventId=text(input.eventId??'memory:'+fingerprint,'memory event ID',500);
  const prior=memory.operations.find(x=>x.eventId===eventId);
  if(prior){
    if(prior.fingerprint!==fingerprint||!isDeepStrictEqual(prior.revision,revision))throw Error('Memory event reused with different content or revision context');
    const node=nodeOf(memory,prior.nodeId);bind(company,node);
    return writeResult(company,node,prior,true);
  }
  let node=memory.nodes.find(x=>x.id===nodeId);
  if(!node){node={id:nodeId,kind,key,currentVersion:0,versions:[],reviews:[]};memory.nodes.push(node);}
  // A new run is an additional observation, not a new scientific assessment.
  // Keep every observation's origin while preserving the immutable version,
  // review state and dependent versions when the scientific content is equal.
  const same=v=>isDeepStrictEqual(scientificContent(v),scientificContent(data));
  const current=node.currentVersion&&versionOf(node);
  // A fresh run repeating superseded wording on the same evidence cannot
  // silently undo an explicit correction. Preserve the new observation.
  const corrected=!revision&&origin.runId&&memory.operations.some(o=>o.nodeId===nodeId&&o.revision&&o.revision.baseVersion<o.version);
  const equivalent=current&&same(current)?current:corrected&&node.versions.findLast(same);
  if(equivalent){
    const version=equivalent.version;
    const op=finishWrite(company,node,{eventId,fingerprint,nodeId,version,origin,at:at(now),
      ...(equivalent.lineageBasis?{lineageBasisFingerprint:equivalent.lineageBasis.fingerprint}:{})},revision);
    memory.events.push({type:'OBSERVED_AGAIN',nodeId,version,eventId,at:at(now)});
    return writeResult(company,node,op,false,true);
  }
  reasons.push(...conflictingObservations(company,node,data));
  const previousVersion=node.currentVersion;
  const version=appendVersion(memory,node,{...data,lineageBasis,status:reasons.length?'NEEDS_REVIEW':'PENDING',reasons},now);
  const op=finishWrite(company,node,{eventId,fingerprint,nodeId,version:version.version,origin,at:at(now),lineageBasisFingerprint:lineageBasis.fingerprint},revision);
  if(previousVersion)invalidate(company,memory.nodes.filter(child=>child.id!==node.id&&versionOf(child).dependsOn.some(ref=>ref.nodeId===node.id&&ref.version!==node.currentVersion)).map(child=>child.id),'DEPENDENCY_VERSION_CHANGED:'+node.id+'@'+version.version,now);
  return writeResult(company,node,op,false);
}
export function recordMemory(company,input,now=Date.now()) {return transact(company,draft=>recordDraft(draft,input,now),now);}

/** Atomic operator proposal. The same event may retrieve its old receipt
 * after later edits, but may never apply those edits a second time. */
export function reviseMemory(company,input,now=Date.now()){
  return transact(company,draft=>{
    const memory=stateOf(draft),node=nodeOf(memory,text(input.nodeId,'memory node ID',100));
    const eventId=text(input.eventId,'revision event ID',500),base=input.expectedVersion;
    const prior=memory.operations.find(o=>o.eventId===eventId);
    if(!Number.isSafeInteger(base)||base<1||(!prior&&base!==node.currentVersion))throw Error('Stale memory revision');
    if(prior&&(prior.nodeId!==node.id||prior.revision?.baseVersion!==base))throw Error('Memory revision event reused for another base');
    const revision=revisionDetails(node,base,input.actor,input.reason);
    if(!prior){
      for(const ref of input.dependsOn??[]){
        if(!Number.isSafeInteger(ref?.version)||nodeOf(memory,ref.nodeId).currentVersion!==ref.version)
          throw Error('Stale memory revision dependency');
      }
      if(sourceProblems(draft,input.sourceRefs??[]).length)throw Error('Inactive revision source');
    }
    const result=recordDraft(draft,{kind:node.kind,key:node.key,text:input.text,verdict:input.verdict,
      sourceRefs:input.sourceRefs,dependsOn:input.dependsOn,eventId,
      hypothesisSpec:input.hypothesisSpec??versionOf(node,base).hypothesisSpec},now,revision);
    return {...result,baseVersion:base,changedFields:changeFields(versionOf(node,base),versionOf(node,result.version))};
  },now);
}

/** Record the real run; model/legacy approval fields never grant memory approval. */
export function rememberRun(company,run,now=Date.now()) {
  const receipt=transact(company,draft=>{
    const observed=observeDraft(draft,run,now), memory=stateOf(draft), findings=[];
    for(const finding of run.findings??[]){
      if(!Array.isArray(finding.citations)||!finding.citations.length)throw Error('Finding requires cited source versions');
      const sourceRefs=finding.citations.map(citation=>{
        const url=canonicalSourceUrl(citation.url), source=draft.provenance.sources.find(x=>x.url===url);
        const observation=observed.sources.find(ref=>ref.sourceId===source?.id&&source.versions[ref.version-1].sha256===citation.sha256);
        if(!observation)throw Error('Finding citation does not match this run snapshot');
        return {sourceId:observation.sourceId,version:observation.version};
      });
      const stored=recordDraft(draft,{kind:'claim',key:claimKey(finding.text),text:finding.text,verdict:finding.verdict,sourceRefs,runId:run.id,claimId:finding.claimId,eventId:`finding:${run.id}:${finding.claimId}`},now);
      findings.push({claimId:finding.claimId,...stored,sourceRefs});
    }
    // Claim identifiers belong to observations. Never look up today's node
    // head in place of the version actually used to derive the lesson.
    const byClaimId=id=>{
      text(id,'derived claim ID',200);
      const matches=memory.operations.filter(op=>{
        const node=nodeOf(memory,op.nodeId);
        return node.kind==='claim'&&(op.origin??versionOf(node,op.version).origin).claimId===id;
      });
      const local=matches.filter(op=>(op.origin??versionOf(nodeOf(memory,op.nodeId),op.version).origin).runId===run.id);
      const refs=new Map((local.length?local:matches).map(op=>[dependencyKey(op),{nodeId:op.nodeId,version:op.version}]));
      if(!refs.size)throw Error('Derived memory references an unknown claim');
      if(refs.size!==1)throw Error('Derived memory references an ambiguous claim observation');
      return [...refs.values()][0];
    };
    const derived=[];
    function pin(row,result){
      if(row.memoryReceipt&&!isDeepStrictEqual(row.memoryReceipt,result.writeReceipt))
        throw Error('Derived observation changed on replay');
      row.memoryReceipt=clone(result.writeReceipt);
      derived.push(result);
    }
    for(const h of draft.hypotheses??[]){
      if(h.originRunId!==run.id)continue;
      if(h.memoryReceipt&&h.appliedMemoryVersion){
        // The scheduled test now projects a reviewed replacement. Replaying
        // the original run must return its own write without re-deriving it.
        const op=verifyWrite(draft,h.memoryReceipt,h.memoryNodeId,h.memoryReceipt.version);
        derived.push(writeResult(draft,nodeOf(memory,op.nodeId),op,true));
        continue;
      }
      const dependsOn=(h.basedOnClaimIds??[]).map(byClaimId);
      const specification=Object.fromEntries(hypothesisFields.filter(key=>h[key]!==undefined).map(key=>[key,h[key]]));
      pin(h,recordDraft(draft,{kind:'hypothesis',key:h.id,text:h.statement,verdict:'UNTESTED',dependsOn,runId:h.originRunId??run.id,hypothesisSpec:specification},now));
    }
    for(const lesson of draft.lessons??[]){
      if(lesson.runId!==run.id||lesson.status==='CORRECTION')continue;
      const ids=lesson.basedOnClaimIds??findings.map(x=>x.claimId);
      pin(lesson,recordDraft(draft,{kind:'lesson',key:lesson.id??`${lesson.runId}:${claimKey(lesson.text)}`,text:lesson.text,dependsOn:ids.map(byClaimId),runId:run.id},now));
    }
    return {...observed,findings,derived};
  },now);
  for(const row of receipt.findings){
    const finding=run.findings.find(x=>x.claimId===row.claimId);finding.memoryNodeId=row.nodeId;finding.memoryVersion=row.version;finding.memoryReceipt=clone(row.writeReceipt);
    finding.citations.forEach((citation,i)=>{citation.sourceRef=clone(row.sourceRefs[i]);});
  }
  return receipt;
}

function readiness(company,node,version=node.currentVersion,seen=new Set(),cache=new Map(),options={}) {
  const {allowInitialResolution=false}=options;
  const reviewScope=Object.hasOwn(options,'reviewScope')?options.reviewScope:node.reviews.findLast(review=>review.version===version)?.reviewScope;
  const key=node.id+'@'+version;if(seen.has(key))return ['CYCLIC_CURRENT_DEPENDENCY'];
  if(cache.has(key))return cache.get(key);
  const next=new Set(seen).add(key), memory=stateOf(company), record=versionOf(node,version), reasons=[];
  if(node.currentVersion!==version)reasons.push('MEMORY_VERSION_SUPERSEDED');
  if(!record.sourceRefs.length)reasons.push('NO_VERSIONED_SOURCE_EVIDENCE');
  reasons.push(...sourceProblems(company,record.sourceRefs));
  reasons.push(...lineageProblems(company,record.sourceRefs,storedLineageBasis(node,version),{reviewScope,parents:node.kind==='lesson'?record.dependsOn:[],initialResolution:allowInitialResolution&&firstLineageResolution(node)}));
  reasons.push(...conflictingObservations(company,node,record));
  reasons.push(...scopeProblems(company,node,version,reviewScope));
  for(const ref of record.dependsOn){
    const parent=nodeOf(memory,ref.nodeId);
    if(parent.currentVersion!==ref.version)reasons.push('DEPENDENCY_VERSION_SUPERSEDED:'+dependencyKey(ref));
    if(statusOf(parent,ref.version)!=='APPROVED')reasons.push('DEPENDENCY_NOT_APPROVED:'+dependencyKey(ref));
    reasons.push(...readiness(company,parent,ref.version,next,cache));
  }
  if(node.kind==='claim'&&record.verdict!=='SUPPORTED')reasons.push('CLAIM_NOT_SUPPORTED');
  if(node.kind==='lesson'&&!record.dependsOn.length)reasons.push('LESSON_WITHOUT_REVIEWED_BASIS');
  const result=[...new Set(reasons)];cache.set(key,result);return result;
}
function eligibility(company,node,version,cache=new Map()) {
  const selected=version??node.currentVersion;
  const reasons=[...readiness(company,node,selected,new Set(),cache)];
  const historicalStatus=statusOf(node,selected),status=historicalStatus==='APPROVED'&&reasons.some(reason=>/^(?:SOURCE_LINEAGE_BASIS_|DEPENDENCY_REVIEW_SCOPE_REQUIRED:)/u.test(reason))?'NEEDS_REVIEW':historicalStatus;
  if(status!=='APPROVED')reasons.unshift(status==='NEEDS_REVIEW'?'MEMORY_REQUIRES_REVIEW':status==='REJECTED'?'MEMORY_REJECTED':'MEMORY_NOT_APPROVED');
  return {eligible:reasons.length===0,status,currentVersion:node.currentVersion,reasons,...lineageDetails(company,node,selected)};
}
export function memoryEligibility(company,nodeId,version) {
  validateMemory(company);return eligibility(company,nodeOf(stateOf(company),nodeId),version);
}

// Recovery lookup for a lost acknowledgement. The result identifies an
// already committed operation. It cannot write, approve or refresh a version.
export function lookupMemoryWrite(company,eventId){
  validateMemory(company);
  const memory=stateOf(company),id=text(eventId,'memory event ID',500);
  const op=memory.operations.find(o=>o.eventId===id);
  if(!op)throw Error('Unknown memory write');
  const node=nodeOf(memory,op.nodeId);
  return {...writeResult(company,node,op,true),at:op.at,revision:clone(op.revision??null),
    eligibleNow:eligibility(company,node,op.version).eligible};
}

// Follow exact edges through historical intermediate versions. Only return
// current dependent heads. Identity is (node, version), never text or time.
function affectedHeads(memory,node,version){
  const children=new Map();
  for(const n of memory.nodes)for(const v of n.versions)for(const dep of v.dependsOn){
    const key=dependencyKey(dep);
    if(!children.has(key))children.set(key,[]);
    children.get(key).push({nodeId:n.id,version:v.version,kind:n.kind,current:n.currentVersion===v.version});
  }
  const seed=dependencyKey({nodeId:node.id,version}),seen=new Set([seed]),queue=[{key:seed,depth:0}];
  const rows=[];
  for(let i=0;i<queue.length;i++){
    const {key,depth}=queue[i];
    for(const child of children.get(key)??[]){
      const next=dependencyKey(child);
      if(seen.has(next))continue;
      seen.add(next);
      queue.push({key:next,depth:depth+1});
      if(child.current)rows.push({nodeId:child.nodeId,version:child.version,kind:child.kind,depth:depth+1});
    }
  }
  return {total:rows.length,items:rows.slice(0,100),truncated:rows.length>100};
}

/** Present a selected immutable record alongside validity evaluated today.
 * Approvals and observations are independent append-only streams. */
export function inspectMemoryVersion(company,{nodeId,version,compareWith}){
  validateMemory(company);
  const memory=stateOf(company),node=nodeOf(memory,nodeId);
  const record=versionOf(node,version),selected=record.version;
  const old=compareWith===undefined?(selected>1?versionOf(node,selected-1):null):versionOf(node,compareWith);
  if(old&&old.version>=selected)throw Error('Comparison requires an earlier memory version');
  const fields=old?changeFields(old,record):[];
  const changes=fields.map(field=>({field,before:clone(old[field]??null),after:clone(record[field]??null)}));
  const observed=memory.operations.filter(x=>x.nodeId===node.id&&x.version===selected);
  const reviews=node.reviews.filter(r=>r.version===selected);
  const writes=observed.slice(-20).map(op=>({at:op.at,writeReceipt:writeReceipt(company,op),
    origin:clone(op.origin??record.origin),revision:clone(op.revision??null)}));
  return {nodeId,kind:node.kind,version:selected,currentVersion:node.currentVersion,historical:selected!==node.currentVersion,
    record:clone(record),comparedWith:old?.version??null,changes,
    validityNow:eligibility(company,node,selected),dependents:affectedHeads(memory,node,selected),
    writes,writeCount:observed.length,reviews:clone(reviews.slice(-20)),reviewCount:reviews.length,
    historyTruncated:observed.length>20||reviews.length>20};
}

export function reviewMemory(company,input,now=Date.now()) {
  return transact(company,draft=>{
    const memory=stateOf(draft), node=nodeOf(memory,text(input.nodeId,'memory node ID',100));
    if(!['APPROVE','REJECT'].includes(input.decision))throw Error('Invalid memory review decision');
    const actor=text(input.actor,'memory reviewer',100),reason=text(input.reason,'memory review reason',2000);
    if(input.reviewScope!==undefined&&!reviewScopes.has(input.reviewScope))throw Error('Invalid memory review scope');
    if(/director-policy|automated|language model/iu.test(actor))throw Error('Explicit operator review required');
    if(!Number.isInteger(input.expectedVersion)||input.expectedVersion<1)throw Error('Invalid memory review version');
    versionOf(node,input.expectedVersion);
    if(input.writeReceipt!==undefined)verifyWrite(draft,input.writeReceipt,node.id,input.expectedVersion);
    if(input.decision==='APPROVE'&&input.expectedVersion!==node.currentVersion)throw Error('Stale memory approval; read current version');
    const data={version:input.expectedVersion,decision:input.decision,actor,reason,...(input.reviewScope!==undefined?{reviewScope:input.reviewScope}:{}),
      ...(input.writeReceipt!==undefined?{writeReceipt:clone(input.writeReceipt)}:{})};
    const eventId=text(input.eventId??'review:'+digest(JSON.stringify({nodeId:node.id,...data})),'review event ID',500);
    const prior=node.reviews.find(x=>x.eventId===eventId);
    if(prior){
      const {eventId:_,at:__,lineageBasis:___,...old}=prior;if(!isDeepStrictEqual(data,old))throw Error('Memory review event reused');
      if(input.decision==='APPROVE'&&node.reviews.findLast(x=>x.version===input.expectedVersion)?.eventId!==eventId)throw Error('Memory review has been superseded');
      return {nodeId:node.id,version:node.currentVersion,reviewedVersion:input.expectedVersion,status:statusOf(node),historical:input.expectedVersion!==node.currentVersion,replayed:true};
    }
    if(input.decision==='APPROVE'){
      const reasons=readiness(draft,node,node.currentVersion,new Set(),new Map(),{allowInitialResolution:true,reviewScope:input.reviewScope});if(reasons.length)throw Error('Memory not review-ready: '+reasons.join(', '));
    }
    const priorApproval=node.reviews.findLast(review=>review.version===input.expectedVersion&&review.decision==='APPROVE');
    const previousScope=scopeDetails(draft,node,input.expectedVersion).effectiveReviewScope;
    node.reviews.push({eventId,...data,at:at(now),...(input.decision==='APPROVE'?{lineageBasis:sourceLineageBasis(draft,versionOf(node).sourceRefs)}:{})});
    memory.events.push({type:'REVIEWED',nodeId:node.id,version:input.expectedVersion,eventId,decision:input.decision,at:at(now)});bind(draft,node);
    const historical=input.expectedVersion!==node.currentVersion;
    if(input.decision==='REJECT'){
      if(historical)invalidate(draft,[node.id],'HISTORICAL_OBSERVATION_REJECTED:'+eventId,now);
      else invalidate(draft,memory.nodes.filter(x=>versionOf(x).dependsOn.some(ref=>ref.nodeId===node.id)).map(x=>x.id),'DEPENDENCY_REJECTED:'+node.id,now);
    }else if(priorApproval&&previousScope!==scopeDetails(draft,node).effectiveReviewScope){
      invalidate(draft,memory.nodes.filter(x=>versionOf(x).dependsOn.some(ref=>ref.nodeId===node.id)).map(x=>x.id),'DEPENDENCY_REVIEW_SCOPE_CHANGED:'+node.id+'@'+node.currentVersion,now);
    }
    return {nodeId:node.id,version:node.currentVersion,reviewedVersion:input.expectedVersion,status:statusOf(node),historical,replayed:false};
  },now);
}

export function applySourceNotice(company,input,now=Date.now()) {
  return transact(company,draft=>{
    const before=lineageSignatures(draft);
    const notice=sourceNotice(draft,input,now);
    if(notice.replayed)return {notice,invalidatedNodeIds:[]};
    const after=lineageSignatures(draft);
    const affected=stateOf(draft).nodes.filter(node=>
      versionOf(node).sourceRefs.some(ref=>ref.sourceId===notice.sourceId&&ref.version===notice.version)||
      (before.has(node.id)&&before.get(node.id)!==after.get(node.id))).map(x=>x.id);
    return {notice,invalidatedNodeIds:invalidate(draft,affected,'SOURCE_NOTICE:'+notice.eventId,now)};
  },now);
}

function lineageSignatures(company) {
  return new Map(stateOf(company).nodes.filter(node=>new Set(versionOf(node).sourceRefs.map(ref=>ref.sourceId)).size>1)
    .map(node=>[node.id,sourceLineageBasis(company,versionOf(node).sourceRefs).fingerprint]));
}

/** Revisions in either direction quarantine prior interpretations; no lineage review approves memory. */
export function applyLineageReview(company,input,now=Date.now()) {
  return transact(company,draft=>{
    const before=lineageSignatures(draft);
    const unresolvedBefore=new Set(stateOf(draft).nodes.filter(node=>firstLineageResolution(node)&&
      !sourceLineageBasis(draft,versionOf(node).sourceRefs).reviewedRelations.length).map(node=>node.id));
    const review=reviewSourceLineage(draft,input,now);
    if(review.replayed)return {review,invalidatedNodeIds:[]};
    const after=lineageSignatures(draft);
    const affected=stateOf(draft).nodes.filter(node=>before.has(node.id)&&before.get(node.id)!==after.get(node.id)&&!unresolvedBefore.has(node.id)).map(node=>node.id);
    return {review,invalidatedNodeIds:invalidate(draft,affected,'SOURCE_LINEAGE_REVIEW:'+review.eventId,now)};
  },now);
}

export function memoryStatus(company) {
  const validation=validateMemory(company), memory=stateOf(company), counts={PENDING:0,APPROVED:0,REJECTED:0,NEEDS_REVIEW:0}, pendingReview=[], cache=new Map();
  for(const node of memory.nodes){
    const current=versionOf(node), outcome=eligibility(company,node,undefined,cache);counts[outcome.status]++;
    if(!outcome.eligible&&outcome.status!=='REJECTED')pendingReview.push({nodeId:node.id,kind:node.kind,text:current.text,version:node.currentVersion,
      status:outcome.status,reasons:[...new Set([...current.reasons,...outcome.reasons])],sourceRefs:clone(current.sourceRefs),dependsOn:clone(current.dependsOn),
      reviewScope:outcome.reviewScope,effectiveReviewScope:outcome.effectiveReviewScope,scopeRestrictedDependencies:outcome.scopeRestrictedDependencies});
  }
  return {...validation,counts,pendingReview,sourceVersions:validateProvenance(company).versions};
}

export function recallMemory(company,question,{limit=5}={}) {
  validateMemory(company);text(question,'memory query',5000);
  if(!Number.isInteger(limit)||limit<1||limit>20)throw Error('Invalid recall limit');
  const terms=new Set(question.normalize('NFKC').toLowerCase().match(/[\p{L}\p{N}]+/gu)??[]);
  const candidates=[], cache=new Map();
  for(const node of stateOf(company).nodes){
    if(node.kind==='hypothesis'||!eligibility(company,node,undefined,cache).eligible)continue;
    const current=versionOf(node), score=[...new Set(current.text.normalize('NFKC').toLowerCase().match(/[\p{L}\p{N}]+/gu)??[])].filter(x=>terms.has(x)).length;
    if(score)candidates.push({nodeId:node.id,version:node.currentVersion,kind:node.kind,text:current.text,score,source:current.origin.runId,runId:current.origin.runId,sourceRefs:clone(current.sourceRefs),reasons:['CURRENT_OPERATOR_REVIEWED_MEMORY'],...lineageDetails(company,node)});
  }
  candidates.sort((a,b)=>b.score-a.score||a.nodeId.localeCompare(b.nodeId));
  const claims=candidates.filter(x=>x.kind==='claim').slice(0,limit), lessons=candidates.filter(x=>x.kind==='lesson').slice(0,limit);
  // Surface relevant blocked evidence for repair, even behind newer unrelated
  // records. Preserve the existing warning channel and never promote a match.
  const avoid=memoryStatus(company).pendingReview.filter(x=>x.status==='NEEDS_REVIEW')
    .reverse().map(row=>({row,score:[...new Set(row.text.normalize('NFKC').toLowerCase()
      .match(/[\p{L}\p{N}]+/gu)??[])].filter(term=>terms.has(term)).length}))
    .sort((a,b)=>b.score-a.score).slice(0,limit).map(({row})=>({
      ...row,policy:'DO_NOT_REUSE_AS_ESTABLISHED_KNOWLEDGE',
      ...(row.reasons.includes('SOURCE_LINEAGE_UNRESOLVED')?
        {lineageReview:lineageReviewGroups(company,row.sourceRefs)}:{})
    }));
  return {claims,lessons,avoid,scope:'Reviewed versioned memory with active dependencies; not a calibrated truth estimate'};
}

// Group current source versions *before* truncating any facet or comparing
// review classes. The components include possible dependence via sources that
// do not themselves match the query. They cannot certify independence.
function facetInventory(company) {
  const component=new Map(), active=new Map();
  sourceDependenceGroups(company).forEach(({sourceIds},i)=>{
    for(const id of sourceIds)component.set(id,i);
  });
  function collect(bucket,node,row) {
    const origins=new Set();
    for(const ref of row.sourceRefs) {
      const key=provenanceReferenceKey(ref);
      if(!active.has(key))active.set(key,sourceVersionStatus(company,ref).active);
      if(active.get(key)){
        bucket.active.add(key);
        const id=component.get(ref.sourceId);
        if(id===undefined)throw Error('Missing source component');
        bucket.origins.add(id);origins.add(id);
      }else bucket.inactive.add(key);
    }
    bucket.rows.push({pointer:{nodeId:node.id,version:row.version},origins});
  }
  function summarize(bucket) {
    const covered=new Set(), selected=new Set(), items=[];
    // Prefer unseen origins, break ties by ledger order. Always fill the
    // remaining slots, including source-less warnings. No score is a vote.
    while(items.length<5&&items.length<bucket.rows.length){
      let best,score=-1;
      for(const row of bucket.rows){
        if(selected.has(row))continue;
        let gain=0;
        for(const id of row.origins)if(!covered.has(id))gain++;
        if(gain>score){score=gain;best=row;}
      }
      for(const id of best.origins)covered.add(id);
      selected.add(best);items.push(best.pointer);
    }
    return {total:bucket.rows.length,items,omitted:bucket.rows.length-items.length,
      activeSourceVersions:bucket.active.size,inactiveSourceVersions:bucket.inactive.size,
      dependencyGroups:bucket.origins.size,displayedGroups:covered.size};
  }
  function finish({id,groups}){
    const {reviewed,conflict,blocked}=groups;
    const overlap=[...reviewed.origins].filter(k=>conflict.origins.has(k)).length;
    return {id,groups:Object.fromEntries(Object.entries(groups).map(([k,g])=>[k,summarize(g)])),
      sharedReviewedConflictGroups:overlap,
      action:conflict.rows.length?'REVIEW_CONFLICT':
        blocked.rows.length?'CHECK_BLOCKED':
        reviewed.rows.length?'INSPECT_MATCHES':'SEEK_EVIDENCE'};
  }
  return {collect,finish};
}

// Case, signs and decimal separators matter for measurements. Even an
// exact match is only a retrieval lead, never a semantic verdict.
export const facetTokens=value=>value.normalize('NFC').replace(/−/gu,'-').match(/[+-]?\p{N}+(?:[.,]\p{N}+)*(?:[eE][+-]?\p{N}+)?|[\p{L}\p{M}\u200c]+|[^\s]/gu)??[];

// Read-only inspection of operator-supplied facets. Keep an independent
// queue per facet and review class so an abundance of common matches cannot
// crowd out a rare warning. These are pointers, never evidence approvals.
export function inspectMemoryFacets(company,facets) {
  validateMemory(company);
  if(!Array.isArray(facets)||!facets.length||facets.length>8)throw Error('Invalid memory facets');
  const seen=new Set();
  const searches=facets.map(facet=>{
    const id=text(facet.id,'facet id',80);
    if(seen.has(id)||!Array.isArray(facet.phrases)||!facet.phrases.length||facet.phrases.length>6)
      throw Error('Invalid facet identity or phrases');
    seen.add(id);
    const phrases=facet.phrases.map(p=>facetTokens(text(p,'facet phrase',160)));
    if(phrases.some(p=>!p.some(t=>/[\p{L}\p{N}]/u.test(t))))throw Error('Empty facet');
    return {id,phrases,groups:Object.fromEntries(['reviewed','attribution','conflict','blocked'].map(k=>
      [k,{rows:[],active:new Set(),inactive:new Set(),origins:new Set()}]))};
  });
  const cache=new Map(),inventory=facetInventory(company);
  for(const node of stateOf(company).nodes){
    if(node.kind!=='claim'||statusOf(node)==='REJECTED')continue;
    const row=versionOf(node),tokens=facetTokens(row.text);
    const matches=searches.filter(({phrases})=>phrases.every(phrase=>
      tokens.some((word,i)=>word===phrase[0]&&phrase.every((term,j)=>tokens[i+j]===term))));
    if(!matches.length)continue;
    const status=eligibility(company,node,undefined,cache);
    const conflict=['MIXED','CONTRADICTED'].includes(row.verdict)||
      status.reasons.includes('CONFLICTING_ACTIVE_OBSERVATIONS');
    const group=!status.eligible?(conflict?'conflict':'blocked'):
      status.effectiveReviewScope==='SOURCE_PROVENANCE'?'attribution':'reviewed';
    for(const {groups} of matches)inventory.collect(groups[group],node,row);
  }
  return {scientificStatus:'UNVERIFIED',
    scope:'Current exact phrase pointers, case sensitive. At most five per class. Groups count possible dependency among active source versions, including intermediaries. They do not establish independent evidence or entailment. Warnings remain review-only.',
    facets:searches.map(inventory.finish)};
}

// An identity audit of atomic statements supplied by the caller. A verified
// binding preserves an earlier review, it cannot establish entailment anew.
// Keep the original source list intact, including unknown and extra entries.
export function auditClaimBindings(company,clauses) {
  validateMemory(company);
  if(!Array.isArray(clauses)||!clauses.length||clauses.length>32)throw Error('Invalid clause count');
  const nodes=new Map(stateOf(company).nodes.map(n=>[n.id,n]));
  const byText=new Map(),cache=new Map(),ids=new Set(),seen=new Set();
  for(const node of nodes.values()){
    if(node.kind!=='claim')continue;
    const key=claimKey(versionOf(node).text);
    if(!byText.has(key))byText.set(key,[]);
    byText.get(key).push(node);
  }
  const rows=clauses.map(clause=>{
    const id=text(clause.id,'clause id',80),key=claimKey(text(clause.text,'clause'));
    if(ids.has(id)||seen.has(key))throw Error('Duplicate clause or identifier');
    ids.add(id);seen.add(key);
    const {pin,sourceRefs:refs}=clause;
    if(!Array.isArray(refs)||refs.length>32||refs.some(r=>!r||typeof r.sourceId!=='string'||
      !r.sourceId.trim()||!Number.isSafeInteger(r.version)||r.version<1))throw Error('Invalid clause references');
    const current=(byText.get(key)??[]).filter(n=>{
      const e=eligibility(company,n,undefined,cache);
      return e.eligible&&e.effectiveReviewScope==='SCIENTIFIC_CLAIM';
    });
    const issues=[];
    const node=pin&&nodes.get(pin.nodeId);
    const record=node?.kind==='claim'&&node.versions.find(v=>v.version===pin.version);
    if(!pin)issues.push('NO_REVIEW_PIN');
    else if(!record)issues.push('UNKNOWN_CLAIM_VERSION');
    else{
      if(claimKey(record.text)!==key)issues.push('STATEMENT_CHANGED');
      if(node.currentVersion!==pin.version)issues.push('STALE_VERSION');
      const e=eligibility(company,node,pin.version,cache);
      if(!e.eligible)issues.push('REVIEW_BLOCKED');
      if(e.effectiveReviewScope!=='SCIENTIFIC_CLAIM')issues.push('ATTRIBUTION_ONLY');
      const last=node.reviews.findLast(r=>r.version===pin.version);
      if(last?.decision!=='APPROVE'||pin.approvalEventId!==last.eventId||
        pin.approvedAt!==last.at||pin.lineageFingerprint!==e.currentLineageBasis.fingerprint)
        issues.push('REVIEW_CHANGED');
    }
    const expected=new Set((record?.sourceRefs??[]).map(provenanceReferenceKey));
    const supplied=new Set();
    const citations=refs.map(ref=>{
      const k=provenanceReferenceKey(ref);
      const status=supplied.has(k)?'DUPLICATE':!record?'UNRESOLVED':
        expected.has(k)?'IN_RECORDED_SET':'OUTSIDE_RECORDED_SET';
      supplied.add(k);
      return {sourceId:ref.sourceId,version:ref.version,status};
    });
    const missing=(record?.sourceRefs??[]).filter(r=>!supplied.has(provenanceReferenceKey(r))).map(clone);
    if(!refs.length)issues.push('UNCITED');
    if(missing.length)issues.push('INCOMPLETE_SOURCE_SET');
    if(citations.some(c=>c.status!=='IN_RECORDED_SET'))issues.push('UNMATCHED_CITATION');
    return {id,reviewedElsewhereOrHere:current.length>0,issues,citations,missing,
      bindingIntact:issues.length===0&&current.includes(node)};
  });
  return {scientificStatus:'UNVERIFIED',status:rows.every(r=>r.bindingIntact)?'BINDINGS_INTACT':'REVIEW_REQUIRED',
    clauses:rows.length,withCurrentReview:rows.filter(r=>r.reviewedElsewhereOrHere).length,
    withCitations:rows.filter(r=>r.citations.length).length,intact:rows.filter(r=>r.bindingIntact).length,
    references:rows.reduce((n,r)=>n+r.citations.length,0),rows,
    scope:'Exact reviewed claim, approval, lineage and source-set identity only. Does not check passage entailment, clause decomposition or completeness of the supplied statements.'};
}

// Compare two supplied answers under the same current memory. Match by
// assertion, never by caller-supplied position or id. A replacement must
// independently establish its own binding, even when the old id is reused.
export function compareClaimBindings(company,{before,after}){
  const old=auditClaimBindings(company,before);
  if(!Array.isArray(after))throw Error('Missing revised answer');
  const next=after.length?auditClaimBindings(company,after):{rows:[],intact:0};
  const byKey=(items,audit)=>new Map(items.map(({text},i)=>[claimKey(text),audit.rows[i]]));
  const left=byKey(before,old),right=byKey(after,next);
  const counts={retained:0,repaired:0,broken:0,unresolved:0,
    droppedIntact:0,droppedUnresolved:0,addedIntact:0,addedUnresolved:0};
  const changes=Array.from(new Set([...left.keys(),...right.keys()]),statement=>{
    const a=left.get(statement),b=right.get(statement);
    const change=!a?(b.bindingIntact?'addedIntact':'addedUnresolved'):
      !b?(a.bindingIntact?'droppedIntact':'droppedUnresolved'):
      a.bindingIntact?(b.bindingIntact?'retained':'broken'):
      b.bindingIntact?'repaired':'unresolved';
    counts[change]++;
    return {statement,change,before:a??null,after:b??null};
  });
  const {broken,droppedIntact,droppedUnresolved,addedUnresolved,unresolved}=counts;
  return {scientificStatus:'UNVERIFIED',counts,changes,
    original:{total:before.length,intact:old.intact},
    revised:{total:after.length,intact:next.intact},
    originalStillBound:counts.retained+counts.repaired,
    status:broken+droppedIntact+droppedUnresolved+addedUnresolved+unresolved?
      'REVIEW_REQUIRED':'BINDINGS_INTACT',
    scope:'Both supplied answers checked against current memory. Exact normalized text only. Deletions need inspection even when intentional. Does not establish answer completeness, historical status, independent review or truth.'};
}

// Compare *versions* of claims. A later paper can repeat a corrected
// statement even when the old text has left the current search inventory.
export function inspectRepeatedClaims(company) {
  validateMemory(company);
  const groups=new Map(), sources=new Map(), invalid=new Map(), matches=[], cache=new Map();
  sourceDependenceGroups(company).forEach(({sourceIds},group)=>{
    for(const id of sourceIds)groups.set(id,group);
  });
  for(const source of company.provenance?.sources??[]){
    for(const version of source.versions){
      const ref={sourceId:source.id,version:version.version};
      const key=provenanceReferenceKey(ref);
      const status=sourceVersionStatus(company,ref);
      const item={...ref,published:version.publishDate,active:status.active};
      sources.set(key,item);
      const causes=status.reasons.filter(r=>r!=='SOURCE_PUBLICATION_DATE_UNKNOWN');
      if(causes.length)invalid.set(key,{...item,causes});
    }
  }
  const history=new Map();
  for(const node of stateOf(company).nodes){
    if(node.kind!=='claim')continue;
    for(const row of node.versions){
      if(row.verdict!=='SUPPORTED')continue;
      const k=claimKey(row.text);
      for(const ref of row.sourceRefs){
        const key=provenanceReferenceKey(ref);
        if(!invalid.has(key))continue;
        if(!history.has(k))history.set(k,new Map());
        // Keep the earliest pointer per distinct source revision. A
        // quarantine itself can add another copy of the same memory.
        if(!history.get(k).has(key))history.get(k).set(key,{
          nodeId:node.id,version:row.version,source:invalid.get(key)});
      }
    }
  }
  let total=0,eligibleClaims=0;
  for(const node of stateOf(company).nodes){
    if(node.kind!=='claim'||statusOf(node)==='REJECTED')continue;
    const row=versionOf(node), prior=history.get(claimKey(row.text));
    if(row.verdict!=='SUPPORTED'||!prior)continue;
    const active=row.sourceRefs.map(r=>sources.get(provenanceReferenceKey(r))).filter(r=>r.active);
    if(!active.length)continue;
    const e=eligibility(company,node,undefined,cache);
    total++;
    if(e.eligible&&e.effectiveReviewScope==='SCIENTIFIC_CLAIM')eligibleClaims++;
    if(matches.length===32)continue;
    const origins=new Set(active.map(r=>groups.get(r.sourceId)));
    const previous=Array.from(prior.values(),p=>({...p,
      possibleSharedOrigin:origins.has(groups.get(p.source.sourceId))}));
    matches.push({nodeId:node.id,version:row.version,eligible:e.eligible,reviewScope:e.effectiveReviewScope,
      active:active.slice(0,8),activeCount:active.length,
      previous:previous.slice(0,8),previousCount:previous.length,
      possibleSharedOrigin:previous.some(p=>p.possibleSharedOrigin)});
  }
  return {scientificStatus:'UNVERIFIED',total,eligibleClaims,omitted:total-matches.length,matches,
    scope:'Review leads only. Exact normalized supported wording with an active reference and an inactive historical reference. The same version can cite both. Source groups use current hints. Dates do not establish precedence. A source change need not change this claim. No paraphrase detection, automatic invalidation or approval.'};
}

// The scoring authority lives outside answer generation. Re-check the
// inventory under current memory before scoring. An empty list is explicit
// and distinct from an absent or obsolete reference inventory.
export function auditAnswerScope(company,{required,answer}){
  validateMemory(company);
  if(!Array.isArray(required)||!Array.isArray(answer))throw Error('Explicit answer and inventory required');
  const reference=required.length?auditClaimBindings(company,required):{rows:[],intact:0};
  const output=answer.length?auditClaimBindings(company,answer):{rows:[],intact:0,withCurrentReview:0};
  const expected=new Map(required.map((c,i)=>[claimKey(c.text),reference.rows[i]]));
  const emitted=new Map(answer.map((c,i)=>[claimKey(c.text),output.rows[i]]));
  const missing=[],outside=[],matched=[];
  for(const [key,row] of expected){
    const candidate=emitted.get(key);
    if(!candidate)missing.push(row.id);
    else matched.push({required:row.id,answer:candidate.id,bound:candidate.bindingIntact});
  }
  for(const [key,row] of emitted)if(!expected.has(key))outside.push({id:row.id,bound:row.bindingIntact});
  const blocked=reference.rows.filter(r=>!r.bindingIntact);
  const rate=(n,d)=>d&&!blocked.length?n/d:null;
  const intact=matched.filter(m=>m.bound).length;
  return {
    scientificStatus:'UNVERIFIED',
    status:blocked.length?'INVALID_INVENTORY':
      missing.length||outside.length||intact!==matched.length?'REVIEW_REQUIRED':
      !expected.size?'NO_FINDINGS_EXPECTED':'INVENTORY_MATCH',
    required:expected.size,emitted:emitted.size,matched,missing,outside,blocked,
    statementRecall:rate(matched.length,expected.size),
    boundRecall:rate(intact,expected.size),
    answerBindingRate:rate(output.intact,emitted.size),
    currentReviewMatches:output.withCurrentReview,
    answerAudit:output.rows,
    scope:'Caller supplies a closed reviewed inventory and decomposed answer. Exact normalized wording only. A different current scientific review for that wording may bind a response. Rates are null for zero denominators or invalid inventory. No verification of timing, decomposition, entailment or independent authorship.'
  };
}

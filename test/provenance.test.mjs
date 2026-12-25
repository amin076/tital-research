import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {canonicalSourceUrl,observeSource,reviewSourceLineage,sourceNotice,sourceIndependence,sourceVersionStatus,sourceDependenceGroups,validateProvenance,sourceLineageBasis,validateSourceLineageBasis} from '../src/director/provenance.mjs';

const hash=value=>createHash('sha256').update(value).digest('hex');
const snapshot=(id,url,content,extra={})=>({id,url,content,sha256:hash(content),publishDate:'2026-01-01',...extra});
const citation=s=>({url:s.url,sha256:s.sha256});
const observe=(company,s)=>observeSource(company,s,{runId:'run-'+s.id},1000);
function pair(contents=['The sensor recorded 20 pulses.','A separate record counted 19 pulses.']) {
  const company={}, a=snapshot('a','https://first.example/report',contents[0]),b=snapshot('b','https://second.example/report',contents[1]);
  const ar=observe(company,a),br=observe(company,b);return {company,a,b,ar,br};
}
const reviewed=(refs,relation='INDEPENDENT')=>({sourceIds:refs.map(x=>x.sourceId),expectedVersions:refs,relation,originId:relation==='SHARED_ORIGIN'?'registered-study-a':undefined,actor:'Amin',reason:'Checked original acquisition records'});

test('canonical identity removes tracking but preserves semantic query and path case',()=>{
  assert.equal(canonicalSourceUrl('https://EXAMPLE.com/Report?b=2&utm_source=mail&a=1#result'),'https://example.com/Report?a=1&b=2');
  assert.notEqual(canonicalSourceUrl('https://example.com/Report'),canonicalSourceUrl('https://example.com/report'));
  assert.throws(()=>canonicalSourceUrl('https://user:password@example.com/report'));
  assert.throws(()=>canonicalSourceUrl('file:///private/report'));
});

test('exact content hash includes surrounding whitespace; forged digest is atomic failure',()=>{
  const company={}, s=snapshot('a','https://first.example/report','\n Observation with whitespace. \n');
  observe(company,s);const before=JSON.stringify(company);
  assert.equal(company.provenance.sources[0].versions[0].sha256,hash(s.content));
  assert.throws(()=>observe(company,{...s,id:'bad',sha256:'0'.repeat(64)}),/hash mismatch/);
  assert.equal(JSON.stringify(company),before);
});

test('different hosts are unknown independence, never two confirmed observations',()=>{
  const {company,a,b}=pair();const result=sourceIndependence(company,[citation(a),citation(b)]);
  assert.equal(result.status,'UNKNOWN');assert.equal(result.provisionalGroupCount,2);assert.equal(result.reviewedIndependentGroupCount,0);assert.equal(result.sufficientIndependentEvidence,false);
});

test('identical snapshots on distinct hosts form one dependency group',()=>{
  const {company,a,b}=pair(['The sensor recorded 20 pulses.','The sensor recorded 20 pulses.']);
  const result=sourceIndependence(company,[citation(a),citation(b)]);
  assert.equal(result.provisionalGroupCount,1);assert.equal(result.status,'DEPENDENT');assert.ok(result.groups[0].reasons.includes('IDENTICAL_CONTENT'));
});

test('differently worded source reports with explicit shared study origin count once',()=>{
  const {company,a,b}=pair(['Study ID: acquisition-17\nThe plate shifted by 2 mm.','Study ID: acquisition-17\nThe experiment was described as a two-millimetre plate shift.']);
  const result=sourceIndependence(company,[citation(a),citation(b)]);
  assert.equal(result.provisionalGroupCount,1);assert.equal(result.sufficientIndependentEvidence,false);
  assert.equal(company.provenance.sources[0].versions[0].originHints[0].trust,'SOURCE_HINT');
});

test('ordinary bibliography identifiers are not interpreted as shared original studies',()=>{
  const {company,a,b}=pair(['First experiment observed a small change.\nReferences\nhttps://doi.org/example-method','Second experiment observed no change.\nReferences\nhttps://doi.org/example-method']);
  const result=sourceIndependence(company,[citation(a),citation(b)]);
  assert.equal(result.provisionalGroupCount,2);assert.equal(result.status,'UNKNOWN');
});

test('operator-reviewed independence binds exact current source versions',()=>{
  const {company,a,b,ar,br}=pair();
  reviewSourceLineage(company,reviewed([ar,br]),1100);
  assert.equal(sourceIndependence(company,[citation(a),citation(b)]).sufficientIndependentEvidence,true);
  const revised=snapshot('b2',b.url,'The second experiment has been corrected.');observe(company,revised);
  assert.equal(sourceIndependence(company,[citation(a),citation(revised)]).sufficientIndependentEvidence,false);
  assert.equal(sourceIndependence(company,[citation(a),citation(b)]).status,'NEEDS_REVIEW');
  const before=JSON.stringify(company);assert.throws(()=>reviewSourceLineage(company,reviewed([ar,br]),1300),/Stale/);assert.equal(JSON.stringify(company),before);
});

test('reviewed shared origin overrides an earlier positive independence assessment',()=>{
  const {company,a,b,ar,br}=pair();
  reviewSourceLineage(company,reviewed([ar,br]),1100);
  const r=reviewSourceLineage(company,reviewed([ar,br],'SHARED_ORIGIN'),1200);
  const before=JSON.stringify(company);const replay=reviewSourceLineage(company,reviewed([ar,br],'SHARED_ORIGIN'),1300);
  assert.equal(replay.replayed,true);assert.equal(JSON.stringify(company),before);assert.ok(r.eventId);
  assert.equal(sourceIndependence(company,[citation(a),citation(b)]).sufficientIndependentEvidence,false);
});

test('a later reviewed judgment replaces shared origin for the same versions without rewriting or replaying history',()=>{
  const {company,a,b,ar,br}=pair();
  const shared={...reviewed([ar,br],'SHARED_ORIGIN'),eventId:'first-lineage'};
  reviewSourceLineage(company,shared,1100);const first=structuredClone(company.provenance.relations[0]);
  reviewSourceLineage(company,{...reviewed([ar,br]),eventId:'revised-lineage'},1200);
  const assessment=sourceIndependence(company,[citation(a),citation(b)]);
  assert.equal(assessment.sufficientIndependentEvidence,true);assert.equal(assessment.provisionalGroupCount,2);
  assert.deepEqual(company.provenance.relations[0],first);assert.equal(company.provenance.relations.length,2);
  const before=JSON.stringify(company);assert.equal(reviewSourceLineage(company,shared,1300).replayed,true);assert.equal(JSON.stringify(company),before);
  assert.equal(sourceIndependence(company,[citation(a),citation(b)]).sufficientIndependentEvidence,true);
});

test('a positive review cannot erase a contradictory active dependency path or automatic source identity',()=>{
  const {company,a,b,ar,br}=pair();
  const c=snapshot('c','https://third.example/report','A third acquisition record.'),cr=observe(company,c);
  reviewSourceLineage(company,reviewed([ar,cr],'SHARED_ORIGIN'),1100);
  reviewSourceLineage(company,reviewed([cr,br],'SHARED_ORIGIN'),1200);
  reviewSourceLineage(company,reviewed([ar,br]),1300);
  const result=sourceIndependence(company,[citation(a),citation(b)]);
  assert.equal(result.sufficientIndependentEvidence,false);assert.equal(result.reviewedSharedOrigin,false);
  assert.equal(result.status,'NEEDS_REVIEW');assert.equal(result.conflictingReviewedRelations.length,1);
  const copies=pair(['An identical recorded observation.','An identical recorded observation.']);
  reviewSourceLineage(copies.company,reviewed([copies.ar,copies.br]),1400);
  assert.equal(sourceIndependence(copies.company,[citation(copies.a),citation(copies.b)]).sufficientIndependentEvidence,false);
});

test('lineage basis preserves reviewed origin and versions but ignores equivalent receipt identities',()=>{
  const {company,ar,br}=pair();const refs=[ar,br];
  reviewSourceLineage(company,{...reviewed(refs,'SHARED_ORIGIN'),eventId:'review-1'},1100);
  const before=sourceLineageBasis(company,refs);
  assert.equal(before.reviewedSharedOrigin,true);assert.equal(before.reviewedEffectiveSourceGroupCount,1);assert.equal(before.sufficientIndependentEvidence,false);
  reviewSourceLineage(company,{...reviewed(refs,'SHARED_ORIGIN'),eventId:'review-2',reason:'Repeated review of unchanged provenance'},1200);
  const after=sourceLineageBasis(company,refs);
  assert.equal(before.fingerprint,after.fingerprint);assert.notEqual(before.reviewedRelations[0].reviewEventId,after.reviewedRelations[0].reviewEventId);
  assert.equal(validateSourceLineageBasis(company,before,refs),true);
  const tampered=structuredClone(before);tampered.reviewedEffectiveSourceGroupCount=2;
  assert.throws(()=>validateSourceLineageBasis(company,tampered,refs),/basis assessment/);
});

test('source observations replay without reverting an already revised document',()=>{
  const company={}, original=snapshot('a','https://first.example/report','An original observation.'),first=observe(company,original);
  const revised=snapshot('b',original.url,'A revised observation.');const second=observe(company,revised);
  const replay=observe(company,original);
  assert.equal(first.version,1);assert.equal(second.version,2);assert.equal(replay.version,1);assert.equal(replay.stale,true);assert.equal(replay.replayed,true);
  assert.equal(company.provenance.sources[0].latestVersion,2);assert.equal(company.provenance.sources[0].versions.length,2);
});

test('changed publication metadata creates a new version even with identical text',()=>{
  const company={}, s=snapshot('a','https://first.example/report','A dated result.');observe(company,s);
  const next=observe(company,{...s,id:'b',publishDate:'2026-01-02'});assert.equal(next.changed,true);assert.equal(next.version,2);
});

test('correction notices are persisted, idempotent, and do not overwrite the original source',()=>{
  const {company,ar}=pair();const first=structuredClone(company.provenance.sources[0].versions[0]);
  const input={sourceId:ar.sourceId,version:1,kind:'CORRECTION',actor:'Amin',reason:'Publisher issued a correction',eventId:'notice-1'};
  sourceNotice(company,input,1100);const after=JSON.stringify(company);assert.equal(sourceNotice(company,input,1200).replayed,true);assert.equal(JSON.stringify(company),after);
  assert.equal(sourceVersionStatus(company,ar).active,false);assert.deepEqual(company.provenance.sources[0].versions[0],first);
  assert.equal(validateProvenance(JSON.parse(JSON.stringify(company))).valid,true);
});

test('lineage comparison includes a newly observed intermediary dependency',()=>{
  const {company,a,b}=pair(['Study ID: acquisition-A\nA first data report.','Dataset ID: archive-C\nA second data report.']);
  const bridge=snapshot('bridge','https://third.example/report','Study ID: acquisition-A\nDataset ID: archive-C\nThis record combines both supplied origins.');observe(company,bridge);
  const result=sourceIndependence(company,[citation(a),citation(b)]);
  assert.equal(result.provisionalGroupCount,1);assert.equal(result.sufficientIndependentEvidence,false);assert.equal(sourceDependenceGroups(company).length,1);
});

test('unknown or mismatched citation references cannot forge a reviewed source',()=>{
  const {company,a,b,ar,br}=pair();reviewSourceLineage(company,reviewed([ar,br]),1100);
  assert.throws(()=>sourceIndependence(company,[{...citation(a),sourceRef:br},citation(b)]),/mismatch/);
  const missing={url:'https://unknown.example/data',sha256:hash('unknown')};assert.equal(sourceIndependence(company,[citation(a),missing]).sufficientIndependentEvidence,false);
});

test('malformed reviews and persisted revision gaps fail without changing registry',()=>{
  const {company,ar,br}=pair();const before=JSON.stringify(company);
  assert.throws(()=>reviewSourceLineage(company,{...reviewed([ar,br]),expectedVersions:[ar]},1200));assert.equal(JSON.stringify(company),before);
  assert.throws(()=>reviewSourceLineage(company,{...reviewed([ar,br]),actor:'director-policy'},1200));assert.equal(JSON.stringify(company),before);
  const broken=JSON.parse(before);broken.provenance.sources[0].versions[0].version=2;assert.throws(()=>validateProvenance(broken));
});

test('persisted provenance observation tampering and missing dates are not trusted',()=>{
  const {company}=pair();const broken=structuredClone(company);broken.provenance.observations[0].snapshotId='a different snapshot';
  assert.throws(()=>validateProvenance(broken),/does not match/);
  const unknown={}, s=snapshot('undated','https://undated.example/report','An undated source.',{publishDate:null});const ref=observe(unknown,s);
  assert.equal(sourceVersionStatus(unknown,ref).active,false);assert.ok(sourceVersionStatus(unknown,ref).reasons.includes('SOURCE_PUBLICATION_DATE_UNKNOWN'));
});

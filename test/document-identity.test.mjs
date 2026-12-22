import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {hash} from '../src/core.mjs';
import {cycle} from '../src/director/session.mjs';
import {withStore} from '../src/director/store.mjs';
import {webAdapter} from '../src/director/modes.mjs';

const question='What current was measured in the circuit at fixed terminal voltage?';
const conditions='Retain recorded current units and exact source text.';
const source=(url,content)=>({url,content,title:'Circuit observation',publishDate:'2026-01-01'});

async function harness(t,initial){
 const directory=await mkdtemp(join(tmpdir(),'tital-document-identity-')),path=join(directory,'state.json');
 t.after(()=>rm(directory,{recursive:true,force:true}));
 let documents=initial,extractCalls=0,modelCalls=0,networkAttempts=0;
 t.mock.method(globalThis,'fetch',async()=>{networkAttempts++;throw Error('External access disabled');});
 const adapter={...webAdapter('free',{}),mode:'FIXTURE'};
 const local=adapter.localStep;
 adapter.localStep=(role,...args)=>{if(role==='extract')extractCalls++;return local(role,...args);};
 adapter.invoke=async(role,args)=>{
  if(role==='search')return {value:documents,tokens:0};
  if(role==='fetch')return {value:documents.find(row=>row.url===args[0].url),tokens:0};
  modelCalls++;throw Error('No model configured');
 };
 const run=async(next)=>{
  if(next)documents=next;
  const out=await cycle(path,{question,conditions,profile:'free',cycles:1},adapter);
  assert.equal(out.reports.length,1);assert.equal(out.reports[0].status,'AWAITING_HUMAN_REVIEW');
  assert.equal(modelCalls,0);assert.equal(networkAttempts,0);
  return out.reports[0];
 };
 return {path,run,getExtractCalls:()=>extractCalls};
}

test('whole-document extraction preserves case-sensitive unit differences through the actual local report',async t=>{
 const low=source('https://example.org/low-current','The measured current in the circuit was 12 mA at fixed terminal voltage.');
 const high=source('https://example.com/high-current','The measured current in the circuit was 12 MA at fixed terminal voltage.');
 const h=await harness(t,[low,high]),report=await h.run();
 assert.equal(h.getExtractCalls(),2);
 for(const document of [low,high])assert.ok(report.findings.some(finding=>finding.text===document.content&&finding.citations.some(c=>c.url===document.url&&c.excerpt===document.content)));
 assert.ok(report.findings.every(finding=>finding.verdict==='INSUFFICIENT'));
 await withStore(h.path,async state=>{
  assert.equal(state.runs[0].research.snapshots.length,2);
  assert.equal(new Set(state.companies[0].provenance.sources.map(row=>row.versions[0].sha256)).size,2);
 });
});

test('truly equivalent NFC and whitespace document variants share one bounded extraction',async t=>{
 const text='The measured current in the café circuit was 12 mA at fixed terminal voltage.';
 const original=source('https://example.org/original',text);
 const equivalent=source('https://example.com/format-variant',text.normalize('NFD').replaceAll(' ','  '));
 const h=await harness(t,[original,equivalent]),report=await h.run();
 assert.equal(h.getExtractCalls(),1);assert.equal(report.findings.length,1);
 assert.equal(report.findings[0].text,text);
 await withStore(h.path,async state=>assert.equal(state.companies[0].provenance.sources.length,2,'Source observation history still retains the second fetched source'));
});

test('persisted document history cannot suppress a new case-distinct observation after restart',async t=>{
 const original=source('https://example.org/revised-current','The measured current in the circuit was 12 MA at fixed terminal voltage.');
 const h=await harness(t,[original]);await h.run();
 const next={...original,content:original.content.toLowerCase()};
 // Earlier document fingerprints can look exactly like an unrelated current
 // digest. This historical novelty list is never extraction authorization.
 const legacyLookingHash=hash(original.content.toLowerCase());
 let savedHistory;
 await withStore(h.path,async(state,save)=>{
  state.companies[0].documentHashes.push(legacyLookingHash);
  savedHistory=[...state.companies[0].documentHashes];
  state.companies[0].gaps[0].dueAt=new Date().toISOString();
  await save(state);
 });
 const before=h.getExtractCalls(),report=await h.run([next]);
 assert.equal(h.getExtractCalls(),before+1);
 assert.ok(report.findings.some(finding=>finding.text===next.content&&finding.citations.some(c=>c.excerpt===next.content)));
 assert.ok(report.progress.freshEvidence>0);
 await withStore(h.path,async state=>{
  for(const digest of savedHistory)assert.ok(state.companies[0].documentHashes.includes(digest));
  const versions=state.companies[0].provenance.sources[0].versions;
  assert.equal(versions.length,2);assert.equal(versions[1].sha256,legacyLookingHash);
 });
});

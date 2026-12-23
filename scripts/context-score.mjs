// Score AFTER the offline runs. The previous specific selector was an
// excerpt-only preview. The opt-in result must survive the real citation path.
import {readFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {sha256,sourceIdentity} from '../evaluation/identity.mjs';
import {scoreCase} from '../evaluation/metrics.mjs';
import {receiptTrace} from '../evaluation/retention-trace.mjs';
import {localQuotes} from '../src/director/modes.mjs';
import {normalize} from '../evaluation/schema.mjs';
const root=resolve(process.argv[2]),out=resolve(process.argv[3]);
const repo=fileURLToPath(new URL('../',import.meta.url));
const read=p=>JSON.parse(readFileSync(p));
const reference=read(join(repo,'docs/detail-development.json')).specific;
const id=read(join(out,'identity.json'));
assert.equal(id.source,(await sourceIdentity(repo)).repositorySourceSHA256);
assert.equal(id.worker,sha256(readFileSync(join(repo,'evaluation/worker.mjs'))));
const report={scope:'Known synthetic fixtures, used in development. The run checks exact evidence and citations. Semantic correctness and independent transfer remain unmeasured.',
  policy:'context-v1',...id,scorer:sha256(readFileSync(fileURLToPath(import.meta.url))),
  splits:{},total:{},changed:[],failures:[]};
for(const [folder,split] of [['dev','development'],['old','holdout'],['two','sealed'],['three','sealed-round3'],['four','sealed-round4']]){
  const oldPath=join(root,'v13-'+folder);
  const bytes=['dev','old'].includes(folder)?
    gunzipSync(readFileSync(join(repo,'evaluation','fixtures',split+'.json.gz'))):
    readFileSync(join(root,'evaluation',split,'holdout.json'));
  const anchor=reference.inputs[split];
  assert.equal(sha256(bytes),anchor.datasetSHA256);
  const data=JSON.parse(bytes);
  const digest=[],prior=[],counts={};
  function add(key,n=1){
    counts[key]=(counts[key]??0)+Number(n);
    report.total[key]=(report.total[key]??0)+Number(n);
  }
  for(const c of data.cases){
    const oldBytes=readFileSync(join(oldPath,'raw',c.id+'.json'));
    prior.push([c.id,sha256(oldBytes)]);
    const old=JSON.parse(oldBytes),raw=read(join(out,split,'raw',c.id+'.json'));
    const m=scoreCase(c,raw),trace=receiptTrace(c,raw);
    assert.equal(raw.evidencePolicy,report.policy);
    assert.equal(raw.model,'local-extractive');
    assert.equal(raw.modelCallCountKnown,true);
    assert.equal(m.modelCalls+m.modelCallAttempts+m.networkAttempts+m.providerChargesUSD+raw.modelCostUSD,0);
    assert.ok(m.passageBudgetOK&&m.excerptBudgetOK);
    assert.deepEqual(raw.trace,old.trace);
    assert.deepEqual(raw.selections.map(s=>[s.sourceId,s.selectedText]),old.selections.map(s=>[s.sourceId,s.selectedText]));
    assert.equal(m.evidenceCount,m.anchoredEvidenceCount);
    assert.equal(m.citationCount,m.anchoredCitationCount);
    assert.equal(m.unexpectedVerdictCount,0);
    assert.ok(raw.findings.every(f=>f.humanStatus==='PENDING'&&f.confidence==='LOW'));
    const actual=sha256(JSON.stringify({status:raw.status,selections:raw.selections,evidence:raw.evidence,findings:raw.findings}));
    assert.equal(actual,raw.semanticOutputSHA256);
    digest.push([c.id,actual]);
    const specific=[];
    for(const [i,s] of raw.selections.entries()){
      const peers=old.selections.filter(x=>x.sourceId!==s.sourceId).flatMap(x=>x.excerpts.slice(0,1));
      const baseline=localQuotes(c.question,s.selectedText,{localRepetition:'specific',peerExcerpts:peers}).map(x=>x.excerpt);
      const after=s.excerpts;
      if(baseline.length)assert.equal(after[0],baseline[0]);
      assert.ok(after.every(t=>s.selectedText.includes(t)));
      const req=c.gold.requiredSpans.filter(t=>t.sourceId===s.sourceId);
      const has=(items,target)=>items.some(t=>normalize(t).includes(normalize(target.text)));
      specific.push(...req.map(t=>has(baseline,t)));
      const gained=req.filter(t=>!has(baseline,t)&&has(after,t)).map(t=>t.kind);
      const dropped=req.filter(t=>has(baseline,t)&&!has(after,t)).map(t=>t.kind);
      add('documents');add('unannotatedSources',!req.length);
      add('specificCharacters',baseline.join('').length);add('contextCharacters',after.join('').length);
      add('specificExcerpts',baseline.length);add('contextExcerpts',after.length);
      add('unannotatedSpecific',req.length?0:baseline.length);
      add('unannotatedContext',req.length?0:after.length);
      add('gainedSpans',gained.length);add('droppedSpans',dropped.length);
      add('newUntargetedExcerpts',after.filter(q=>!baseline.includes(q)&&!req.some(t=>has([q],t))).length);
      if(JSON.stringify(baseline)!==JSON.stringify(after))
        report.changed.push({split,id:c.id,sourceId:s.sourceId,gained,dropped});
    }
    const retained=specific.length===trace.spans.length&&specific.every(Boolean);
    add('cases');add('archived',receiptTrace(c,old).retained);add('complete',m.completed);
    add('specific',retained);add('context',trace.retained);
    add('gains',!retained&&trace.retained);add('losses',retained&&!trace.retained);
    add('auditPassed',m.structuralAuditPassed);
    add('requiredSpans',trace.spans.length);
    add('citedSpans',trace.spans.filter(s=>s.flags.citation).length);
    for(const k of ['evidenceCount','citationCount','modelCalls','modelCallAttempts','networkAttempts','syntheticSearchCalls','syntheticFetchCalls'])add(k,m[k]);
    if(!trace.retained||!m.structuralAuditPassed)report.failures.push({split,id:c.id,
      status:raw.status,audit:m.structuralAuditPassed,firstMissing:trace.spans.filter(s=>s.firstMissing).map(s=>[s.kind,s.firstMissing])});
  }
  assert.equal(sha256(JSON.stringify(prior)),anchor.receiptSetSHA256);
  report.splits[split]={...anchor,semanticReceiptSetSHA256:sha256(JSON.stringify(digest)),counts};
}
const totals=report.total;
assert.equal(totals.cases,288);
assert.equal(totals.archived,reference.archived);
assert.equal(totals.specific,reference.specific);
assert.equal(totals.specificCharacters,reference.candidateChars);
console.log(JSON.stringify(report,null,2));

// Fixed development panel. The annotation key never enters the worker.
import assert from 'node:assert/strict';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {documentPanel} from './document-panel.mjs';
import {sha256,sourceIdentity} from '../evaluation/identity.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const panels=documentPanel();
export const stripped=cases=>JSON.stringify(cases.map(({id,question,content})=>({id,question,content})));
const asText=x=>JSON.stringify(x);
const load=p=>JSON.parse(readFileSync(p));
const digest=x=>sha256(asText(x));

export function assessDocument(c,r,policy){
  const {id,content,key}=c;
  assert.equal(r.id,id);
  assert.equal(r.policy,policy);
  assert.equal(r.model,'local-extractive');
  assert.equal(r.models+r.network+r.calls+r.charged,0,id);
  assert.equal(r.trace.filter(t=>t[0]==='fetch').length,1,id);
  assert.ok(r.selected.length<=1,id);
  const citations=r.findings.flatMap(f=>f.citations);
  for(const s of r.selected){
    assert.ok(s.passage.length<=18000&&s.quotes.length<=2,id);
    assert.ok(s.passage.split('\n[passage boundary]\n').every(t=>content.includes(t)),id);
    assert.ok(s.quotes.every(q=>q.length<=480&&s.passage.includes(q)&&content.includes(q)),id);
  }
  for(const f of r.findings){
    assert.ok(f.confidence==='LOW'&&f.humanStatus==='PENDING'&&f.verdict==='INSUFFICIENT',id);
    assert.ok(f.citations.length>0,id);
  }
  for(const e of r.evidence){
    assert.ok(e.strength==='LOW'&&content.includes(e.excerpt)&&r.selected[0].quotes.includes(e.excerpt),id);
  }
  for(const x of citations){
    assert.equal(sha256(content),x.sha256,id);
    assert.ok(r.evidence.some(e=>e.id===x.evidenceId&&e.excerpt===x.excerpt),id);
  }
  const all=refs=>!!key&&key.spans.every(t=>refs.some(v=>v.excerpt.includes(t)));
  const success=!r.failure&&r.status==='AWAITING_HUMAN_REVIEW'&&r.audit===true;
  const binding=r.readings[0];
  const bound=binding?.status==='BOUND';
  const linked=success&&r.findings.some(f=>all(f.citations));
  const missed=key?key.spans.map((t,i)=>citations.some(x=>x.excerpt.includes(t))?null:i).filter(i=>i!==null):[];
  const match=bound&&!!key&&['subject','metric','canonical','unit','relation','uncertainty'].every(k=>key[k]===binding.fact[k]);
  if(bound){
    assert.equal(binding.sourceSHA256,sha256(content),id);
    assert.equal(binding.spans.length,r.evidence.length,id);
    assert.ok(binding.spans.every((s,i)=>s.start>=0&&s.end<=content.length&&s.start<s.end&&
      content.slice(s.start,s.end)===r.evidence[i].excerpt),id);
    assert.ok(r.findings.length===1&&r.findings[0].text===binding.interpretation,id);
    assert.deepEqual(r.findings[0].citations.map(c=>c.evidenceId),r.evidence.map(e=>e.id),id);
  }
  const contaminant=!!key&&key.avoid.some(t=>citations.some(x=>x.excerpt.includes(t)));
  const abstained=!r.failure&&r.status==='NO_EVIDENCE'&&!citations.length&&!r.evidence.length&&
    !r.findings.length&&r.incidents.length>0&&r.incidents.every(i=>i==='EMPTY');
  return {id,group:c.group,long:content.length>18000,layout:c.layout,source:digest(r.trace),
    outcome:binding?.reason??binding?.status??r.status,missed,covered:success&&all(citations),linked,contaminant,
    valid:success||abstained,abstained,exact:match&&linked&&!contaminant,
    passed:key?match&&linked&&!contaminant:abstained&&!bound,
    quoteCount:citations.length,selected:r.selected[0]?.passage.length??0,
    output:digest([r.status,r.selected,r.findings.map(f=>[f.text,f.citations.map(x=>x.excerpt)]),binding?.fact??null])};
}
function counts(rows){
  const sum=k=>rows.reduce((total,r)=>total+Number(r[k]),0);
  return {assigned:rows.length,valid:sum('valid'),spansInCitations:sum('covered'),jointCitations:sum('linked'),
    contaminant:sum('contaminant'),abstained:sum('abstained'),quotes:sum('quoteCount'),
    maxSelected:Math.max(0,...rows.map(r=>r.selected))};
}
export function summarize(dir,policies){
  const input=readFileSync(join(dir,'input.json'),'utf8');
  assert.equal(input,stripped(panels));
  const report={scope:'Synthetic development. Citation coverage requires all designated source spans. Joint means attached to one claim. A structured reading must also match subject, metric, comparator, normalized quantity, unit and uncertainty. Abstention is tested separately.',
    inputSHA256:sha256(input),answersSHA256:digest(panels.map(c=>c.key)),node:process.version,
    scripts:Object.fromEntries(['panel','worker','check'].map(s=>[s,sha256(readFileSync(join(root,'scripts/document-'+s+'.mjs')))])),
    arms:{},modelAndNetworkAttempts:0};
  let before;
  for(const policy of policies){
    const rows=panels.map(c=>assessDocument(c,load(join(dir,policy,c.id+'.json')),policy));
    before??=rows;
    assert.deepEqual(rows.map(x=>x.source),before.map(x=>x.source));
    const positive=rows.filter(r=>r.group!=='abstain');
    const arm={table:counts(rows.filter(r=>r.group==='table')),prose:counts(rows.filter(r=>r.group==='prose')),
      long:counts(positive.filter(r=>r.long)),positive:counts(positive),negative:counts(rows.filter(r=>r.group==='abstain')),
      outputSHA256:digest(rows),missed:positive.filter(r=>!r.linked||r.contaminant).map(r=>[r.id,r.missed,r.contaminant]),
      negativeNonAbstentions:rows.filter(r=>r.group==='abstain'&&!r.abstained).map(r=>r.id)};
    if(policy==='document-v1'){
      arm.completeReadings=positive.filter(r=>r.exact).length;
      arm.failed=rows.filter(r=>!r.passed).map(r=>[r.id,r.outcome]);
      arm.refusals=rows.filter(r=>r.abstained).map(r=>[r.id,r.layout,r.outcome]);
    }
    report.arms[policy]=arm;
  }
  return report;
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const dir=resolve(process.argv[2]),input=join(dir,'input.json');
  const before=await sourceIdentity(root);
  const policies=process.argv.includes('--control-only')?['balanced-v1']:['balanced-v1','document-v1'];
  mkdirSync(dir);
  writeFileSync(input,stripped(panels),{flag:'wx',mode:0o600});
  for(const policy of policies){
    const result=spawnSync(process.execPath,[join(root,'scripts/document-worker.mjs'),input,join(dir,policy),policy],
      {env:{PATH:process.env.PATH},stdio:'inherit'});
    assert.equal(result.status,0,policy);
  }
  assert.deepEqual(await sourceIdentity(root),before);
  const report={...summarize(dir,policies),sourceSHA256:before.repositorySourceSHA256};
  writeFileSync(join(dir,'report.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});
  const candidate=report.arms['document-v1'];
  if(candidate)assert.deepEqual(candidate.failed,[]);
}

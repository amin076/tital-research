import { createHash, randomUUID } from 'node:crypto';
import { mkdir, writeFile, rename, readFile } from 'node:fs/promises';
import { dirname } from 'node:path';
export const hash = x => createHash('sha256').update(x).digest('hex');
const id = p => `${p}-${randomUUID()}`;
const required = (v,msg) => { if(!v) throw new Error(msg); };
const str = v => typeof v==='string' && v.trim().length>0;
const date = v => typeof v==='string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().slice(0,10)===v;
const normalize = v => v.replace(/\s+/g,' ').trim();
const iso = () => new Date().toISOString();
const approved = rows => rows.filter(x=>x.status==='APPROVED');
const unique = rows => new Set(rows.map(x=>x.id)).size===rows.length;
const url = x => { try {const u=new URL(x); return u.protocol==='https:' && !u.username && !u.password && !u.hash; } catch {return false;} };
const stage = (s,p) => required(s.stage===p,`Expected ${p}; got ${s.stage}`);
const pushEvent=(s,action,detail)=>s.events.push({at:iso(),action,detail});
const byId=(rows,key)=>rows.find(x=>x.id===key);
function advance(s, next) {s.stage=next;pushEvent(s,'STAGE',next);return s;}
export function createResearch({subject,objective,asOf=new Date().toISOString().slice(0,10),mode='LIVE'}) {
  required(str(subject)&&str(objective)&&date(asOf),'Subject, objective and valid as-of date are required');
  required(['LIVE','FIXTURE'].includes(mode),'Invalid mode');
  const s={schemaVersion:1,id:id('RS'),subject,objective,asOf,mode,stage:'PLAN',questions:[],sources:[],snapshots:[],evidence:[],claims:[],events:[]};pushEvent(s,'CREATED',mode);return s;
}
export async function plan(s,agent) {
  stage(s,'PLAN');const q=await agent.plan({subject:s.subject,objective:s.objective,asOf:s.asOf});
  required(Array.isArray(q)&&q.length>=1&&q.length<=6,'Expected 1–6 research questions');
  const rows=q.map(x=>{required(str(x.question)&&str(x.purpose),'Invalid question');return {id:id('RQ'),filmBriefId:s.id,question:x.question,purpose:x.purpose,priority:['HIGH','MEDIUM','LOW'].includes(x.priority)?x.priority:'MEDIUM',status:'REVIEW_REQUIRED'};});
  required(new Set(rows.map(x=>normalize(x.question).toLowerCase())).size===rows.length,'Duplicate questions');s.questions=rows;return advance(s,'QUESTION_REVIEW');
}
export function review(s,recordId,decision,actor,reason) {
  const field={QUESTION_REVIEW:'questions',SOURCE_REVIEW:'sources',EVIDENCE_REVIEW:'evidence',CLAIM_REVIEW:'claims'}[s.stage];required(field,'No active human gate');
  required(['APPROVE','REJECT'].includes(decision)&&str(actor)&&str(reason),'Explicit actor, decision and reason required');
  const row=byId(s[field],recordId);required(row&&['REVIEW_REQUIRED','DISCOVERED'].includes(row.status),'Record not reviewable');
  if(decision==='APPROVE'&&field==='claims')required(row.verification?.verdict==='SUPPORTED','Cannot approve non-supported claim; revise or collect more evidence');
  row.status=decision==='APPROVE'?'APPROVED':'REJECTED';row.review={actor,reason,at:iso()};pushEvent(s,'REVIEW',{recordId,decision,actor,reason});return s;
}
function gate(s,field) {required(s[field].every(x=>['APPROVED','REJECTED'].includes(x.status)),`Pending ${field} review`);required(approved(s[field]).length>0,`No approved ${field}`);}
export function continueGate(s) {
  const steps={QUESTION_REVIEW:['questions','SEARCH'],SOURCE_REVIEW:['sources','EXTRACT'],EVIDENCE_REVIEW:['evidence','CLAIMS'],CLAIM_REVIEW:['claims','REPORT']};
  const a=steps[s.stage];required(a,'No active review gate');
  // An all-rejected claim set is a valid research result, not a successful investment thesis.
  if(s.stage==='CLAIM_REVIEW')required(s.claims.every(x=>['APPROVED','REJECTED'].includes(x.status)),'Pending claims review');else gate(s,a[0]);return advance(s,a[1]);
}
export async function search(s,agent) {
  stage(s,'SEARCH');const rows=[];
  for(const q of approved(s.questions)) {const result=await agent.search(q,s);required(Array.isArray(result)&&result.length<=8,'Invalid search result');const seen=new Set();
    for(const x of result){required(url(x.url)&&str(x.title),'Invalid source');if(seen.has(x.url))continue;seen.add(x.url);const d=x.publishDate??null;if(d!==null&&!date(d))continue;if(d&&d>s.asOf)continue;
      rows.push({id:id('SRC'),researchQuestionId:q.id,provider:'PARALLEL',providerSearchId:x.providerSearchId??null,url:x.url,title:x.title,publishDate:d,excerpts:Array.isArray(x.excerpts)?x.excerpts.filter(str):[],retrievedAt:iso(),status:'DISCOVERED'});}
  }
  required(rows.length>0,'No eligible sources');s.sources=rows;return advance(s,'SOURCE_REVIEW');
}
export async function extract(s,agent,{onSourceError,onProposalError,onSnapshot,prepareBatch}={}) {
  stage(s,'EXTRACT');const snapshots=[],evidence=[],pending=[];
  // Both paths use the same fetch, publication, grounding and review gates.
  async function fetchVerified(source){
    const q=byId(s.questions,source.researchQuestionId);required(q?.status==='APPROVED','Invalid source parent');
    const page=await agent.fetch(source,s);required(page.url===source.url&&str(page.content),'Exact approved URL and non-empty document snapshot required');
    // Reject missing/ambiguous publication dates for point-in-time research.
    required(date(page.publishDate)&&page.publishDate<=s.asOf,'Missing or future publication date; cannot establish availability');
    required(!source.publishDate||source.publishDate===page.publishDate,'Conflicting publication dates require human investigation');
    required(page.content.length<=500000,'Source exceeds MVP snapshot budget; split into governed documents');
    const snapshot={id:id('DOC'),sourceId:source.id,url:source.url,publishDate:page.publishDate,fetchedAt:iso(),content:page.content,sha256:hash(page.content),providerRequestId:page.providerRequestId??null,mode:s.mode};
    if(onSnapshot)await onSnapshot(snapshot,source);
    return {q,snapshot,source};
  }
  async function admit({q,snapshot,source}){
    const beforeEvidence=evidence.length;
    const proposals=await agent.extract(q,snapshot);required(Array.isArray(proposals)&&proposals.length<=8,'Invalid evidence proposals');
    if(!proposals.length&&onProposalError)onProposalError(Error('No relevant excerpts'),source);
    for(const p of proposals){try{required(str(p?.excerpt)&&normalize(p.excerpt).length>=10&&str(p.interpretation),'Invalid evidence proposal');required(normalize(snapshot.content).includes(normalize(p.excerpt)),'Evidence excerpt absent from fetched document');
      required(['HIGH','MEDIUM','LOW'].includes(p.strength),'Invalid evidence strength');required(p.uncertainty===null||str(p.uncertainty),'Invalid uncertainty');
      evidence.push({id:id('EV'),sourceId:source.id,researchQuestionId:q.id,snapshotId:snapshot.id,excerpt:p.excerpt,interpretation:p.interpretation,strength:p.strength,uncertainty:p.uncertainty,status:'REVIEW_REQUIRED'});}
      catch(error){
        if(!onProposalError)throw error;
        onProposalError(error,source);
      }
    }
    if(onProposalError&&evidence.length===beforeEvidence){
      pushEvent(s,'SOURCE_SKIPPED',{sourceId:source.id,reason:'No verified excerpt'});
    }else snapshots.push(snapshot);
  }
  async function guarded(source,operation){
    const beforeSnapshots=snapshots.length,beforeEvidence=evidence.length;
    try{await operation();}
    catch(error){
      snapshots.length=beforeSnapshots;evidence.length=beforeEvidence;
      if(!onSourceError||!onSourceError(error,source))throw error;
      pushEvent(s,'SOURCE_SKIPPED',{sourceId:source.id,reason:'Source unavailable or failed grounding/date validation'});
    }
  }
  for(const source of approved(s.sources)){
    await guarded(source,async()=>{
      const entry=await fetchVerified(source);
      if(prepareBatch)pending.push(entry);
      else await admit(entry);
    });
  }
  if(prepareBatch){
    // Expose only the verified input, before any proposal is admitted.
    await prepareBatch(pending.map(({q,snapshot:d})=>({
      questionId:q.id,snapshotId:d.id,sourceId:d.sourceId,content:d.content
    })));
    for(const entry of pending)await guarded(entry.source,()=>admit(entry));
  }
  required(evidence.length>0,'No grounded evidence');s.snapshots=snapshots;s.evidence=evidence;return advance(s,'EVIDENCE_REVIEW');
}
export async function makeClaims(s,agent) {
  stage(s,'CLAIMS');const rows=[];
  for(const q of approved(s.questions)) {const ev=approved(s.evidence).filter(x=>x.researchQuestionId===q.id);if(!ev.length)continue;
    const proposals=await agent.claims(q,ev);required(Array.isArray(proposals)&&proposals.length<=8,'Invalid claim proposals');
    for(const p of proposals){required(str(p.text)&&Array.isArray(p.evidenceIds)&&p.evidenceIds.length&&p.evidenceIds.every(k=>ev.some(x=>x.id===k)),'Invalid or unapproved claim evidence');required(['HIGH','MEDIUM','LOW'].includes(p.confidence),'Invalid confidence');required(p.uncertainty===null||str(p.uncertainty),'Invalid claim uncertainty');rows.push({id:id('CL'),researchQuestionId:q.id,text:p.text,evidenceIds:[...new Set(p.evidenceIds)],confidence:p.confidence,uncertainty:p.uncertainty,status:'REVIEW_REQUIRED'});}
  }
  required(rows.length>0,'No claims proposed');s.claims=rows;return advance(s,'VERIFY');
}
export async function verify(s,agent) {
  stage(s,'VERIFY');const results=[];
  for(const c of s.claims){const relevant=approved(s.evidence).filter(x=>x.researchQuestionId===c.researchQuestionId);const v=await agent.verify(c,relevant);required(['SUPPORTED','CONTRADICTED','MIXED','INSUFFICIENT'].includes(v.verdict)&&str(v.reason),'Invalid verification');
    for(const k of ['supportIds','oppositionIds'])required(Array.isArray(v[k])&&v[k].every(x=>relevant.some(e=>e.id===x)),'Verifier invented evidence');
    required(!v.supportIds.some(x=>v.oppositionIds.includes(x)),'Ambiguous evidence classification');
    if(v.verdict==='SUPPORTED')required(v.supportIds.length>0&&v.oppositionIds.length===0&&c.evidenceIds.every(k=>v.supportIds.includes(k)),'Unsupported approval recommendation');
    if(v.verdict==='CONTRADICTED')required(v.oppositionIds.length>0,'Contradiction without evidence');
    if(v.verdict==='MIXED')required(v.supportIds.length&&v.oppositionIds.length,'Mixed verdict requires both directions');
    results.push({verdict:v.verdict,reason:v.reason,supportIds:[...new Set(v.supportIds)],oppositionIds:[...new Set(v.oppositionIds)]});
  }
  s.claims.forEach((c,i)=>c.verification=results[i]);return advance(s,'CLAIM_REVIEW');
}
export function audit(s) {
  const errors=[];const fail=x=>errors.push(x);
  for(const key of ['questions','sources','snapshots','evidence','claims'])if(!unique(s[key]))fail(`Duplicate IDs: ${key}`);
  for(const d of s.snapshots){const p=byId(s.sources,d.sourceId);if(!p||p.status!=='APPROVED'||p.url!==d.url||hash(d.content)!==d.sha256||!date(d.publishDate)||d.publishDate>s.asOf||d.mode!==s.mode)fail(`Invalid snapshot ${d.id}`);}
  for(const e of approved(s.evidence)){const p=byId(s.sources,e.sourceId),d=byId(s.snapshots,e.snapshotId);if(!p||p.status!=='APPROVED'||p.researchQuestionId!==e.researchQuestionId||byId(s.questions,e.researchQuestionId)?.status!=='APPROVED'||!d||d.sourceId!==p.id||!normalize(d.content).includes(normalize(e.excerpt)))fail(`Invalid evidence ${e.id}`);}
  for(const c of approved(s.claims)){if(c.verification?.verdict!=='SUPPORTED'||!c.review||!c.evidenceIds.length||byId(s.questions,c.researchQuestionId)?.status!=='APPROVED'||!c.evidenceIds.every(k=>{const e=byId(s.evidence,k);return e?.status==='APPROVED'&&e.researchQuestionId===c.researchQuestionId&&c.verification.supportIds.includes(k);})||c.verification.oppositionIds.length)fail(`Invalid claim ${c.id}`);}
  for(const f of ['questions','sources','evidence','claims'])for(const r of approved(s[f]))if(!r.review||!str(r.review.actor)||!str(r.review.reason))fail(`Missing review ${r.id}`);
  return {passed:!errors.length,errors,scope:'Structural provenance only; not proof of truth or historical document version.'};
}
export function report(s) {
  stage(s,'REPORT');const a=audit(s);required(a.passed,`Audit failed: ${a.errors.join('; ')}`);s.audit=a;advance(s,'COMPLETE');return s;
}
export async function save(s,path) {await mkdir(dirname(path),{recursive:true});const tmp=`${path}.${randomUUID()}.tmp`;await writeFile(tmp,JSON.stringify(s,null,2),{mode:0o600});await rename(tmp,path);}
export async function load(path) {return JSON.parse(await readFile(path,'utf8'));}
export function reportMarkdown(s) {
  required(s.stage==='COMPLETE'&&audit(s).passed,'Report requires audited complete research');
  const safe=x=>String(x??'unknown').replace(/[\r\n]+/g,' ');const lines=[`# Research: ${safe(s.subject)}`,`Mode: **${s.mode==='FIXTURE'?'SYNTHETIC FIXTURE — NOT REAL MARKET DATA':'LIVE — not investment advice'}**`,`As-of: ${s.asOf}`,`Objective: ${safe(s.objective)}`,'','## Approved findings'];
  if(!approved(s.claims).length)lines.push('No claims approved.');
  for(const c of approved(s.claims)){lines.push(`### ${safe(c.text)}`,`- Confidence label: ${c.confidence} (not calibrated probability)`,`- Reviewer: ${safe(c.review.actor)}; ${safe(c.review.reason)}`,`- Limits: ${safe(c.uncertainty??'None specified')}`,`- Verification: ${safe(c.verification.reason)}`);for(const k of c.evidenceIds){const e=byId(s.evidence,k),d=byId(s.snapshots,e.snapshotId);lines.push(`- Evidence: ${safe(e.excerpt)} — ${d.url} (published ${d.publishDate}; SHA-256 ${d.sha256})`);}}
  lines.push('','## Rejected and unresolved claims');for(const c of s.claims.filter(c=>c.status!=='APPROVED')){lines.push(`- ${safe(c.text)} — ${c.verification?.verdict}: ${safe(c.verification?.reason)}`);for(const k of c.verification?.oppositionIds??[]){const e=byId(s.evidence,k),d=byId(s.snapshots,e.snapshotId);lines.push(`  - Counterevidence: ${safe(e.excerpt)} — ${d.url}`);}}
  lines.push('','## Coverage and audit',`Questions without approved evidence: ${approved(s.questions).filter(q=>!approved(s.evidence).some(e=>e.researchQuestionId===q.id)).map(q=>safe(q.question)).join('; ')||'None'}`,s.audit.scope,'Publication date alone does not establish historical document-version availability. No trading signals or backtest are produced.');return lines.join('\n')+'\n';
}

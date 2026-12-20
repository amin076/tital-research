// Read-only rule agent. Never forward raw exceptions, document text or request data.
const rules = [
 ['NO_EVIDENCE',/^No grounded evidence/,'No verified excerpt survived. Inspect the source checks and refine the query.'],
 ['NO_SOURCES',/^No eligible sources/,'Check search coverage, URL eligibility and publication dates.'],
 ['EMPTY',/^No relevant excerpts/,'No relevant excerpt returned. Check document coverage and query specificity.'],
 ['QUOTE',/^Evidence excerpt absent/,'Quote did not match. Compare consecutive text against the original snapshot.'],
 ['DATE',/^(Missing or future publication|Conflicting publication)/,'Check the publication date against the cutoff and discovery record.'],
 ['DOCUMENT',/^(No full content|Exact approved URL|Source exceeds)/,'Check the approved URL, full text and document size.'],
 ['SCHEMA',/^(Invalid structured response|Invalid evidence|Invalid uncertainty)/,'Check output fields, lengths and role schema in contracts.mjs.'],
 ['PROVENANCE',/evidence|provenance|hypothesis assessment/i,'Inspect cited IDs, relevance and contradictory evidence.'],
 ['QUOTA',/^Provider HTTP 429/,'Inspect provider quota and retry-after before another request.'],
 ['IDENTITY',/^Provider HTTP 40[13]|^Vertex identity/,'Check service identity and provider access.'],
 ['PROVIDER',/^Provider HTTP|^ADK role|^Missing usage|^Incomplete model|^fetch failed/,'Check upstream status, model finish reason and usage metadata.'],
 ['MCP',/Parallel/,'Check MCP availability and result format.'],
 ['STORE',/checkpoint|Director record|chunk count|director record|lease lost/i,'Check Firestore lease, checkpoint size and integrity before resuming.'],
 ['BUSY',/^Busy|writer busy|store locked/,'Wait for the active writer to finish. Check the archive before retrying.'],
 ['LIMIT',/^Call budget/,'Check reserved usage and daily or task limits.'],
 ['TIMEOUT',/^TimeoutError|^AbortError/,'Check provider latency and request deadlines.'],
 ['JSON',/^SyntaxError/,'Check JSON parsing and truncated responses.'],
 ['INTERRUPTED',null,'Check worker restarts and the last committed checkpoint.'],
 ['LEGACY',null,'Only the last stage is known. Check skipped sources and metered calls.'],
 ['UNKNOWN',null,'Cause unavailable. Correlate timestamp, revision and stage with service logs.']
]
export function classify(error){
 const name=error?.name
 const input=['TimeoutError','AbortError','SyntaxError'].includes(name)?name:String(error?.message??'').slice(0,256)
 return rules.find(([,re])=>re?.test(input))?.[0]??'UNKNOWN'
}
export function finding(stage,code,sourceId){
 const [key,,advice]=rules.find(([k])=>k===code)??rules.at(-1)
 return {stage,code:key,advice,...(sourceId?{sourceId}:{})}
}
export function observe(run,stage,error,sourceId){
 const issue=finding(stage,classify(error),sourceId)
 if((run.incidents?.length??0)<40)(run.incidents??=[]).push(issue)
 return issue
}
// Reconstruct only where the old extractor's all-or-nothing contract
// guarantees every failed source would have emitted SOURCE_SKIPPED.
export function legacyEmpty(run){
 const m=run.meter??[], research=run.research
 if(run.diagnosticVersion||run.status!=='FAILED'||run.errorCode!=='PIPELINE_ERROR'||
    research?.stage!=='EXTRACT'||research.evidence?.length||!Array.isArray(research.events)||
    research.events.some(e=>e.action==='SOURCE_SKIPPED')||m.some(r=>r.invalid||r.actual==null))return false
 const n=research.sources?.filter(s=>s.status==='APPROVED').length
 return n>0&&m.at(-1)?.role==='extract'&&m.filter(r=>r.role==='extract').length===n
}
export function diagnose(run){
 const meter=run.meter??[], last=meter.at(-1)?.role??'start'
 const issues=[...(run.incidents??[])]
 const skipped=(run.research?.events??[]).filter(e=>e.action==='SOURCE_SKIPPED').length
 if(run.status==='FAILED'&&!run.failure){
   const empty=legacyEmpty(run)
   issues.push(finding(last,empty?'NO_EVIDENCE':'LEGACY'))
 }
 if(run.status==='INTERRUPTED')issues.push(finding(last,'INTERRUPTED'))
 if(run.failure)issues.push(run.failure)
 if(run.status==='NO_EVIDENCE')issues.push(finding('extract','NO_EVIDENCE'))
 for(const m of meter){
   if(m.rejected)issues.push(finding(m.role,'SCHEMA'))
   if(m.invalid&&!issues.some(i=>i.stage===m.role&&i.code==='SCHEMA'))issues.push(finding(m.role,'SCHEMA'))
 }
 if(skipped&&!run.diagnosticVersion&&!issues.length)issues.push(finding(last,'LEGACY'))
 if(!issues.length&&!run.reflectionError&&!skipped)return null
 const counts=new Map()
 for(const i of issues){
   const key=JSON.stringify([i.stage,i.code,i.sourceId])
   if(!counts.has(key))counts.set(key,{...i,count:0})
   counts.get(key).count++
 }
 return {runId:run.id,at:run.finishedAt??run.startedAt,revision:run.revision??null,
  severity:['FAILED','INTERRUPTED'].includes(run.status)?'ERROR':'WARNING',
  last,legacy:!run.diagnosticVersion,skipped,accepted:run.research?.evidence?.length??0,
  unconfirmed:meter.filter(m=>m.actual==null).length,reflection:run.reflectionError??null,
  issues:[...counts.values()]}
}
export function notify(report){
 if(report&&process.env.TITAL_PRODUCTION==='1')console.error(JSON.stringify({component:'tital-diagnostics',...report}))
}

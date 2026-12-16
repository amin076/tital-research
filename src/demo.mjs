import * as c from './core.mjs';
import { fixture } from './fixture.mjs';
import { writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
export async function runDemo(){
 const s=c.createResearch({subject:'Example Mining Ltd (fictional)',objective:'Evaluate the reported revenue-growth explanation',asOf:'2025-12-31',mode:'FIXTURE'});
 const scriptedReview=(field)=>{for(const r of s[field])c.review(s,r.id,field==='claims'&&r.verification.verdict!=='SUPPORTED'?'REJECT':'APPROVE','fixture-script','Explicit synthetic test decision; not human review or live AI output');c.continueGate(s);};
 await c.plan(s,fixture);scriptedReview('questions');await c.search(s,fixture);scriptedReview('sources');await c.extract(s,fixture);scriptedReview('evidence');await c.makeClaims(s,fixture);await c.verify(s,fixture);scriptedReview('claims');c.report(s);return s;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){const s=await runDemo();await c.save(s,'output/demo-state.json');await writeFile('output/demo-report.md',c.reportMarkdown(s));console.log(c.reportMarkdown(s));}

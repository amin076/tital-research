import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {webAdapter} from '../src/director/modes.mjs';
import {cycle} from '../src/director/session.mjs';
import {validated,validatedLocal} from '../src/director/contracts.mjs';

const question='What do the sensor measurements show under the registered chamber conditions?';
const context={question};
function localClaims(evidence){
 const adapter=webAdapter('free',{});
 adapter.invoke=()=>{throw Error('A local claim step must not invoke a provider');};
 return adapter.localStep('claims',[{question},evidence],context);
}
async function executeSelected(t,quotesBySource){
 const directory=await mkdtemp('/tmp/tital-local-claims-');
 t.after(()=>rm(directory,{recursive:true,force:true}));
 const sources=quotesBySource.map((quotes,index)=>({url:`https://sensor-${index}.example.org/report`,title:`Synthetic chamber source ${index}`,
  publishDate:'2025-01-01',content:quotes.join('\n\n')}));
 const adapter=webAdapter('free',{}),step=adapter.localStep,calls={search:0,fetch:0,model:0};
 adapter.invoke=async(role,args)=>{
  if(role==='search'){calls.search++;return {value:sources,tokens:0};}
  if(role==='fetch'){calls.fetch++;return {value:sources.find(source=>source.url===args[0].url),tokens:0};}
  calls.model++;throw Error('This test permits only synthetic source I/O');
 };
 // These are the already selected, grounded extractor outputs. The test starts
 // at the extraction-to-claim boundary so retrieval changes cannot hide losses.
 adapter.localStep=(role,args,ctx)=>role==='extract'?quotesBySource[sources.findIndex(source=>source.url===args[1].url)]
  .map(excerpt=>({excerpt,interpretation:excerpt,strength:'LOW',uncertainty:'Synthetic selected source quote.'})):step(role,args,ctx);
 const result=await cycle(directory+'/research.json',{profile:'free',question,cycles:1},adapter);
 assert.equal(result.reports.length,1);assert.equal(result.reports[0].status,'AWAITING_HUMAN_REVIEW',JSON.stringify(result.reports[0].diagnostics));
 assert.equal(calls.search,2);assert.equal(calls.fetch,quotesBySource.length);assert.equal(calls.model,0);
 assert.equal(result.reports[0].costs.cycle.calls,0);assert.equal(result.reports[0].costs.cycle.usd,0);
 return result.reports[0];
}

test('all six accepted quotes from three sources reach the final local findings',async t=>{
 const quotes=[
  ['The alpha sensor measured 11 units during the first chamber trial.','The alpha reading applies only to the dry chamber, with wet trials unmeasured.'],
  ['The beta sensor measured 13 units during the second chamber trial.','The beta reading came from the cooling interval rather than the heated interval.'],
  ['The gamma sensor measured 17 units during the third chamber trial.','The gamma acquisition stopped before the vibration segment, which has no recorded values.']
 ];
 const report=await executeSelected(t,quotes);
 assert.equal(report.findings.length,6);assert.deepEqual(new Set(report.findings.map(f=>f.text)),new Set(quotes.flat()));
 assert.ok(report.findings.every(f=>f.confidence==='LOW'&&f.verdict==='INSUFFICIENT'&&f.humanStatus==='PENDING'));
 assert.ok(report.findings.every(f=>f.citations.length===1&&f.citations[0].excerpt===f.text));
});

test('an identical observation on two sources retains both citations and both separate qualifications',async t=>{
 const shared='The common sensor recorded 19 units during the registered observation.';
 const qualifications=['The first source used only the dry-chamber calibration.','The second source gives no measurement for the cooling interval.'];
 const report=await executeSelected(t,[[shared,qualifications[0]],[shared,qualifications[1]]]);
 assert.equal(report.findings.length,3);
 const common=report.findings.find(f=>f.text===shared);
 assert.equal(common.citations.length,2);assert.equal(new Set(common.citations.map(c=>c.evidenceId)).size,2);
 assert.equal(new Set(common.citations.map(c=>c.url)).size,2);
 assert.ok(qualifications.every(text=>report.findings.some(f=>f.text===text)));
 assert.equal(common.verdict,'INSUFFICIENT');assert.equal(common.confidence,'LOW');
});

test('claim equivalence preserves SI unit case and aggregates every matching evidence identity',()=>{
 const evidence=[
  {id:'small-a',excerpt:'The pressure sensor recorded 5 mPa.'},
  {id:'large-a',excerpt:'The pressure sensor recorded 5 MPa.'},
  {id:'small-b',excerpt:'The pressure sensor\nrecorded 5 mPa.'},
  {id:'large-b',excerpt:'The pressure sensor recorded 5 MPa.'}
 ];
 const claims=validated('claims',localClaims(evidence));
 assert.equal(claims.length,2);assert.deepEqual(claims[0].evidenceIds,['small-a','small-b']);assert.deepEqual(claims[1].evidenceIds,['large-a','large-b']);
 assert.notEqual(claims[0].text,claims[1].text);assert.ok(claims.every(c=>c.confidence==='LOW'));
});

test('only NFC and whitespace equivalence merge local quotations',()=>{
 const evidence=[
  {id:'a',excerpt:'The café sensor recorded 5 Pa.'},
  {id:'b',excerpt:'The cafe\u0301 sensor   recorded 5 Pa.'},
  {id:'c',excerpt:'The café sensor recorded -5 Pa.'},
  {id:'d',excerpt:'The café sensor recorded 6 Pa.'}
 ];
 const before=structuredClone(evidence),claims=localClaims(evidence);
 assert.equal(claims.length,3);assert.deepEqual(claims[0].evidenceIds,['a','b']);assert.deepEqual(evidence,before);
 assert.ok(claims.every(c=>evidence.some(e=>e.excerpt===c.text)));
});

test('the existing eight-claim ceiling still retains late matching source references',()=>{
 const evidence=Array.from({length:10},(_,i)=>({id:'quote-'+i,excerpt:`The sensor recorded ${i+10} units during its measured interval.`}));
 evidence.push({id:'later-copy',excerpt:evidence[0].excerpt});
 evidence.push({id:'later-copy',excerpt:evidence[0].excerpt});
 const claims=localClaims(evidence);
 assert.equal(claims.length,8);assert.deepEqual(claims[0].evidenceIds,['quote-0','later-copy']);
 assert.ok(claims.every(claim=>claim.text.length<=480&&claim.uncertainty==='Verbatim extract, pending review.'));
});

test('the local retention allowance preserves the smaller model contract and strict claim fields',()=>{
 const six=localClaims(Array.from({length:6},(_,i)=>({id:'evidence-'+i,excerpt:`The sensor measured ${i+21} units during the chamber interval.`})));
 assert.equal(six.length,6);assert.throws(()=>validated('claims',six),/Invalid structured response/);
 assert.equal(validatedLocal('claims',six).length,6);
 const nine=Array.from({length:9},(_,i)=>({...six[0],text:`The sensor measured ${i+40} units.`,evidenceIds:['evidence-'+i]}));
 assert.throws(()=>validatedLocal('claims',nine),/Invalid structured local response/);
 assert.throws(()=>validated('claims',nine),/Invalid structured response/);
 for(const field of ['approved','humanStatus','verdict']){
  const injected=[{...six[0],[field]:field==='approved'?true:'APPROVED'}];
  assert.throws(()=>validatedLocal('claims',injected),/Invalid structured local response/);
  assert.throws(()=>validated('claims',injected),/Invalid structured response/);
 }
});

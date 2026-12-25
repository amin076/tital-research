// Development controls only. No independent examples, network or model calls.
import assert from 'node:assert/strict';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {webAdapter} from '../src/director/modes.mjs';
import {selectPassages, PASSAGE_BOUNDARY} from '../src/director/retrieval.mjs';
import {sha256,sourceIdentity} from '../evaluation/identity.mjs';

const adapter=webAdapter('free',{TITAL_PILOT_PROFILE:'document-v2'});
const gap='Administrative envelopes were delivered on schedule. '.repeat(12)+'\n\n';
const long='The index lists filing cabinets on page seven.\n\n'.repeat(461);
const q='What happened to the cobalt enamel after washing at Site Reed?';
const a='At Site Reed the cobalt enamel retained its sheen after washing.';
const n='At Site Reed the cobalt enamel retained 64 percent of its sheen after washing.';
const limit='The cobalt enamel result was restricted to untreated panels.';
const bound='Only intact plates were examined.';
const rebuttal='The cobalt enamel repeat failed in salt water.';
const withdrawn='The cobalt enamel finding was withdrawn after calibration.';
const mist='The amber beacon remained visible in the mist.';
const mistQ='Was the amber beacon visible in the mist?';
const mistC='The amber beacon was not visible in the repeat.';
const foil='The ceramic foil showed discolouration when warmed.';
const foilQ='What did the ceramic foil show when warmed?';
const foilR='The ceramic foil result was retracted after inspection.';
const cases=[];
function add(id,question,content,required,forbidden=[]){
  for(const s of [...required,...forbidden])assert.ok(content.includes(s));
  cases.push({id,question,content,required,forbidden});
}
add('two-roles',q,a+' '+limit,[a,limit]);
add('distant-limit',q,a+'\n\n'+gap+limit,[a,limit]);
add('reversed-order',mistQ,mistC+'\n\n'+gap+mist,[mistC,mist]);
add('withdrawal',foilQ,foil+'\n\n'+gap+foilR,[foil,foilR]);
add('long-opposition',mistQ,long+mist+'\n\n'+long+mistC,[mist,mistC]);
add('measured-scope-repeat',q,n+' '+bound+'\n\n'+gap+rebuttal,[n,bound,rebuttal]);
add('categorical-scope-repeat',q,a+' '+bound+'\n\n'+gap+rebuttal,[a,bound,rebuttal]);
const omitted='The analysis excluded damaged surfaces.';
add('long-exclusion',foilQ,long+foil+'  '+omitted+'\n\n'+gap+foilR,[foil,omitted,foilR]);
const subset='This survey included only daylight trials.';
add('restricted-sampling',mistQ,mist+' '+subset+'\n\n'+gap+mistC,[mist,subset,mistC]);
const fa='در ایستگاه آفتاب شدت نور آبی اندازه گیری شد و برابر با ۲۱ واحد بود.';
const faScope='فقط نمونه‌های خشک بررسی شدند.';
const faOther='نتیجه نور آبی در تکرار آزمایش رد شد.';
add('persian-scope','شدت نور آبی چقدر بود؟',fa+' '+faScope+'\n\n'+gap+faOther,[fa,faScope,faOther]);
add('retain-existing-numeric',q,a+'\n\n'+gap+n+'\n\n'+gap+withdrawn,[n,withdrawn]);
const forecast='A proposed trial would measure the cobalt enamel after washing at Site Reed.';
add('ignore-proposal',q,forecast+'\n\n'+a+' '+limit,[a,limit],[forecast]);
const unrelated='Only intact plates were examined at Site Ash.';
add('explicit-site',q,n+' '+unrelated,[n],[unrelated]);
add('implicit-site','What happened to the cobalt enamel?',n+' '+unrelated,[n],[unrelated]);
const x='The amber beacon BT-43 remained visible in the mist.';
const y='Only sensors with BT-44 were tested.';
add('implicit-serial',mistQ,x+' '+y,[x],[y]);
for(const [key,sep] of [['paragraph','\n\n'],['section','\n## Other work\n'],['passage',PASSAGE_BOUNDARY]])
  add(key,q,n+sep+bound,[n],[bound]);
const conditional='Only intact plates were examined if the hypothetical rule applied.';
add('conditional',q,n+' '+conditional,[n],[conditional]);
const boilerplate='Only shipping labels were examined.';
add('administrative',q,n+' '+boilerplate,[n],[boilerplate]);
// Stress cases are counted even when two slots cannot contain all three facts.
add('three-distant-roles',q,a+'\n\n'+gap+limit+'\n\n'+gap+withdrawn,[a,limit,withdrawn]);
const implicit='Every plate had come from the same kiln.';
add('implicit-limit',q,n+' '+implicit+'\n\n'+gap+rebuttal,[n,implicit,rebuttal]);

export function readPair(question,content){
  const {text,audit}=selectPassages(content,question,{linked:true});
  assert.ok(audit.verbatim&&audit.ordered&&audit.withinBudget&&text.length<=18000);
  const rows=adapter.localStep('extract',[{},{content:text}],{question});
  assert.ok(rows.length<=2);
  let offset=0;
  for(const {excerpt,strength,interpretation} of rows){
    const pos=content.indexOf(excerpt,offset);
    assert.ok(excerpt.length>0&&excerpt.length<=480&&pos>=offset&&text.includes(excerpt));
    assert.equal(strength,'LOW');
    assert.equal(interpretation,excerpt);
    offset=pos+excerpt.length;
  }
  return {passage:text,quotes:rows.map(r=>r.excerpt)};
}
export function screen(){
  const results=cases.map(({id,question,content,required,forbidden})=>{
    const {passage,quotes}=readPair(question,content);
    const spans=required.map(s=>quotes.some(r=>r.includes(s)));
    const intrusions=forbidden.filter(s=>quotes.some(r=>r.includes(s))).length;
    return {id,passageComplete:required.every(s=>passage.includes(s)),spans,intrusions,pass:spans.every(Boolean)&&!intrusions};
  });
  return {casesSHA256:sha256(JSON.stringify(cases)),passed:results.filter(x=>x.pass).length,
    total:results.length,results};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const {repositorySourceSHA256}=await sourceIdentity(fileURLToPath(new URL('../',import.meta.url)));
  console.log(JSON.stringify({repositorySourceSHA256,...screen()}));
}

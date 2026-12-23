// Synthetic development controls, never the independent evaluation set.
import {writeFile,readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {observeSource,sourceIndependence,reviewSourceLineage,sourceNotice} from '../src/director/provenance.mjs';
import {sha256,sourceIdentity} from '../evaluation/identity.mjs';

const paragraph='During the second calibration the optical bench was kept at exactly 284.3 K. The monitor recorded −12.7 mV at the left port with a sampling interval of 4 ms. The shutter was closed for the first 30 minutes. The laboratory excluded frames acquired during alignment. The final estimate applies to the remaining dry chamber readings.';
const doi='10.7345/FLOW.7';
const original='https://archive.example.org/log?id=72';
const text=(a,b)=>[a+'\nLeft port.',b+'\nRight port.'];
const pairs=[
  ['exact-copy','DEPENDENT',[paragraph,paragraph]],
  ['different-hosts','UNKNOWN',['Left report','Right report']],
  ['different-units','UNKNOWN',[paragraph,paragraph.replace('mV','MV')]],
  ['opposite-sign','UNKNOWN',[paragraph,paragraph.replace('−12.7','+12.7')]],
  ['reflowed-measurements','DEPENDENT',[paragraph,paragraph.replaceAll(' ','  \n ')]],
  ['reprinted-body','DEPENDENT',['# News\n\n'+paragraph+'\n\nFirst edition.','# Abstract\n\n'+paragraph+'\n\nLocal edition.']],
  ['common-disclaimer','UNKNOWN',text('This report is preliminary.','This report is preliminary.')],
  ['doi-alias','DEPENDENT',text('Study DOI: '+doi,'Study DOI: https://doi.org/10.7345/flow.7')],
  ['doi-prefix','DEPENDENT',text('Dataset DOI: doi:'+doi,'Dataset ID: https://dx.doi.org/'+doi)],
  ['multi-language','DEPENDENT',text('شناسه مجموعه داده: record-J8','Dataset ID: record-J8')],
  ['persian-study','DEPENDENT',text('شناسهٔ مطالعه: Case-8','Study ID: Case-8')],
  ['different-kind','UNKNOWN',text('Study ID: AX9','Dataset ID: AX9')],
  ['sensitive-accession','UNKNOWN',text('Dataset ID: Ax9','Dataset ID: AX9')],
  ['shared-method-reference','UNKNOWN',text('References\nStudy DOI: '+doi,'References\nStudy DOI: '+doi)],
  ['example-in-code','UNKNOWN',text('~~~\nStudy ID: X8\n~~~','~~~\nStudy ID: X8\n~~~')],
  ['labeled-source-link','DEPENDENT',['Original gauge entry.','Derived from: '+original+'&utm_campaign=copy\nFurther account.']],
  ['unlabeled-source-link','UNKNOWN',['Original gauge entry.','Discussion of '+original+' in a different study.']],
  ['similar-address','UNKNOWN',['Original gauge entry.','Derived from: '+original+'0\nAnother entry.']],
  ['different-sets','REVIEWED_INDEPENDENT',text('Dataset ID: D30','Dataset ID: D31'),'independent'],
  ['positive-versus-doi','NEEDS_REVIEW',text('Study DOI: '+doi,'Study DOI: https://doi.org/'+doi),'independent'],
  ['positive-versus-copy','NEEDS_REVIEW',[paragraph,paragraph.replaceAll(' ','  ')],'independent'],
  ['unselected-link','DEPENDENT',['First record.','Second report.','Original source: '+original+'\nDerived from: https://site1.example.org/report'],'bridge'],
  ['reviewed-join','DEPENDENT',['A record.','B record.','C record.','D record.'],'same-review-id'],
  ['reviewed-join-conflict','NEEDS_REVIEW',['A record.','B record.','C record.','D record.'],'same-review-id-conflict'],
  ['reviewed-separate','UNKNOWN',['A record.','B record.','C record.','D record.'],'separate-review-id'],
  ['withdrawn-bridge','DEPENDENT',['A record.','B record.','C record.'],'withdrawn'],
  ['nontransitive','UNKNOWN',['A record.','B record.','C record.'],'two-pairs']
];
export function assessOrigins(){
  return pairs.map(([id,expected,contents,action])=>{
    const company={};
    const snapshots=contents.map((content,i)=>({id:'s'+i,content,publishDate:'2026-03-01',sha256:sha256(content),
      url:i===0?original:'https://site'+i+'.example.org/report'}));
    const refs=snapshots.map((s,i)=>observeSource(company,s,{},100+i));
    const actor='synthetic reviewer',reason='Compared acquisition records';
    const review=(i,j,originId)=>reviewSourceLineage(company,{sourceIds:[refs[i].sourceId,refs[j].sourceId],
      expectedVersions:refs,relation:originId?'SHARED_ORIGIN':'INDEPENDENT',originId,actor,reason},200);
    if(action==='independent')review(0,1);
    if(action==='two-pairs'){review(0,2);review(1,2);}
    if(action==='withdrawn'){
      review(0,2,'raw');review(2,1,'raw');
      sourceNotice(company,{...refs[2],actor,reason,kind:'RETRACTION'},300);
    }
    if(action?.includes('review-id')){
      review(0,2,'raw-a');review(1,3,action==='separate-review-id'?'raw-b':'raw-a');
      if(action.endsWith('conflict'))review(0,1);
    }
    const citations=snapshots.slice(0,2).map((s,i)=>({url:s.url,sha256:s.sha256,sourceRef:refs[i]}));
    const actual=sourceIndependence(JSON.parse(JSON.stringify(company)),citations);
    const reviewed=action==='same-review-id';
    const pass=actual.status===expected&&actual.sufficientIndependentEvidence===(expected==='REVIEWED_INDEPENDENT')&&
      actual.reviewedSharedOrigin===reviewed;
    return {id,expected,status:actual.status,independent:actual.sufficientIndependentEvidence,reviewedSharedOrigin:actual.reviewedSharedOrigin,pass};
  });
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const rows=assessOrigins(),failed=rows.filter(r=>!r.pass).map(r=>r.id);
  const result={scope:'Synthetic lineage development cases. A dependency warning is not a reviewed attribution.',
    sourceSHA256:(await sourceIdentity(fileURLToPath(new URL('../',import.meta.url)))).repositorySourceSHA256,
    scriptSHA256:sha256(await readFile(fileURLToPath(import.meta.url))),passed:rows.length-failed.length,total:rows.length,failed,rows};
  await writeFile(process.argv[2],JSON.stringify(result,null,2)+'\n',{flag:'wx'});
  console.log(result.passed,result.total,failed);
  if(failed.length)process.exitCode=1;
}

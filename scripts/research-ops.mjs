// Read-only local operations. Never print queries, source text or credentials.
import {isDeepStrictEqual} from 'node:util';
import {resolve,join} from 'node:path';
import {readFileSync,existsSync} from 'node:fs';
import {sha256,sourceIdentity} from '../evaluation/identity.mjs';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {readSnapshot} from '../src/director/sqlite.mjs';
import {validateState} from '../src/director/model.mjs';
import {campaign} from '../src/director/campaign.mjs';
import {preflight} from './round6-preflight.mjs';

function meter(name,used,cap,alerts){
  if(!Number.isSafeInteger(used)||used<0||!Number.isSafeInteger(cap)||cap<=0){
    alerts.push({severity:'HOLD',name,reason:'INVALID_ACCOUNTING'});
    return {name,available:null};
  }
  if(used>=cap)alerts.push({severity:'HOLD',name,reason:used===cap?'EXHAUSTED':'OVER_LIMIT'});
  else if(used>=.8*cap)alerts.push({severity:'WARNING',name,reason:'AT_LEAST_80_PERCENT'});
  return {name,used,cap,available:cap-used};
}
function report(meters,alerts,extra){
  const signal=alerts.some(a=>a.severity==='HOLD')?'HOLD':alerts.length?'WARNING':'OK';
  return {...extra,signal,alerts,meters,releaseAuthorized:false};
}
export function monitorDirector(state,now=Date.now()){
  validateState(state);
  if(state.domain!=='GENERAL'||state.campaign)throw Error('Expected a general research snapshot');
  const day=new Date(now).toISOString().slice(0,10),usage=state.usage[day]??{},alerts=[];
  const read=k=>Object.hasOwn(usage,k)?usage[k]:0;
  const meters=[meter('logicalCalls',read('calls'),state.policy.dailyCalls,alerts),
    meter('units',read('units'),state.limits?.dailyUnits,alerts),
    meter('tokens',read('tokens'),state.limits?.dailyTokens,alerts)];
  if(state.prices)meters.push(meter('estimatedMicros',read('micros'),state.prices.dailyMicros,alerts));
  if(state.webModelBudget)meters.push(meter('modelMicros',read('webMicros'),state.webModelBudget.daily,alerts));
  const hold=reason=>alerts.push({severity:'HOLD',name:'director',reason});
  if(state.mode==='LIVE'&&!state.prices)hold('MISSING_PROVIDER_COST_LIMITS');
  if(state.paused)hold('PAUSED');
  if(state.scienceLab?.pending)hold('BACKUP_NOT_CONFIRMED');
  const pending=state.runs.filter(r=>r.status==='RUNNING').length;
  const failed=state.runs.filter(r=>['INTERRUPTED','FAILED'].includes(r.status)).length;
  const unknown=state.runs.reduce((n,r)=>n+(r.meter??[]).filter(m=>m.actual==null).length,0);
  if(unknown)hold('UNRECONCILED_RESERVATIONS');
  if(failed)alerts.push({severity:'WARNING',name:'runs',reason:'REVIEW_FAILURES'});
  return report(meters,alerts,{day,mode:state.mode,runs:state.runs.length,pending,failed,unknown,
    scope:'UTC day, logical usage and configured estimates. Infrastructure and external invoices excluded.'});
}
export function monitorCampaign(s){
  const alerts=[];
  const m=meter('measurements',s.spent+s.reserved,s.maximumCost,alerts);
  if(s.modelCalls!==0||s.remaining!==s.maximumCost-s.spent||s.reserved<0||s.spent<0||
     !Number.isSafeInteger(s.reserved)||!Number.isSafeInteger(s.spent))
    alerts.push({severity:'HOLD',name:'campaign',reason:'UNEXPECTED_USAGE'});
  if(['PAUSED','REVIEW_REQUIRED','BUDGET_HELD'].includes(s.phase))
    alerts.push({severity:'HOLD',name:'campaign',reason:s.phase});
  // No additional admission is possible at capacity. Already reserved
  // work can continue. An ordinary exact finish is not an incident.
  if(m.available===0&&(s.phase==='COMPLETE'||s.reserved>0))
    alerts.splice(0,1);
  return report([m],alerts,{phase:s.phase,revision:s.revision,completed:s.completed,
    total:s.goals.length,spent:s.spent,reserved:s.reserved,modelCalls:s.modelCalls});
}
// A successful local audit only requests review. Credentials and production
// permissions are outside this tool. Never substitute last round's results.
const gateNames=JSON.parse(readFileSync(new URL('../evaluation/scientific-results/round5/decision-summary.json',import.meta.url))).gates.map(g=>g.name).sort();
export function scientificHolds(p,evidence){
  const blockers=[];
  if(!p.committedAuthor)blockers.push('INDEPENDENT_AUTHOR_MISSING');
  if(!p.frozen)blockers.push('DATA_FREEZE_MISSING');
  if(!p.attempted||!evidence)return [...blockers,'BLIND_RESULT_MISSING'];
  const {freeze,decision,numeric,audit}=evidence;
  if(freeze?.round!==(p.round??6)||freeze.candidateSourceSHA256!==p.sourceSHA256||
     freeze.candidateCommit!==p.candidate||!isDeepStrictEqual(decision?.identities?.freeze,freeze)||
     numeric?.evaluationInputSHA256!==freeze.responseDatasetSHA256)blockers.push('MISMATCHED_EVIDENCE');
  if(!Array.isArray(decision?.gates)||gateNames.length!==77||
     !isDeepStrictEqual(decision.gates.map(g=>g?.name).sort(),gateNames)||
     decision.gates.some(g=>g?.passed!==true)||decision.passed!==true||audit?.decisionPassed!==true)
    blockers.push('INDEPENDENT_GATES_NOT_MET');
  const total=numeric?.totals,outside=numeric?.byTarget?.['3.25'];
  if(total?.targets!==144||outside?.targets!==48||![total?.allAgree,total?.linear,outside?.allAgree].every(Number.isSafeInteger)||
     total.allAgree>144||outside.allAgree>48||total.linear<0||total.allAgree<130||outside.allAgree<44||
     total.allAgree<total.linear||numeric.passed!==true||audit?.numericPassed!==true)blockers.push('PREDICTION_GATES_NOT_MET');
  return blockers;
}
function resultFiles(dir,round=6){
  const read=file=>readFileSync(join(dir,file));
  const status=JSON.parse(read('status.json'));
  const raw=read('decision.json'),values=read('response-results.json');
  if(status.decisionSHA256!==sha256(raw)||status.responseResultsSHA256!==sha256(values))
    throw Error('Score receipt mismatch');
  const registered=name=>readFileSync(new URL('../evaluation/scientific-results/round'+round+'/'+name,import.meta.url));
  const frozen=registered('freeze.json'),freeze=JSON.parse(frozen);
  if(JSON.parse(registered('attempt.json')).freezeSHA256!==sha256(frozen)||
     freeze.protocolSHA256!==sha256(registered('round'+round+'-pre-registration.json'))||
     freeze.functionalReceiptSHA256!==sha256(registered('functional.json'))||
     freeze.authorCommitmentSHA256!==sha256(registered('commitment.json')))
    throw Error('Unbound evaluation record');
  const evidence={freeze,decision:JSON.parse(raw),numeric:JSON.parse(values),audit:JSON.parse(read('audit.json'))};
  if(round===7){
    // The material supplied by a caller must be the exact result retained
    // on the evaluation branch. An old pass or an invented summary cannot count.
    const same=(name,bytes)=>sha256(registered(name))===sha256(bytes);
    if(!same('status.json',read('status.json'))||!same('audit.json',read('audit.json'))||
       status.passed!==evidence.decision.passed||status.numericPassed!==evidence.numeric.passed||
       evidence.numeric.frozenPredictionsSHA256!==sha256(read('forecasts.json'))||
       evidence.numeric.fittingInputSHA256!==sha256(read('fit.json'))||
       !isDeepStrictEqual(freeze.additionalScriptHashes,JSON.parse(registered('round7-pre-registration.json')).additionalScriptHashes))
      throw Error('Unbound candidate results');
  }
  return evidence;
}
export async function readiness(dir){
  const root=fileURLToPath(new URL('../',import.meta.url));
  const ledger=join(root,'evaluation/scientific-results/round6');
  const plan=JSON.parse(readFileSync(join(ledger,'round6-pre-registration.json')));
  const current=(await sourceIdentity(root)).repositorySourceSHA256;
  const changed=current!==plan.candidateSourceSHA256;
  // A closed study cannot be used to certify subsequent source changes.
  // Keep the registered preflight strict and report drift as a hard hold.
  const p=changed?{
    registered:false,candidate:null,sourceSHA256:current,
    previousCandidate:plan.candidateCommit,scientificStatus:'UNVERIFIED',
    committedAuthor:existsSync(join(ledger,'commitment.json')),
    frozen:existsSync(join(ledger,'freeze.json')),attempted:existsSync(join(ledger,'attempt.json'))
  }:await preflight();
  const historical=changed?{...p,candidate:plan.candidateCommit,sourceSHA256:plan.candidateSourceSHA256}:p;
  const blockers=scientificHolds(historical,p.attempted&&dir?resultFiles(dir):null);
  if(changed)blockers.unshift('SOURCE_CHANGED_SINCE_ROUND_6');
  blockers.push('LIVE_INTEGRATION_UNVERIFIED','OPERATOR_RELEASE_REQUIRED');
  return {...p,blockers,status:'HOLD',releaseAuthorized:false,
    scope:'Read-only development preflight. No merge, paid inference, production change or retrieval of credentials.'};
}
// Keep the original round-six audit available independently of the next pilot.
export async function candidateReadiness(dir){
  const {preflight:inspect}=await import('./round7-preflight.mjs');
  const root=fileURLToPath(new URL('../',import.meta.url));
  const ledger=join(root,'evaluation/scientific-results/round7');
  const sourceSHA256=(await sourceIdentity(root)).repositorySourceSHA256;
  let report={round:7,registered:false,sourceSHA256,candidate:null,scientificStatus:'UNVERIFIED'};
  const blockers=[];
  if(!existsSync(join(ledger,'round7-pre-registration.json')))blockers.push('REGISTRATION_MISSING');
  else{
    try{report=await inspect();}
    catch{blockers.push('REGISTRATION_OR_CANDIDATE_MISMATCH');}
    if(report.registered){
      let evidence=null;
      if(report.attempted&&dir){
        try{evidence=resultFiles(dir,7);}
        catch{blockers.push('UNBOUND_CANDIDATE_RESULTS');}
      }
      blockers.push(...scientificHolds(report,evidence));
    }
  }
  const scientificReviewReady=blockers.length===0;
  blockers.push('LIVE_INTEGRATION_UNVERIFIED','OPERATOR_RELEASE_REQUIRED');
  return {...report,scientificReviewReady,blockers,status:'HOLD',releaseAuthorized:false,
    scope:'Review only. No credentials, cloud state change, paid work or release authority.'};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const [op,file]=process.argv.slice(2);
  let result;
  if(op==='candidate')result=await candidateReadiness(file);
  else if(op==='readiness')result=await readiness(file);
  else{
    if(!file?.endsWith('.sqlite')||file.startsWith('firestore:'))throw Error('Use local SQLite only');
    // Read-only check before allowing the store helper to open any writer.
    const state=readSnapshot(resolve(file),'/v1/runs');
    if(op==='campaign'&&state.campaign)result=monitorCampaign(await campaign(file,'status'));
    else if(op==='director')result=monitorDirector(state);
    else throw Error('Expected campaign or director');
  }
  console.log(JSON.stringify(result,null,2));
  if(result.status==='HOLD'||result.signal==='HOLD')process.exitCode=2;
}

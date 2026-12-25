// Consume the repository's offline decision. No caller-supplied report,
// dispatch input, environment override or operator terminal receipt.
import {appendFileSync} from 'node:fs';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {sourceIdentity} from '../evaluation/identity.mjs';
import {candidateReadiness} from './research-ops.mjs';

export function permitsRelease(report,source){
  return report?.status==='READY' && report.releaseAuthorized===true &&
    report.registered===true && report.committedAuthor===true &&
    report.frozen===true && report.attempted===true &&
    report.scientificReviewReady===true && Array.isArray(report.blockers) &&
    report.blockers.length===0 && /^[0-9a-f]{64}$/.test(source) &&
    report.sourceSHA256===source;
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const args=process.argv.slice(2);
  const output=args.length===1&&args[0]==='--github-output';
  if(args.length&&!output)throw Error('Unexpected release arguments');
  const report=await candidateReadiness();
  const root=fileURLToPath(new URL('../',import.meta.url));
  const source=(await sourceIdentity(root)).repositorySourceSHA256;
  const authorized=permitsRelease(report,source);
  const status=authorized?'READY':'HOLD';
  console.log(JSON.stringify({status,authorized,sourceSHA256:source,blockers:report.blockers}));
  if(output){
    // A known hold skips the entire privileged job. Execution errors still
    // fail the workflow, and a missing output grants nothing.
    appendFileSync(process.env.GITHUB_OUTPUT,`authorized=${authorized}\n`);
    if(!authorized)console.log('::notice::Release held. See candidate blockers above.');
  }else if(!authorized)process.exitCode=2;
}

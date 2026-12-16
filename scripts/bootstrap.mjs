import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, copyFileSync, rmSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
// Pinned to the inspected upstream main commit; never alters the upstream repository.
const commit='666cbd93f7db15882ce88379fff67375df2d47aa';
const remote='https://github.com/amin076/tital.git';
const root=resolve(import.meta.dirname,'..');
const tmp=mkdtempSync(join(tmpdir(),'tital-research-'));
const files=[
 'src/config/models.ts','src/agents/parallelSourceAgent.ts','src/agents/claimGenerationAgent.ts','src/integrations/parallel/parallelMcp.ts',
 'src/services/discoverSourcesWithParallelMcp.ts','src/services/generateClaims.ts','src/services/resolveRuntimeAuditMetadata.ts',
 'src/utils/adkModelResponse.ts','src/utils/modelJson.ts','src/domain/runtimeAuditMetadata.ts','src/domain/performanceTrace.ts',
 'src/domain/claimProposal.ts','src/domain/claimRecord.ts','src/domain/evidenceProposal.ts','src/domain/evidenceRecord.ts',
 'src/domain/researchQuestion.ts','src/domain/sourceRecord.ts','src/domain/parallelSourceDiscovery.ts','LICENSE'];
try {
 const repo=join(tmp,'upstream');
 execFileSync('git',['init',repo],{stdio:'inherit'});
 const from=process.argv[2]?resolve(process.argv[2]):remote;
 execFileSync('git',['-C',repo,'fetch','--depth=1',from,commit],{stdio:'inherit'});
 execFileSync('git',['-C',repo,'checkout','--detach','FETCH_HEAD'],{stdio:'inherit'});
 if(execFileSync('git',['-C',repo,'rev-parse','HEAD'],{encoding:'utf8'}).trim()!==commit)throw new Error('Upstream commit mismatch');
 for(const f of files){const dest=join(root,'vendor/tital',f);mkdirSync(dirname(dest),{recursive:true});copyFileSync(join(repo,f),dest);}
 if(existsSync(join(repo,'NOTICE')))copyFileSync(join(repo,'NOTICE'),join(root,'vendor/tital/NOTICE'));
 writeFileSync(join(root,'vendor/tital/UPSTREAM.json'),JSON.stringify({remote,commit,files},null,2));
 console.log(`Imported ${files.length} upstream files at ${commit}`);
}finally{rmSync(tmp,{recursive:true,force:true});}

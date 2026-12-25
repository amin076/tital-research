import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,symlink,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';

test('allowlisted runtime staging imports retrieval and scientific control dependencies in isolation', async t => {
  const target = await mkdtemp(join(tmpdir(),'tital-stage-import-'));
  t.after(() => rm(target,{recursive:true,force:true}));
  const script = await readFile('scripts/release.sh','utf8');
  const definitions = script.split('\ncase "${1:-}" in')[0].replace('cd "$(dirname "$0")/.."','');
  assert.ok(definitions.includes('stage(){'));
  const staged = spawnSync('bash',['-c',definitions+'\nstage "$1"\n','tital-stage',target],{encoding:'utf8'});
  assert.equal(staged.status,0,staged.stderr);
  assert.ok((await readFile(join(target,'src/director/retrieval.mjs'),'utf8')).includes('selectPassages'));
  const ignored = await readFile('.dockerignore','utf8');
  assert.match(ignored,/^!src\/director\/retrieval\.mjs$/mu);
  const dependencies = dirname(dirname(fileURLToPath(import.meta.resolve('zod/package.json'))));
  await symlink(dependencies,join(target,'node_modules'),'dir');
  const imported = spawnSync(process.execPath,['--input-type=module','-e',
    "await import('./src/director/firestore.mjs'); await import('./src/director/modes.mjs'); await import('./src/director/web-api.mjs'); await import('./src/director/research-controls.mjs');"],
    {cwd:target,encoding:'utf8',timeout:15000,env:{PATH:process.env.PATH}});
  assert.equal(imported.status,0,imported.stderr);
});

test('scientific runtime imports are included in both image manifests',async()=>{
  const allow=(await readFile('.dockerignore','utf8')).split(/\r?\n/u);
  const recipe=(await readFile('deploy/v2/Dockerfile','utf8')).split(/\r?\n/u)
    .filter(line=>line.startsWith('COPY ')).flatMap(line=>line.split(/\s+/u).slice(1,-1));
  const runtime=recipe.filter(path=>path.startsWith('src/director/')&&path.endsWith('.mjs'));
  assert.ok(runtime.includes('src/director/protocol.mjs'));
  for(const file of runtime){
    assert.ok(allow.includes('!'+file),file+' must be in the build context');
    const source=await readFile(file,'utf8');
    for(const [,name] of source.matchAll(/\b(?:from\s*|import\s*\(?\s*)['"]\.\/([\w.-]+\.mjs)['"]/gu))
      assert.ok(runtime.includes('src/director/'+name),file+' imports '+name+' outside the runtime image');
  }
});

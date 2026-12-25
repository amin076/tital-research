import {createRequire} from 'node:module';
import {dirname,resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {buildUI} from './ui.mjs';
import {candidate,sha} from './inspect.mjs';

const here=dirname(fileURLToPath(import.meta.url));
const work=resolve(process.argv[2]);
const out=resolve(process.argv[3]);
const require=createRequire(join(work,'package.json'));
const esbuild=require('esbuild');
const git=(...args)=>execFileSync('git',args,{cwd:work,encoding:'utf8'}).trim();
assert.equal(git('rev-parse','HEAD'),candidate);
assert.equal(git('status','--porcelain','--untracked-files=no'),'');
await mkdir(out,{recursive:true});
const shims=join(here,'shims.mjs');
const bundle=await esbuild.build({
  absWorkingDir:work,entryPoints:[join(here,'runtime.mjs')],outfile:join(out,'runtime.js'),
  platform:'browser',target:'es2022',format:'iife',bundle:true,minify:true,legalComments:'inline',
  define:{'process.env':'{}','import.meta.url':JSON.stringify('about:blank')},
  nodePaths:[join(work,'node_modules')],inject:[shims],metafile:true,
  plugins:[{name:'preview-isolation',setup(api){
    api.onResolve({filter:/^node:(crypto|fs\/promises|child_process|net|path|url|util)$/},()=>({path:shims}));
    api.onResolve({filter:/\/(agents|parallel-mcp)\.mjs$/},()=>({path:shims}));
    api.onResolve({filter:/\/store\.mjs$/},()=>({path:join(here,'runtime-store.mjs')}));
    api.onResolve({filter:/^\.\/src\//},args=>({path:resolve(work,args.path)}));
  }}]
});
const modules=Object.keys(bundle.metafile.inputs);
for(const name of ['session','memory','engine','research-controls','retrieval','provenance','supervisor','protocol','document']){
  assert(modules.includes('src/director/'+name+'.mjs'),'Missing engine module '+name);
}
assert(!modules.some(s=>/\/(web-api|research-store|store|agents|parallel-mcp|firestore|sqlite)\.mjs$/.test(s)));
let html=buildUI(await readFile(join(work,'web/index.html'),'utf8'),candidate).replaceAll('\r\n','\n');
const inline=[...html.matchAll(/<script>([\s\S]+?)<\/script>/g)];
assert.equal(inline.length,1);
const script=inline[0][1];
html=html.replace(inline[0][0],'<script src="./preview.js"></script>');
assert(html.includes('data-revision="'+candidate+'"'));
assert(html.includes('src="./runtime.js"'));
const runtime=await readFile(join(out,'runtime.js'),'utf8');
for(const source of [html,runtime,script]) {
  if(/tital-api-|tital-research-234612f6c9|firebaseapp\.com|AIza[\w-]{26,}|identitytoolkit\.googleapis\.com/.test(source))throw Error('Production dependency in staging bundle');
}
const csp="default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; connect-src 'none'; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'";
html=html.replace('<meta charset="utf-8">','<meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="'+csp+'"><meta name="robots" content="noindex,nofollow,noarchive">');
assert(html.includes('Content-Security-Policy'));
await writeFile(join(out,'preview.js'),script);
await writeFile(join(out,'index.html'),html);
console.log('STAGING_BUILD',candidate,modules.filter(s=>s.startsWith('src/')).length,'engine modules',sha(html),sha(runtime));

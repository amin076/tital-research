import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';
import {mkdtemp,rm} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import assert from 'node:assert/strict';
const tmp=await mkdtemp(join(tmpdir(),'tital-stdio-'));
const db=join(tmp,'test.sqlite');
const client=new Client({name:'tital-ci',version:'1.0.0'});
try{
  execFileSync(process.execPath,['src/director/cli.mjs','init',db,'FIXTURE']);
  await client.connect(new StdioClientTransport({command:process.execPath,args:['src/director/mcp.mjs',db]}));
  const list=await client.listTools();
  assert.deepEqual(list.tools.map(t=>t.name).sort(),['research_agenda','research_memory','research_next_observation','research_questions','research_recall','research_run','research_status']);
  const result=await client.callTool({name:'research_status',arguments:{}});
  assert.equal(JSON.parse(result.content[0].text).domain,'GENERAL');
  console.log('General director stdio MCP verified');
}finally{
  await client.close();
  await rm(tmp,{recursive:true,force:true});
}

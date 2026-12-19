import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {InMemoryTransport} from '@modelcontextprotocol/sdk/inMemory.js';
import {McpServer} from '@modelcontextprotocol/sdk/server/mcp.js';
import {z} from 'zod';
import {directorServer} from '../src/director/mcp.mjs';
import {parallelTool} from '../src/director/parallel-mcp.mjs';
import {withStore} from '../src/director/store.mjs';
import {limits} from '../src/director/general.mjs';
import {createDirector} from '../src/director/model.mjs';
import {bootstrapWorkspace} from '../src/director/probe.mjs';
test('stdio tool policy and round trip via real MCP peers',async t=>{
 const d=await mkdtemp(join(tmpdir(),'tital-')),db=join(d,'state.sqlite');
 t.after(()=>rm(d,{recursive:true,force:true}));
 await withStore(db,(_,save)=>save({...createDirector(),domain:'GENERAL',limits:limits()}));
 for(const edit of [false,true]){
   const server=directorServer(db,{edit,execute:edit});
   const client=new Client({name:'test',version:'1'});
   const [a,b]=InMemoryTransport.createLinkedPair();await server.connect(b);await client.connect(a);
   try{
    const tools=(await client.listTools()).tools;
    assert.equal(tools.length,edit?7:4);
    const call=async(name,args={})=>{
      const r=await client.callTool({name,arguments:args});
      assert.ok(!r.isError);return JSON.parse(r.content[0].text);
    };
    assert.equal((await call('research_status')).domain,'GENERAL');
    if(!edit)continue;
    const c=await call('research_topic',{name:'Physics',conditions:'Fixed voltage',question:'How does current change?'});
    await call('research_hypothesis',{topicId:c.id,statement:'Current halves',prediction:'2 A',falsifier:'4 A',question:'Test double resistance'});
    assert.equal((await call('research_questions',{topicId:c.id})).length,2);
    const r=await call('research_tick');
    assert.ok((await call('research_run',{runId:r.runs[0]})).findings.length);
   }finally{await client.close();await server.close();}
 }
});
test('MCP exact URL check never substitutes another document',async()=>{
 const server=new McpServer({name:'provider',version:'1'});
 server.registerTool('web_fetch',{inputSchema:{urls:z.array(z.string()),full_content:z.boolean()}},async()=>({content:[{type:'text',text:JSON.stringify({results:[{url:'https://example.org/b',full_content:'Wrong page'}]})}]}));
 const [a,b]=InMemoryTransport.createLinkedPair();await server.connect(b);
 await assert.rejects(parallelTool('fetch',{url:'https://example.org/a'},undefined,a),/exact/);
 await server.close();
});
test('cloud bootstrap creates a paused workspace only once',{skip:process.env.GOOGLE_CLOUD_PROJECT!=='demo-tital'||process.env.FIRESTORE_EMULATOR_HOST!=='127.0.0.1:8791'},async()=>{
 process.env.TITAL_WORKSPACE='bootstrap-test';
 const expected={ready:true,paused:true};
 assert.deepEqual(await bootstrapWorkspace(),expected);
 assert.deepEqual(await bootstrapWorkspace(),expected);
});

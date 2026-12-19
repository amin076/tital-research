import {McpServer} from '@modelcontextprotocol/sdk/server/mcp.js';
import {StdioServerTransport} from '@modelcontextprotocol/sdk/server/stdio.js';
import {pathToFileURL} from 'node:url';
import {z} from 'zod';
import {withStore} from './store.mjs';
import {status,tick} from './engine.mjs';
import {addTopic,propose,topic,recall} from './topics.mjs';
import {generalAdapter} from './general.mjs';
import {scienceFixture} from './science-fixture.mjs';

export function directorServer(path,{edit=false,execute=false}={}){
  if(!path)throw Error('A single configured research database is required');
  const server=new McpServer({name:'tital-research',version:'1.0.0'});
  const text=z.string().min(1).max(500),topicId=z.string().regex(/^CO-[a-f0-9-]+$/);
  function tool(name,description,inputSchema,fn,readOnlyHint=true){
    server.registerTool(name,{description,inputSchema,annotations:{readOnlyHint}},async input=>{
      try{
        const value=await withStore(path,async(s,save)=>{
          if(s?.domain!=='GENERAL')throw Error('Wrong store');
          const result=await fn(s,input,save);
          if(!readOnlyHint&&name!=='research_tick')await save(s);
          return result;
        },input.runId);
        return {content:[{type:'text',text:JSON.stringify(value)}]};
      }catch{return {isError:true,content:[{type:'text',text:'Request failed. Check store, permissions, input and task state.'}]};}
    });
  }
  tool('research_status','List topics, counters and pending review counts',{},s=>status(s));
  tool('research_questions','List scheduled questions and run IDs',{topicId},(s,i)=>topic(s,i.topicId).gaps);
  tool('research_recall','Retrieve reviewed context, never new evidence',{topicId,question:text},(s,i)=>recall(topic(s,i.topicId),i.question));
  tool('research_run','Read one run and citations without raw snapshots',{runId:z.string().regex(/^RUN-[a-f0-9-]+$/)},(s,i)=>{
    const r=s.runs.find(x=>x.id===i.runId);
    if(!r)throw Error('Unknown run');
    const {id,status,comparison,findings,pattern,tokens,calls}=r;
    return {id,status,comparison,findings,pattern,tokens,calls};
  });
  if(edit){
    tool('research_topic','Add a topic to the scheduler',{name:text.max(160),question:text,conditions:text},(s,i)=>addTopic(s,i),false);
    tool('research_hypothesis','Queue a test of an externally proposed hypothesis',{topicId,statement:text,prediction:text,falsifier:text,question:text},(s,i)=>propose(s,i.topicId,{...i,author:'MCP client'}),false);
  }
  if(execute)tool('research_tick','Execute one bounded scheduler tick. Live work can incur costs.',{},async(s,i,save)=>{
    if(s.paused)return {reason:'PAUSED',runs:[]};
    return tick(s,s.mode==='FIXTURE'?scienceFixture:generalAdapter(),save);
  },false);
  return server;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const server=directorServer(process.argv[2],{edit:process.env.TITAL_MCP_EDIT==='1',execute:process.env.TITAL_MCP_EXECUTE==='1'});
 await server.connect(new StdioServerTransport());
}

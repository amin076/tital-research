import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StreamableHTTPClientTransport} from '@modelcontextprotocol/sdk/client/streamableHttp.js';
export async function connect(url,headers={}){
 const endpoint=new URL(url);
 if(endpoint.protocol!=='https:')throw Error('HTTPS required');
 const client=new Client({name:'titan-engine',version:'0.1.0'});
 await client.connect(new StreamableHTTPClientTransport(endpoint,{requestInit:{headers,redirect:'error'}}));
 return client;
}
// The host supplies a trusted mapping for source lineage. Model text cannot set origin.
export function parallel(client,originFor=()=>undefined){
 return {async search({objective,queries,signal}){
  const r=await client.callTool({name:'web_search',arguments:{objective,search_queries:queries}},undefined,{signal,timeout:30000});
  if(r.isError)throw Error('MCP search failed');
  const parts=r.structuredContent?[r.structuredContent]:r.content.filter(x=>x.type==='text').map(x=>JSON.parse(x.text));
  const rows=parts.flatMap(p=>Array.isArray(p)?p:p.results??[p]);
  return rows.slice(0,8).map(x=>({url:x.url,origin:originFor(x.url),body:(x.excerpts??[x.content??x.excerpt??'']).join('\n').slice(0,12000)}));
 }};
}

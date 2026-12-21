import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StreamableHTTPClientTransport} from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import {validated} from './contracts.mjs';

export async function parallelTool(role,input,key,transport){
  if(!['search','fetch'].includes(role))throw Error('Unsupported Parallel tool');
  const search=role==='search';
  const name=search?'web_search':'web_fetch';
  const args=search?{objective:input.question,search_queries:[input.keywords]}:{urls:[input.url],full_content:true};
  const client=new Client({name:'tital-research',version:'1.0.0'});
  const options={timeout:55000};
  try{
    await client.connect(transport??new StreamableHTTPClientTransport(new URL('https://mcp.parallel.ai/mcp'),{
      requestInit:{redirect:'error',headers:key?{Authorization:'Bearer '+key}:{}}
    }),options);
    const tools=(await client.listTools({},options)).tools;
    if(!tools.some(t=>t.name===name))throw Error('Parallel tool unavailable');
    const reply=await client.callTool({name,arguments:args},undefined,options);
    if(reply.isError&&/429|quota|rate.limit|resource.exhausted/i.test(JSON.stringify(reply.content)))throw Error('Provider HTTP 429')
    if(reply.isError)throw Error('Parallel tool returned an error');
    const data=reply.structuredContent??JSON.parse(reply.content.find(c=>c.type==='text').text);
    if(!Array.isArray(data.results))throw Error('Missing Parallel results');
    if(search){
      const rows=data.results.filter(r=>r.url?.startsWith('https://')&&r.title)
        .sort((a,b)=>Number(!!b.publish_date)-Number(!!a.publish_date)).slice(0,4);
      return validated(role,rows.map(r=>({url:r.url,title:r.title,publishDate:r.publish_date??null,providerSearchId:data.search_id??null})));
    }
    const doc=data.results.find(r=>r.url===input.url);
    if(!doc?.full_content)throw Error('No full content for exact requested URL');
    return validated(role,{url:doc.url,publishDate:doc.publish_date??null,content:doc.full_content,providerRequestId:data.extract_id??null});
  }finally{await client.close();}
}

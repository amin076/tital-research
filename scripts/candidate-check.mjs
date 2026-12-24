// Inside the packaged image or locally, with the same route as the candidate worker.
// No network, provider, persistent user workspace or hidden benchmark questions.
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {cycle} from '../src/director/session.mjs';
import {webAdapter,withNano} from '../src/director/modes.mjs';
import {withStore} from '../src/director/store.mjs';
import {configureAutonomy,validateAutonomy} from '../src/director/supervisor.mjs';
import {recordMemory,applySourceNotice,memoryEligibility} from '../src/director/memory.mjs';
import {forecast} from './round7-forecast.mjs';

export async function check(backend='sqlite'){
  assert.ok(['json','sqlite'].includes(backend));
  const path=await mkdtemp(join(tmpdir(),'tital-candidate-'));
  try{
    const file=join(path,'cycle.'+backend);
    const env={TITAL_PILOT_PROFILE:'document-v2',TITAL_LOCAL_GENERATOR:'flan-t5-small',
      TITAL_FREE_GEMINI_KEY:'unused',TITAL_FREE_TIER_CONFIRMED:'yes'};
    for(const mode of ['economy','deep'])assert.throws(()=>webAdapter(mode,env),/Pilot requires/);
    const adapter=webAdapter('free',env);
    assert.ok(adapter.local&&!adapter.neural&&adapter.evidencePolicy==='document-v2');
    assert.throws(()=>withNano(adapter,()=>{}),/unavailable/);
    const question='What change in signal was measured for the Alden lens, and which condition limits that measurement?';
    const support='The Alden lens increased signal intensity by 14 percent in the bench trial.';
    const limit='However, the Alden lens result applied only to dry conditions and excluded high humidity.';
    const page={url:'https://example.org/alden-trial',publishDate:'2025-01-04',
      content:[support,'Background notes for unrelated maintenance. '.repeat(520),limit].join('\n\n')};
    const trace=[];
    adapter.invoke=async(role,args)=>{
      trace.push(role);
      if(role==='search')return {tokens:0,value:[{url:page.url,title:'Alden lens bench test',publishDate:page.publishDate}]};
      assert.equal(role,'fetch');
      assert.equal(args[0].url,page.url);
      return {tokens:0,value:page};
    };
    const session=await cycle(file,{profile:'free',cycles:1,question},adapter,()=>{});
    assert.deepEqual(trace,['search','search','fetch']);
    const costs=session.reports.at(-1).costs.cycle;
    assert.equal(costs.calls,0);
    assert.equal(costs.usd,0);
    const id=await withStore(file,async(state,save)=>{
      const run=state.runs.at(-1),c=state.companies[0];
      assert.equal(run.evidencePolicy,'document-v2');
      assert.equal(run.model,'local-extractive');
      assert.equal(run.status,'AWAITING_HUMAN_REVIEW');
      const quotes=run.findings.flatMap(f=>f.citations.map(x=>x.excerpt));
      assert.ok([support,limit].every(text=>quotes.some(q=>q.includes(text))),'Lost supporting evidence or qualification');
      assert.ok(run.findings.every(f=>f.verdict==='INSUFFICIENT'&&f.humanStatus==='PENDING'));
      const now=Date.now();
      configureAutonomy(state,c,{enabled:true,paused:true},'fixture',now);
      const source=c.provenance.sources.find(s=>s.url===page.url);
      const ref={sourceId:source.id,version:source.latestVersion};
      const claim=recordMemory(c,{key:'alden-note',kind:'claim',text:support,verdict:'INSUFFICIENT',sourceRefs:[ref]},now);
      applySourceNotice(c,{...ref,kind:'RETRACTION',actor:'fixture',reason:'Synthetic lens calibration withdrawn',eventId:'alden-recall'},now+1);
      await save(state);
      return claim.nodeId;
    });
    await withStore(file,async state=>{
      const c=state.companies[0];
      validateAutonomy(c);
      assert.equal(memoryEligibility(c,id).eligible,false);
      assert.equal(c.autonomy.paused,true);
      assert.equal(c.autonomy.queue.filter(q=>q.targetId===id&&q.reason==='source_notice').length,1);
    });
    const numeric=forecast([.9,1.1,1.3]);
    assert.equal(numeric.fitReceiptSHA256s.length,3);
    assert.ok(numeric.predictions.length>0);
    return {backend,policy:adapter.evidencePolicy,sourceCharacters:page.content.length,
      requiredCitations:2,correctionQueued:true,modelCalls:0,fitReceipts:3,
      retainedRivals:numeric.predictions.length,scientificStatus:'UNVERIFIED'};
  }finally{
    await rm(path,{recursive:true,force:true});
  }
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  for(const backend of ['json','sqlite'])console.log(JSON.stringify(await check(backend)));
  if(process.env.TITAL_PILOT_IMAGE_TEST==='yes'){
    assert.equal(process.env.TITAL_LOCAL_GENERATOR,'flan-t5-small');
    assert.equal(webAdapter('free').evidencePolicy,'document-v2');
    const {api}=await import('../src/director/web-api.mjs');
    const server=api({path:'/tmp/unused.sqlite',adapter:webAdapter});
    await new Promise((resolve,reject)=>server.on('error',reject).listen(0,'127.0.0.1',resolve));
    try{
      const url='http://127.0.0.1:'+server.address().port;
      const health=await (await fetch(url+'/health')).json();
      assert.equal(health.evidencePolicy,'document-v2');
      assert.equal(health.freeEngine,'local-extractive');
      assert.deepEqual(health.profiles,['free']);
      assert.equal(health.deviceEngine,null);
      assert.equal((await fetch(url+'/api/status',{method:'POST'})).status,401);
      console.log('Pilot image verified on loopback. External network disabled.');
    }finally{server.close();server.closeAllConnections();}
  }
}

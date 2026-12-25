import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';
import vm from 'node:vm';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StreamableHTTPClientTransport} from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import {api} from '../src/director/web-api.mjs';
import {createDirector} from '../src/director/model.mjs';
import {addTopic} from '../src/director/topics.mjs';
import {limits} from '../src/director/general.mjs';
import {withStore} from '../src/director/store.mjs';
import {observeRunSources,recordMemory,memoryEligibility,recallMemory} from '../src/director/memory.mjs';
import {scienceFixture} from '../src/director/science-fixture.mjs';
import {webAdapter} from '../src/director/modes.mjs';

const T=Date.parse('2026-12-01T00:00:00Z');
const blockedAdapter={mode:'FIXTURE',domain:'GENERAL',async invoke(){throw Error('Unexpected provider invocation');}};
function scientificState({strict=true}={}){
  const state={...createDirector({mode:'FIXTURE',now:T,limits:{tasksPerTick:1}}),domain:'GENERAL',limits:limits(),reviewTasks:false,webSession:true,
    scientificControls:{schemaVersion:1,requireReviewedLineage:strict}};
  const company=addTopic(state,{name:'Instrument evidence',question:'What was the measured instrument response?',conditions:'Fixed calibration and temperature'},T);
  company.active=false;
  const snapshots=[
    {id:'snapshot-a',url:'https://example.org/instrument-a',content:'Instrument A produced an offset of 0.2 units at fixed temperature.',publishDate:'2026-11-01'},
    {id:'snapshot-b',url:'https://example.com/instrument-b',content:'A separate bench reported a 0.2-unit offset under its fixed-temperature procedure.',publishDate:'2026-11-02'}
  ];
  const observed=observeRunSources(company,{id:'RUN-'+randomUUID(),research:{snapshots}},T);
  const sourceRefs=observed.sources.map(({sourceId,version})=>({sourceId,version}));
  const claim=recordMemory(company,{kind:'claim',key:'offset-observation',text:'Both supplied instrument records report an offset of 0.2 units.',verdict:'SUPPORTED',sourceRefs,eventId:'seed-claim'},T);
  const lesson=recordMemory(company,{kind:'lesson',key:'offset-lesson',text:'Keep the stated temperature with the offset observation.',dependsOn:[{nodeId:claim.nodeId,version:claim.version}],eventId:'seed-lesson'},T);
  return {state,company,sourceRefs,claim,lesson,snapshots};
}

async function harness(t,{seed=scientificState(),adapter=blockedAdapter,extension='json'}={}){
  const dir=await mkdtemp(join(tmpdir(),'tital-scientific-api-')),path=join(dir,'state.'+extension);
  if(seed)await withStore(path,async(_,save)=>save(seed.state));
  const shared=new Set(),clients=new Set();let app,url;
  const auth=async token=>token==='owner-token'?{uid:'operator-test',key:'owner-key',admin:true}:
    token==='guest-token'?{uid:'viewer-test',key:'guest-key',admin:false}:null;
  const start=async()=>{
    app=api({path,adapter,authenticate:auth,grants:{list:async()=>[...shared],has:async id=>shared.has(id)}});
    await new Promise(resolve=>app.listen(0,'127.0.0.1',resolve));
    url='http://127.0.0.1:'+app.address().port;
  };
  const stop=async()=>{
    for(const client of clients)await client.close();clients.clear();
    app.closeAllConnections();await new Promise(resolve=>app.close(resolve));
  };
  await start();
  t.after(async()=>{await stop();await rm(dir,{recursive:true,force:true});});
  const originalFetch=globalThis.fetch;
  t.mock.method(globalThis,'fetch',(resource,options)=>{
    const target=new URL(resource instanceof Request?resource.url:String(resource));
    assert.equal(target.hostname,'127.0.0.1','Tests must not contact an external provider');
    return originalFetch(resource,options);
  });
  const request=(route,body={},token='owner-token')=>fetch(url+route,{method:'POST',
    headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(body)});
  const post=async(route,body={},token='owner-token')=>{
    const response=await request('/api/'+route,body,token);return {status:response.status,body:await response.json()};
  };
  const client=async()=>{
    const c=new Client({name:'scientific-api-test',version:'1.0'});clients.add(c);
    await c.connect(new StreamableHTTPClientTransport(new URL(url+'/mcp'),{requestInit:{headers:{Authorization:'Bearer owner-token'}}}));
    return c;
  };
  const call=async(c,name,args)=>{
    const result=await c.callTool({name,arguments:args});
    return {isError:!!result.isError,body:JSON.parse(result.content.find(x=>x.type==='text').text)};
  };
  return {path,seed,shared,post,request,client,call,restart:async()=>{await stop();await start();}};
}
const lineageInput=seed=>({topicId:seed.company.id,sourceIds:seed.sourceRefs.map(r=>r.sourceId),
  expectedVersions:Object.fromEntries(seed.sourceRefs.map(r=>[r.sourceId,r.version])),relation:'INDEPENDENT',reason:'Operator inspected the synthetic source histories',eventId:'independent-origins'});
const approval=(seed,node=seed.claim,eventId='approve-claim')=>({topicId:seed.company.id,nodeId:node.nodeId,expectedVersion:node.version,
  decision:'APPROVE',reason:'Operator reviewed the exact version and its evidence',eventId});

async function displayedValidity(validity,humanStatus='APPROVED'){
 const page=await readFile(new URL('../web/index.html',import.meta.url),'utf8');
 const start=page.indexOf('function showMemoryValidity('),end=page.indexOf('\nfunction showReport(',start);
 assert.ok(start>=0&&end>start);
 const messages=[],context={t:english=>english,element:(_tag,text)=>messages.push(text)};
 vm.runInNewContext(page.slice(start,end)+'\nthis.show=showMemoryValidity;',context);
 context.show({currentValidity:validity,humanStatus},{});
 return messages;
}

test('an explicit provenance review retains one-origin knowledge without weakening scientific approval',async t=>{
 const h=await harness(t,{extension:'sqlite'}),seed=h.seed;
 const shared={...lineageInput(seed),relation:'SHARED_ORIGIN',originId:'reviewed-common-trial',eventId:'review-shared-origin'};
 assert.equal((await h.post('lineage_review',shared)).status,200);
 assert.notEqual((await h.post('memory_review',approval(seed))).status,200,'Default scientific review must still require independent corroboration');
 const input={...approval(seed,seed.claim,'approve-provenance'),reviewScope:'SOURCE_PROVENANCE'};
 const client=await h.client(),result=await h.call(client,'research_memory_review',input);
 assert.equal(result.isError,false,JSON.stringify(result.body));
 await h.restart();
 await withStore(h.path,async state=>{
  const company=state.companies.find(c=>c.id===seed.company.id),node=company.scientificMemory.nodes.find(n=>n.id===seed.claim.nodeId);
  const receipt=node.reviews.at(-1),validity=memoryEligibility(company,node.id);
  assert.equal(receipt.reviewScope,'SOURCE_PROVENANCE');assert.equal(validity.eligible,true);
  assert.equal(validity.reviewScope,'SOURCE_PROVENANCE');assert.equal(validity.sufficientIndependentEvidence,false);
  assert.equal(validity.reviewedEffectiveSourceGroupCount,1);assert.equal(validity.lineageBasisMatchesCurrent,true);
  const recalled=recallMemory(company,'instrument offset').claims.find(row=>row.nodeId===node.id);
  assert.equal(recalled.reviewScope,'SOURCE_PROVENANCE');assert.equal(recalled.sufficientIndependentEvidence,false);
  assert.equal(recalled.reviewedEffectiveSourceGroupCount,1);
  const displayed=await displayedValidity(validity);
  assert.ok(displayed.some(text=>text.includes('attributed source account')));
  assert.ok(displayed.some(text=>text.includes('share one origin')));
  assert.ok(!displayed.some(text=>text.includes('approved for current reuse')));
 });
 // A later revision of the source-origin judgment is a new scientific basis.
 assert.equal((await h.post('lineage_review',{...lineageInput(seed),eventId:'review-distinct-origins'})).status,200);
 await withStore(h.path,async state=>assert.equal(memoryEligibility(state.companies[0],seed.claim.nodeId).eligible,false));
 assert.notEqual((await h.post('memory_review',input)).status,200,'An old positive provenance review cannot revive changed knowledge');
});

test('REST and MCP cannot turn source-provenance premises into an unrestricted scientific lesson',async t=>{
 const h=await harness(t,{extension:'sqlite'}),seed=h.seed;
 assert.equal((await h.post('lineage_review',{...lineageInput(seed),relation:'SHARED_ORIGIN',originId:'attributed-common-record',eventId:'lesson-shared-basis'})).status,200);
 assert.equal((await h.post('memory_review',{...approval(seed),reviewScope:'SOURCE_PROVENANCE'})).status,200);
 const lessonInput=approval(seed,seed.lesson,'approve-attributed-lesson');
 assert.notEqual((await h.post('memory_review',lessonInput)).status,200,'Omitted scope must not drop a restricted premise');
 const client=await h.client();
 assert.equal((await h.call(client,'research_memory_review',{...lessonInput,reviewScope:'SCIENTIFIC_CLAIM'})).isError,true);
 const scoped=await h.call(client,'research_memory_review',{...lessonInput,reviewScope:'SOURCE_PROVENANCE'});
 assert.equal(scoped.isError,false,JSON.stringify(scoped.body));
 await h.restart();
 let descendant;
 await withStore(h.path,async(state,save)=>{
  const company=state.companies[0],validity=memoryEligibility(company,seed.lesson.nodeId);
  assert.equal(validity.eligible,true);assert.equal(validity.effectiveReviewScope,'SOURCE_PROVENANCE');
  assert.equal(validity.sufficientIndependentEvidence,false);
  const recalled=recallMemory(company,'temperature offset').lessons.find(row=>row.nodeId===seed.lesson.nodeId);
  assert.equal(recalled.effectiveReviewScope,'SOURCE_PROVENANCE');
  descendant=recordMemory(company,{kind:'lesson',key:'derived-attributed-lesson',text:'Apply this source account only at its stated temperature.',dependsOn:[{nodeId:seed.lesson.nodeId,version:seed.lesson.version}],eventId:'derived-scope-record'},T+2);
  await save(state);
 });
 assert.notEqual((await h.post('memory_review',approval(seed,descendant,'approve-derived-unscoped'))).status,200,'The scope restriction must survive another dependency edge and persistence');
});

test('provenance scope cannot launder unknown multisource origins or inactive source versions',async t=>{
 const h=await harness(t),seed=h.seed;
 const input={...approval(seed),reviewScope:'SOURCE_PROVENANCE'};
 assert.notEqual((await h.post('memory_review',input)).status,200,'Unknown two-source lineage is not a reviewed origin account');
 assert.notEqual((await h.post('memory_review',{...input,reviewScope:'MODEL_APPROVED'})).status,200);
 assert.equal((await h.post('lineage_review',{...lineageInput(seed),relation:'SHARED_ORIGIN',originId:'trial-one',eventId:'review-one-origin'})).status,200);
 assert.equal((await h.post('source_notice',{topicId:seed.company.id,...seed.sourceRefs[0],kind:'RETRACTION',reason:'Identified synthetic retraction',eventId:'source-notice-before-review'})).status,200);
 assert.notEqual((await h.post('memory_review',input)).status,200,'An explicit scope does not waive source validity or version review');
 await withStore(h.path,async state=>assert.equal(state.companies[0].scientificMemory.nodes.find(node=>node.id===seed.claim.nodeId).reviews.length,0));
});

test('a single-source account requires explicit scope and never gains independent corroboration',async t=>{
 const seed=scientificState();
 const account=recordMemory(seed.company,{kind:'claim',key:'single-source-account',text:seed.snapshots[0].content,verdict:'SUPPORTED',sourceRefs:[seed.sourceRefs[0]],eventId:'record-source-account'},T);
 const h=await harness(t,{seed}),input=approval(seed,account,'approve-source-account');
 assert.notEqual((await h.post('memory_review',input)).status,200);
 assert.equal((await h.post('memory_review',{...input,reviewScope:'SOURCE_PROVENANCE'})).status,200);
 await withStore(h.path,async state=>{
  const validity=memoryEligibility(state.companies[0],account.nodeId);
  assert.equal(validity.eligible,true);assert.equal(validity.reviewScope,'SOURCE_PROVENANCE');
  assert.equal(validity.sufficientIndependentEvidence,false);assert.equal(validity.effectiveSourceGroupCount,1);
 });
});

test('REST and MCP memory reads report the actual latest source version without saving changes',async t=>{
  const seed=scientificState();
  observeRunSources(seed.company,{id:'RUN-'+randomUUID(),research:{snapshots:[{...seed.snapshots[0],id:'snapshot-a-revised',content:'Instrument A now reports a corrected offset of 0.3 units.'}]}},T+1);
  const h=await harness(t,{seed});const before=await readFile(h.path,'utf8');
  const result=await h.post('memory',{topicId:seed.company.id,includeHistory:true});
  assert.equal(result.status,200);
  const source=result.body.sources.find(s=>s.id===seed.sourceRefs[0].sourceId);
  assert.equal(source.currentVersion,2);assert.equal(source.status.latestVersion,2);assert.equal(source.status.active,true);
  assert.deepEqual(source.versions.map(v=>v.version),[1,2]);assert.notEqual(source.versions[0].sha256,source.versions[1].sha256);
  assert.ok(result.body.memory.pendingReview.some(n=>n.nodeId===seed.claim.nodeId&&n.reasons.some(r=>r.includes('SOURCE_VERSION'))));
  const c=await h.client(),listed=(await c.listTools()).tools;
  for(const name of ['research_memory','research_run','research_status','research_next_observation'])assert.equal(listed.find(t=>t.name===name)?.annotations?.readOnlyHint,true,name);
  for(const name of ['research_search','research_source_notice','research_lineage_review','research_memory_review','research_memory_revision','research_autonomy','research_plan_next','research_register_protocol','research_record_execution','research_continue'])
    assert.equal(listed.find(t=>t.name===name)?.annotations?.readOnlyHint,false,name);
  const mcp=await h.call(c,'research_memory',{topicId:seed.company.id,includeHistory:true});
  assert.equal(mcp.isError,false);assert.deepEqual(mcp.body,result.body);
  const request={topicId:seed.company.id,checkRepeats:true,answerScope:{required:[],answer:[]}};
  const scored=await h.call(c,'research_memory',request);
  assert.equal(scored.isError,false);
  assert.equal(scored.body.scopeAudit.status,'NO_FINDINGS_EXPECTED');
  assert.equal(scored.body.repeatedClaims.scientificStatus,'UNVERIFIED');
  assert.deepEqual((await h.post('memory',request)).body,scored.body);
  assert.equal(await readFile(h.path,'utf8'),before,'Read-only requests must not persist migration or manager changes');
});

test('guests can read only shared reports and cannot inspect or mutate topic-wide scientific state',async t=>{
  const adapter=webAdapter('free',{});adapter.invoke=(role,args,ctx)=>scienceFixture.invoke(role,args,ctx);
  const h=await harness(t,{seed:null,adapter});
  const created=await h.post('research',{question:'How does current change at fixed voltage?',profile:'free',cycles:1});
  assert.equal(created.status,200);const r=created.body.reports[0];h.shared.add(r.id);
  const marker='PRIVATE_TOPIC_TEST_ANNOTATION';
  await withStore(h.path,async(s,save)=>{
    const company=s.companies.find(c=>c.id===created.body.topic);
    recordMemory(company,{kind:'claim',key:'unshared-note',text:marker,verdict:'UNTESTED',eventId:'private-note'});
    await save(s);
  });
  const routes=['memory','source_notice','lineage_review','memory_review','memory_revision','autonomy','plan_next','register_protocol','record_execution','next_observation','continue','recall'];
  for(const route of routes)assert.equal((await h.post(route,{topicId:created.body.topic,includeHistory:true},'guest-token')).status,403,route);
  assert.equal((await h.request('/mcp',{jsonrpc:'2.0',id:1,method:'tools/list'},'guest-token')).status,403);
  const shared=await h.post('run',{runId:r.id},'guest-token');assert.equal(shared.status,200);
  for(const field of ['scientificMemory','supervisor','protocols','provenance','knowledge','topicId','tree'])assert.equal(shared.body[field],undefined,field);
  assert.ok(!JSON.stringify(shared.body).includes(marker));
  assert.ok(!JSON.stringify(shared.body).includes('memoryReceipt'));
  const status=await h.post('status',{},'guest-token');assert.deepEqual(status.body.history,[{id:r.id,question:r.question}]);
  assert.equal((await h.post('run',{runId:'RUN-'+randomUUID()},'guest-token')).status,403);
});

test('both approval routes enforce current reviewed lineage and historical reports retain invalidated approvals',async t=>{
  const seed=scientificState({strict:false});
  // Simulate an existing supported legacy report before strict lineage was
  // enabled, then apply the new review policy to the persisted run.
  const adapter={...scienceFixture,async invoke(role,args,ctx){
    const out=await scienceFixture.invoke(role,args,ctx);
    if(role==='audit')out.value={consistent:true,independent:true,relevantIds:args[0].evidence.map(e=>e.id),reason:'Synthetic legacy audit'};
    return out;
  }};
  const h=await harness(t,{seed,adapter,extension:'sqlite'});
  const created=await h.post('research',{question:'How does current change at fixed voltage?',cycles:1});
  assert.equal(created.status,200);const r=created.body.reports[0],f=r.findings[0];assert.equal(f.verdict,'SUPPORTED');
  let refs;
  await withStore(h.path,async(s,save)=>{s.scientificControls.requireReviewedLineage=true;refs=s.companies.find(c=>c.id===r.topicId).provenance.sources.map(source=>({sourceId:source.id,version:source.latestVersion}));await save(s);});
  const legacy={runId:r.id,claimId:f.claimId,decision:'APPROVE',reason:'Review current source evidence'};
  const current={topicId:r.topicId,nodeId:f.memoryNodeId,expectedVersion:f.memoryVersion,decision:'APPROVE',reason:'Review exact version',eventId:'current-approval'};
  assert.notEqual((await h.post('review',legacy)).status,200);
  assert.notEqual((await h.post('memory_review',current)).status,200);
  const c=await h.client();assert.equal((await h.call(c,'research_memory_review',current)).isError,true);
  const reviewed=await h.post('lineage_review',{topicId:r.topicId,sourceIds:refs.map(x=>x.sourceId),expectedVersions:Object.fromEntries(refs.map(x=>[x.sourceId,x.version])),relation:'INDEPENDENT',reason:'Checked distinct synthetic origins',eventId:'legacy-lineage'});
  assert.equal(reviewed.status,200);
  assert.equal((await h.post('review',legacy)).status,200);
  let stored=await h.post('run',{runId:r.id});assert.equal(stored.body.findings[0].humanStatus,'APPROVED');assert.equal(stored.body.findings[0].currentValidity.eligible,true);
  const notice={topicId:r.topicId,...f.citations[0].sourceRef,kind:'RETRACTION',reason:'Operator supplied a synthetic source notice',eventId:'historical-source-notice'};
  assert.equal((await h.call(c,'research_source_notice',notice)).isError,false);
  await h.restart();stored=await h.post('run',{runId:r.id});
  assert.equal(stored.body.findings[0].humanStatus,'APPROVED','Historical approval must remain recorded');
  assert.equal(stored.body.findings[0].verdict,'SUPPORTED','A notice alone does not prove the opposite claim');
  assert.equal(stored.body.findings[0].currentValidity.eligible,false);
  assert.ok(stored.body.findings[0].currentValidity.reasons.some(reason=>reason.includes('SOURCE_RETRACTION_NOTICE')));
  await withStore(h.path,async s=>assert.equal(s.runs.find(run=>run.id===r.id).findings[0].currentValidity,undefined,'Report annotation must not rewrite the historical finding'));
});

test('versioned memory revisions persist, replay once, and cannot reuse an old approval',async t=>{
  const h=await harness(t);const seed=h.seed;
  assert.notEqual((await h.post('memory_review',approval(seed))).status,200);
  assert.equal((await h.post('lineage_review',lineageInput(seed))).status,200);
  assert.equal((await h.post('memory_review',approval(seed))).status,200);
  const revised={topicId:seed.company.id,nodeId:seed.claim.nodeId,expectedVersion:1,text:'The revised assessment retains an offset of 0.2 units only for the stated conditions.',
    verdict:'SUPPORTED',sourceRefs:seed.sourceRefs,dependsOn:[],reason:'Narrow the claim to the supplied scope',eventId:'claim-revision'};
  const c=await h.client(),first=await h.call(c,'research_memory_revision',revised);
  assert.equal(first.isError,false);assert.equal(first.body.result.version,2);
  const replay=await h.post('memory_revision',revised);assert.equal(replay.status,200);assert.equal(replay.body.result.replayed,true);
  assert.notEqual((await h.post('memory_review',approval(seed))).status,200,'An old review event cannot approve the replacement version');
  assert.notEqual((await h.post('memory_revision',{...revised,eventId:'stale-second-revision'})).status,200);
  assert.notEqual((await h.post('memory_revision',{...revised,text:'Different content under the same event'})).status,200);
  assert.equal((await h.post('memory_review',{...approval(seed),expectedVersion:2,eventId:'approve-revision'})).status,200);
  await h.restart();
  const history=(await h.post('memory',{topicId:seed.company.id,includeHistory:true})).body;
  const node=history.history.nodes.find(n=>n.id===seed.claim.nodeId);
  assert.deepEqual(node.versions.map(v=>v.version),[1,2]);assert.equal(node.versions[0].text,'Both supplied instrument records report an offset of 0.2 units.');
  assert.equal(node.versions[1].text,revised.text);assert.equal(node.reviews.length,2);
  assert.ok(node.reviews.every(review=>review.actor.startsWith('operator:')&&!review.actor.includes('operator-test')));
  await withStore(h.path,async s=>assert.equal(memoryEligibility(s.companies[0],seed.claim.nodeId,2).eligible,true));
});

test('a reviewed shared origin quarantines dependent memory and correction tasks are durable and bounded',async t=>{
  const h=await harness(t,{extension:'sqlite'}),seed=h.seed;
  assert.equal((await h.post('lineage_review',lineageInput(seed))).status,200);
  assert.equal((await h.post('memory_review',approval(seed))).status,200);
  assert.equal((await h.post('memory_review',approval(seed,seed.lesson,'approve-lesson'))).status,200);
  assert.equal((await h.post('autonomy',{topicId:seed.company.id,enabled:true,maxCorrectionTasks:1})).status,200);
  const c=await h.client();
  const changed=await h.call(c,'research_lineage_review',{...lineageInput(seed),relation:'SHARED_ORIGIN',originId:'synthetic-common-bench',reason:'Operator found a common observation record',eventId:'shared-origin'});
  assert.equal(changed.isError,false);assert.equal(changed.body.memory.counts.NEEDS_REVIEW,2);assert.equal(changed.body.supervisor.queue.length,1);
  const notice={topicId:seed.company.id,...seed.sourceRefs[0],kind:'CORRECTION',reason:'Synthetic calibration correction notice',eventId:'notice-once'};
  const first=await h.post('source_notice',notice),replay=await h.post('source_notice',notice);
  assert.equal(first.status,200);assert.equal(replay.status,200);assert.equal(first.body.memory.versions,replay.body.memory.versions);
  await h.restart();const got=(await h.post('memory',{topicId:seed.company.id,includeHistory:true})).body;
  assert.equal(got.provenance.notices.length,1);assert.equal(got.provenance.relations.length,2);assert.equal(got.supervisor.queue.length,1);
  assert.ok(got.memory.pendingReview.some(n=>n.nodeId===seed.lesson.nodeId&&n.reasons.some(r=>r.includes('DEPENDENCY'))));
  assert.equal((await h.post('plan_next',{topicId:seed.company.id})).body.action,'RECHECK_MEMORY');
});

test('paused continuation through REST and MCP makes no provider call after restart',async t=>{
  let calls=0;const adapter={...blockedAdapter,async invoke(){calls++;throw Error('Provider must not run while paused');}};
  const h=await harness(t,{adapter,extension:'sqlite'}),topicId=h.seed.company.id;
  assert.equal((await h.post('autonomy',{topicId,enabled:true,paused:true})).status,200);
  await h.restart();
  const rest=await h.post('continue',{topicId,cycles:20,profile:'free'});
  assert.equal(rest.status,200);assert.equal(rest.body.next.action,'PAUSED');assert.deepEqual(rest.body.reports,[]);
  const c=await h.client(),mcp=await h.call(c,'research_continue',{topicId,cycles:20,profile:'free'});
  assert.equal(mcp.isError,false);assert.equal(mcp.body.next.action,'PAUSED');assert.deepEqual(mcp.body.reports,[]);
  assert.equal((await h.post('plan_next',{topicId})).body.action,'PAUSED');assert.equal(calls,0);
  await withStore(h.path,async s=>{assert.equal(s.companies[0].active,false);assert.equal(s.companies[0].autonomy.paused,true);assert.equal(s.runs.length,0);});
});

test('the actual scientific web panel sends bounded API actions and hides controls from guests',async t=>{
  const adapter=webAdapter('free',{});let providerCalls=0,modelAttempts=0;
  adapter.invoke=async(role,args,ctx)=>{if(!['search','fetch'].includes(role)){modelAttempts++;throw Error('No model configured');}providerCalls++;return scienceFixture.invoke(role,args,ctx);};
  const h=await harness(t,{seed:null,adapter});
  const created=await h.post('research',{question:'How does current change at fixed voltage?',conditions:'Fixed terminal voltage and room temperature',profile:'free',cycles:1});
  assert.equal(created.status,200);let report=created.body.reports[0];const rootId=report.id,requests=[];
  const page=await readFile(new URL('../web/index.html',import.meta.url),'utf8');
  const begin=page.indexOf('function showScientificControls('),end=page.indexOf('\nfunction showReport(',begin);
  assert.ok(begin>=0&&end>begin);
  const uiCode=page.slice(begin,end)+'\nthis.render=showScientificControls;';
  const tree=()=>({children:[],style:{}});
  const element=(tag,text,parent)=>{const node={tag,textContent:text,children:[],style:{}};parent.children.push(node);return node;};
  const context={role:'admin',t:(english)=>english,element,
    api:async(action,body)=>{requests.push({action,body});const response=await h.post(action,body);assert.equal(response.status,200,JSON.stringify(response.body));return response.body;},
    openRun:async id=>{assert.equal(id,rootId);const response=await h.post('run',{runId:id});assert.equal(response.status,200);report=response.body;},
    failed:error=>{throw error;}};
  vm.runInNewContext(uiCode,context);
  const descendants=node=>node.children.flatMap(child=>[child,...descendants(child)]);
  const draw=()=>{const box=tree();context.render(report,box);return box;};
  const button=(box,label)=>descendants(box).find(node=>node.tag==='button'&&node.textContent===label);
  let box=draw();assert.ok(button(box,'Enable manager'));assert.equal(button(box,'Run one free cycle'),undefined);
  await button(box,'Enable manager').onclick();box=draw();assert.ok(button(box,'Pause manager'));assert.ok(button(box,'Run one free cycle'));
  const beforePlan=providerCalls;await button(box,'Explain next task').onclick();assert.equal(providerCalls,beforePlan);
  await button(box,'Run one free cycle').onclick();
  const resumed=requests.find(r=>r.action==='continue');assert.equal(resumed.body.cycles,1);assert.equal(resumed.body.profile,'free');
  box=draw();await button(box,'Pause manager').onclick();box=draw();assert.equal(button(box,'Run one free cycle'),undefined);
  const beforePause=providerCalls;const stopped=await h.post('continue',{topicId:report.topicId,cycles:20,profile:'free'});assert.equal(stopped.body.next.action,'PAUSED');assert.equal(providerCalls,beforePause);
  await button(box,'Read complete memory history').onclick();
  assert.ok(requests.some(r=>r.action==='memory'&&r.body.includeHistory===true));assert.ok(descendants(box).some(node=>node.tag==='pre'&&JSON.parse(node.textContent).history));
  context.role='guest';const guest=draw();assert.equal(guest.children.length,0);assert.equal(modelAttempts,0);
});

test('receipt recovery, field comparisons and explicit review target agree across HTTP and MCP after restart',async t=>{
  const h=await harness(t,{extension:'sqlite'}),seed=h.seed;
  const topicId=seed.company.id,nodeId=seed.claim.nodeId;
  assert.equal((await h.post('lineage_review',lineageInput(seed))).status,200);
  const v1=seed.claim.writeReceipt;
  assert.equal((await h.post('memory_review',{...approval(seed),writeReceipt:v1})).status,200);
  const spec={topicId,nodeId,expectedVersion:1,verdict:'SUPPORTED',sourceRefs:seed.sourceRefs,dependsOn:[],
    text:'The offset was reported only at the tested temperature.',reason:'Restore the missing qualifier.',eventId:'receipt-test'};
  const result=await h.post('memory_revision',spec);
  assert.equal(result.status,200);
  const v2=result.body.result.writeReceipt;
  assert.equal(v2.version,2);
  await h.restart();
  const client=await h.client();
  const request={topicId,lookupWrite:spec.eventId,inspectVersion:{nodeId,version:2,compareWith:1}};
  const recovery=await h.call(client,'research_memory',request);
  assert.equal(recovery.isError,false);
  assert.deepEqual(recovery.body.write.writeReceipt,v2);
  assert.equal(recovery.body.versionDetail.changes[0].field,'text');
  assert.equal(recovery.body.versionDetail.writes[0].revision.reason,spec.reason);
  assert.equal(recovery.body.write.eligibleNow,false);
  assert.equal((await h.post('memory',request,'guest-token')).status,403);
  const approve={...approval(seed),expectedVersion:2,eventId:'review-revision'};
  for(const wrong of [v1,{...v2,digest:'f'.repeat(64)}])
    assert.equal((await h.call(client,'research_memory_review',{...approve,writeReceipt:wrong})).isError,true);
  assert.equal((await h.post('memory_review',{...approve,writeReceipt:v2})).status,200);
  const final=await h.post('memory',request);
  assert.equal(final.body.write.eligibleNow,true);
  assert.deepEqual(final.body.versionDetail.reviews[0].writeReceipt,v2);
  assert.equal((await h.call(client,'research_memory_review',{...approval(seed),writeReceipt:v1})).isError,true);
});

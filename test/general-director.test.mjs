import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createDirector,addCompany,DAY} from '../src/director/model.mjs';
import {tick,humanReview} from '../src/director/engine.mjs';
import {limits} from '../src/director/general.mjs';
import {directorFixture} from '../src/director/fixture.mjs';
import {scienceFixture} from '../src/director/science-fixture.mjs';
import {withStore} from '../src/director/store.mjs';
import {addTopic,propose,recall,reviewLesson,registerTest} from '../src/director/topics.mjs';
const now=Date.parse('2026-12-01');
function setup(){
 const s={...createDirector({limits:{tasksPerTick:1}}),domain:'GENERAL',limits:limits()};
 const c=addTopic(s,{name:'Circuits',question:'Does current halve?',conditions:'Fixed terminal voltage'},now);
 return {s,c};
}
const once=(s,a=scienceFixture,time=now)=>tick(s,a,async()=>{},{clock:()=>time});
const override=changes=>({...scienceFixture,async invoke(k,args,ctx){
 if(changes[k])return {value:changes[k](...args),tokens:0};
 return scienceFixture.invoke(k,args,ctx);
}});
const audit=a=>({consistent:true,independent:true,relevantIds:a.evidence.map(e=>e.id),reason:'Simulated positive audit'});
test('general store excludes markets and never silently routes to financial agents',async()=>{
 const {s,c}=setup();
 assert.equal(c.gaps.length,1);
 assert.throws(()=>addCompany(s,{}),/disabled/);
 await assert.rejects(once(s,directorFixture),/domain/);
 assert.equal(s.runs.length,0);
});
test('counter-search, honest absence of rival, uncertain evidence and follow-up',async()=>{
 const {s,c}=setup();await once(s);
 const r=s.runs[0];
 assert.equal(s.usage['2026-12-01'].byMethod.search,2);
 assert.equal(r.comparison.state,'NO_RIVAL');
 assert.equal(r.findings[0].verdict,'INSUFFICIENT');
 assert.equal(r.status,'AWAITING_HUMAN_REVIEW');
 assert.ok(c.gaps.some(g=>g.id===r.followupId));
 assert.equal((await once(s)).runs.length,0);
 await once(s,scienceFixture,now+DAY);
 assert.equal(s.runs.length,2);
});
test('human hypothesis gets a prioritized test without changing boundary conditions',async()=>{
 const {s,c}=setup();
 const h=propose(s,c.id,{statement:'Current halves',prediction:'Half current',falsifier:'Unchanged current',question:'Test current after doubling resistance',author:'Operator'},now);
 await once(s,override({alternative:()=>({rival:{statement:'Source loss',prediction:'Two thirds',falsifier:'Half',ratio:0.67}}),design:()=>({sameConditions:false,distinct:true,test:'Check source',limitations:'Source changed'})}));
 const r=s.runs[0];assert.equal(r.gapId,h.gapId);
 assert.equal(r.comparison.state,'CHANGED_CONDITIONS');assert.equal(r.comparison.rivalReview,undefined);
 assert.equal(h.assessments.length,1);
});
test('distinct wording with identical ratios blocks rival even with positive designer',async()=>{
 const {s}=setup();
 await once(s,override({alternative:()=>({rival:{statement:'Another mechanism',prediction:'50% less',falsifier:'Unchanged',ratio:0.5}}),design:()=>({distinct:true,sameConditions:true,test:'Repeat',limitations:'Ideal'})}));
 assert.equal(s.runs[0].comparison.state,'INDISTINGUISHABLE');
});
test('audit cannot endorse uncited or irrelevant support',async()=>{
 const {s}=setup();await once(s,override({audit:a=>({...audit(a),relevantIds:[]})}));
 assert.equal(s.runs[0].findings[0].verdict,'INSUFFICIENT');
});
test('registered ratio vetoes inverted reviewer before memory and final approval',async()=>{
 const {s,c}=setup();
 registerTest(s,c.id,c.gaps[0].id,{source:'controlled',actor:'human',initial:4,final:2,tolerance:0.01},now);
 await once(s,override({audit,verify:(q,ev)=>({verdict:'CONTRADICTED',supportIds:[],oppositionIds:ev.map(e=>e.id),reason:'Deliberate inversion'})}));
 const r=s.runs[0];assert.equal(r.comparison.state,'NEEDS_REVIEW');
 assert.equal(r.comparison.primaryCheck.expected,'SUPPORTED');
 assert.equal(r.findings[0].verdict,'INSUFFICIENT');
});
test('SQLite blocks unsupported lessons, persists rejection feedback and retests',async()=>{
 const {s,c}=setup();const dir=await mkdtemp(join(tmpdir(),'tital-'));
 const db=join(dir,'state.sqlite');
 try{
 await withStore(db,async(_,save)=>tick(s,scienceFixture,save,{clock:()=>now}));
 const r=s.runs[0];
 await withStore(db,async(x,save)=>{
   assert.equal(recall(x.companies[0],'current').lessons.length,0);
   assert.throws(()=>reviewLesson(x,c.id,r.id,'APPROVE','reviewer','Useful',now),/not review-ready/);
   await save(x);
 });
 await withStore(db,async(x,save)=>{
   assert.equal(recall(x.companies[0],'current').lessons.length,0);
   humanReview(x,r.id,r.findings[0].claimId,'REJECT','human','Recheck voltage',now);
   await tick(x,scienceFixture,save,{clock:()=>now});
   const m=x.runs.at(-1).context.memory;assert.equal(m.lessons.length,0);assert.equal(m.avoid[0].text,'Recheck voltage');
   assert.equal(x.runs.at(-1).strategy,'challenge');
 });
 }finally{await rm(dir,{recursive:true,force:true});}
});
test('token ceiling stops before model invocation without charging a call',async()=>{
 const {s}=setup();s.mode='LIVE';s.limits.dailyTokens=5;
 const a={...scienceFixture,mode:'LIVE'};
 const r=await once(s,a);assert.equal(r.reason,'DAILY_BUDGET');
 assert.equal(s.runs[0].calls,0);assert.equal(s.usage['2026-12-01'].units??0,0);
});
test('uncertain provider failure preserves reservation and prevents free retries',async()=>{
 const {s}=setup();s.mode='LIVE';
 const a={...scienceFixture,mode:'LIVE',invoke:async(k,args)=>{if(k==='extract')throw Error('missing response');const r=await scienceFixture.invoke(k,args);return {...r,tokens:k==='plan'?20:0}}};
 await once(s,a);assert.ok(s.runs[0].tokens>0);assert.equal(s.runs[0].status,'FAILED');
 assert.equal((await once(s,a)).runs.length,0);
});
test('approved observations retrieved only in their topic, daily unit budget enforced',async()=>{
 const {s,c}=setup();await once(s,override({audit}));
 const r=s.runs[0];humanReview(s,r.id,r.findings[0].claimId,'APPROVE','operator','Checked sources',now);
 assert.equal(recall(c,'current').claims.length,1);
 const other=addTopic(s,{name:'Biology',conditions:'Historical data',question:'Study current literature'},now);
 assert.equal(recall(other,'current').claims.length,0);
 s.limits.dailyUnits=1;assert.equal((await once(s)).reason,'DAILY_BUDGET');
});
test('live adapter contract uses two searches, full source snapshots and actual token metadata',async t=>{
 const {generalAdapter}=await import('../src/director/general.mjs');
 const a=generalAdapter({GEMINI_API_KEY:'dummy',PARALLEL_API_KEY:'dummy',TITAL_GEMINI_MODEL:'gemini-fixture'});
 const {s}=setup();s.mode='LIVE';
 let count=0;
 const names={};
 t.mock.method(globalThis,'fetch',async(url,opt)=>{
   const body=JSON.parse(opt.body);count++;
   const ok=x=>Response.json(x);
   if(url.endsWith('/search')){
     assert.equal(body.search_queries.length,1);
     return ok({results:(await scienceFixture.invoke('search',[])).value.map(d=>({url:d.url,title:d.title,publish_date:d.publishDate}))});
   }
   if(url.endsWith('/extract')){
     assert.equal(body.advanced_settings.full_content,true);
     const d=(await scienceFixture.invoke('fetch',[{url:body.urls[0]}])).value;
     return ok({results:[{url:d.url,full_content:d.content,publish_date:d.publishDate}]});
   }
   const {args}=JSON.parse(body.contents[0].parts[0].text);
   const value=(await scienceFixture.invoke(names.role,args)).value;
   return ok({candidates:[{content:{parts:[{text:JSON.stringify(value)}]}}],usageMetadata:{totalTokenCount:120,promptTokenCount:100}});
 });
 const r=await once(s,{...a,invoke:(k,...args)=>{names.role=k;return a.invoke(k,...args)}});
 assert.equal(r.runs.length,1);assert.equal(s.runs[0].status,'AWAITING_HUMAN_REVIEW');
 assert.equal(s.runs[0].tokens,120*(count-4));assert.equal(count,s.runs[0].calls);
});
test('reflection schedules an autonomous hypothesis and the next cycle tests it',async()=>{
 const {s,c}=setup();
 await once(s,override({reflect:x=>({lesson:'Monitor voltage',gaps:[],hypotheses:[{statement:'Current halves',prediction:'Half',falsifier:'Same',question:'Is current halved at fixed voltage?',basedOnClaimIds:[x.findings[0].claimId]}]})}));
 assert.equal(c.hypotheses.length,1);
 await once(s,scienceFixture,now+DAY);
 assert.equal(s.runs.at(-1).hypothesisAssessment.hypothesisId,c.hypotheses[0].id);
 assert.equal(c.hypotheses[0].status,'INSUFFICIENT');
});
test('operator can hold automatic tasks and approve only a chosen question',async()=>{
 const {decideTask}=await import('../src/director/topics.mjs');
 const {s,c}=setup();s.reviewTasks=true;await once(s);
 const pending=c.gaps.filter(g=>g.admission==='PENDING');
 assert.equal(pending.length,2);
 assert.equal((await once(s,scienceFixture,now+DAY)).runs.length,0);
 decideTask(s,c.id,pending[0].id,'REJECT','operator','outside scope');
 decideTask(s,c.id,pending[1].id,'APPROVE','operator','test this');
 await once(s,scienceFixture,now+DAY);
 assert.equal(s.runs[1].gapId,pending[1].id);
});
test('configured monetary ceiling reserves before model and reconciles observed tokens',async()=>{
 const {s}=setup();s.mode='LIVE';
 s.prices={dailyMicros:10000,perMillionTokensMicros:1000000,searchMicros:9999,fetchMicros:5};
 const a={...scienceFixture,mode:'LIVE',async invoke(k,...args){
   assert.equal(k,'plan');return {...await scienceFixture.invoke(k,...args),tokens:33};
 }};
 assert.equal((await once(s,a)).reason,'DAILY_BUDGET');
 assert.equal(s.usage['2026-12-01'].micros,33);assert.equal(s.runs[0].calls,1);
});

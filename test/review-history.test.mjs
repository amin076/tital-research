import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {withStore} from '../src/director/store.mjs';
import {createDirector} from '../src/director/model.mjs';
import {observeRunSources,recordMemory,reviewMemory,memoryEligibility,validateMemory} from '../src/director/memory.mjs';

for(const storage of ['json','sqlite']){
  test(storage+' restored historical rejection targets the reviewed observation exactly once',async t=>{
    const dir=await mkdtemp(join(tmpdir(),'tital-history-'));
    t.after(()=>rm(dir,{recursive:true,force:true}));
    const path=join(dir,'director.'+storage);
    const state=createDirector({now:1000});
    const c={knowledge:[],hypotheses:[],lessons:[]};
    state.companies.push(c);
    const content='Gauge pressure was 24 kPa at 290 K.';
    const snapshot={id:'obs',url:'https://rig.example/data',content,publishDate:'2026-01-01',
      sha256:createHash('sha256').update(content).digest('hex')};
    const {sources}=observeRunSources(c,{id:'run',research:{snapshots:[snapshot]}},1100);
    const spec={kind:'claim',key:'pressure',sourceRefs:sources,text:content};
    const draft=recordMemory(c,spec,1200);
    const review={nodeId:draft.nodeId,actor:'Operator',reason:'Checked the gauge log',decision:'APPROVE'};
    assert.throws(()=>reviewMemory(c,{...review,expectedVersion:1},1250),/CLAIM_NOT_SUPPORTED/);
    const current=recordMemory(c,{...spec,verdict:'SUPPORTED'},1300);
    assert.equal(current.version,2);
    reviewMemory(c,{...review,expectedVersion:2},1400);
    const lesson=recordMemory(c,{kind:'lesson',text:'Retain gauge temperature.',dependsOn:[current.nodeId]},1500);
    reviewMemory(c,{...review,nodeId:lesson.nodeId,expectedVersion:1},1600);
    assert.ok(memoryEligibility(c,lesson.nodeId).eligible);
    await withStore(path,async(_,save)=>save(state));
    const rejection={...review,expectedVersion:1,decision:'REJECT',eventId:'reject-draft'};
    await withStore(path,async(saved,save)=>{
      const topic=saved.companies[0];
      assert.throws(()=>reviewMemory(topic,{...review,expectedVersion:1},1700),/Stale/);
      assert.equal(reviewMemory(topic,rejection,1800).historical,true);
      await save(saved);
    });
    const restored=await withStore(path,async saved=>saved.companies[0]);
    validateMemory(restored);
    const before=structuredClone(restored);
    assert.equal(reviewMemory(restored,rejection,1900).replayed,true);
    assert.deepEqual(restored,before);
    for(const ref of [current,lesson])assert.equal(memoryEligibility(restored,ref.nodeId).eligible,false);
    const events=restored.scientificMemory.events.filter(e=>e.eventId===rejection.eventId);
    assert.deepEqual(events.map(e=>[e.type,e.version]),[['REVIEWED',1]]);
  });
}

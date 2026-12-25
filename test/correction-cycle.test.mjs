import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createDirector} from '../src/director/model.mjs';
import {addTopic} from '../src/director/topics.mjs';
import {withStore} from '../src/director/store.mjs';
import {configureAutonomy,planNext,validateAutonomy} from '../src/director/supervisor.mjs';
import {observeRunSources,recordMemory,reviewMemory,applySourceNotice,recallMemory,validateMemory} from '../src/director/memory.mjs';

const T=Date.parse('2026-01-01T00:00:00Z');
const hash=s=>createHash('sha256').update(s).digest('hex');
for(const storage of ['json','sqlite'])for(const kind of ['CORRECTION','RETRACTION']){
  test(storage+' '+kind+' recovery holds dependent advice until both revisions are reviewed',async t=>{
    const dir=await mkdtemp(join(tmpdir(),'tital-cycle-'));
    t.after(()=>rm(dir,{recursive:true,force:true}));
    const path=join(dir,'state.'+storage);
    let now=T, state={...createDirector({now}),domain:'GENERAL'};
    let c=addTopic(state,{name:'Synthetic oscillator',question:'What is the oscillation period?',conditions:'Fixed amplitude, same reference clock'},now);
    configureAutonomy(state,c,{enabled:true},'operator',now);
    const reload=async()=>{
      await withStore(path,async(_,save)=>save(state));
      state=await withStore(path,async saved=>saved);
      c=state.companies[0];
      validateMemory(c);
      validateAutonomy(c);
      now+=1000;
    };
    const observe=(id,content)=>observeRunSources(c,{id,research:{snapshots:[
      {id:'doc-'+id,url:'https://sensor.example/clock',publishDate:'2025-12-01',content,sha256:hash(content)}
    ]}},now).sources[0];
    const approve=ref=>reviewMemory(c,{nodeId:ref.nodeId,expectedVersion:ref.version,decision:'APPROVE',
      actor:'operator',reason:'Checked against synthetic reference clock'},now);
    const claim=(source,text)=>recordMemory(c,{kind:'claim',key:'period',text,verdict:'SUPPORTED',sourceRefs:[source]},now);
    const advice=(parent,text)=>recordMemory(c,{kind:'lesson',key:'window',text,dependsOn:[parent.nodeId]},now);
    const old='The oscillator period was 2 seconds.';
    const source=observe('r1',old);
    const first=claim(source,old);
    approve(first);
    const lesson=advice(first,'Use a 20 second oscillator window for ten periods.');
    approve(lesson);
    assert.equal(recallMemory(c,'oscillator').lessons.length,1);
    const notice={sourceId:source.sourceId,version:1,kind,reason:'Clock conversion error',actor:'operator',eventId:'clock-error'};
    applySourceNotice(c,notice,now);
    configureAutonomy(state,c,{paused:true},'operator',now);
    await reload();
    applySourceNotice(c,notice,now);
    assert.equal(planNext(state,c,now).action,'PAUSED');
    assert.equal(recallMemory(c,'oscillator').lessons.length,0);
    configureAutonomy(state,c,{paused:false},'operator',now);
    state.usage['2026-01-01']={calls:state.policy.dailyCalls};
    await reload();
    assert.equal(planNext(state,c,now).action,'WAIT_BUDGET');
    now+=86400000;
    assert.equal(planNext(state,c,now).action,'RECHECK_MEMORY');
    assert.deepEqual(c.autonomy.queue.map(x=>x.targetId).sort(),[first.nodeId,lesson.nodeId].sort());
    const corrected='The oscillator period was 3 seconds.';
    const revised=claim(observe('r2',corrected),corrected);
    assert.equal(revised.nodeId,first.nodeId);
    assert.throws(()=>approve(first),/Stale/);
    assert.equal(recallMemory(c,'oscillator').claims.length,0);
    approve(revised);
    await reload();
    assert.equal(recallMemory(c,'oscillator').lessons.length,0);
    const updated=advice(revised,'Use a 30 second oscillator window for ten periods.');
    assert.equal(updated.nodeId,lesson.nodeId);
    assert.equal(recallMemory(c,'oscillator').lessons.length,0);
    approve(updated);
    planNext(state,c,now);
    await reload();
    const recalled=recallMemory(c,'oscillator');
    assert.deepEqual(recalled.claims.map(x=>x.text),[corrected]);
    assert.deepEqual(recalled.lessons.map(x=>x.text),['Use a 30 second oscillator window for ten periods.']);
    assert.equal(c.scientificMemory.nodes.find(n=>n.id===first.nodeId).versions[0].text,old);
    assert.equal(c.autonomy.queue.length,2);
    assert.ok(c.autonomy.queue.every(x=>x.status==='RESOLVED'));
  });
}

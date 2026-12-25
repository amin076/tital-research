// A separate process per six-specimen series. Only fit responses, registered
// coordinates and individually requested readings cross the meter boundary.
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {createInterface} from 'node:readline';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {design,view,receipt} from './shape-worker.mjs';
import {proposeScaling,registerProtocol,recordExecution,validateProtocols} from '../src/director/protocol.mjs';

const hash=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
const source=hash(['peak-sensor',...['peak-worker','shape-worker'].map(name=>
  readFileSync(new URL('./'+name+'.mjs',import.meta.url),'utf8'))]);
const latest=t=>t.protocols.records.at(-1);
export const arms=['PAIR','ALWAYS','EMPTY','SIGNAL','HISTORY','BALANCED','FULL_BALANCED'];

export const mixedArms=['FULL_BALANCED','MIX_FULL','MIX_EMPTY','MIX_SIGNAL','MIX_HISTORY','MIX_MATCHED'];

export const transferArms=['MIX_FULL','MIX_SIGNAL','GRID','SURVIVORS'];

export const changeArms=['MIX_FULL','SURVIVORS','LATE','TIMING','ADAPTIVE','TREND'];

export function setup(index,arm,grid){
  assert.ok((arms.includes(arm)||mixedArms.includes(arm)||transferArms.includes(arm)||changeArms.includes(arm))&&grid.length===20&&grid.every(x=>x>0));
  const s=design(index,'PAIR');
  s.method={id:'synthetic-peak-meter',implementationSHA256:source};
  const m=s.scaling.induction.mechanism;
  if(arm!=='PAIR'){
    const revision=['LATE','TIMING','ADAPTIVE','TREND'].includes(arm);
    const reuse=revision||['GRID','SURVIVORS'].includes(arm);
    const mixed=reuse||arm.startsWith('MIX_');
    const mode=reuse?'SIGNAL':mixed?(arm==='MIX_FULL'?'ALWAYS':arm.slice(4)):
      arm==='BALANCED'?'HISTORY':arm==='FULL_BALANCED'?'ALWAYS':arm;
    m.peaks={...(revision?{revision:arm,reuse:'SURVIVORS'}:reuse?{reuse:arm}:{}),profiles:6,slots:mode==='ALWAYS'?6:3,mode,
      ...(mixed?{kernels:'MIXED'}:{}),design:mixed||arm.endsWith('BALANCED')?'BALANCED':'STANDARD'};
  }
  for(const [i,r] of s.scaling.levels.entries()){
    r.x=grid[i];
    s.partitions.development[i+1].sha256=hash(['specimen',index,r.observationId,r.x]);
  }
  return s;
}

export function start(topic,s){
  const {protocol}=proposeScaling(s);
  return registerProtocol(topic,protocol,'synthetic',Date.parse(s.asOf));
}
export function read(topic,v,y){
  const p=latest(topic),r=receipt(topic,v,y);
  const x=p.spec.scaling.levels.find(l=>l.observationId===r.observationId).x;
  r.setting.value=x;r.runtimeSetting.value=x;
  const a=recordExecution(topic,r,'synthetic',Date.parse(p.registeredAt)+p.attempts.length+1);
  assert.equal(a.conformance,'MATCHES_REGISTERED_METADATA');
  return a;
}
export function construct(topic,s,values){
  assert.equal(values.length,8);
  start(topic,s);
  for(const [j,y] of values.entries()){
    const v=view(topic);
    assert.equal(v.observationId,'f'+j);
    read(topic,v,y);
  }
  return view(topic);
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const topics=new Map(),seen=new Set();
  let v,stage=null,index,arm,topic;
  for await(const line of createInterface({input:process.stdin})){
    const msg=JSON.parse(line);
    if(stage===null){
      assert.deepEqual(Object.keys(msg).sort(),['arm','fit','grid','index']);
      index=msg.index;arm=msg.arm;
      topic=topics.get(arm)??{};
      assert.equal(topic.protocols?.records.length??0,index%6);
      v=construct(topic,setup(index,arm,msg.grid),msg.fit);
      stage=0;
    }else{
      assert.deepEqual(Object.keys(msg).sort(),['id','lock','value']);
      assert.ok(v.plan&&msg.lock===v.experimentSHA256&&msg.id===v.observationId);
      const prior=v.forecastSHA256;
      read(topic,v,msg.value);
      v=view(topic);
      stage++;
      assert.equal(v.forecastSHA256,prior);
    }
    const out={index,arm,stage,status:v.status,plan:v.plan,lock:v.experimentSHA256,
      forecast:v.forecastSHA256,remaining:v.remaining};
    if(!stage){
      out.search=v.frozen.search;
      out.lessons=v.lessons;out.lessonSHA256=v.lessonSHA256;
      out.freeze=hash(v.frozen.families);
      if(!seen.has(out.freeze))out.families=v.frozen.families;
      seen.add(out.freeze);
    }
    if(!v.plan){
      validateProtocols(topic);
      out.meter=latest(topic).attempts.map(a=>({id:a.receipt.observationId,sha:a.sha256,
        value:a.receipt.result.value,cost:a.receipt.cost}));
      out.spent=v.spent;
      out.ranges=v.ranges;
      if(v.revision)out.revision=v.revision;
      if(v.advice)out.advice=v.advice;
      topics.set(arm,JSON.parse(JSON.stringify(topic)));
      stage=null;
    }
    process.stdout.write(JSON.stringify(out)+'\n');
  }
  assert.equal(stage,null);
}

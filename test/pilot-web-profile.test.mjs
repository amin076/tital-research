// Use the exact UI functions against small synthetic controls. No network or Firebase session.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const page=readFileSync(new URL('../web/index.html',import.meta.url),'utf8');
const inline=page.split('<script>')[1].split('</script>')[0];
const part=(from,to)=>inline.slice(inline.indexOf(from),inline.indexOf(to,inline.indexOf(from)));
const pilot={service:'tital',version:4,freeEngine:'local-extractive',deviceEngine:null,profiles:['free'],evidencePolicy:'document-v2'};
const normal={service:'tital',version:4,freeEngine:'flan-t5-small',deviceEngine:'gemini-nano',profiles:['free','economy','deep']};

function client(fetch){
 const select=()=>({dataset:{},value:'free',options:[],replaceChildren(){this.options=[];},onchange(){}});
 const main=select(),branch=select();
 const sandbox={document:{querySelectorAll:()=>[main,branch]},$:()=>main,
  element:(tag,label,parent)=>{const o={label};parent.options.push(o);return o;},
  window:{get LanguageModel(){assert.fail('Unexpected device access');}},endpoint:'https://example.org',
  AbortSignal,t:s=>s,fetch};
 const ui=vm.runInNewContext(part("let freeEngine=''",'function showTest(')+
  part('async function prepareDevice(','async function analyze(')+
  '\n;({setServiceModes,refreshServiceModes,prepareDevice,explain,resetServiceModes})',sandbox);
 return {main,branch,...ui};
}
test('web pilot handles server-only extraction without activating device or paid modes',async()=>{
 new vm.Script(inline);
 let count=0;
 const app=client(async(url,init)=>{
  count++;
  assert.equal(url,'https://example.org/health');
  assert.equal(init.cache,'no-store');assert.equal(init.credentials,'omit');assert.equal(init.redirect,'error');
  return Response.json(pilot);
 });
 app.setServiceModes(normal);
 app.branch.value='deep';
 const input={profile:'free'};
 assert.equal(await app.prepareDevice(input,{},new AbortController().signal),undefined);
 assert.equal(input.deviceSession,undefined);
 assert.match(app.explain('free'),/Server-side/);
 for(const el of [app.main,app.branch]){
  assert.deepEqual(el.options.map(o=>o.value),['free']);
  assert.equal(el.value,'free');
 }
 for(const profile of ['economy','deep'])await assert.rejects(app.prepareDevice({profile},{}),{code:'PROFILE_UNAVAILABLE'});
 assert.equal(count,3);
});
test('ordinary service retains paid choices and checks each requested profile explicitly',async()=>{
 const app=client(async()=>Response.json(normal));
 app.setServiceModes(normal);app.main.value='economy';
 assert.equal(await app.prepareDevice({profile:'economy'},{}),undefined);
 assert.equal(app.main.value,'economy');
 assert.deepEqual(app.branch.options.map(o=>o.value),normal.profiles);
 assert.match(app.explain('free'),/FLAN-T5/);
 app.resetServiceModes();
 assert.deepEqual(app.main.options.map(o=>o.value),['free']);
});
test('malformed, inconsistent and unavailable mode descriptions stop before research',async()=>{
 for(const body of [null,{}, {...pilot,version:3},{...pilot,deviceEngine:'gemini-nano'},
   {...pilot,profiles:['free','deep']},{...pilot,evidencePolicy:'unknown'},{...normal,profiles:['free','free']}]){
  const app=client(async()=>body?Response.json(body):new Response(null,{status:503}));
  app.setServiceModes(normal);
  await assert.rejects(app.prepareDevice({profile:'free'},{}),{code:'PROFILE_UNAVAILABLE'});
  assert.deepEqual(app.branch.options.map(o=>o.value),['free']);
 }
});
test('delayed health cannot restore modes after logout or a newer pilot response',async()=>{
 let resolve;
 const app=client(()=>new Promise(r=>{resolve=r;}));
 const first=app.refreshServiceModes();
 const finishFirst=resolve;
 const second=app.refreshServiceModes();
 resolve(Response.json(pilot));await second;
 finishFirst(Response.json(normal));await assert.rejects(first,{code:'PROFILE_UNAVAILABLE'});
 assert.match(app.explain('free'),/Server-side/);
 const third=app.refreshServiceModes();
 app.resetServiceModes();resolve(Response.json(normal));
 await assert.rejects(third,{code:'PROFILE_UNAVAILABLE'});
 assert.deepEqual(app.main.options.map(o=>o.value),['free']);
});

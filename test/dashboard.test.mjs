import {advance} from '../src/priority.mjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const snapshot=JSON.parse(readFileSync('web/market.json'));
const code=readFileSync('web/market.html','utf8').split('<script>')[1].split('</script>')[0].replace('__SNAPSHOT__',JSON.stringify(snapshot));
test('dashboard displays saved data, switches issuer, then fetches analysis',async()=>{
 const el=()=>({children:[],style:{},append(x){this.children.push(x)},replaceChildren(){this.children=[]},setAttribute(){}});
 const nodes={};let live=false;
 const document={documentElement:{dataset:{revision:'1234567890'}},createElement:el,getElementById:id=>nodes[id]??=el()};
 vm.runInNewContext(code,{document,setInterval(){},AbortSignal,fetch:async()=>live?Response.json({fields:{snapshot:{stringValue:JSON.stringify({...snapshot,program:advance(snapshot,null,Date.now()),analysis:[{ticker:'WDS',hypothesis:'Test',check:'Verify'}]})}}}):new Response('',{status:403})});
 await new Promise(resolve=>setImmediate(resolve));
 assert.match(nodes.status.textContent,/Saved/);assert.equal(nodes.cards.children.length,3);
 nodes.tabs.children[2].onclick();assert.match(nodes.name.textContent,/Woodside/i);
 live=true;await nodes.reload.onclick();assert.equal(nodes.question.textContent,'Test');assert.equal(nodes.check.textContent,'Verify');assert.ok(nodes.review.children.some(n=>n.textContent?.includes('Signed residual 350')));assert.equal(nodes.program.hidden,false);
});

test('BHP follow-up exposes the filing, overlap warning and open question',()=>{
 const s=structuredClone(snapshot);
 s.program=advance(s,null,Date.now());
 s.program=advance(s,s.program,Date.now()+300000);
 s.program=advance(s,s.program,Date.now()+600000);
 const el=()=>({children:[],style:{},append(x){this.children.push(x)},replaceChildren(){this.children=[]},setAttribute(){}});
 const nodes={};
 const document={documentElement:{dataset:{revision:'1234567890'}},createElement:el,getElementById:id=>nodes[id]??=el()};
 const script=readFileSync('web/market.html','utf8').split('<script>')[1].split('</script>')[0];
 vm.runInNewContext(script.replace('__SNAPSHOT__',()=>JSON.stringify(s)),{document,setInterval(){},AbortSignal,fetch:async()=>new Response('',{status:403})});
 nodes.tabs.children.find(x=>x.textContent==='BHP').onclick();
 const lines=nodes.review.children.flatMap(x=>[x,...x.children]);
 assert.ok(lines.some(x=>x.href?.endsWith('/000119312525185641/d941636d20f.htm')));
 assert.ok(lines.some(x=>x.textContent?.includes('Samarco is included')));
 assert.ok(lines.some(x=>x.textContent?.includes('Note 4')));
});

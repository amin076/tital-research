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

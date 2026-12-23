import test from 'node:test';
import assert from 'node:assert/strict';
import {controlCase} from '../evaluation/excerpt-control.mjs';
import {compareExcerpts} from '../evaluation/retention-trace.mjs';

function trial(){
  const quotes=['cup','red'];
  return {targets:quotes.map(text=>({sourceId:'a',text})),
    documents:[{text:'red\nfox\ncup',id:'a',before:['red','fox'],after:quotes,same:true}]};
}
test('joint coverage uses both assignments and includes repeated independent starts',()=>{
  for(const unit of ['line','word']){
    const r=controlCase(trial(),{unit,retain:false});
    assert.equal(r.pass,'2');
    assert.equal(r.total,'9');
    assert.equal(r.before,false);
    assert.equal(r.after,true);
    const fixed=controlCase(trial(),{unit,retain:true});
    assert.equal(fixed.probability,1/3);
  }
});
test('stable preserves an unchanged secondary and locks the primary by content',()=>{
  const c=trial(),doc=c.documents[0];
  doc.before=['red','cup'];
  assert.equal(controlCase(c,{unit:'word',retain:'stable'}).probability,1);
  c.targets[0].sourceId='b';
  assert.equal(controlCase(c,{unit:'word',retain:false}).probability,0);
  doc.same=false;
  assert.throws(()=>controlCase(c,{unit:'word',retain:true}));
});
test('overlapping targets in a single slot are dependent',()=>{
  const c=trial();
  c.documents[0]={text:'one two\nsix two',id:'a',before:[],after:['one two'],same:true};
  c.targets[0].text='one';
  c.targets[1].text='one two';
  assert.equal(controlCase(c,{unit:'line',retain:false}).probability,.5);
  c.documents[0].text='  one two';
  c.documents[0].after=['  one two'];
  assert.equal(controlCase(c,{unit:'line',retain:false}).degenerate,1);
});
test('observation cannot mutate extractor input or grading',()=>{
  const quote='essential phrase';
  const c={id:'s',gold:{requiredSpans:[{sourceId:'a',text:quote}]}};
  const raw={selections:[{sourceId:'a',selectedText:quote,excerpts:[quote]}]};
  let selected=0;
  const out=compareExcerpts(c,raw,()=>{selected++;return [{excerpt:quote}]},'bounded',row=>{
    assert.equal(selected,2);
    row.documents[0].after.splice(0);
    row.targets[0].text='changed';
  });
  assert.equal(out.after,true);
  assert.equal(c.gold.requiredSpans[0].text,quote);
});

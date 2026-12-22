import test from 'node:test';
import assert from 'node:assert/strict';
import {selectExcerpts,selectPassages,EXCERPT_BUDGET,PASSAGE_BUDGET} from '../src/director/retrieval.mjs';

const result='The amber turbine delivered 42 watts during the laboratory run.';
const caveat='Those readings were taken before the protective screen was attached.';
const distractor='Clouds drifted over the nearby hills on Monday.';
const query='What output did the amber turbine deliver?';
function documentAt(a,b,second=caveat){
  return Array.from({length:90},(_,i)=>'Section '+(i+1)+'\n'+(i===a?result:i===b?second:
    'The library catalogue for the amber turbine output report includes a detailed account of the order of photographs and the printing process. The archive number '+i+' refers to a folder used by the staff to store reference copies of the diagrams in chronological order.')).join('\n\n');
}
for(const [a,b] of [[8,86],[82,4],[35,66]])test('sparse measurement and condition survive at '+a+' and '+b,()=>{
  const source=documentAt(a,b), selected=selectPassages(source,query);
  assert.ok(source.length>PASSAGE_BUDGET && selected.text.length<=PASSAGE_BUDGET);
  const quotes=selectExcerpts(selected.text,query);
  assert.ok(quotes.length<=2 && quotes.every(q=>source.includes(q.text)&&q.text.length<=EXCERPT_BUDGET));
  for(const span of [result,caveat])assert.ok(quotes.some(q=>q.text.includes(span)),span);
});
test('compactness alone cannot bypass a rejection or establish relevance',()=>{
  const source=documentAt(10,77);
  assert.ok(!selectExcerpts(source,query,{accept:text=>!text.includes(caveat)}).some(q=>q.text.includes(caveat)));
  assert.deepEqual(selectExcerpts(source,'molybdenum conductivity'),[]);
  assert.ok(!selectExcerpts(documentAt(10,77,distractor),query).some(q=>q.text.includes(distractor)));
});

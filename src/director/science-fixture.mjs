// Scripted workflow exercise, not a scientific source or a language model.
const documents=[
 ['https://example.org/lab','At fixed 12 V, current fell from 4 A to 2 A when resistance doubled.'],
 ['https://example.com/repeat','An ideal resistor at constant voltage carried half the initial current after doubling its resistance.']
].map(([url,content])=>({url,content,title:'Simulated circuit experiment',publishDate:'2025-01-01'}));
export const scienceFixture={mode:'FIXTURE',domain:'GENERAL',async invoke(role,args){
 const [a,b]=args;
 const ids=xs=>xs.map(x=>x.id);
 const claim='With fixed terminal voltage, doubling ideal resistance halves current.';
 const jobs={
  plan:()=>({primary:"measured resistor current",challenge:"resistor nonlinearity counterexamples"}),
  search:()=>documents,fetch:()=>documents.find(x=>x.url===a.url),
  extract:()=>[{excerpt:b.content,interpretation:claim,strength:'HIGH',uncertainty:'Synthetic'}],
  pattern:()=>({pattern:'Inverse relationship',confounder:'Changing terminal voltage',ids:ids(a.evidence)}),
  theory:()=>({statement:claim,prediction:'Current halves',ratio:0.5,falsifier:'Ratio differs from half'}),
  alternative:()=>({rival:null}),
  design:()=>({sameConditions:true,distinct:false,test:'Repeat with voltage monitored',limitations:'No credible rival in this ideal model'}),
  claims:()=>[{text:claim,evidenceIds:ids(b),confidence:'HIGH',uncertainty:'Fixture only'}],
  verify:()=>({verdict:'SUPPORTED',reason:'Scripted illustration only',supportIds:ids(b),oppositionIds:[]}),
  audit:()=>({relevantIds:ids(a.evidence),consistent:true,independent:false,reason:'One simulated source family'}),
  reflect:()=>({lesson:'Check terminal voltage before comparing current ratios.',gaps:[{question:'How stable was the measured voltage?',importance:4,reason:'Control confounding',basedOnClaimIds:[]}],hypotheses:[]})
 };
 return {value:jobs[role](),tokens:0};
}};

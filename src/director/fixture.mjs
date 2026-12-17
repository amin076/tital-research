// Deterministic invented source documents; absolutely no real market data or AI.
const docs=[
 {url:'https://example.com/fictional/filing',title:'Fictional issuer filing',publishDate:'2025-01-15',content:'The fictional issuer reported revenue of 120 synthetic units versus 100 in the previous period. Management attributed the increase to volume growth.'},
 {url:'https://example.org/fictional/survey',title:'Fictional independent survey',publishDate:'2025-01-16',content:'The fictional issuer shipped the same number of units in both periods. Average prices increased by 20 percent. The survey reported revenue of 120 synthetic units.'}
];
export const directorFixture={
 mode:'FIXTURE',
 async search(){return docs.map(({url,title,publishDate})=>({url,title,publishDate}));},
 async fetch(src){return docs.find(d=>d.url===src.url);},
 async extract(q,d){return d.url.includes('filing')?[
   {excerpt:'The fictional issuer reported revenue of 120 synthetic units versus 100 in the previous period.',interpretation:'Reported revenue rose 20 percent in the invented data.',strength:'HIGH',uncertainty:'Fictional document'},
   {excerpt:'Management attributed the increase to volume growth.',interpretation:'Management asserts volume growth.',strength:'LOW',uncertainty:'Unverified fictional assertion'}
 ]:[{excerpt:'The fictional issuer shipped the same number of units in both periods. Average prices increased by 20 percent.',interpretation:'Invented survey suggests price rather than volume.',strength:'HIGH',uncertainty:'Fictional survey'},
   {excerpt:'The survey reported revenue of 120 synthetic units.',interpretation:'Invented survey reports the same revenue figure.',strength:'HIGH',uncertainty:'Fictional survey'}];},
 async claims(q,ev){
   const rev=ev.filter(e=>e.excerpt.includes('120 synthetic units'));
   const volume=ev.find(e=>e.excerpt.includes('Management attributed'));
   const rows=[];if(rev.length)rows.push({text:'Fictional sources report revenue of 120 synthetic units.',evidenceIds:rev.map(e=>e.id),confidence:'HIGH',uncertainty:'Invented data only'});
   if(volume)rows.push({text:'Volume growth caused the fictional revenue increase.',evidenceIds:[volume.id],confidence:'LOW',uncertainty:'Management attribution'});
   return rows;
 },
 async verify(c,ev){
   if(c.text.includes('Volume growth')){
      const counter=ev.find(e=>e.excerpt.includes('same number of units'));
      return counter?{verdict:'CONTRADICTED',reason:'Synthetic survey reports flat unit volume.',supportIds:[],oppositionIds:[counter.id]}:{verdict:'INSUFFICIENT',reason:'No counterevidence retrieved.',supportIds:[],oppositionIds:[]};
   }
   const support=ev.filter(e=>e.excerpt.includes('120 synthetic units'));
   return support.length?{verdict:'SUPPORTED',reason:'Fictional revenue reported consistently.',supportIds:support.map(e=>e.id),oppositionIds:[]}:{verdict:'INSUFFICIENT',reason:'No source retrieved.',supportIds:[],oppositionIds:[]};
 },
 async reflect(input){
   const contradicted=input.findings.find(f=>f.verdict==='CONTRADICTED');
   if(!contradicted||!input.maxItems)return {gaps:[],hypotheses:[]};
   return {gaps:[{question:'Is there independent evidence of the fictional issuer’s pricing and volume by segment?',reason:'Aggregate volume explanation is disputed; segment data missing.',importance:4,basedOnClaimIds:[contradicted.claimId]}],
      hypotheses:[{statement:'Volume growth caused the fictional revenue increase.',prediction:'Comparable units shipped should increase.',falsifier:'Flat or falling units shipped while prices increase.',question:'Test the fictional volume-driven growth hypothesis against unit and pricing data.',basedOnClaimIds:[contradicted.claimId]}]};
 }
};

// All figures and documents below are invented solely for deterministic testing.
const docs={
 'https://example.com/fixture/management':{title:'Synthetic management release',content:'For FY2025 revenue was AUD 120 million, compared with AUD 100 million in FY2024. Management attributes the entire increase to stronger customer demand.',publishDate:'2025-09-01'},
 'https://example.com/fixture/operations':{title:'Synthetic operational report',content:'For FY2025 units shipped were flat year on year. Average selling prices increased 20 percent. The reported revenue increase is explained by price rather than additional volume.',publishDate:'2025-09-02'}
};
export const fixture={
 async plan(){return [{question:'What drove the FY2025 revenue increase?',purpose:'Test the management explanation against operational data',priority:'HIGH'}];},
 async search(){return Object.entries(docs).map(([url,d])=>({url,title:d.title,publishDate:d.publishDate}));},
 async fetch(source){return {url:source.url,...docs[source.url]};},
 async extract(q,s){return s.url.endsWith('management')?[{excerpt:'For FY2025 revenue was AUD 120 million, compared with AUD 100 million in FY2024.',interpretation:'Reported revenue increased by 20 percent.',strength:'HIGH',uncertainty:'Management release; fictional fixture.'},{excerpt:'Management attributes the entire increase to stronger customer demand.',interpretation:'Management asserts a demand-driven increase.',strength:'LOW',uncertainty:'This is management attribution, not proof.'}]:[{excerpt:'For FY2025 units shipped were flat year on year. Average selling prices increased 20 percent.',interpretation:'Reported unit volumes were flat while prices increased.',strength:'HIGH',uncertainty:'Operational report; fictional fixture.'}];},
 async claims(q,ev){return [{text:'Reported FY2025 revenue was 20 percent higher than FY2024.',evidenceIds:[ev[0].id],confidence:'HIGH',uncertainty:'Reported figure, not an audited real-world fact.'},{text:'The revenue increase was entirely driven by greater sales volume.',evidenceIds:[ev[1].id],confidence:'LOW',uncertainty:'Management attribution needs independent corroboration.'}];},
 async verify(c,ev){return c.text.includes('entirely')?{verdict:'CONTRADICTED',reason:'Operational evidence reports flat unit volume and higher prices.',supportIds:[],oppositionIds:[ev[2].id]}:{verdict:'SUPPORTED',reason:'120 / 100 - 1 equals 20 percent.',supportIds:[ev[0].id],oppositionIds:[]};}
};

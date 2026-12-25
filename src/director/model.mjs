import { randomUUID } from 'node:crypto';
export const id = prefix => `${prefix}-${randomUUID()}`;
export const norm = text => text.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
export const iso = ms => new Date(ms).toISOString();
export const DAY = 86400000;
export const STRATEGIES = ['primary', 'challenge', 'comparative'];
export const DEFAULT_POLICY = Object.freeze({
  dailyCalls: 120, callsPerTask: 48, tasksPerTick: 3, maxCompanies: 100,
  maxGapsPerCompany: 40, maxHypothesesPerCompany: 20, maxAttempts: 3,
  retryMinutes: 30, unresolvedDays: 3, refreshDays: 14, minGapDays: 1,
  maxSources: 3, maxReflectionItems: 3, maxRuns: 200
});
const bounds = {
  dailyCalls:[1,10000], callsPerTask:[1,200], tasksPerTick:[1,20], maxCompanies:[1,500],
  maxGapsPerCompany:[1,5000], maxHypothesesPerCompany:[0,2500], maxAttempts:[1,10],
  retryMinutes:[1,1440], unresolvedDays:[1,365], refreshDays:[1,365], minGapDays:[1,365],
  maxSources:[1,8], maxReflectionItems:[0,8], maxRuns:[1,2000]
};
export function policy(overrides = {}) {
  if (!overrides || typeof overrides !== 'object' || Array.isArray(overrides)) throw new Error('Invalid policy');
  const result = {...DEFAULT_POLICY, ...overrides};
  for (const [k, v] of Object.entries(result)) {
    const limits = bounds[k];
    if (!limits || !Number.isInteger(v) || v < limits[0] || v > limits[1]) throw new Error(`Invalid policy ${k}`);
  }
  return result;
}
export function textField(value, field, max=500) {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > max) throw new Error(`Invalid ${field}`);
  return value.trim();
}
const baseline = [
  ['What are the most recent reported revenue, operating profit, cash flow and their principal drivers?', 5],
  ['What are the liquidity, leverage, debt maturity and capital allocation risks?', 5],
  ['What are the disclosed segments, competitive position and demand indicators?', 4],
  ['Which management assumptions or key risks could be contradicted by independent evidence?', 5],
  ['What recent filing, regulatory, or industry developments materially change the company outlook?', 4]
];
export function createDirector({mode='FIXTURE', limits={}, now=Date.now()}={}) {
  if (!['LIVE','FIXTURE'].includes(mode)) throw new Error('Invalid research mode');
  return {schemaVersion:1, mode, createdAt:iso(now), policy:policy(limits), companies:[], runs:[],
    usage:{}, paused:false, events:[]};
}
export function event(state, type, detail, now) {
  state.events.push({at:iso(now),type,...detail});
  if (state.events.length > 1000) state.events.splice(0,state.events.length-1000);
}
export function validateState(s) {
  if (!s || s.schemaVersion!==1 || !['LIVE','FIXTURE'].includes(s.mode) || !Array.isArray(s.companies) || !Array.isArray(s.runs) || !s.usage || !Array.isArray(s.events)) throw new Error('Unknown or invalid director state');
  policy(s.policy);
  if(s.scientificControls!==undefined){
    const controls=s.scientificControls;
    if(!controls||typeof controls!=='object'||Array.isArray(controls)||controls.schemaVersion!==1||
      typeof controls.requireReviewedLineage!=='boolean'||Object.keys(controls).some(key=>!['schemaVersion','requireReviewedLineage'].includes(key)))
      throw Error('Invalid scientific controls; restore explicit versioned boolean settings');
  }
  return s;
}
export function addGap(state, company, input, now) {
  const question=textField(input.question,'question');
  const normalized=norm(question);
  if (!normalized) throw new Error('Question must contain letters or digits');
  const target=input.origin==='MEMORY_CORRECTION'&&input.reviewTargetId?textField(input.reviewTargetId,'memory target',160):null;
  const key=target?normalized+'|memory:'+target:normalized;
  const existing=company.gaps.find(g=>g.key===key);
  if (existing) return null;
  if (company.gaps.length>=state.policy.maxGapsPerCompany) return null;
  const importance=input.importance??3;
  if (!Number.isInteger(importance)||importance<1||importance>5) throw new Error('Invalid importance');
  const gap={id:id('GAP'),key,question,reason:textField(input.reason??'Coverage baseline','reason'),importance,
    origin:input.origin??'BASELINE', parentRunId:input.parentRunId??null, basedOnClaimIds:input.basedOnClaimIds??[], hypothesisId:input.hypothesisId??null,
    status:'UNKNOWN',createdAt:iso(now),dueAt:iso(input.dueAt??now),lastAttemptAt:null,attempts:0,failures:0,runIds:[],...(target?{reviewTargetId:target}:{})};
  company.gaps.push(gap); return gap;
}
export function addCompany(s,input,now=Date.now()) {
  validateState(s);
  if(s.domain==='GENERAL')throw Error('Financial adapters disabled');
  const name=textField(input.name,'company name',160);
  const ticker=textField(input.ticker,'ticker',32).toUpperCase();
  const market=textField(input.market,'market',40).toUpperCase();
  const key=`${norm(market)}:${norm(ticker)}`;
  if (!norm(market)||!norm(ticker)) throw new Error('Market and ticker must contain letters or digits');
  if (s.companies.some(c=>c.key===key)) throw new Error('Company already tracked');
  if (s.companies.length>=s.policy.maxCompanies) throw new Error('Company limit reached');
  const company={id:id('CO'),key,name,ticker,market,active:true,lastAttemptAt:null,gaps:[],hypotheses:[],
    knowledge:[],documentHashes:[],strategies:Object.fromEntries(STRATEGIES.map(x=>[x,{attempts:0,novelDocuments:0,novelClaims:0,failures:0}])),sources:{}};
  s.companies.push(company);
  for(const [question,importance] of baseline) addGap(s,company,{question,importance},now);
  event(s,'COMPANY_ADDED',{companyId:company.id},now); return company;
}
export function priority(gap,now) {
  const waiting=Math.max(0,(now-Date.parse(gap.dueAt))/DAY);
  const uncertainty={UNKNOWN:4,CONTESTED:5,PARTIAL:3,PROVISIONAL:1,FAILED:2}[gap.status]??0;
  return gap.importance*4+uncertainty+(gap.hypothesisId?8:0)+Math.min(10,waiting)-Math.min(4,gap.failures);
}
export function selectTask(s,now,excluded=new Set()) {
  // Round robin by oldest last activity, then information need within the company.
  const due=(c,g)=>!excluded.has(g.id)&&!g.supervisorResolved&&!g.memoryHold&&!['PENDING','REJECTED'].includes(g.admission)&&Date.parse(g.dueAt)<=now&&
    (g.origin!=='MEMORY_CORRECTION'||c.autonomy?.queue.some(row=>row.gapId===g.id&&row.status==='PENDING'));
  const candidates=s.companies.filter(c=>c.active&&c.gaps.some(g=>due(c,g)));
  candidates.sort((a,b)=>(Date.parse(a.lastAttemptAt??'1970-01-01')-Date.parse(b.lastAttemptAt??'1970-01-01'))||a.key.localeCompare(b.key));
  const chosen=candidates[0]; if(!chosen)return null;
  const gaps=chosen.gaps.filter(g=>due(chosen,g)).sort((a,b)=>priority(b,now)-priority(a,now)||a.createdAt.localeCompare(b.createdAt)||a.id.localeCompare(b.id));
  return {company:chosen,gap:gaps[0]};
}
export function chooseStrategy(company,gap) {
  if(gap.hypothesisId||gap.status==='CONTESTED')return 'challenge';
  // Explore all three approaches, then prefer observed novelty per attempt. This
  // optimizes information gain, NOT factual accuracy or portfolio returns.
  const stats=company.strategies;
  const unseen=STRATEGIES.find(x=>stats[x].attempts===0); if(unseen)return unseen;
  const total=STRATEGIES.reduce((n,k)=>n+stats[k].attempts,0);
  const score=k=>(stats[k].novelDocuments+2*stats[k].novelClaims-stats[k].failures
    +2*(stats[k].approved??0)-3*(stats[k].rejected??0))/stats[k].attempts+Math.sqrt(2*Math.log(total)/stats[k].attempts);
  return [...STRATEGIES].sort((a,b)=>score(b)-score(a)||STRATEGIES.indexOf(a)-STRATEGIES.indexOf(b))[0];
}

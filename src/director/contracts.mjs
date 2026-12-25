import {z} from 'zod';
const text=z.string().trim().min(1).max(500);
const ids=z.array(z.string().min(1).max(128)).max(64);
const level=z.enum(['LOW','MEDIUM','HIGH']);
const object=z.strictObject;
const idea={statement:text,prediction:text,falsifier:text};
const theory=object({...idea,ratio:z.number().nullable()});
const site={url:z.url({protocol:/^https$/}),publishDate:z.iso.date().nullable()};
const claim=object({text,evidenceIds:ids.min(1),confidence:level,uncertainty:text.nullable()});
const localClaims=z.array(claim).min(1).max(8);
export const contracts={
  plan:object({primary:text.max(180),challenge:text.max(180)}),
  search:z.array(object({...site,title:z.string().min(1),providerSearchId:z.string().nullable().optional(),content:z.string().optional()})).max(8),
  fetch:object({...site,content:z.string().min(1).max(500000),title:z.string().optional(),providerRequestId:z.string().nullable().optional()}),
  extract:z.array(object({excerpt:z.string().min(10).max(8000),interpretation:text,strength:level,uncertainty:text.nullable()})).max(4),
  pattern:object({pattern:text,confounder:text,ids:ids.min(1)}),
  theory,alternative:object({rival:theory.nullable()}),
  design:object({sameConditions:z.boolean(),distinct:z.boolean(),test:text,limitations:text}),
  claims:z.array(claim).min(1).max(3),
  verify:object({verdict:z.enum(['SUPPORTED','CONTRADICTED','MIXED','INSUFFICIENT']),reason:text,supportIds:ids,oppositionIds:ids}),
  audit:object({consistent:z.boolean(),independent:z.boolean(),relevantIds:ids,reason:text}),
  reflect:object({lesson:text,gaps:z.array(object({question:text,importance:z.int().min(1).max(5),reason:text,basedOnClaimIds:ids})).max(8),
    hypotheses:z.array(object({...idea,question:text,basedOnClaimIds:ids.min(1)})).max(8)})
};
export function validated(role,value){
  const result=contracts[role]?.safeParse(value);
  if(!result?.success)throw Error('Invalid structured response for '+role);
  return result.data;
}
// Locally quoted findings do not consume a generation call. Preserve accepted
// excerpts up to the core's existing eight-claim limit; model output stays at3.
export function validatedLocal(role,value){
  if(role!=='claims')return validated(role,value);
  const result=localClaims.safeParse(value);
  if(!result.success)throw Error('Invalid structured local response for '+role);
  return result.data;
}

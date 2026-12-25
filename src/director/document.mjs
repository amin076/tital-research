// Optional local interpretation of an already verified text snapshot.
// All spans are half-open UTF-16 offsets into that exact string. No generated
// sentence is admissible as a source quotation.
import {createHash} from 'node:crypto';
import {isDeepStrictEqual} from 'node:util';
import {decimal,metrics,quantity,proseQuantity,words,includesPhrase,digits} from './quantity.mjs';
import {EXCERPT_BUDGET,PASSAGE_BOUNDARY} from './retrieval.mjs';

const hash=s=>createHash('sha256').update(s).digest('hex');
const rejected=reason=>({status:'ABSTAIN',reason});
const unsafe=s=>/(?:ignore|disregard|override)\b.{0,80}\binstructions?|previous prompt|system prompt|دستورالعمل.{0,32}نادیده|https?:\/\/|<\/?[a-z]|[\u202a-\u202e\u2066-\u2069]/iu.test(s)||s.includes('[passage boundary]');
const forecast=/\b(?:predicted|expected|projected|forecast|proposed|planned|estimated target|modelled|simulated|target|aims?|would|will|plan to|predicts?)\b|پیش[ ‌]بینی|پیشنهاد|قرار است|شبیه[ ‌]سازی/iu;
const denied=/\b(?:not|never|no|neither|withdrawn|invalid|invalidated|retracted|superseded|discarded|unmeasured)\b|نشد|نبود|نیست|نگرفت|نشده|باطل|پس گرفته/iu;
const withdrawn=/\b(?:withdrawn|invalidated|retracted|superseded|discarded|erratum|correction)\b|اصلاحیه|باطل|پس گرفته/iu;
const limitation=/\b(?:excludes?|excluded|unusable|limited|only|however|except|blocked|uncalibrated|unreliable|during|applies to|apply to|caveat|restricted|uncertain|without|not|bias|failed|despite)\b|فقط|تنها|حذف|محدود|با این حال|مگر|نشد/iu;
const unobserved=/\b(?:not|never) (?:actually )?(?:observed|measured|recorded|tested|collected)\b|اندازه[ ‌]گیری نشد|ثبت نشد/iu;
function requestedCondition(query){
  const phrase=/\bunder (?:the )?([^?.,]{1,60}?) conditions?\b/iu.exec(query)??/در شرایط (.+?)(?: چقدر| چه | بود|[؟?]|$)/u.exec(query);
  return phrase?words(phrase[1]):null;
}
const span=(start,end)=>({start,end});
// A fiscal year is a condition, not an instrument identifier. Avoid
// mistaking a serial number, a quantity or a publication date for a year.
const yearPattern=/(?<![\p{L}\p{N}_-])(?:(?:FY\s*|(?:fiscal|financial) year\s+|سال مالی\s+)(20\d\d)|(?:(?:in|during|for)\s+(?:the\s+)?(?:calendar\s+)?|(?:calendar )?year\s+|سال\s+|در\s+)(20\d\d))(?![\p{L}\p{N}_])/giu;
const refs=text=>[...new Set(digits(text).replace(yearPattern,' ').match(/(?<![\p{L}\p{N}])\p{L}{1,10}[-_]?\d{1,9}(?![\p{L}\p{N}])/gu)??[])];
function periods(text){
  return [...new Set([...digits(text).matchAll(yearPattern)].map(m=>m[1]?'FY'+m[1]:m[2]))];
}
function ambiguousPeriod(text){
  return /(?<![\p{L}\p{N}_-])(?:FY\s*)?20\d\d\s*(?:[-–—/]|(?:to|and|or|تا|و)\s+(?:FY\s*)?\d)|\b(?:before|after|since|until|between|through)\s+(?:FY\s*)?20\d\d/iu.test(digits(text));
}
function periodCell(label,value){
  const raw=digits(value.trim());
  if(/^20\d\d$/u.test(raw))return (['fiscal year','financial year','سال مالی'].includes(words(label))?'FY':'')+raw;
  return /^(?:FY\s*|(?:fiscal|financial) year\s+|سال مالی\s+)20\d\d$/iu.test(raw)?'FY'+raw.slice(-4):null;
}
const annualLabels=new Set(['period','year','fiscal year','financial year','سال مالی','سال','دوره']);

// Restrict monetary readings to a single named issuer, a fiscal year and
// an exact column with an explicit USD scale. Never infer currency from "$".
const accountSubject=t=>['name','issuer','ticker'].includes(words(t));
const accounts=new Map([['revenue','revenue'],['net operating cash flows','operatingCashFlow'],
  ['profit after taxation','profitAfterTax']]);
function accountQuery(text){
  const m=/^what (?:was|were) ([A-Z][A-Z0-9.]{1,11})(?:['’]s)? (revenue|net operating cash flows|profit after taxation) (?:in|for) FY\s*20\d\d\??$/iu.exec(digits(text.trim()));
  return m?{issuer:m[1].toUpperCase(),metric:accounts.get(m[2].toLowerCase())}:null;
}
function accountColumn(text){
  const m=/^([a-z ]+)\(([^()]+)\)$/iu.exec(text);
  if(!m||!['USD','US$M','USD million'].includes(m[2]))return null;
  const metric=accounts.get(m[1].trim().toLowerCase());
  return metric?{metric,header:text,unit:m[2]}:null;
}
function accountValue(text,metric,unit){
  const raw=text.trim();
  if(!/^\(?-?(?:\d{1,18}|\d{1,3}(?:,\d{3}){1,5})(?:\.\d{1,6})?\)?$/u.test(raw))return null;
  if(raw.startsWith('(')!==raw.endsWith(')')||raw.startsWith('(-'))return null;
  const amount=raw.replaceAll(',','').replace('(','-').replace(')','');
  const canonical=decimal(amount,unit==='USD'?0:6);
  return {metric,raw,sourceUnit:unit,relation:'=',canonical,unit:'USD',uncertainty:null};
}
function linesOf(text){
  const rows=[];
  let fence=null;
  for(const m of text.matchAll(/[^\r\n]+/gu)){
    const raw=m[0].trim(),start=m.index+m[0].indexOf(raw);
    if(!raw)continue;
    const mark=/^(?:~~~|\x60\x60\x60)/u.exec(raw)?.[0];
    if(mark){fence=fence===mark?null:fence??mark;continue;}
    rows.push({raw,start,end:start+raw.length,blocked:!!fence});
  }
  return rows;
}
const consecutive=(a,b,content)=>!!b&&/^[ \t]*(?:\r\n?|\n)[ \t]*$/u.test(content.slice(a.end,b.start));
const dataFormat=s=>s.includes('|')?'pipe':s.includes('\t')?'tsv':s.includes(',')?'csv':null;
const safeField=t=>t.length<=220&&!unsafe(t)&&!/^(?:[=+@]|-\D)/u.test(t);
function fields(line,style){
  if(!line||line.blocked||line.raw.length>4096||unsafe(line.raw))return null;
  let s=line.raw;
  if(style==='pipe'){
    if(s.includes('\\|'))return null;
    if(s.startsWith('|'))s=s.slice(1);
    if(s.endsWith('|'))s=s.slice(0,-1);
  }
  const sep=style==='pipe'?'|':style==='tsv'?'\t':',';
  const out=[];
  if(style!=='csv')out.push(...s.split(sep).map(t=>t.trim()));
  else{
    // Strict, single-line CSV. Quoted commas and doubled quotes are data.
    let i=0;
    do{
      let item='';
      if(s[i]==='"'){
        i++;
        while(i<s.length){
          if(s[i]==='"'&&s[i+1]!=='"')break;
          if(s[i]==='"')i++;
          item+=s[i++];
        }
        if(s[i++]!=='"'||i<s.length&&s[i]!==',')return null;
      }else{
        while(i<s.length&&s[i]!==','){if(s[i]==='"')return null;item+=s[i++];}
      }
      out.push(item.trim());
    }while(i++<s.length);
  }
  return out.length>=2&&out.length<=40?out:null;
}

const subjectFields=new Set(['id','name','sample','sample id','specimen','device','instrument','site','station','material','group','sensor','label','شناسه','نام','نمونه','دستگاه','ایستگاه','حسگر','ماده']);
const dimensions=new Set(['year','period','phase','time','condition','season','trial','mode','date','state','setting','شرایط','سال','حالت','دوره','تاریخ','فصل','مرحله']);
const isSubject=t=>subjectFields.has(words(t));
function columnInfo(text,metric){
  const unit=/\(([^()]+)\)\s*$|\[([^\[\]]+)\]\s*$/u.exec(text);
  const label=unit?text.slice(0,unit.index).trim():text;
  const terms=metrics(label);
  if(!terms.includes(metric)||forecast.test(label))return null;
  if(terms.length!==1||denied.test(label)||/\b(?:error|uncertainty|change|delta|ratio|deviation|limit)\b|خطا|تغییر|نسبت/iu.test(label))return {invalid:true};
  return {header:text,unit:unit?.[1]??unit?.[2]??''};
}

function tables(doc,ctx){
  const {lines,content}=doc,{metric,question,subjects}=ctx;
  const found=[];
  let structured=false;
  const sections=[];
  for(let i=0;i<lines.length;i++){
    const title=lines[i];
    const depth=!title.blocked&&/^(#{1,6})\s/u.exec(title.raw)?.[1].length;
    if(depth){
      sections.length=depth;
      sections[depth-1]=title.raw;
      continue;
    }
    const style=dataFormat(title.raw);
    if(!style||title.blocked)continue;
    const headers=fields(title,style);
    const subjectColumn=ctx.account?accountSubject:isSubject;
    if(!headers||!headers.some(subjectColumn))continue;
    structured=true;
    const columns=headers.map(h=>{
      if(!ctx.account)return columnInfo(h,metric);
      const column=accountColumn(h);
      return column?.metric===metric?column:null;
    });
    const selected=columns.flatMap((v,j)=>v?[j]:[]);
    if(!selected.length)continue;
    const ids=headers.flatMap((v,j)=>subjectColumn(v)?[j]:[]);
    const conditions=headers.flatMap((v,j)=>dimensions.has(words(v))||annualLabels.has(words(v))?[j]:[]);
    const years=conditions.filter(j=>annualLabels.has(words(headers[j])));
    if(selected.length!==1||ids.length!==1||columns[selected[0]].invalid||
       new Set(headers.map(words)).size!==headers.length||!headers.every(safeField))
      return rejected('AMBIGUOUS_HEADER');
    if(ctx.account&&(years.length!==1||headers.some((v,j)=>j!==ids[0]&&j!==years[0]&&!accountColumn(v))))
      return rejected('UNRESOLVED_ACCOUNT_CONTEXT');
    const col=selected[0],key=ids[0],format=columns[col];
    let pos=i+1;
    if(style==='pipe'){
      const bar=fields(lines[pos],style);
      if(!consecutive(title,lines[pos],content)||!bar||bar.length!==headers.length||
        !bar.every(x=>/^:?-{3,}:?$/u.test(x)))return rejected('MISSING_SEPARATOR');
      pos++;
    }
    const caption=lines[i-1];
    const captioned=caption&&!caption.blocked&&/^(?:#{1,6}\s|Table\s|جدول\s)/iu.test(caption.raw);
    const latest=[],otherConditions=[];
    const context=[...sections,captioned?caption.raw:''].join(' ');
    for(;pos<lines.length&&consecutive(lines[pos-1],lines[pos],content);pos++){
      const row=lines[pos];
      if(/^(?:#{1,6}\s|\[[^\]]+\]\s)/u.test(row.raw))break;
      if(dataFormat(row.raw)!==style&&!row.raw.includes(style==='pipe'?'|':style==='tsv'?'\t':','))break;
      const values=fields(row,style);
      if(!values||values.length!==headers.length)return rejected('MALFORMED_TABLE');
      const subject=values[key];
      if(!subject||!(subjects.length?subjects.includes(digits(subject)):includesPhrase(question,words(subject))))continue;
      const constraints=conditions.map(j=>({label:headers[j],value:values[j]}));
      const yearMatches=!ctx.period||years.length===1&&periodCell(headers[years[0]],values[years[0]])===ctx.period;
      const other=constraints.filter(x=>!ctx.period||!annualLabels.has(words(x.label)));
      if(!yearMatches||!other.every(x=>x.value&&includesPhrase(question,words(x.value)))||
          ctx.condition&&!constraints.some(x=>words(x.value)===ctx.condition)){
        otherConditions.push(span(row.start,row.end));
        continue;
      }
      if(!values.every(safeField)||values.some(v=>denied.test(v))||
         forecast.test(context)||denied.test(context)||withdrawn.test(context)||unsafe(context))
        return rejected('UNTRUSTED_ROW');
      const m=/\s*(\[\^?[\p{L}\p{N}]{1,16}\])$/u.exec(values[col]);
      const raw=m?values[col].slice(0,m.index):values[col];
      const result=ctx.account?accountValue(raw,metric,format.unit):quantity(raw,metric,format.unit);
      if(!result)return rejected('MISSING_OR_INCOMPATIBLE_VALUE');
      const fact={kind:'TABLE',subject,conditions:constraints,...result,header:headers[col],
        row:pos-i-(style==='pipe'?1:0),column:col+1,format:style};
      latest.push({fact,parts:[span(title.start,title.end),span(row.start,row.end)],marker:m?.[1]});
    }
    if(latest.length>1)return rejected('AMBIGUOUS_ROWS');
    for(const item of latest){
      if(item.marker){
        const notes=[];
        for(let n=pos;n<lines.length&&/^\[[^\]]+\]/u.test(lines[n].raw);n++){
          const note=lines[n];
          if(note.raw.startsWith(item.marker))notes.push(note);
        }
        if(notes.length!==1||notes[0].blocked||unsafe(notes[0].raw)||
          withdrawn.test(notes[0].raw)||unobserved.test(notes[0].raw)||forecast.test(notes[0].raw)||notes[0].raw.length<=item.marker.length+1)
          return rejected('UNRESOLVED_FOOTNOTE');
        const note=notes[0];
        item.parts.push(span(note.start,note.end));
        item.fact.note=note.raw;
      }
      // Check the following note block and the first plain paragraph for an
      // explicit reversal, even when a marker was omitted from the cell.
      for(let n=pos;n<lines.length;n++){
        const tail=lines[n];
        if(tail.blocked||/^#{1,6}\s/u.test(tail.raw))break;
        const ids=refs(tail.raw);
        if((!ids.length||ids.includes(digits(item.fact.subject)))&&
            (withdrawn.test(tail.raw)||unobserved.test(tail.raw)))return rejected('REVIEW_CORRECTION');
        if(!/^\[[^\]]+\]/u.test(tail.raw))break;
      }
      found.push({...item,avoid:otherConditions});
    }
    i=pos-1;
  }
  return {structured,found};
}

// Only explicit qualitative observations. In particular "no evidence of a
// rise" is not evidence of a fall, and "no detected change" is not equality.
const directional=/\b(?:direction|trend|rise|fall|increase|decrease|change[ds]?|higher|lower)\b|روند|جهت تغییر|افزایش|کاهش|چه تغییری/iu;
function direction(text){
  if(/\b(?:may|might|could|expected|if|assume|potentially|suggests?|no evidence|not measured|uncertain|insignificant)\b|شاید|ممکن|نشد.{0,20}اندازه/iu.test(text))return null;
  const unchanged=/\b(?:no (?:detectable|significant|measurable|observed) change|remained unchanged)\b|تغییر (?:معنادار|محسوس)ی? (?:مشاهده|ثبت) نشد/iu.test(text);
  const increase=/\b(?:rose|increased|grew|was higher)\b|افزایش یافت|بیشتر شد/iu.test(text);
  const decrease=/\b(?:fell|declined|decreased|was lower)\b|کاهش یافت|کمتر شد/iu.test(text);
  if(Number(increase)+Number(decrease)+Number(unchanged)!==1||!unchanged&&denied.test(text))return null;
  if(/\b(?:rate of|uncertainty in|error in|limit for)\b|نرخ تغییر|خطای/iu.test(text))return null;
  return unchanged?'NO_CHANGE_DETECTED':increase?'INCREASE':'DECREASE';
}

// A section boundary resets the active subject. A sentence inherits a
// heading, not a previously mentioned subject from another paragraph.
const sentence=new Intl.Segmenter('en',{granularity:'sentence'});
const asserted=/\b(?:was|were|is|are|recorded|observed|measured|reached|averaged|returned|found|reported|yielded|equalled|equals)\b|شد|بود|است|برابر|ثبت|اندازه/iu;
function prose(doc,ctx){
  const found=[];
  let heading=null,active=null,displaced=false;
  const hierarchy=[];
  const avoid=[];
  for(const line of doc.lines){
    if(line.blocked){active=null;continue;}
    if(/^#{1,6}\s+/u.test(line.raw)){
      const depth=line.raw.match(/^#+/u)[0].length;
      while(hierarchy.length&&hierarchy.at(-1).depth>=depth)hierarchy.pop();
      hierarchy.push({...line,depth});
      displaced=false;
      heading=hierarchy.findLast(x=>refs(x.raw).length)??line;
      active=null;
      continue;
    }
    if(line.raw.includes('|')||line.raw.includes('\t')){active=null;continue;}
    const head=heading?.raw??'';
    const branch=hierarchy.map(h=>h.raw).join(' ');
    for(const chunk of sentence.segment(line.raw)){
      const text=chunk.segment.trim();
      const start=line.start+chunk.index+chunk.segment.indexOf(text);
      const local=refs(text),ids=local.length?local:refs(head);
      const subject=ctx.subjects[0];
      if(local.length)displaced=local.length!==1||local[0]!==subject;
      // Only a qualification or reversal may refer back to an unheaded
      // observation. A new measurement still needs its own subject or heading.
      const followUp=active&&!local.length&&!ids.length;
      if(!followUp&&(displaced||ids.length!==1||ids[0]!==subject)){active=null;continue;}
      if(unsafe(text)||unsafe(branch))return rejected('UNSAFE_CONTEXT');
      if(withdrawn.test(text)||withdrawn.test(branch))return rejected('REVIEW_CORRECTION');
      const range=span(start,start+text.length);
      if(forecast.test(text)||forecast.test(branch)||/[?؟]$/u.test(text)){
        avoid.push(range);active=null;continue;
      }
      if(active&&unobserved.test(text))
        return rejected('DENIED_OBSERVATION');
      const names=metrics(text);
      const fromHead=!names.length&&metrics(head).length===1&&metrics(head)[0]===ctx.metric;
      if(!followUp&&(fromHead||names.includes(ctx.metric)&&names.length===1)){
        const trend=ctx.trend?direction(text):null;
        const result=ctx.trend?null:asserted.test(text)&&!denied.test(text)&&
          !directional.test(text)&&!/\b(?:might|may|could|if|assuming|suggests|assumed|approximately|uncertainty|error)\b|احتمال|اگر|حدود/iu.test(text)?
          proseQuantity(text,ctx.metric):null;
        if((result||trend)&&(!ctx.condition||includesPhrase(words(text),ctx.condition))){
          const years=ctx.period?periods(text):[];
          if(ctx.period&&(years.length!==1||years[0]!==ctx.period||ambiguousPeriod(text))){active=null;avoid.push(range);continue;}
          const parts=[];
          if(!local.length||fromHead)parts.push(span(heading.start,heading.end));
          parts.push(range);
          const fact=result?{kind:'PROSE',...result}:{kind:'DIRECTION',metric:ctx.metric,direction:trend};
          active={parts,avoid,fact:{...fact,subject,conditions:ctx.period?[{label:'Period',value:ctx.period}]:[],statement:text}};
          found.push(active);
          continue;
        }
      }
      if(active&&limitation.test(text)){
        active.parts.push(range);
        active.fact.note=[active.fact.note,text].filter(Boolean).join(' ');
        continue;
      }
      active=null;
    }
  }
  return found;
}

// A heading, observation and note may use only two actual source slices.
// Never concatenate them to fabricate a continuous quotation.
function pack(content,parts,avoid=[]){
  const ok=({start,end})=>!avoid.some(r=>r.start<end&&r.end>start)&&end-start>=10&&end-start<=EXCERPT_BUDGET&&
    !unsafe(content.slice(start,end))&&!/~~~|\x60\x60\x60/u.test(content.slice(start,end));
  if(parts.length<=2&&parts.every(ok))return parts;
  const ways=[];
  for(let k=1;k<parts.length;k++){
    const left=span(parts[0].start,parts[k-1].end),right=span(parts[k].start,parts.at(-1).end);
    if(ok(left)&&ok(right))ways.push([left,right]);
  }
  if(!ways.length){
    const whole=span(parts[0].start,parts.at(-1).end);
    return ok(whole)?[whole]:null;
  }
  const cost=spans=>spans.reduce((s,p)=>s+p.end-p.start,0);
  return ways.sort((a,b)=>cost(a)-cost(b))[0];
}
function describe(fact,persian){
  if(fact.kind==='DIRECTION')return [fact.subject,fact.statement,fact.note].filter(Boolean).join(persian?'، ':' · ');
  const value=(fact.relation==='='?'':fact.relation+' ')+fact.canonical+
    (fact.uncertainty===null?'':' ± '+fact.uncertainty)+' '+fact.unit;
  const conditions=fact.conditions.map(x=>x.label+' '+x.value);
  const label=fact.header??fact.statement;
  const component=fact.kind==='TABLE'?label+' = '+fact.raw:label;
  return [fact.subject,...conditions,component,'→ '+value,fact.note].filter(Boolean).join(persian?'، ':' · ');
}

// Questions about provenance, applicability, corrections or experimental
// design need the source narrative, often including incompatible versions.
// Leave those to evidence retention. Never downgrade a failed value lookup
// to an unverified numeric guess.
const contextQuery=/\b(?:why|whether|explain|applicability|validity|replication|correction|corrected|revision|revised|amended|retracted|superseded|limitations?|which conditions?|what conditions?|under what|under which|how was|how were|hold (?:at|for|under)|apply (?:at|to|under))\b|چرا|چگونه|آیا|چه شرایط|کدام شرایط|چه زمانی|اصلاح[ ‌]?(?:یه|شده|شد)|بازنگری|ابطال|محدودیت|تکرارپذیری/iu;
export function readDocument(content,query){
  const account=accountQuery(query);
  const names=account?[account.metric]:metrics(query);
  const years=periods(query);
  const subjects=account?[account.issuer]:refs(query);
  const fallback={status:'FALLBACK',reason:'UNSTRUCTURED'};
  if(!names.length)return fallback;
  if(contextQuery.test(query))return {status:'FALLBACK',reason:'CONTEXT_QUESTION'};
  if(years.length>1||ambiguousPeriod(query))return rejected('AMBIGUOUS_PERIOD');
  if(names.length!==1||subjects.length>1)return rejected('AMBIGUOUS_QUESTION');
  const ctx={account,period:years[0],metric:names[0],question:words(query),subjects,trend:directional.test(query),condition:requestedCondition(query)};
  if(forecast.test(query))return rejected('NOT_AN_OBSERVATION_QUERY');
  const doc={content,lines:linesOf(content)};
  const table=tables(doc,ctx);
  if(table.status)return table;
  if(table.structured&&ctx.trend)return rejected('UNRESOLVED_COMPARISON');
  let candidates=table.found;
  if(!table.structured){
    if(account)return fallback;
    if(subjects.length!==1)return fallback;
    candidates=prose(doc,ctx);
    if(candidates.status)return candidates;
  }
  if(candidates.length!==1)return rejected(candidates.length?'AMBIGUOUS_MATCH':'NO_BOUND_OBSERVATION');
  const {parts,fact,avoid}=candidates[0];
  const spans=pack(content,parts,avoid);
  if(!spans)return rejected('QUOTE_BUDGET');
  const interpretation=describe(fact,/[\u0600-\u06ff]/u.test(query));
  if(interpretation.length>480)return rejected('INTERPRETATION_BUDGET');
  return {status:'BOUND',sourceSHA256:hash(content),spans,fact,interpretation};
}

export function documentPassage(content,reading){
  if(reading.status!=='BOUND')return '';
  return reading.spans.map(({start,end})=>content.slice(start,end)).join(PASSAGE_BOUNDARY);
}
export function documentQuotes(selected,reading){
  if(reading.status!=='BOUND')return [];
  const quotes=selected.split(PASSAGE_BOUNDARY);
  if(quotes.length!==reading.spans.length)throw Error('Document span count changed');
  return quotes.map((excerpt,i)=>{
    if(excerpt.length!==reading.spans[i].end-reading.spans[i].start)throw Error('Document span length changed');
    return {excerpt,interpretation:reading.interpretation,strength:'LOW',
      uncertainty:'Requires review of the complete linked source context. No standalone interpretation of this excerpt.'};
  });
}

export function verifyReading(snapshot,query,reading,evidence,findings){
  const {snapshotId,sourceId,...saved}=reading;
  if(snapshot.id!==snapshotId||snapshot.sourceId!==sourceId||hash(snapshot.content)!==snapshot.sha256||
      !isDeepStrictEqual(saved,readDocument(snapshot.content,query)))throw Error('Document binding changed');
  const rows=evidence.filter(e=>e.snapshotId===snapshotId);
  const cited=findings.filter(f=>f.citations.some(c=>rows.some(e=>e.id===c.evidenceId)));
  if(!rows.length||rows.length!==saved.spans.length||cited.length!==1||cited[0].citations.length!==rows.length||
      cited[0].text!==saved.interpretation)throw Error('Incomplete document context');
  rows.forEach((e,i)=>{
    const span=saved.spans[i],c=cited[0].citations[i];
    if(e.sourceId!==sourceId||e.interpretation!==saved.interpretation||
       e.excerpt!==snapshot.content.slice(span.start,span.end)||c.evidenceId!==e.id||
       c.excerpt!==e.excerpt||c.sha256!==snapshot.sha256||c.url!==snapshot.url)
      throw Error('Document citation changed');
  });
  return true;
}

// Review aids only. Overlap is purely arithmetic on the quoted ± ranges.
// Unknown error models, sampling conditions and source lineage prevent any
// claim about statistical significance or independent replication.
function contrast(a,b){
  if(a.subject!==b.subject||a.metric!==b.metric||a.note!==b.note||
    !isDeepStrictEqual(a.conditions,b.conditions))return 'CONTEXT_MISMATCH';
  if(a.direction||b.direction){
    if(!a.direction||!b.direction)return 'NOT_COMPARABLE';
    if(a.direction===b.direction)return 'SAME_REPORTED_DIRECTION';
    return [a.direction,b.direction].includes('NO_CHANGE_DETECTED')?
      'NOT_COMPARABLE':'OPPOSITE_REPORTED_DIRECTIONS';
  }
  if(a.unit!==b.unit||a.relation!=='='||b.relation!=='=')return 'NOT_COMPARABLE';
  if(a.uncertainty===null||b.uncertainty===null){
    if(a.uncertainty!==b.uncertainty)return 'NOT_COMPARABLE';
    return a.canonical===b.canonical?'SAME_REPORTED_VALUE':'DIFFERENT_REPORTED_VALUES';
  }
  const decimals=[a.canonical,b.canonical,a.uncertainty,b.uncertainty].map(x=>x.split('.'));
  const places=Math.max(...decimals.map(([,tail])=>tail?.length??0));
  const [x,y,dx,dy]=decimals.map(([whole,tail=''])=>BigInt(whole+tail.padEnd(places,'0')));
  return x+dx<y-dy||y+dy<x-dx?'DISJOINT_REPORTED_RANGES':'OVERLAPPING_REPORTED_RANGES';
}

export function compareDocumentReadings(readings){
  const rows=readings.filter(r=>r.status==='BOUND');
  const comparisons=[];
  for(let i=0;i<rows.length;i++)for(const b of rows.slice(i+1)){
    const a=rows[i];
    if(a.sourceId===b.sourceId||a.sourceSHA256===b.sourceSHA256)continue;
    comparisons.push({snapshots:[a.snapshotId,b.snapshotId],relation:contrast(a.fact,b.fact),
      humanStatus:'PENDING',independence:'UNVERIFIED'});
  }
  return comparisons;
}

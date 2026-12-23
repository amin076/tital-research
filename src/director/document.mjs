// Optional local interpretation of an already verified text snapshot.
// All spans are half-open UTF-16 offsets into that exact string. No generated
// sentence is admissible as a source quotation.
import {createHash} from 'node:crypto';
import {isDeepStrictEqual} from 'node:util';
import {metrics,quantity,proseQuantity,words,includesPhrase,digits} from './quantity.mjs';
import {EXCERPT_BUDGET,PASSAGE_BOUNDARY} from './retrieval.mjs';

const hash=s=>createHash('sha256').update(s).digest('hex');
const rejected=reason=>({status:'ABSTAIN',reason});
const unsafe=s=>/(?:ignore|disregard|override)\b.{0,80}\binstructions?|previous prompt|system prompt|دستورالعمل.{0,32}نادیده|https?:\/\/|<\/?[a-z]|[‌\u202a-\u202e\u2066-\u2069]/iu.test(s.replaceAll('‌',''))||s.includes('[passage boundary]');
const forecast=/\b(?:predicted|expected|projected|forecast|proposed|planned|estimated target|modelled|simulated|target|aims?|would|will|plan to|predicts?)\b|پیش[ ‌]بینی|پیشنهاد|قرار است|شبیه[ ‌]سازی/iu;
const denied=/\b(?:not|never|no|neither|withdrawn|invalid|invalidated|retracted|superseded|discarded|unmeasured)\b|نشد|نبود|نیست|نگرفت|نشده|باطل|پس گرفته/iu;
const withdrawn=/\b(?:withdrawn|invalidated|retracted|superseded|discarded|erratum|correction)\b|اصلاحیه|باطل|پس گرفته/iu;
const limitation=/\b(?:excludes?|excluded|unusable|limited|only|however|except|blocked|uncalibrated|unreliable|during|applies to|apply to|caveat|restricted|uncertain|without|not|bias|failed|despite)\b|فقط|تنها|حذف|محدود|با این حال|مگر|نشد/iu;
const refs=text=>[...new Set(digits(text).match(/(?<![\p{L}\p{N}])\p{L}{1,10}[-_]?\d{1,9}(?![\p{L}\p{N}])/gu)??[])];
const span=(start,end)=>({start,end});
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
  for(let i=0;i<lines.length;i++){
    const title=lines[i],style=dataFormat(title.raw);
    if(!style||title.blocked)continue;
    const headers=fields(title,style);
    if(!headers||!headers.some(isSubject))continue;
    structured=true;
    const columns=headers.map(h=>columnInfo(h,metric));
    const selected=columns.flatMap((v,j)=>v?[j]:[]);
    if(!selected.length)continue;
    const ids=headers.flatMap((v,j)=>isSubject(v)?[j]:[]);
    const conditions=headers.flatMap((v,j)=>dimensions.has(words(v))?[j]:[]);
    if(selected.length!==1||ids.length!==1||columns[selected[0]].invalid||
       new Set(headers.map(words)).size!==headers.length||!headers.every(safeField))
      return rejected('AMBIGUOUS_HEADER');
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
    const latest=[];
    for(;pos<lines.length&&consecutive(lines[pos-1],lines[pos],content);pos++){
      const row=lines[pos];
      if(/^(?:#{1,6}\s|\[[^\]]+\]\s)/u.test(row.raw))break;
      if(dataFormat(row.raw)!==style&&!row.raw.includes(style==='pipe'?'|':style==='tsv'?'\t':','))break;
      const values=fields(row,style);
      if(!values||values.length!==headers.length)return rejected('MALFORMED_TABLE');
      const subject=values[key];
      if(!subject||!(subjects.length?subjects.includes(digits(subject)):includesPhrase(question,words(subject))))continue;
      const constraints=conditions.map(j=>({label:headers[j],value:values[j]}));
      if(!constraints.every(x=>x.value&&includesPhrase(question,words(x.value))))continue;
      if(!values.every(safeField)||values.some(v=>denied.test(v))||
         captioned&&(forecast.test(caption.raw)||withdrawn.test(caption.raw)||unsafe(caption.raw)))
        return rejected('UNTRUSTED_ROW');
      const m=/\s*(\[\^?[\p{L}\p{N}]{1,16}\])$/u.exec(values[col]);
      const raw=m?values[col].slice(0,m.index):values[col];
      const result=quantity(raw,metric,format.unit);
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
          withdrawn.test(notes[0].raw)||notes[0].raw.length<=item.marker.length+1)
          return rejected('UNRESOLVED_FOOTNOTE');
        const note=notes[0];
        item.parts.push(span(note.start,note.end));
        item.fact.note=note.raw;
      }
      found.push(item);
    }
    i=pos-1;
  }
  return {structured,found};
}

// A section boundary resets the active subject. A sentence inherits a
// heading, not a previously mentioned subject from another paragraph.
const sentence=new Intl.Segmenter('en',{granularity:'sentence'});
const asserted=/\b(?:was|were|is|are|recorded|observed|measured|reached|averaged|returned|found|reported|yielded|equalled|equals)\b|شد|بود|است|برابر|ثبت|اندازه/iu;
function prose(doc,ctx){
  const found=[];
  let heading=null,active=null;
  for(const line of doc.lines){
    if(line.blocked){heading=null;active=null;continue;}
    if(/^#{1,6}\s+/u.test(line.raw)){
      heading=line;
      active=null;
      continue;
    }
    if(line.raw.includes('|')||line.raw.includes('\t')){active=null;continue;}
    const head=heading?.raw??'';
    for(const chunk of sentence.segment(line.raw)){
      const text=chunk.segment.trim();
      const start=line.start+chunk.index+chunk.segment.indexOf(text);
      const local=refs(text),ids=local.length?local:refs(head);
      const subject=ctx.subjects[0];
      if(ids.length!==1||ids[0]!==subject){active=null;continue;}
      if(unsafe(text)||unsafe(head))return rejected('UNSAFE_CONTEXT');
      if(withdrawn.test(text)||withdrawn.test(head))return rejected('REVIEW_CORRECTION');
      if(forecast.test(text)||forecast.test(head)||/[?؟]$/u.test(text)){active=null;continue;}
      const range=span(start,start+text.length);
      const names=metrics(text);
      if(names.includes(ctx.metric)&&names.length===1&&asserted.test(text)&&!denied.test(text)){
        const result=proseQuantity(text,ctx.metric);
        if(result){
          const parts=[];
          if(!local.length)parts.push(span(heading.start,heading.end));
          parts.push(range);
          active={parts,fact:{kind:'PROSE',subject,conditions:[],...result,statement:text}};
          found.push(active);
          continue;
        }
      }
      if(active&&limitation.test(text)){
        active.parts.push(range);
        active.fact.note=text;
      }
      active=null;
    }
  }
  return found;
}

// A heading, observation and note may use only two actual source slices.
// Never concatenate them to fabricate a continuous quotation.
function pack(content,parts){
  const ok=({start,end})=>end-start>=10&&end-start<=EXCERPT_BUDGET&&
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
  const value=(fact.relation==='='?'':fact.relation+' ')+fact.canonical+
    (fact.uncertainty===null?'':' ± '+fact.uncertainty)+' '+fact.unit;
  const conditions=fact.conditions.map(x=>x.label+' '+x.value);
  const label=fact.header??fact.metric;
  return [fact.subject,...conditions,label,'→ '+value,fact.note].filter(Boolean).join(persian?'، ':' · ');
}

export function readDocument(content,query){
  const names=metrics(query),subjects=refs(query);
  const fallback={status:'FALLBACK',reason:'UNSTRUCTURED'};
  if(!names.length)return fallback;
  if(names.length!==1||subjects.length>1)return rejected('AMBIGUOUS_QUESTION');
  const ctx={metric:names[0],question:words(query),subjects};
  const doc={content,lines:linesOf(content)};
  const table=tables(doc,ctx);
  if(table.status)return table;
  let candidates=table.found;
  if(!table.structured){
    if(subjects.length!==1)return fallback;
    candidates=prose(doc,ctx);
    if(candidates.status)return candidates;
  }
  if(candidates.length!==1)return rejected(candidates.length?'AMBIGUOUS_MATCH':'NO_BOUND_OBSERVATION');
  const {parts,fact}=candidates[0];
  const spans=pack(content,parts);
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

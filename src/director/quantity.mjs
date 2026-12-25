// Exact decimal normalization for a bounded set of scientific dimensions.
// Case is significant for symbols. Names are normalized only for matching.
export function digits(text){
  return text.replace(/[۰-۹٠-٩]/gu,d=>String(d.charCodeAt(0)%16))
    .replace(/٫/gu,'.').replace(/−/gu,'-').replace(/μ/gu,'µ');
}
export function words(text){
  return digits(text).toLowerCase().replace(/[يى]/gu,'ی').replace(/ك/gu,'ک')
    .replace(/[^\p{L}\p{N}]+/gu,' ').trim();
}
export const includesPhrase=(s,t)=>!!t&&(' '+s+' ').includes(' '+t+' ');

const metricNames={
  latency:['response time','latency','time delay','زمان پاسخ','تأخیر','تاخیر'],
  voltage:['potential difference','voltage','ولتاژ','اختلاف پتانسیل'],
  current:['current','amperage','جریان','شدت جریان'],
  frequency:['frequency','فرکانس','بسامد'],
  mass:['mass','جرم'],
  pressure:['pressure','فشار'],
  power:['power','توان'],
  energy:['energy','انرژی'],
  temperature:['temperature','دما'],
  speed:['speed','velocity','سرعت'],
  length:['length','distance','displacement','فاصله','طول','جابجایی','جابه جایی'],
  efficiency:['efficiency','بازده','راندمان']
};
export function metrics(text){
  const phrase=words(text);
  return Object.keys(metricNames).filter(k=>metricNames[k].some(name=>includesPhrase(phrase,name)));
}

// The exponent converts a decimal to the reference unit. Units with an
// affine offset use it for the reading, never for absolute uncertainty.
const dimensions=[
  ['latency','s',{s:0,ms:-3,'µs':-6,ns:-9}],
  ['voltage','V',{V:0,mV:-3,kV:3,'µV':-6}],
  ['current','A',{A:0,mA:-3,'µA':-6}],
  ['frequency','Hz',{Hz:0,kHz:3,MHz:6,GHz:9,mHz:-3}],
  ['mass','kg',{kg:0,g:-3,mg:-6,'µg':-9}],
  ['pressure','Pa',{Pa:0,kPa:3,MPa:6,mPa:-3,hPa:2}],
  ['power','W',{W:0,mW:-3,kW:3,MW:6,'µW':-6}],
  ['energy','J',{J:0,kJ:3,mJ:-3,MJ:6}],
  ['temperature','K',{K:0,'°C':0}],
  ['speed','m/s',{'m/s':0,'cm/s':-2,'mm/s':-3}],
  ['length','m',{m:0,mm:-3,cm:-2,km:3,'µm':-6}],
  ['efficiency','%',{'%':0,'٪':0}]
];
const units=new Map();
for(const [metric,unit,scales] of dimensions)
  for(const [name,exp] of Object.entries(scales))units.set(name,{metric,unit,exp,name});
const aliases=new Map();
for(const [symbol,names] of Object.entries({
  'ms':['millisecond','milliseconds','میلی ثانیه'],s:['second','seconds','ثانیه'],
  'µs':['microseconds','microsecond','میکروثانیه'],
  'Hz':['hertz','هرتز'],'kHz':['kilohertz','کیلوهرتز'],
  V:['volt','volts','ولت'],mV:['millivolt','millivolts','میلی ولت'],
  W:['watt','watts','وات'],kW:['kilowatt','kilowatts','کیلووات'],
  Pa:['pascal','pascals','پاسکال'],kPa:['kilopascal','kilopascals','کیلوپاسکال'],
  kg:['kilogram','kilograms','کیلوگرم'],g:['gram','grams','گرم'],mg:['milligrams','میلی گرم'],
  m:['metre','metres','meter','meters','متر'],mm:['millimetres','millimeters','میلی متر'],
  A:['ampere','amperes','آمپر'],J:['joule','joules','ژول'],
  '°C':['degrees Celsius','درجه سلسیوس'],'%':['percent','درصد']
}))for(const name of names)aliases.set(words(name),symbol);
const symbol=s=>{
  const raw=digits(s.trim());
  return units.has(raw)?raw:/^[\p{L}‌ ]+$/u.test(raw)?aliases.get(words(raw)):undefined;
};
export function decimal(number,shift,offset){
  const [whole,rest='']=number.split('.');
  let n=BigInt(whole+rest),places=rest.length-shift;
  if(places<0){n*=10n**BigInt(-places);places=0;}
  if(offset){
    if(places<2){n*=10n**BigInt(2-places);places=2;}
    n+=27315n*10n**BigInt(places-2);
  }
  const sign=n<0n?'-':'',a=String(n<0n?-n:n).padStart(places+1,'0');
  if(!places)return sign+a;
  const fraction=a.slice(-places).replace(/0+$/u,'');
  return sign+a.slice(0,-places)+(fraction?'.'+fraction:'');
}
const numeric=String.raw`\d{1,24}(?:\.\d{1,16})?`;
const value=new RegExp('^(<=|>=|[<>≤≥=])?\\s*([+-]?'+numeric+')(?:\\s*±\\s*('+numeric+'))?\\s*([^\\d]*)$','u');
export function quantity(text,metric,headerUnit=''){
  if(text.length>120)return null;
  const m=value.exec(digits(text.trim()));
  if(!m)return null;
  const [,op='=',amount,error,inline]=m;
  if(error&&op!=='=')return null;
  const given=headerUnit?symbol(headerUnit):undefined;
  const token=inline.trim()?symbol(inline):given;
  if(!token||headerUnit&&given!==token)return null;
  const scale=units.get(token);
  if(!scale||scale.metric!==metric)return null;
  const canonical=decimal(amount,scale.exp,token==='°C');
  if(metric==='temperature'&&canonical.startsWith('-'))return null;
  return {metric,raw:text.trim(),sourceUnit:token,relation:op==='≤'?'<=':op==='≥'?'>=':op,
    canonical,unit:scale.unit,uncertainty:error?decimal(error,scale.exp,false):null};
}

const unitList=[...units.keys(),...Array.from(aliases.keys(),x=>x.replaceAll(' ','[ ‌]+'))]
  .sort((a,b)=>b.length-a.length).join('|');
const proseValue=new RegExp('(?<![\\p{L}\\p{N}.,+\\-±])(?:<=|>=|[<>≤≥=])?\\s*[+\\-]?'+numeric+
  '(?:\\s*±\\s*'+numeric+')?\\s*(?:'+unitList+')(?![\\p{L}\\p{N}/])','gu');
export function proseQuantity(sentence,metric){
  const s=digits(sentence);
  if(/\b(?:less than|more than|at most|at least|above|below|under|over|about|around|nearly|roughly|up to|between|from|exceed(?:ed|s)?)\b|حداقل|حداکثر|دست کم|کمتر از|بیشتر از|بین /iu.test(s))return null;
  const matches=[...s.matchAll(proseValue)];
  if(matches.length!==1)return null;
  const m=matches[0],raw=m[0].trim(),index=m.index+m[0].indexOf(raw);
  // Avoid interpreting a range end, the tail of scientific notation,
  // an uncertainty alone, or an incomplete product as a measurement.
  if(/(?:\d\s*(?:[-–—]|to|تا|and|و)|±|\d[eE][+-]?)\s*$/u.test(s.slice(0,index).trim())||
    /^\s*(?:±|\/|\^|[²³]|per\b|[·×*]|[-–—]\s*\d|to\s+\d|تا\s+\d)/u.test(s.slice(index+raw.length)))return null;
  return quantity(sentence.slice(index,index+raw.length),metric);
}

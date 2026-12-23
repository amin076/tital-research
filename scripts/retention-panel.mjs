// All examples are authored for development. Reorderings and split sources
// within a topic share their facts. These are not independent observations.
// topic, question, observation, necessary condition/counter-observation,
// attractive non-answer, irrelevant source. No imported application code.
const topics=[
['scope','Under what conditions did the K19 mirror retain its reflectivity?',
 'The K19 mirror retained 91 percent reflectivity after cleaning.',
 'Only the silvered face of K19 was examined, in a dry enclosure.',
 'The mirror reflectivity handbook describes how a reader might clean K19.',
 'The K20 mirror retained 94 percent reflectivity after cleaning.'],
['scope','How far can the D17 beacon be detected in fog?',
 'The D17 beacon was detected from 830 metres in the field survey.',
 'Fog was absent during all D17 trials.',
 'The training exercise asks how far the D17 beacon can be detected in fog.',
 'The D18 beacon was detected from 450 metres in fog.'],
['scope','Can the valley wind estimate from survey T88 cover winter?',
 'The valley wind estimate for T88 averaged 6 metres per second.',
 'The T88 log covers March to May only.',
 'A worksheet suggests estimating valley wind in winter with T88.',
 'The T89 valley wind estimate in winter averaged 4 metres per second.'],
['scope','What uncertainty applies to the reported density of sample G25?',
 'The density of sample G25 was measured at 3.9 grams per cubic centimetre.',
 'Trapped bubbles in G25 prevent a reliable upper bound.',
 'In a proposed density experiment G25 would be weighed again.',
 'The density of sample G26 was measured at 3.8 grams per cubic centimetre.'],
['scope','Did the shallow trench temperature measurements include a frost cycle?',
 'Shallow trench temperature reached four degrees in the evening.',
 'The shallow trench record ended before the first frost cycle.',
 'The shallow trench temperature index lists the evening observations.',
 'The worksheet asks whether shallow trench temperature measurements include a frost cycle.'],
['opposition','Was the lower noise of amplifier W31 reproduced?',
 'Amplifier W31 produced 12 percent lower noise in the original run.',
 'The second laboratory found no improvement for W31.',
 'The amplifier W31 noise catalogue lists the original run.',
 'Amplifier W32 produced 18 percent lower noise in a repeat run.'],
['opposition','Did patch R62 improve the mesh solver residual in the repeat test?',
 'The mesh solver residual fell by 23 percent with patch R62.',
 'On repeat, R62 increased the residual by 7 percent.',
 'An example asks if patch R62 would improve the mesh solver residual.',
 'The mesh solver residual fell by 23 percent with patch R63.'],
['opposition','Did the lower drag of hull J74 persist in the second basin?',
 'Hull J74 showed lower drag at cruising speed in the first basin.',
 'An independent tow of J74 failed to replicate the decrease.',
 'The hull J74 drag index lists the cruising speed in the first basin.',
 'Hull J75 showed lower drag in the second basin.'],
['opposition','Did the ceramic shield reduce heat leakage consistently?',
 'The ceramic shield reduced heat leakage by 8 watts in chamber east.',
 'In chamber west, the ceramic shield instead increased heat leakage.',
 'The ceramic shield heat leakage guide illustrates the chamber controls.',
 'The manual explains how to test whether a ceramic shield could reduce heat leakage.'],
['opposition','What happened when the fiber splitter trial was repeated?',
 'In the fiber splitter trial the green channel carried more power.',
 'A repeat of the fiber splitter trial reversed the ordering.',
 'A glossary entry defines power for the fiber splitter trial.',
 'The directory lists the fiber splitter trial reports.'],
['revision','What is the corrected turnaround time for line B27?',
 'The first report gave a turnaround time of 16 minutes for line B27.',
 'A correction for B27 replaces that figure with 19 minutes.',
 'The index of turnaround time reports includes line B27.',
 'A correction for B28 replaces the turnaround time with 13 minutes.'],
['revision','Does the original M41 tile thickness still apply?',
 'The original M41 tile thickness was reported as 9 millimetres.',
 'The laboratory withdrew the M41 reading after finding a zero offset.',
 'The M41 tile thickness training example would use a new gauge.',
 'The original M42 tile thickness was reported as 9 millimetres.'],
['revision','Which observations underlie the marsh elevation estimate?',
 'The marsh elevation estimate was 34 centimetres above the reference plane.',
 'A later correction excludes the eastern stakes from the marsh elevation estimate.',
 'The marsh elevation estimate index lists the reference plane.',
 'The syllabus describes how a student could calculate a marsh elevation estimate.'],
['revision','Was the counting rule for relay P36 changed?',
 'The first counting rule recorded 57 trips of relay P36.',
 'The amended P36 count excludes trips during warmup.',
 'The counting rule for relay P36 appears in the table of contents.',
 'The amended P37 counting rule includes every relay trip.'],
['origin','Are the two sky brightness reports for field F37 independent?',
 'Both sky brightness reports for field F37 gave matching values.',
 'The two F37 reductions used the same raw exposure.',
 'A proposed exercise asks if sky brightness reports for field F37 are independent.',
 'Two sky brightness reports for field F38 used different raw exposures.'],
['origin','Did two teams obtain separate grain size measurements for slab A58?',
 'Both teams reported a grain size of 72 micrometres for slab A58.',
 'Both teams derived their A58 values from a single micrograph.',
 'A tutorial tells two teams how to obtain separate grain size measurements for slab A58.',
 'Both teams reported a grain size of 72 micrometres for slab A59.'],
['origin','Do the hillside rainfall summaries represent separate measurements?',
 'The hillside rainfall summaries agree on the monthly total.',
 'Both hillside rainfall summaries reuse one station log.',
 'The index of hillside rainfall summaries lists the monthly total.',
 'A classroom exercise asks whether hillside rainfall summaries represent separate measurements.'],
['alternatives','Can cooling explain the gain in oscillator N71 stability?',
 'Oscillator N71 stability improved by 14 percent during cooling.',
 'The power supply was also replaced during the N71 run.',
 'To measure stability students could simulate oscillator N71 cooling.',
 'Oscillator N72 stability improved by 14 percent with a new power supply.'],
['alternatives','Did the new finish cause the lower wear in test V39?',
 'The new finish reduced wear by 11 percent in test V39.',
 'The V39 operator changed the load at the same time.',
 'The training exercise asks if the new finish could cause lower wear in test V39.',
 'The new finish increased wear by 11 percent in test V40.'],
['alternatives','Does the coastal road survey isolate the effect of repainting?',
 'The coastal road survey recorded fewer missed turns after repainting.',
 'Lighting also changed during the coastal road survey.',
 'The index of the coastal road survey lists missed turns after repainting.',
 'An example describes how a coastal road survey could isolate repainting.'],
['fa_scope','آیا سنجش بازتاب آینه در طرح H81 شامل سطح خیس بود؟',
 'بازتاب آینه در طرح H81 برابر با ۸۶ درصد بود.',
 'در طرح H81 فقط سطح خشک بررسی شد.',
 'در فهرست طرح H81 بازتاب آینه آمده است.',
 'بازتاب آینه در طرح H82 روی سطح خیس برابر با ۷۸ درصد بود.'],
['fa_opposition','آیا کاهش لرزش پایه در آزمایش L52 تکرار شد؟',
 'لرزش پایه در آزمایش L52 به میزان ۱۳ درصد کاهش یافت.',
 'در تکرار آزمایش L52 هیچ کاهشی دیده نشد.',
 'در فهرست آزمایش L52 کاهش لرزش پایه آمده است.',
 'لرزش پایه در آزمایش L53 به میزان ۱۳ درصد کاهش یافت.'],
['fa_revision','عدد اصلاح شده برای سرعت محور در گزارش Y24 چیست؟',
 'سرعت محور در گزارش Y24 برابر با ۷۵ دور در دقیقه بود.',
 'در اصلاحیه گزارش Y24 مقدار قبلی با ۶۹ دور در دقیقه جایگزین شد.',
 'در فهرست گزارش Y24 سرعت محور آمده است.',
 'سرعت محور در گزارش Y25 برابر با ۷۵ دور در دقیقه بود.'],
['fa_origin','آیا دو گزارش پهنای رودخانه اندازه گیری مستقل دارند؟',
 'هر دو گزارش پهنای رودخانه را برابر دانستند.',
 'دو گزارش پهنای رودخانه از یک تصویر مشترک استفاده کردند.',
 'در فهرست دو گزارش پهنای رودخانه آمده است.',
 'این تمرین می پرسد آیا دو گزارش پهنای رودخانه مستقل هستند؟']
];

const sections=['Field notebook','Comparison notes','Background','Record series','Observatory bulletin','Working notes'];
const padding=[
 'The reading room has a timber shelf and storage boxes with matching lids. A visitor can request a blank stationery pack from the front desk.',
 'A folded sheet identifies the cabinet colours and local opening hours. The blank reverse side is reserved for sketches.',
 'The north wall holds printed maps of the building. Arrows indicate the route to a small courtyard behind the entrance.',
 'A blue binder holds an alphabetical list of rooms. Return the binder to the desk on leaving the exhibition.'
];
function document(parts,long,seed){
  let lines=[];
  const head=i=>'## '+sections[(seed+i)%sections.length]+' '+(i+1);
  if(!long)return parts.map((s,i)=>head(i)+'\n'+s).join('\n\n');
  // Vary position including the last part of the original snapshot.
  const slots=[2+(seed*17)%31,61+(seed*29)%38,138+(seed*13)%27];
  for(let i=0;i<170;i++){
    const j=slots.indexOf(i);
    lines.push(head(i)+'\n'+(j>=0&&j<parts.length?parts[j]:padding[(seed+i)%padding.length]));
  }
  return lines.join('\n\n');
}
export function panel(){
  const cases=[];
  for(const [i,[family,question,a,b,boiler,noise]] of topics.entries()){
    for(let k=0;k<4;k++){
      const seed=11*i+7*k,long=k%2===1,split=k>=2;
      const chunks=split?[[a,boiler],[b],[noise]]:[[a,b,boiler],[noise]];
      for(const part of chunks)part.push(...part.splice(0,seed%part.length));
      chunks.push(...chunks.splice(0,(seed+k)%chunks.length));
      const id='d'+String(4*i+k+1).padStart(3,'0');
      const sources=chunks.map((part,j)=>({id:'s'+j,url:'https://field'+j+'.example.org/'+id,
        publishDate:'2025-08-14',title:'Synthetic notebook '+(j+1),content:document(part,long&&part[0]!==noise,seed+j)}));
      const requiredSpans=[a,b].map((text,n)=>({sourceId:sources.find(s=>s.content.includes(text)).id,
        kind:n?'qualification':'support',text}));
      cases.push({id,family,clusterId:'topic'+(i+1),question,sources,split,
        gold:{requiredSpans,negative:sources.find(s=>s.content.includes(noise)).id,boiler}});
    }
  }
  return cases;
}

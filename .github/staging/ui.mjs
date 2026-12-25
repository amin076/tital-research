// Assemble the pinned web application with browser-only transport on a preview
// origin. Keep the original report, knowledge tree, review, memory and archive
// components. Fail if the source changes in a way that breaks the boundaries.
export function buildUI(html, revision) {
  if (!/^[a-f0-9]{40}$/.test(revision)) throw Error('Expected an immutable revision');
  const part=(start,end)=>{
    const a=html.indexOf(start),b=html.indexOf(end,a+start.length);
    if(a<0 || b<0 || html.lastIndexOf(start)!==a)throw Error('Unexpected UI boundary '+start);
    return html.slice(a,b);
  };
  const shell=part('<!doctype html>','<main>')
    .replace('__REVISION__',revision)
    .replace('Tital · Search','Tital Research · Preview')
    .replace('<meta charset=', '<head><meta charset=')
    .replace('</style>',styles+'</style>')
    .replace('<header>','</head><body class="admin"><header>')
    .replace('hidden id="memoryLink"','id="memoryLink"')
    .replace('<button id="recent">History</button>','');
  const report=part('async function continueTree(', 'function isMemory()')
    .replace(" if(role==='admin'&&r.id)sharing(box,r.id)",'')
    .replace(" if(r.historyTest&&!index)showTest(r.historyTest,box)",'')
    .replace("await openRun(r.id);return out", "await openRun(out?.reports?.at(-1)?.id || r.id);return out")
    .replace("Manager enabled; execution needs a worker or a requested cycle.", "Manager enabled. Start each cycle here while this tab is open.")
    .replace("مدیر فعال است؛ اجرا به پردازشگر یا درخواست یک دور نیاز دارد.","مدیر فعال است. هر دور را از همین صفحه شروع کنید.")
    .replace("if(!index)showScientificControls(r,box)", "if(!index){showScientificControls(r,box);sourceControls(r,box)}")
    .replace("[r.model,r.status,r.calls", "[r.model,runLabel(r.status),r.calls")
    .replace("field(t('Report','گزارش'),r.status)", "field(t('Report','گزارش'),runLabel(r.status))")
    .replace("g.runStatus+' · '", "runLabel(g.runStatus)+' · '")
    .replace("if(e.target===search)return","if(e.target.matches('input,textarea,select,button'))return")
    .replace(' button.onclick=async()=>{const reason=prompt(', ` if(decision==='APPROVE'&&f.verdict!=='SUPPORTED'){
   button.disabled=true
   button.title=t('Local extracts need independent verification.','گزیده‌های محلی به تأیید مستقل نیاز دارند.')
   element('small',button.title,card)
 }
 button.onclick=async()=>{const reason=prompt(`);
  const diagnostics=part('const diagnosticFa=', 'function failed(e)');
  const costs=part('const dollars='," link(d,t('Pricing'")
    .split(' if(s.legacy)')[0]+part(" element('br','',d)",'async function prepareDevice(');
  const archive=part("$('memoryLink').onclick=", 'mode.options[3].hidden=!deep')
    .replace('isMemory()&&!resetMode()', 'isMemory()')
    .replace('Recent API errors on this instance','Recent local errors')
    .replace('خطاهای اخیر سرویس در این نمونه','خطاهای اخیر این مرورگر')
    .replace('No recent errors on this instance','No recent errors in this session')
    .replace("location.hash='memory'}","location.hash=fa?'memory-fa':'memory'}");
  const components=[diagnostics, costs,report,archive,
    part('function reset(){', "$('lang').onclick=")
       .replace('q.focus()', 'if(!isMemory())q.focus({preventScroll:true})'),
    part('function element(tag,', "$('close').onclick="),
    part('function render([', 'mode.onchange=')].join('\n');
  const init=client.lastIndexOf('\nlabels()\n');
  if(init<0)throw Error("Missing preview initialization");
  const page=shell+markup+'\n<script src="./runtime.js"></script>\n<script>\n'+
    "(()=>{\n'use strict';\n"+client.slice(0,init)+'\n'+components+client.slice(init)+'\n})();\n</script>\n</body></html>\n';
  if(/(?:https?:\/\/|\/__\/firebase|\bfetch\s*\(|\bimport\s*\(|\beval\s*\(|<[^>]+\son\w+\s*=|__REVISION__|auth\.currentUser|\bsharing\(box)/i.test(page))
    throw Error('Unexpected endpoint, script or production control in preview');
  return page;
}

const styles=`
main{margin-top:clamp(20px,6vh,84px)}
h1{font-size:clamp(60px,10vw,80px);margin:6px auto 18px}
#preview{color:#075b52;background:#e3f3ec;border:1px solid #cae6da;border-radius:20px;padding:4px 12px;display:block;margin:0 auto 8px;width:fit-content;font-size:13px;font-weight:650}
#guide{font-size:15px;color:#415e5a;text-align:center;text-wrap:balance;margin:0 auto 24px;max-width:550px}
#composer{background:#fff;border:1px solid #cfdfda;border-radius:23px;box-shadow:0 10px 34px #2947380b;padding:20px}
#composer nav{margin:0 0 18px;justify-content:flex-start;color:#1b453c}
#composer label,#docs summary{color:#2e5651;font-weight:600;font-size:14px}
#sample,#rounds{max-width:100%;background:#f5faf8;color:#075b52;border-color:#c3dcd3;font-weight:600}
#composer #fresh{margin-inline-start:auto;color:#096f61;padding:5px 10px}
#composer form{box-shadow:none;border:none;border-radius:0;padding:0;display:grid;gap:7px}
#composer textarea,#composer #conditions{width:100%;background:#fff;color:#123534;border:1px solid #cfddd8;border-radius:12px;padding:12px;min-width:0;resize:vertical;font:inherit;line-height:1.55;display:block}
#composer #q{font-size:17px}
#composer textarea:focus,#composer input:focus{outline:2px solid #137463}
#controls{padding:0;gap:14px}
#docs{margin:0;border-block:1px solid #e3ece9;padding:11px 0}
#docs p{font-size:14px;color:#426861}
#docs label{display:block;margin:9px 0 5px}
#docs textarea{font-size:14px}
#controls #go{background:#096f61;color:white;padding:11px 21px;margin-inline-start:auto;font-weight:600;border-radius:14px}
#controls #go:hover{background:#075749}
#go:disabled{cursor:wait;opacity:.6}
article button:disabled{opacity:.5;cursor:not-allowed}
#notice{display:block;font-size:13px;line-height:1.6;color:#4a6660;text-align:center;margin:13px 0 18px}
#status:not(:empty){margin:15px auto}
#results .bench button,#results details button,#saved,#clear{background:#e0ede8;color:#085349;border-radius:10px;margin:4px 6px 4px 0}
#results .kt details button{background:#1b394b;color:#fff}
.kt .node{left:0;top:0}
#results .bench button:hover,#results .source:hover{background:#c5e6d9}
#results button.source{padding:5px 9px;font-size:14px;color:#006454;text-decoration:underline;background:transparent;overflow-wrap:anywhere}
#list{white-space:pre-wrap;overflow-wrap:anywhere}
#clear{color:#873223;background:#fff0e8}
#results .bench pre{overflow-wrap:anywhere}
#saved{margin:8px auto}
.memory #composer,.memory #guide,.memory #notice{display:none}
body.active:not(.memory) #guide{display:none}
body.active main{margin-top:8px}
[dir=rtl] .brand,[dir=rtl] h1{direction:ltr}
footer{gap:5px;flex-wrap:wrap}
@media(max-width:540px){#composer{padding:14px}header{gap:5px}header .brand{padding-inline:0;font-size:21px}header>div{margin-inline-start:auto}#composer #q{font-size:16px}#controls #go{padding:10px 14px}#controls div{gap:6px}#notice{padding-inline:4px}#composer nav{margin-bottom:12px}main{margin-top:12px}#guide{margin-bottom:16px}#results .bench{padding:12px}}
`;

const markup=`
<main>
<span id="preview"></span>
<h1>Tital</h1>
<p id="guide"></p>
<section id="composer">
<nav><label for="sample" id="sampleLabel"></label><select id="sample"></select><button id="fresh" type="button" hidden></button></nav>
<form role="search">
<label for="q" id="questionLabel"></label>
<textarea dir="auto" rows="2" id="q" required maxlength="500" autocomplete="off"></textarea>
<section id="controls">
<input id="conditions" maxlength="500" dir="auto">
<details id="docs"><summary id="docsTitle"></summary><p id="docsHint"></p>
<label for="doc1"></label><textarea id="doc1" dir="auto" rows="4" maxlength="40000"></textarea>
<label for="doc2"></label><textarea id="doc2" dir="auto" rows="4" maxlength="40000"></textarea>
<label for="doc3"></label><textarea id="doc3" dir="auto" rows="4" maxlength="40000"></textarea>
</details>
<div><label for="rounds" id="roundLabel"></label><select id="rounds"><option>1</option><option>2</option><option>3</option><option>4</option><option>5</option><option>10</option><option>20</option></select><button id="go" type="submit" disabled></button></div>
</section>
</form>
</section>
<small id="notice"></small>
<section hidden id="memoryHead"><button id="returnSearch"></button><h2 id="memoryTitle"></h2><p id="memoryHint"></p><button id="saved"></button></section>
<div id="status" role="status"></div>
<section id="results"></section>
</main>
<footer><span id="build" dir="ltr"></span><button id="privacy"></button></footer>
<dialog><button id="close" style="float:inline-end">✕</button><h2 id="heading"></h2><div id="list" dir="auto"></div><button id="clear" hidden></button></dialog>
<noscript>This preview requires JavaScript to run the research engine locally.</noscript>
`;

const client=String.raw`
const $=id=>document.getElementById(id),q=$('q'),form=document.querySelector('form'),dialog=document.querySelector('dialog')
const docs=[$('doc1'),$('doc2'),$('doc3')],sample=$('sample'),role='admin'
const samples=globalThis.titalStage?.samples
const preferences=new URL(location.href)
let fa=location.hash==='#memory-fa'||preferences.searchParams.get('lang')==='fa'||(!preferences.searchParams.has('lang')&&navigator.language.startsWith('fa'))
let request,seq=0,busy=false
const t=(en,faText)=>fa?faText:en
const runLabel=status=>({
 AWAITING_HUMAN_REVIEW:t('Awaiting human review','در انتظار بازبینی انسانی'),
 BUDGET_DEFERRED:t('Paused at the budget limit','توقف در سقف بودجه'),
 NO_EVIDENCE:t('No relevant evidence','شاهد مرتبط پیدا نشد'),
 FAILED:t('Research failed','پژوهش ناموفق بود'),
 COMPLETED:t('Completed','تکمیل شد')
}[status]||status)
const number=value=>value.toLocaleString(fa?'fa':'en')
const isMemory=()=>['#memory','#memory-fa'].includes(location.hash)
const explain=()=>t('Extract evidence from synthetic documents in this browser.','استخراج شواهد از اسناد ساختگی در همین مرورگر انجام می‌شود.')
const profiles=el=>{
 const only=element('option',t('Local extraction','استخراج محلی'),el)
 only.value='free';el.disabled=true;el.ariaLabel=t('Research mode','حالت پژوهش')
}
async function api(action,body,signal){
 signal?.throwIfAborted()
 const result=await globalThis.stagingRequest(action,body,signal)
 signal?.throwIfAborted()
 return result
}
function failed(e){
 const code=/^[A-Z_]{2,50}$/.test(e?.code||'')?e.code:''
 if(e?.diagnostics)showDiagnostics(e.diagnostics,$('results'))
 const msg={
   NO_SOURCES:t('Add synthetic source text or load a sample.','متن ساختگی وارد کنید یا یک نمونه را انتخاب کنید.'),
   BRANCH_UNAVAILABLE:t('Open the latest report and select an open question.','آخرین گزارش را باز کرده و پرسشی باز را انتخاب کنید.'),
   BUSY:t('A cycle is still running.','یک دور پژوهش در حال اجراست.'),
   QUESTION_QUALITY:t('Enter a more specific question.','پرسش دقیق‌تری وارد کنید.')
 }[code]
 $('status').textContent=msg||t('Could not finish this step. Check the inputs and browser storage.','این مرحله کامل نشد. ورودی و دسترسی مرورگر به فضای ذخیره‌سازی را بررسی کنید.')+(code?' · '+code:'')
}
function labels(){
 document.documentElement.lang=fa?'fa':'en';document.documentElement.dir=fa?'rtl':'ltr'
 for(const [id,en,faText] of [
  ['preview','Preview · Synthetic data','نسخهٔ آزمایشی · داده‌های ساختگی'],
  ['guide','Run a sample, inspect the evidence and reopen the report from research memory.','یک نمونه را اجرا کنید، شواهد را ببینید و گزارش را دوباره از حافظهٔ پژوهش باز کنید.'],
  ['sampleLabel','Example','نمونه'],['questionLabel','Research question','پرسش پژوهش'],
  ['lang','فارسی','English'],['go','Run research','اجرای پژوهش'],['fresh','New question','پرسش جدید'],
  ['memoryLabel','Research memory','حافظهٔ پژوهش'],['memoryTitle','Research memory','حافظهٔ پژوهش'],
  ['returnSearch','← Back to research','بازگشت به پژوهش'],['saved','Refresh archive','تازه‌سازی بایگانی'],
  ['memoryHint','Only reports stored in this browser appear here.','فقط گزارش‌های ذخیره‌شده در این مرورگر اینجا نمایش داده می‌شوند.'],
  ['roundLabel','Maximum cycles','حداکثر دور'],
  ['notice','Reports stay in this browser. No live search, paid models or production data.','گزارش‌ها فقط در همین مرورگر ذخیره می‌شوند. جست‌وجوی زنده، مدل پولی و داده‌های نسخهٔ اصلی در دسترس نیستند.'],
  ['docsHint','Use up to three synthetic texts, each 10–40,000 characters. Do not enter personal or confidential material.','حداکثر سه متن ساختگی، هر متن بین ۱۰ تا ۴۰٬۰۰۰ نویسه. اطلاعات شخصی یا محرمانه وارد نکنید.'],
  ['privacy','Data and privacy','داده‌ها و حریم خصوصی'],['clear','Clear local research data','پاک کردن داده‌های محلی پژوهش']
 ])$(id).textContent=t(en,faText)
 $('close').ariaLabel=t('Close','بستن')
 $('conditions').placeholder=t('Optional scope or fixed conditions','دامنه یا شرایط ثابت پژوهش (اختیاری)')
 $('conditions').ariaLabel=$('conditions').placeholder
 $('build').textContent='Tital Research · '+document.documentElement.dataset.revision.slice(0,8)
 q.placeholder=t('What do you want to test?','چه چیزی را می‌خواهید بیازمایید؟')
 docs.forEach((d,i)=>{d.labels[0].textContent=t('Source ','منبع ')+(i+1).toLocaleString(fa?'fa':'en')})
 const old=sample.value;sample.replaceChildren()
 samples?.forEach((s,i)=>{element('option',t(i===2?'Pendulum (Persian)':s.label,['آزمایش عدسی','آزمایش مدار'][i]||s.label),sample).value=String(i)})
 element('option',t('Custom experiment','آزمایش دلخواه'),sample).value='own'
 if(old)sample.value=old
 updateCount()
}
function updateCount(){
 const count=docs.filter(d=>d.value.trim()).length.toLocaleString(fa?'fa':'en')
 $('docsTitle').textContent=t('View or edit sources','نمایش یا ویرایش منابع')+' · '+count
}
function choose(){
 const entry=samples?.[Number(sample.value)]
 reset()
 q.value=entry?.question||''
 $('conditions').value=''
 docs.forEach((d,i)=>{d.value=entry?.documents?.[i]||''})
 $('docs').open=!entry
 updateCount()
}
function route(){
 reset()
 document.body.classList.toggle('memory',isMemory())
 document.body.classList.remove('unlocked')
 $('memoryHead').hidden=!isMemory()
 if(isMemory())loadArchive()
}
function home(){
 history.replaceState(null,'',location.pathname+location.search)
 route();sample.value='own';choose()
 $('rounds').value='1'
}
function inspect(title,text){
 $('clear').hidden=true;$('heading').textContent=title;$('list').textContent=text
 if(!dialog.open)dialog.showModal()
}
function link(parent,title,url){
 if(!url)return
 const btn=element('button',t('Read source','خواندن منبع')+' · '+String(url).split('/')[2],parent)
 btn.className='source';btn.type='button'
 btn.onclick=async()=>{
   try{
     const doc=await api('document',{url})
     inspect(doc.title,doc.content)
   }catch{inspect(t('Source unavailable','منبع در دسترس نیست'),t('This source could not be recovered from local storage.','متن منبع در حافظهٔ محلی پیدا نشد.'))}
 }
}
async function runResearch(input,id,signal){
 if(busy){failed({code:'BUSY'});return}
 busy=$('go').disabled=true
 $('status').textContent=t('Reviewing local evidence…','در حال بررسی شواهد محلی…')
 try{
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
  const out=await api('research',input,signal)
  if(seq!==id)return
  if(!out.reports?.length){
   $('status').textContent=t('No new report. Check the available evidence.','گزارش تازه‌ای ایجاد نشد. شواهد موجود را بررسی کنید.')+' · '+(out.reason||'')
   return
  }
  $('status').textContent=t('Cycles completed','دورهای انجام‌شده')+' · '+number(out.reports.length)+t(' of ',' از ')+number(input.cycles)+' · '+runLabel(out.reports.at(-1).status)
  out.reports.slice().reverse().forEach(showReport)
  $('docs').open=false
  $('status').scrollIntoView({block:'start'})
 }catch(e){if(seq===id)failed(e)}
 finally{busy=$('go').disabled=false}
}
function sourceControls(r,box){
 if(!r.topicId||!r.scientificMemory)return
 const panel=element('details','',box)
 element('summary',t('Test a source correction','آزمون اصلاح یک منبع'),panel)
 element('p',t('A correction flags dependent memory for review. It affects only the local experiment.','اصلاح یک منبع حافظهٔ وابسته به آن را برای بازبینی علامت می‌زند. تغییر فقط روی آزمایش محلی اعمال می‌شود.'),panel)
 panel.ontoggle=async()=>{
  if(!panel.open)return
  panel.ontoggle=null
  try{
   const state=await api('memory',{topicId:r.topicId})
   for(const source of state.sources){
    const row=element('div','',panel)
    link(row,source.url,source.url)
    const btn=element('button',t('Record correction','ثبت اصلاح'),row)
    btn.onclick=async()=>{
     const reason=prompt(t('Reason for this local correction','دلیل اصلاح منبع در آزمایش محلی'))
     if(!reason?.trim())return
     btn.disabled=true
     try{
      await api('source_notice',{topicId:r.topicId,sourceId:source.id,version:source.currentVersion,kind:'CORRECTION',reason:reason.trim(),eventId:crypto.randomUUID()})
      await openRun(r.id)
     }catch(e){btn.disabled=false;failed(e)}
    }
   }
   if(!state.sources.length)element('p',t('No stored sources.','منبعی ثبت نشده است.'),panel)
  }catch(e){failed(e)}
 }
}
$('lang').onclick=()=>{
 fa=!fa
 const url=new URL(location.href);url.searchParams.set('lang',fa?'fa':'en')
 if(isMemory())url.hash=fa?'memory-fa':'memory'
 history.replaceState(null,'',url)
 labels();route()
}
$('close').onclick=()=>dialog.close()
$('privacy').onclick=()=>{
 inspect($('privacy').textContent,t('Only use synthetic text. This preview runs the research engine and keeps its archive in this browser. Closing the tab stops processing. Clearing local data deletes the preview archive for this browser.','فقط از متن ساختگی استفاده کنید. موتور پژوهش و بایگانی در همین مرورگر قرار دارند. بستن صفحه پردازش را متوقف می‌کند. پاک کردن داده‌های محلی بایگانی این نسخهٔ آزمایشی را از مرورگر حذف می‌کند.'))
 $('clear').hidden=false
}
$('clear').onclick=async()=>{
 if(busy||!confirm(t('Delete all local preview runs, memory and documents in this browser?','تمام اجراها، حافظه و اسناد آزمایشی این مرورگر حذف شوند؟')))return
 try{await api('reset',{});dialog.close();home();$('status').textContent=t('Local data cleared.','داده‌های محلی پاک شدند.')}catch(e){dialog.close();failed(e)}
}
$('home').onclick=()=>{home();sample.value=fa&&samples[2]?'2':'0';choose()}
$('fresh').onclick=home
sample.onchange=choose
for(const field of [q,$('conditions'),...docs])field.oninput=()=>{
 if(document.body.classList.contains('active')){reset();field.focus()}
 if(field!==$('conditions'))sample.value='own'
 updateCount()
}
q.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();form.requestSubmit()}}
form.onsubmit=e=>{
 e.preventDefault()
 if(busy)return
 const question=q.value.trim(),documents=docs.map(d=>d.value.trim()).filter(Boolean)
 if(!question){q.focus();return}
 if(!documents.length||documents.some(s=>s.length<10)){
  $('docs').open=true
  $('status').textContent=t('Enter at least one source. Each text needs ten or more characters.','حداقل یک منبع وارد کنید. هر متن باید دست‌کم ده نویسه داشته باشد.')
  ;(docs.find(d=>d.value.trim()&&d.value.trim().length<10)||docs[0]).focus()
  return
 }
 reset();request=new AbortController()
 document.body.classList.add('active');$('fresh').hidden=false
 runResearch({question,documents,profile:'free',cycles:Number($('rounds').value),conditions:$('conditions').value.trim()||undefined},seq,request.signal)
}
labels()
if(!samples?.length||typeof globalThis.stagingRequest!=='function'){
 $('status').textContent=t('The preview engine did not load. Reload this page.','موتور آزمایشی بارگیری نشد. صفحه را دوباره باز کنید.')
}else{
 $('go').disabled=false
 if(fa&&samples[2])sample.value='2'
 choose()
 if(isMemory())route()
}
`;

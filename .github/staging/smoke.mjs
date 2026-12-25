import {chromium} from 'playwright-core';
import {strict as assert} from 'node:assert';
import {resolve} from 'node:path';
import {candidate} from './inspect.mjs';
const local=process.argv[2]!=='--published';
const origin=local?'https://preview.example.test':'https://tital-stage-c0313c2-a9e5.web.app';
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',headless:true});
try {
  for(const [lang,width] of [['fa',390],['en',1280]]){
    const ctx=await browser.newContext({viewport:{width,height:860},serviceWorkers:'block'});
    const errors=[];
    const page=await ctx.newPage();
    page.setDefaultTimeout(16000);
    page.on('pageerror',err=>errors.push(err.name));
    await page.route('**/*',async route=>{
      const u=new URL(route.request().url());
      if(u.origin!==origin||!['/','/runtime.js','/preview.js','/favicon.ico'].includes(u.pathname)){
        errors.push('unexpected request');
        await route.abort();return;
      }
      if(u.pathname==='/favicon.ico')return route.fulfill({status:204,body:''});
      if(!local)return route.continue();
      const file=u.pathname==='/'?'index.html':u.pathname.slice(1);
      await route.fulfill({path:resolve(process.argv[2],file),contentType:file==='index.html'?'text/html;charset=utf-8':'text/javascript'});
    });
    const pageResponse=await page.goto(origin+'/?lang='+lang,{waitUntil:'load'});
    assert(pageResponse?.ok());
    if(!local)assert((await pageResponse.headerValue('content-security-policy'))?.includes("connect-src 'none'"));
    assert.equal(await page.locator('html').getAttribute('data-revision'),candidate);
    assert.equal(await page.locator('html').getAttribute('dir'),lang==='fa'?'rtl':'ltr');
    assert.equal(await page.evaluate(async()=>(await titalStage.api('status')).history.length),0);
    assert((await page.inputValue('#q')).length>15);
    await page.click('#go');
    await page.waitForSelector('#results .kt');
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    const run=await page.evaluate(async()=>{
      const {api}=titalStage;
      const history=(await api('status')).history;
      const result=await api('run',{runId:history[0].id});
      const source=await api('document',{url:result.sources[0].url});
      return {id:result.id,count:history.length,nodes:result.scientificMemory.nodes,
        calls:result.costs.cycle.calls,source:source.content===document.querySelector('#doc1').value,
        review:result.status==='AWAITING_HUMAN_REVIEW'};
    });
    assert(run.count===1 && run.nodes>0 && run.source && run.review && run.calls===0);
    await page.reload();
    await page.click('#memoryLink');
    await page.locator('.record').first().click();
    await page.waitForSelector('#results .kt');
    const restored=await page.evaluate(async()=>(await titalStage.api('status')).history[0].id);
    assert.equal(restored,run.id);
    assert.deepEqual(errors,[]);
    console.log('STAGING_BROWSER_PASS',local?'offline':origin,lang,width,'research, citations, memory and isolated reload');
    await ctx.close();
  }
} finally {await browser.close();}

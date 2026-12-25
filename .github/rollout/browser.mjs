// Public postflight. No operator session, credentials, or research requests.
import {strict as assert} from 'node:assert'
import {chromium} from '../staging/node_modules/playwright-core/index.mjs'

const site='https://tital-research-234612f6c9-ui.web.app'
const api='https://tital-api-891170111945.australia-southeast1.run.app'
const revision=process.env.GITHUB_SHA
assert.match(revision,/^[0-9a-f]{40}$/)
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',headless:true})
try{
  for(const mobile of [true,false]){
    const locale=mobile?'fa':'en'
    const ctx=await browser.newContext({locale,isMobile:mobile,hasTouch:mobile,serviceWorkers:'block',
      viewport:{width:mobile?390:1366,height:844}})
    let step='page load',fault=false
    try{
      const page=await ctx.newPage()
      page.setDefaultTimeout(25000)
      page.on('pageerror',()=>{fault=true})
      await ctx.route('**/*',route=>{
        const req=route.request(),u=new URL(req.url())
        const allowed=req.method()==='GET'&&(
          u.origin===site&&['/','/__/firebase/init.json','/favicon.ico'].includes(u.pathname)||
          u.origin==='https://www.gstatic.com'&&u.pathname.startsWith('/firebasejs/')||
          u.href===api+'/health')||
          u.href===api+'/api/status'&&(
            req.method()==='OPTIONS'||req.method()==='POST'&&req.postData()==='{}'&&!req.headers().authorization)
        if(!allowed)fault=true
        return allowed?route.continue():route.abort()
      })
      const res=await page.goto(site+'/?postflight='+revision+(mobile?'#memory-fa':''))
      assert.equal(res.status(),200)
      assert.equal(new URL(page.url()).origin,site)
      step='revision and language'
      const html=page.locator('html')
      assert.equal(await html.getAttribute('data-revision'),revision)
      assert.equal(await html.getAttribute('lang'),locale)
      assert.equal(await html.getAttribute('dir'),mobile?'rtl':'ltr')
      if(mobile){
        step='Persian archive'
        await page.locator('#memoryTitle').waitFor()
        assert.equal(await page.locator('#signin').innerText(),'ورود')
        await page.locator('#returnSearch').click()
      }
      step='research selector'
      await page.locator('#mode').selectOption({label:mobile?'پژوهش تیتال':'Tital Research'})
      for(const id of ['email','password','signin'])await page.locator('#'+id).waitFor()
      assert.equal(await page.locator('#signin').innerText(),mobile?'ورود':'Sign in')
      step='Firebase login initialization'
      await page.waitForFunction(()=>typeof auth!=='undefined'&&auth&&auth.currentUser===null&&
        typeof sdk.signInWithEmailAndPassword==='function'&&!document.getElementById('authMsg').textContent)
      assert.equal(await page.evaluate(async()=>{
        await ready
        return auth.app.options.projectId==='tital-research-234612f6c9'&&!auth.currentUser&&!role
      }),true)
      step='API health and anonymous denial'
      assert.equal(await page.evaluate(async expected=>{
        if(endpoint!==expected)return false
        await refreshServiceModes()
        const res=await fetch(endpoint+'/api/status',{credentials:'omit',redirect:'error',method:'POST',
          headers:{'Content-Type':'application/json'},body:'{}',signal:AbortSignal.timeout(15000)})
        return freeEngine==='local-extractive'&&deviceEngine===null&&offeredProfiles.join(',')==='free'&&
          res.status===401&&(await res.json()).error==='AUTH'
      },api),true)
      step='browser errors or unexpected requests'
      assert.equal(fault,false)
      console.log('PASS',mobile?'Persian mobile':'English desktop','revision, research selector, signed-out Firebase, free API, HTTP 401')
    }catch{
      // Never echo SDK responses, URLs, console output or request headers.
      throw Error('Browser verification failed at '+locale+' '+step)
    }finally{await ctx.close()}
  }
}finally{await browser.close()}

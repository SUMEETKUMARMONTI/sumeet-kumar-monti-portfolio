import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL})
const url=process.env.URL||'http://127.0.0.1:3100/'
const errors=[]
try{
 const outcomes=await Promise.allSettled([1440,360,1024,768].map(async width=>{
 const mobile=width<=850,reduce=width===1024
 const page=await browser.newPage({viewport:{width,height:width===768?1024:mobile?800:900},hasTouch:true,colorScheme:mobile?'light':'dark',reducedMotion:reduce?'reduce':'no-preference'})
 if(process.env.STATIC_TEST) await page.route('http://127.0.0.1:3100/**',route=>{
 const file=new URL(route.request().url()).pathname
 return route.fulfill({path:'out'+(file==='/'?'/index.html':file)})
 })
 page.on("pageerror",e=>errors.push(e.message))
 if(width!==1024)await page.addInitScript(()=>{const fn=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...a){return type==='webgl2'?null:fn.call(this,type,...a)}})
 page.on('requestfailed',r=>console.log(width,r.url().split('/').pop(),r.failure().errorText));page.setDefaultTimeout(8000)
 const current=async id=>{console.log(width,id);await page.waitForFunction(id=>document.querySelector('section[data-side=center]')?.id===id,id,{timeout:30000});await page.locator('#'+id).waitFor();await page.waitForTimeout(reduce?100:650)}
 const response=await page.goto(url+'#projects',{timeout:60000,waitUntil:'domcontentloaded'}); assert.ok(response.ok());assert.match(await response.text(),/type=.range./)
 await current("projects")
 assert.equal(await page.locator('.project').count(),6)
 assert.equal(await page.locator('.job').count(),6)
 for(const [section,words] of Object.entries({projects:['Developer Portfolio & Interactive Training Lab','SkyCast 3D'],experience:['AI Developer & Trainer','byteXL','AI with Python Trainee','Blockchain Trainee'],skills:['FastAPI','PostgreSQL','Technical training','scikit-learn']})){
  const copy=await page.locator('#'+section).textContent()
  for(const word of words)assert.ok(copy.includes(word),word)
 }
 const sky=page.locator('.project').filter({hasText:'SkyCast 3D'})
 for(const href of ['/skycast-desktop.png','/skycast-mobile.png','https://skycast-3d-weather.vercel.app','https://github.com/SUMEETKUMARMONTI/skycast-3d-weather'])assert.equal(await sky.locator('a[href="'+href+'"]').count(),1)
 const store=page.locator('.project').first()
 assert.match(await store.innerText(),/OpenAI Codex/)
 for(const href of ["https://github.com/SUMEETKUMARMONTI/SUMEET-KI-DUKAAN","https://sumeet-ki-dukaan.onrender.com/"]) assert.equal(await store.locator('a[href="'+href+'"]').count(),1)
 assert.equal(await page.locator('section').count(),8)
 assert.equal(await page.locator('.roles .card').count(),4)
 assert.ok(!(await page.locator("main").textContent()).includes("TODO"))
 if(!mobile)assert.equal(await page.locator('section[inert]').count(),7)
 if(reduce)assert.equal(await page.locator('#home').evaluate(el=>getComputedStyle(el).transform),'none')
 await page.keyboard.press("ArrowRight");await current("skills")
 await page.keyboard.press("PageDown");await current("experience")
 await page.keyboard.press("PageUp");await current("skills")
 await page.locator('.ring a').filter({hasText:'Python'}).first().click()
 await current("projects");await store.waitFor();assert.equal(await page.locator('.project:visible').count(),3)
 await page.getByRole("button",{name:"All",exact:true}).click()
 await page.evaluate(()=>location.hash="home");await current("home")
 await page.waitForTimeout(800)
 const theme=()=>page.locator('html').getAttribute('data-mode')
 const before=await theme();await page.getByLabel("Toggle theme").click();assert.notEqual(await theme(),before);await page.getByLabel("Toggle theme").click()
 const client=await page.context().newCDPSession(page)
 const touch=(type,x)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y:230}]})
 await touch('touchStart',290);await touch('touchMove',160);await touch('touchMove',55);await touch('touchEnd');await current("about")
 if(!mobile){await page.mouse.move(230,400);await page.mouse.wheel(0,350);await current("projects")}
 await page.evaluate(()=>location.hash="training");await current("training")
 await page.locator('input[type=range]').press('End')
 await page.getByText(/51 correct/).waitFor()
 await page.locator('#training input[type=range]').press('Home')
 await page.getByText(/96 correct/).waitFor()
 await page.locator('#training summary').last().click()
 assert.ok(await page.locator('#training details[open]').count())
 await page.evaluate(()=>location.hash="contact");await current('contact')
 await page.waitForTimeout(700)
 await page.evaluate(()=>{window.targets=[];document.addEventListener('click',e=>{const a=e.target.closest("a");if(a){window.targets.push(a.href);e.preventDefault()}},true)})
 assert.equal(await page.locator('a[href^="tel:"]').count(),0)
 assert.equal(await page.locator('#contact a[href^="mailto:"]').innerText(),"sumeetkrm07@gmail.com")
 assert.equal(await page.locator('#contact a[href^="https://wa.me/"] svg').count(),1)
 await page.locator('#contact a[href^="mailto:"]').click()
 await page.locator('#contact a[href*="youtube.com"]').click()
 assert.deepEqual(await page.evaluate(()=>window.targets),["mailto:sumeetkrm07@gmail.com","https://www.youtube.com/@thinkwithsumeetkumarmonti"])
 for(const id of ['home','about','projects','skills','experience','training','publications','contact']){
 await page.evaluate(id=>location.hash=id,id);await current(id);await page.waitForTimeout(reduce?60:570)
 const overflow=await page.locator('#'+id).evaluate(s=>s.scrollWidth-s.clientWidth)
 assert.ok(overflow<=2, id+" overflow at "+width+": "+overflow)
 if(mobile)assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)
 if(process.env.CAPTURE&&width!==1024)await page.screenshot({path:'../work/deck'+width+id+'.png'})
 }
 console.log("PASS",width);await page.close()
 }))
 for(const o of outcomes)if(o.status==='rejected')errors.push(o.reason.message);assert.deepEqual(errors,[])
}finally{await browser.close()}






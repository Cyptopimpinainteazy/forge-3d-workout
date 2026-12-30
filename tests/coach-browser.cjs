'use strict';
const {chromium}=require('playwright'),a=require('node:assert/strict'),{createForgeServer}=require('../server/app.cjs');
(async()=>{const server=createForgeServer({dbFile:':memory:'});await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;let browser;
try{browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader']});
 for(const viewport of [{width:1440,height:1000},{width:390,height:844}]){
 const ctx=await browser.newContext({viewport,reducedMotion:'reduce'}),page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
 await page.goto(base+'/index.html#coach');await page.locator('#coachGoal').waitFor();await page.locator('#coachGoal').selectOption('strength');await page.locator('#coachMinutes').selectOption('10');await page.locator('[data-coach=savePrefs]').click();a.match(await page.locator('#coachStatus').innerText(),/saved/i);
 await page.locator('[data-coach="ask:recovery"]').click();a.match(await page.locator('.coach-chat').innerText(),/not measured physiology/);
 await page.locator('[data-coach=saveWeek]').click();a.match(await page.locator('#coachStatus').innerText(),/Added/);await page.reload();a.equal(await page.locator('#coachGoal').inputValue(),'strength');
 await page.locator('[data-coach=start]').click();await page.locator('.cali-guided').waitFor();a.match(await page.locator('.cali-guided').innerText(),/COACH/);
 a.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));a.deepEqual(errors,[]);await ctx.close();
 }console.log('PASS desktop/mobile COACH preference, Q&A, calendar, launch');
}catch(err){console.error(err);process.exitCode=1;}finally{await browser?.close();await new Promise(r=>server.close(r));}})();

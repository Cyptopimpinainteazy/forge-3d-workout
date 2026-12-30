'use strict';
// Run independently against the real in-memory service on desktop and mobile viewports.
const {chromium}=require('playwright'),a=require('node:assert/strict'),{createForgeServer}=require('../server/app.cjs');
(async()=>{
 const server=createForgeServer({dbFile:':memory:'});await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;let browser;
 try{
  browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox','--enable-unsafe-swiftshader']});
  const fixtures=[];
  for(const [name,viewport] of [['desktop',{width:1440,height:1000}],['mobile',{width:390,height:844}]]){
   const ctx=await browser.newContext({viewport,reducedMotion:'reduce'}),page=await ctx.newPage(),errors=[];fixtures.push({ctx,page,errors});page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
   await page.goto(base+'/index.html#account');await page.locator('#accountForm').waitFor();await page.locator('#accountForm [name=email]').fill(name+'-dominion@example.invalid');await page.locator('#accountForm [name=password]').fill('fixture-dominion-only-42');await page.locator('#accountForm button[value=register]').click();await page.locator('[data-account=logout]').waitFor();
   await page.locator('#nav [data-v=arena]').click();await page.locator('#domCreate').waitFor();a.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
  }
  const [first,second]=fixtures.map(x=>x.page);
  await first.locator('#domCreate [name=name]').fill('Browser Wolves');await first.locator('#domCreate [name=alias]').fill('Desktop Wolf');await first.locator('#domCreate [name=visible]').check();await first.locator('#domCreate button').click();await first.locator('[data-dom=invite]').waitFor();await first.locator('[data-dom=invite]').click();await first.locator('#domInvite').waitFor();const code=await first.locator('#domInvite').inputValue();
  await second.locator('#domJoin [name=code]').fill(code);await second.locator('#domJoin [name=alias]').fill('Mobile Wolf');await second.locator('#domJoin button').click();await second.getByText('Mobile Wolf (you)',{exact:true}).waitFor();a.equal(await second.locator('[data-dom=invite]').count(),0);
  await first.locator('[data-dom="claim:workout"]').click();await first.waitForFunction(()=>document.querySelector('[data-dom="claim:workout"]').disabled);
  await first.locator('[data-dom="claim:checkin"]').click();await first.locator('[data-dom="redeem:ember"]:enabled').waitFor();await first.locator('[data-dom="redeem:ember"]').click();await first.locator('[data-dom="equip:ember"]').click();await first.waitForFunction(()=>document.querySelector('[data-dom="equip:ember"]').textContent==='Equipped');
  await second.locator('[data-dom=refresh]').click();await second.waitForFunction(()=>document.querySelector('#dominionHost').textContent.includes('50 XP'));a.match(await second.locator('#dominionHost').innerText(),/Desktop Wolf/);
  a.match(await second.locator('.dom-team').innerText(),/1 \/ 6 claims/);await second.locator('[data-dom="board:season"]').click();a.equal(await second.locator('[data-dom="board:season"]').getAttribute('aria-pressed'),'true');await second.locator('[data-dom="roster:lifetime"]').click();a.equal(await second.locator('[data-dom="roster:lifetime"]').getAttribute('aria-pressed'),'true');
  for(const {ctx,page,errors} of fixtures){a.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));a.deepEqual(errors,[]);await ctx.close();}
  console.log('PASS desktop and mobile — sign in, family create/join, privacy, shared ranking, bounded missions and reward redemption');
 }catch(e){console.error(e);process.exitCode=1;}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
})();

// Run with Playwright, or pass the single-file build to exercise its embedded grid.
const {chromium}=require('playwright');
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
const serve=require('./serve.cjs'), bngFixture=require('./review-test.cjs');
(async()=>{
  const server=serve();await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const standalone=process.argv[2],url=standalone?pathToFileURL(path.resolve(standalone)).href:'http://127.0.0.1:'+server.address().port+'/';
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try{
    const ctx=await browser.newContext({viewport:{width:390,height:844},permissions:['geolocation'],
      geolocation:{latitude:52.6041010303728,longitude:-1.9962599614231544,accuracy:4},offline:!!standalone});
    let page=await ctx.newPage();page.setDefaultTimeout(10000);
    await page.goto(url);await page.locator('#offline[data-ready=true]').waitFor();
    if(!standalone){await page.reload();await ctx.setOffline(true);}
    await page.locator('#add').click();await page.locator('#import-action').click();
    await page.locator('#file:enabled').setInputFiles({name:'Grid check.pdf',mimeType:'application/pdf',buffer:Buffer.from(await bngFixture())});
    await page.getByRole('heading',{name:'Grid check.pdf'}).waitFor();
    await page.locator('#gps').click();await page.locator('.live').waitFor();
    await page.locator('#name').fill('North gate');
    // Abort exactly one real IndexedDB transaction, without modifying existing data.
    await page.evaluate(()=>{
      const add=IDBObjectStore.prototype.add;
      IDBObjectStore.prototype.add=function(value,...args){
        const request=add.call(this,value,...args);
        if(this.name==='pins'){IDBObjectStore.prototype.add=add;this.transaction.abort();}
        return request;
      };
    });
    await page.locator('#save').click();await page.locator('#message').filter({hasText:/storage transaction failed/}).waitFor();
    assert.equal(await page.locator('#name').inputValue(),'North gate');assert.equal(await page.locator('#save').isEnabled(),true);
    assert.equal(await page.locator('#pins li').count(),0);
    await page.locator('#save').click();await page.locator('#pins li').filter({hasText:'E 400350 · N 300700'}).waitFor();
    assert.equal(await page.locator('#pins li').count(),1);
    await page.locator('#feature-search').fill('missing');assert.equal(await page.locator('#pins li').count(),0);
    await page.locator('#feature-search').fill('NORTH');await page.locator('.saved-feature').click();
    assert.ok(await page.locator('#focus-ring').isVisible());
    await page.locator('#zoom-fit').click();assert.equal(await page.locator('#zoom-out').isDisabled(),true);
    const fit=await page.locator('.paper-scroll').evaluate(s=>{
      const r=s.getBoundingClientRect(),c=document.querySelector('#canvas').getBoundingClientRect();
      return Math.abs(c.height-r.height)<2&&c.width<=r.width+1;
    });assert.equal(fit,true);
    await page.close();await new Promise(r=>server.close(r));page=await ctx.newPage();await page.goto(url);
    await page.locator('#pins li').filter({hasText:'North gate'}).waitFor();assert.equal(await page.locator('#pins li').count(),1);
    console.log('PASS BNG import offline, independently known grid reference, aborted pin save and retry, search, locate, fit, offline tab reopen ('+(standalone?'standalone':'service worker')+').');
  }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

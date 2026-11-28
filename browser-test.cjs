// Requires Playwright and a Chromium installation. Uses a disposable browser profile.
const {chromium}=require('playwright'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path'),assert=require('node:assert/strict');
const serve=require('./serve.cjs');
(async()=>{
  const server=serve(); await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const url='http://127.0.0.1:'+server.address().port+'/';
  const dir=await fs.mkdtemp(path.join(os.tmpdir(),'tf-map-test-'));
  const options={headless:true,executablePath:process.env.CHROMIUM_PATH,geolocation:{latitude:50.75,longitude:-2.35,accuracy:4},permissions:['geolocation'],viewport:{width:390,height:844}};
  // In restricted CI, serve assets through Playwright's request fixture.
  // This mode exercises the UI and storage, but does not test offline caching.
  const fixtureMode=process.env.TF_ASSET_FIXTURE==='1';
  async function fixtures(context){
    if(!fixtureMode) return;
    await context.route(url+'**',async route=>{
      const filename=new URL(route.request().url()).pathname.slice(1)||'index.html';
      if(!/^[\w.-]+$/.test(filename)) return route.abort();
      const types={'.mjs':'text/javascript','.js':'text/javascript','.html':'text/html','.css':'text/css','.png':'image/png'};
      try {await route.fulfill({body:await fs.readFile(path.join(__dirname,filename)),contentType:types[path.extname(filename)]||'application/octet-stream'});}
      catch{await route.abort();}
    });
  }
  let ctx;
  try{
    ctx=await chromium.launchPersistentContext(dir,options);
    await fixtures(ctx);
    const page=await ctx.newPage();page.on('pageerror',e=>console.error(e.message));
    await page.goto(url);
    if(!fixtureMode){
      await page.getByText('Ready offline',{exact:true}).waitFor();
      await page.reload(); await ctx.setOffline(true);
    }
    await page.locator('#file:enabled').waitFor();
    await page.locator('#file').setInputFiles(path.join(__dirname,'sample.pdf'));
    await page.getByRole('heading',{name:'sample.pdf'}).waitFor();
    if(process.env.TF_PREVIEW_PATH){ await page.evaluate(()=>document.fonts.ready); await page.screenshot({path:process.env.TF_PREVIEW_PATH,fullPage:true}); }
    await page.locator('#gps').click();await page.locator('.live').waitFor();
    const left=parseFloat(await page.locator('.live').evaluate(e=>e.style.left));
    assert.ok(Math.abs(left-50)<.1);
    await page.locator('#name').fill('North gate');await page.locator('#save').click(); await page.getByText('Pin saved: North gate').waitFor();
    await ctx.close();ctx=null;
    await new Promise(resolve=>server.close(resolve));
    ctx=await chromium.launchPersistentContext(dir,{...options,offline:true});
    await fixtures(ctx);
    const reopened=await ctx.newPage();await reopened.goto(url);
    await reopened.getByRole('heading',{name:'sample.pdf'}).waitFor();await reopened.locator('#pins li').waitFor();
    assert.match(await reopened.locator('#pins').innerText(),/North gate/);
    assert.equal(await reopened.locator('.dot').count(),1);
    console.log('PASS: PDF import, simulated GPS, named pin and restored map and pin after browser restart. Assets: '+(fixtureMode?'intercepted test files':'offline service worker with server stopped'));
  }finally{if(ctx)await ctx.close();server.close();await fs.rm(dir,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});

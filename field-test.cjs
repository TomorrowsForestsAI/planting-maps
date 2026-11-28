// node field-test.cjs path/to/TF-Maps-Local.html [optional-screenshot.png]
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os'),{pathToFileURL}=require('node:url');
(async()=>{
  const url=pathToFileURL(path.resolve(process.argv[2])).href;
  const dir=await fs.mkdtemp(path.join(os.tmpdir(),'tf-field-'));
  const options={headless:true,executablePath:process.env.CHROMIUM_PATH,offline:true,viewport:{width:480,height:950},permissions:['geolocation'],geolocation:{latitude:50.75,longitude:-2.35,accuracy:4}};
  let ctx;
  const errors=[],remote=[];
  async function launch(){
    ctx=await chromium.launchPersistentContext(dir,options);
    const page=await ctx.newPage();page.setDefaultTimeout(8000);
    page.on('pageerror',err=>errors.push(err.message));page.on('request',req=>{if(/^https?:/.test(req.url()))remote.push(req.url());});
    await page.goto(url);return page;
  }
  try{
    let page=await launch();
    await page.locator('#demo:enabled').waitFor();await page.locator('#nav-dis').click();
    await page.getByRole('button',{name:/One-hectare field check/}).click();
    await page.getByRole('heading',{name:'One-hectare field check.pdf'}).waitFor();
    // PDF controls in page points, copied from the published fixture design.
    const dx=28.3,dy=18.0;
    const corners=[[240-dx,260+dy],[240+dx,260+dy],[240+dx,260-dy],[240-dx,260-dy]];
    async function tap([x,y]){
      const canvas=page.locator('#canvas'),rect=await canvas.boundingBox();
      await canvas.click({position:{x:rect.width*x/480,y:rect.height*(560-y)/560}});
    }
    async function mode(kind){await page.locator('[data-tool="'+kind+'"]').click();}
    async function save(name){await page.locator('#feature-name').fill(name);await page.locator('#finish-feature').click();await page.locator('#features').getByText(name,{exact:true}).waitFor();}
    await mode('area');
    for(const p of [corners[0],corners[1],corners[3]])await tap(p);
    await page.locator('#undo-point').click();await tap(corners[2]);await tap(corners[3]);
    const actual=await page.locator('#measure-value').innerText();assert.ok(Math.abs(parseFloat(actual)-1)<0.07,actual);
    if(process.argv[3]){
      await page.evaluate(()=>window.scrollTo(0,0));await page.screenshot({path:process.argv[3]});
    }
    await save('West block');
    await mode('line');await tap(corners[0]);await tap(corners[1]);
    assert.ok(Math.abs(parseFloat(await page.locator('#measure-value').innerText())-100)<5);await save('North fence');
    await mode('circle');await tap([240,260]);await tap(corners[1]);await save('Buffer circle');
    await mode('track');await page.locator('#feature-name').fill('Trial walk');await page.locator('#finish-feature').click();
    await page.waitForFunction(()=>document.querySelector('#tool-title').textContent.includes('1 fix'));
    await ctx.setGeolocation({latitude:50.7504,longitude:-2.349,accuracy:5});
    try{await page.waitForFunction(()=>document.querySelector('#tool-title').textContent.includes('2 fixes'));}
    catch(error){throw Error('Second GPS fix failed: '+await page.locator('#tool-title').innerText()+' / '+await page.locator('#message').innerText(),{cause:error});}
    await page.locator('#finish-feature').click();
    await page.locator('#filing summary').click();await page.locator('#map-folder').fill('Dorset');await page.locator('#move-map').click();
    await page.locator('#nav-lib').click();await page.locator('#folder-filter').selectOption('f/Dorset');await page.locator('#footprints-toggle').click();
    await page.locator('#footprints svg [role=button]').click();await page.locator('#features li').first().waitFor();
    await ctx.close();ctx=null;
    page=await launch();await page.getByRole('heading',{name:'One-hectare field check.pdf'}).waitFor();await page.locator('#features li').first().waitFor();
    assert.equal(await page.locator('#features li').count(),4);
    await page.locator('#exchange summary').click();
    const files={};
    for(const format of ['geojson','kml','gpx']){
      const next=page.waitForEvent('download');await page.locator('[data-format="'+format+'"]').click();
      files[format]=await fs.readFile(await (await next).path(),'utf8');
      if(process.env.TF_EXPORT_CHECK_DIR)await fs.writeFile(path.join(process.env.TF_EXPORT_CHECK_DIR,'field-check.'+format),files[format]);
    }
    const fc=JSON.parse(files.geojson);assert.equal(fc.features.length,4);
    const walk=fc.features.find(f=>f.properties.kind==='track');assert.equal(walk.geometry.coordinates.length,2);assert.equal(walk.properties.timestamps.length,2);
    for(const [format,tag] of [['kml','Placemark'],['gpx','trk']]){
      const count=await page.evaluate(([xml,tag])=>new DOMParser().parseFromString(xml,'application/xml').getElementsByTagName(tag).length,[files[format],tag]);
      assert.equal(count,4);
    }
    const upload=(data)=>page.locator('#feature-file').setInputFiles({name:'crew.geojson',mimeType:'application/geo+json',buffer:Buffer.from(JSON.stringify(data))});
    await upload(fc);await page.getByText('Imported 4 features.',{exact:true}).waitFor();
    await upload(fc);await page.getByText('This file has already been imported on this sheet.').waitFor();
    await upload({...fc,features:[fc.features[0],{type:'Feature',geometry:{type:'Point',coordinates:[10,80]}}]});
    await page.getByText(/A feature lies outside this sheet/).waitFor();assert.equal(await page.locator('#features li').count(),8);
    for(const [i,format] of ['kml','gpx'].entries()){
      await page.locator('#feature-file').setInputFiles({name:'crew.'+format,mimeType:'application/xml',buffer:Buffer.from(files[format])});
      await page.waitForFunction(n=>document.querySelectorAll('#features li').length===n,12+4*i);
    }
    assert.deepEqual(errors,[]);assert.deepEqual(remote,[]);
    console.log('PASS offline browser restart, 1 ha practice boundary ('+actual+'), distance, undo, circle, mock GPS track, folder, clickable footprint, GeoJSON/KML/GPX downloads and imports, atomic import and duplicate handling; zero external HTTP requests.');
  } finally {if(ctx)await ctx.close();await fs.rm(dir,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});

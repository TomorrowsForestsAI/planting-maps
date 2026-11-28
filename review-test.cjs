const {test}=require('node:test');
const assert=require('node:assert/strict');
const lib=require('./pdf-lib.js');
globalThis.proj4=require('./proj4.js');

// GDAL/PROJ 27700 -> 4277 supplied the raw four corners of this fictional 1 km square.
// Independent 27700 -> 4326 using OSTN15 gave the GPS coordinate of E400350 N300700.
const corners=[52.59743728729889,-2,52.60642810930841,-2,52.60642718872751,-1.985231681739774,52.59743636701546,-1.9852347052326424];
async function fixture() {
  const doc=await lib.PDFDocument.create(),page=doc.addPage([600,800]);
  const local=[0,0,0,1,1,1,1,0];
  page.node.set(lib.PDFName.of('VP'),doc.context.obj([{Type:'Viewport',BBox:[50,100,450,700],
    Measure:{Type:'Measure',Subtype:'GEO',LPTS:local,Bounds:local,GPTS:corners,GCS:{Type:'PROJCS',EPSG:27700}}}]));
  return doc.save();
}
module.exports=fixture;
if(require.main===module||process.env.NODE_TEST_CONTEXT)test('a rotated inset BNG sheet agrees with a GDAL/OSTN15 interior control after serialisation',async()=>{
  const geo=await import('./geo.mjs');
  const pdf=await lib.PDFDocument.load(await fixture());
  const frame=structuredClone(await geo.readSiteFrame(pdf,lib));
  const latitude=52.6041010303728,longitude=-1.9962599614231544;
  const page=geo.locate(frame,latitude,longitude);
  assert.ok(Math.hypot(page[0]-190,page[1]-520)<0.002);
  assert.equal(geo.gridReference(frame,latitude,longitude),'E 400350 · N 300700');
  const rotated={frame,matrix:[0,2,2,0,-10,-5]};
  const tap=geo.pointFromRaster(rotated,...geo.pageToRaster(rotated,page));
  assert.ok(Math.abs(tap.lat-latitude)<1e-9&&Math.abs(tap.lon-longitude)<1e-9);
  assert.equal(geo.locate(frame,0,0),null);
  assert.equal(geo.pointFromRaster(rotated,0,0),null);
  assert.throws(()=>geo.readFrame(pdf,lib),/4326/);
});
if(require.main===module||process.env.NODE_TEST_CONTEXT)test('both pin and track use valid, fresh fixes',async()=>{
  const {freshFix}=await import('./device.mjs'),now=100000;
  const valid={time:now,lat:51,lon:-2,accuracy:4};
  assert.equal(freshFix(valid,now),true);
  for(const invalid of [{time:now+1},{time:now-30000},{accuracy:NaN},{accuracy:-1},{lat:Infinity},{lon:-181}])
    assert.equal(freshFix({...valid,...invalid},now),false);
});

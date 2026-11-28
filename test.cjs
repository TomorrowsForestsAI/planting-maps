const assert=require('node:assert/strict'), test=require('node:test');
const lib=require('./pdf-lib.js'), fixture=require('./fixture.cjs');
test('Real PDF objects, inset frame, axis order, off-sheet fix and invalid profiles', async()=>{
  const {readFrame,locate}=await import('./geo.mjs');
  const read=async options=>readFrame(await lib.PDFDocument.load(await fixture(50.75,-2.35,options)),lib);
  const frame=await read({});
  for(const [lat,lon,x,y] of [[50.75,-2.35,240,260],[50.755,-2.355,40,460],[50.745,-2.345,440,60]]){
    const p=locate(frame,lat,lon);
    assert.ok(Math.hypot(p[0]-x,p[1]-y)<1e-6);
  }
  assert.equal(locate(frame,51,-2.35),null);
  for(const options of [{plain:true},{crs:27700},{warp:true}]) await assert.rejects(read(options));
});

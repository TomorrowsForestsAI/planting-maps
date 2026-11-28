// node fixture.cjs [latitude longitude output.pdf] creates an original practice sheet.
const fs=require('node:fs');
const {PDFDocument,PDFName,rgb}=require('./pdf-lib.js');
async function fixture(lat=50.75,lon=-2.35,options={}){
  const doc=await PDFDocument.create(), page=doc.addPage([480,560]);
  page.drawText('Planting Maps | Practice sheet',{x:40,y:520,size:20});
  page.drawText('Synthetic coordinates and features. For testing only.',{x:40,y:496,size:12});
  page.drawRectangle({x:40,y:60,width:400,height:400,color:rgb(.86,.91,.83)});
  for(let n=0;n<=4;n++){
    page.drawLine({start:{x:40+100*n,y:60},end:{x:40+100*n,y:460},color:rgb(.55,.65,.55)});
    page.drawLine({start:{x:40,y:60+100*n},end:{x:440,y:60+100*n},color:rgb(.55,.65,.55)});
  }
  page.drawCircle({x:240,y:260,size:3});
  page.drawText('Centre control',{x:248,y:265,size:12});
  page.drawText(lat.toFixed(5)+', '+lon.toFixed(5),{x:44,y:30,size:13});
  const s=.005, local=[0,0,0,1,1,1,1,0];
  const geo={Type:'Measure',Subtype:'GEO',Bounds:local,LPTS:local,GPTS:[lat-s,lon-s,lat+s,lon-s,lat+s,lon+s,lat-s,lon+s],GCS:{Type:'GEOGCS',EPSG:4326,WKT:PDFName.of('unused')}};
  delete geo.GCS.WKT;
  if(options.crs)geo.GCS.EPSG=options.crs;
  if(options.warp)geo.GPTS[4]+=.001;
  if(!options.plain)page.node.set(PDFName.of('VP'),doc.context.obj([{Type:'Viewport',BBox:[40,60,440,460],Measure:geo}]));
  return doc.save();
}
module.exports=fixture;
if(require.main===module){const [lat,lon,path]=process.argv.slice(2);fixture(lat===undefined?undefined:Number(lat),lon===undefined?undefined:Number(lon)).then(bytes=>fs.writeFileSync(path || 'sample.pdf',bytes));}

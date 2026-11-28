// node fixture.cjs [latitude longitude output.pdf] creates an original practice sheet.
const fs=require('node:fs');
const {PDFDocument,PDFName,rgb}=require('./pdf-lib.js');
async function fixture(lat=50.75,lon=-2.35,options={}){
  const doc=await PDFDocument.create(), page=doc.addPage([480,560]);
  page.drawText("Tomorrow's Forests Maps",{x:40,y:520,size:24,color:rgb(.255,.365,.33)});
  page.drawText('Synthetic coordinates and features. For testing only.',{x:40,y:496,size:12});
  page.drawRectangle({x:40,y:60,width:400,height:400,color:rgb(.86,.91,.83)});
  // A fictional woodland with three coupes, rides, a burn and contour lines.
  const drawShape=(path,style)=>page.drawSvgPath(path,{x:40,y:460,...style});
  drawShape('M0 0 L151 0 L180 81 L136 171 L61 145 L0 198 Z',{color:rgb(.60,.70,.57)});
  drawShape('M210 0 L400 0 L400 109 L319 140 L209 90 Z',{color:rgb(.72,.79,.61)});
  drawShape('M115 233 L207 143 L278 178 L338 269 L294 400 L101 400 L70 315 Z',{color:rgb(.64,.74,.61)});
  for(let n=-8;n<34;n++){
    const a=n*17;
    // Bound every point to the map frame so contours never enter the margins.
    const clamp=value=>Math.max(0,Math.min(400,value));
    drawShape('M0 '+clamp(a)+' C95 '+clamp(a-45)+' 103 '+clamp(a+67)+' 186 '+clamp(a+24)+' C240 '+clamp(a+1)+' 315 '+clamp(a-49)+' 400 '+clamp(a+3),{borderColor:rgb(.52,.61,.5),borderWidth:.55});
  }
  drawShape('M0 259 C54 242 87 290 139 251 S228 220 259 177 S348 174 400 148',{borderColor:rgb(.40,.60,.63),borderWidth:3});
  const ride='M46 400 L68 321 L139 250 L185 163 L206 96 L181 0';
  drawShape(ride,{borderColor:rgb(.39,.44,.36),borderWidth:6});
  drawShape(ride,{borderColor:rgb(.96,.93,.80),borderWidth:4});
  for(let n=0;n<=4;n++){
    page.drawLine({start:{x:40+100*n,y:60},end:{x:40+100*n,y:460},color:rgb(.55,.65,.55)});
    page.drawLine({start:{x:40,y:60+100*n},end:{x:440,y:60+100*n},color:rgb(.55,.65,.55)});
  }
  page.drawCircle({x:240,y:260,size:3});
  page.drawText('Centre control',{x:248,y:265,size:12});
  if(options.reference){
    // Half-widths in PDF user units for a local 100 m square centred here.
    const p=lat*Math.PI/180, e2=0.0066943799901413165;
    const w=Math.sqrt(1-e2*Math.sin(p)**2), perDegree=Math.PI/180*6378137;
    const halfX=50*400/(.01*perDegree*Math.cos(p)/w);
    const halfY=50*400/(.01*perDegree*(1-e2)/w**3);
    const style={color:rgb(.55,.18,.07)};
    page.drawRectangle({x:240-halfX,y:260-halfY,width:2*halfX,height:2*halfY,borderWidth:1.5,borderColor:style.color});
    for(const [label,dx,dy] of [['A',-1,1],['B',1,1],['C',1,-1],['D',-1,-1]]){
      const x=240+dx*halfX,y=260+dy*halfY;
      page.drawCircle({x,y,size:2.5,...style});
      page.drawText(label,{x:x+(dx<0?-11:4),y:y+(dy<0?-10:3),size:10,...style});
    }
    page.drawText('A-B-C-D: 100 m sides / 1 hectare',{x:40,y:475,size:12,...style});
  }
  page.drawText(lat.toFixed(5)+', '+lon.toFixed(5),{x:44,y:30,size:13});
  const s=.005, local=[0,0,0,1,1,1,1,0];
  const geo={Type:'Measure',Subtype:'GEO',Bounds:local,LPTS:local,GPTS:[lat-s,lon-s,lat+s,lon-s,lat+s,lon+s,lat-s,lon+s],GCS:{Type:'GEOGCS',EPSG:4326}};
  if(options.crs)geo.GCS.EPSG=options.crs;
  if(options.warp)geo.GPTS[4]+=.001;
  if(!options.plain)page.node.set(PDFName.of('VP'),doc.context.obj([{Type:'Viewport',BBox:[40,60,440,460],Measure:geo}]));
  return doc.save();
}
module.exports=fixture;
if(require.main===module){const [lat,lon,path]=process.argv.slice(2);fixture(lat===undefined?undefined:Number(lat),lon===undefined?undefined:Number(lon)).then(bytes=>fs.writeFileSync(path || 'sample.pdf',bytes));}

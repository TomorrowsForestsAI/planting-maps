// Original fictional forestry field sheet with embedded WGS84 registration.
const fs=require('node:fs'),fixture=require('./fixture.cjs');
const {PDFDocument,rgb}=require('./pdf-lib.js');
async function make(){
  const doc=await PDFDocument.load(await fixture(50.775,-2.32)),p=doc.getPages()[0];
  const colour=hex=>rgb(...hex.match(/../g).map(x=>parseInt(x,16)/255));
  p.drawRectangle({x:40,y:60,width:400,height:400,color:colour('e9e5ce')});
  const path=(s,fill,stroke,width=1)=>p.drawSvgPath(s,{x:40,y:460,...(fill?{color:colour(fill)}:{}),...(stroke?{borderColor:colour(stroke),borderWidth:width}:{})});
  path('M0 0H226L178 71 103 132 61 175 0 163Z','b8c49d');
  path('M227 400H400V151L355 178 316 243 263 287Z','b5c5ae');
  for(let k=-9;k<32;k++){
    const clamp=n=>Math.max(0,Math.min(400,n)),y=k*16;
    path('M0 '+clamp(y)+' C80 '+clamp(y+36)+' 171 '+clamp(y-76)+' 220 '+clamp(y-59)+' C286 '+clamp(y-32)+' 333 '+clamp(y+30)+' 400 '+clamp(y+15),null,'a8a78f',.65);
  }
  const river='M0 277 C43 253 63 298 107 257 C158 209 200 259 249 195 C306 117 328 155 400 100';
  path(river,null,'8da7ac',8);path(river,null,'bdd6d8',5);
  const ride='M95 400 L134 335 172 274 179 211 220 149 254 107 286 63 314 0';
  path(ride,null,'8e7758',5);path(ride,null,'fcf4d8',3);
  for(const [name,x,y] of [['North ride',276,390],['Valley burn',89,220],['Footbridge',225,246]]){
    p.drawText(name,{x,y,size:10,color:colour('354239')});
  }
  p.drawText('Valley access routes',{x:40,y:473,size:13,color:colour('354239')});
  fs.writeFileSync('access.pdf',await doc.save());
}
make().catch(e=>{console.error(e);process.exitCode=1;});

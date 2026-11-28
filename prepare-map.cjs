// node prepare-map.cjs source.pdf new-site.pdf
// Use a desktop GDAL/PROJ installation. Only PDF bytes are copied into staging.
const {execFileSync}=require('node:child_process');
const fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os');
const lib=require('./pdf-lib.js');
async function prepare(input,output) {
  if(!input||!output||path.extname(output).toLowerCase()!=='.pdf')throw Error('Use node prepare-map.cjs input.pdf new-site.pdf');
  const staging=await fs.mkdtemp(path.join(os.tmpdir(),'tf-prepare-map-'));
  const env={...process.env,PROJ_NETWORK:'OFF',GDAL_PAM_ENABLED:'NO'};
  function run(command,args){
    try{return execFileSync(path.join(env.TF_GDAL_BIN||'',command),args,{env,encoding:'utf8',stdio:['ignore','pipe','pipe'],maxBuffer:8*1024*1024,windowsHide:true});}
    catch(err){
      if(err.code==='ENOENT')throw Error('Install GDAL and PROJ, or set TF_GDAL_BIN to the GDAL executable directory.');
      const messages=[...new Set(String(err.stderr||err.message).trim().split(/\r?\n/))];
      throw Error(command+' failed. '+messages.slice(-4).join('\n'));
    }
  }
  try {
    const src=path.join(staging,'source.pdf'),raster=path.join(staging,'warped.tif'),pdf=path.join(staging,'site.pdf');
    await fs.copyFile(input,src);
    const source=await lib.PDFDocument.load(await fs.readFile(src));
    if(source.getPageCount()!==1)throw Error('Choose a single-page source.');
    const page=source.getPages()[0].node, get=k=>page.lookup(lib.PDFName.of(k));
    const vp=get('VP'),legacy=get('LGIDict');
    if((vp&&legacy)||(vp&&(!(vp instanceof lib.PDFArray)||vp.size()!==1))||(legacy instanceof lib.PDFArray&&legacy.size()!==1)||(!vp&&!legacy))throw Error('Expected one embedded geographic map frame.');
    const details=JSON.parse(run('gdalinfo',['-json',src]));
    if(!details.coordinateSystem?.wkt||!details.geoTransform||!details.wgs84Extent)throw Error('GDAL could not resolve embedded georeferencing.');
    const boundary=details.wgs84Extent.coordinates?.[0];
    if(!Array.isArray(boundary)||!boundary.length)throw Error('Missing WGS84 page extent.');
    const span=[0,1].map(i=>Math.max(...boundary.map(p=>p[i]))-Math.min(...boundary.map(p=>p[i])));
    if(span.some(n=>!Number.isFinite(n)||n<=0||n>0.15))throw Error('Source page is outside the local site profile.');
    // Use equal ground distances per pixel in both axes. A square angular
    // pixel stretches a British sheet horizontally by about sixty percent.
    const latitudes=boundary.map(p=>p[1]);
    const latitude=(Math.min(...latitudes)+Math.max(...latitudes))*Math.PI/360;
    if(Math.abs(latitude)>85*Math.PI/180)throw Error('Source page exceeds the supported latitude range.');
    const e2=0.0066943799901413165;
    const longitudeScale=Math.cos(latitude)*(1-e2*Math.sin(latitude)**2)/(1-e2);
    const latStep=Math.max(span[0]*longitudeScale,span[1])/2300;
    const resolution=[String(latStep/longitudeScale),String(latStep)];
    const neatline=details.metadata?.['']?.NEATLINE;
    const clip=neatline?['-cutline',neatline,'-cutline_srs',details.coordinateSystem.wkt,'-crop_to_cutline']:[];
    // Rebuild the neatline in the target CRS. Copying it can leave projected
    // coordinates in source units while the output advertises geographic WGS84.
    run('gdalwarp',['-q','-nomd','-t_srs','EPSG:4326','-to','ONLY_BEST=YES','-to','ALLOW_BALLPARK=NO',...clip,'-r','bilinear','-tr',...resolution,src,raster]);
    run('gdal_translate',['-q','-of','PDF','-co','GEO_ENCODING=ISO32000',raster,pdf]);
    const bytes=await fs.readFile(pdf);
    if(bytes.length>30*1024*1024)throw Error('Converted PDF exceeds the mobile import limit.');
    const {readFrame}=await import('./geo.mjs');
    const result=readFrame(await lib.PDFDocument.load(bytes),lib);
    await fs.copyFile(pdf,output,require('node:fs').constants.COPYFILE_EXCL);
    console.log('Created '+output+' with an embedded WGS84 frame. Check the page and two known landmarks before field use.');
    return result;
  } finally {await fs.rm(staging,{recursive:true,force:true});}
}
module.exports=prepare;
if(require.main===module)prepare(...process.argv.slice(2)).catch(e=>{console.error(e.message);process.exitCode=1;});

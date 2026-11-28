// The grid nodes are OSGB36 latitudes/longitudes. Both offsets are added
// in arcseconds, with longitude positive east. The projected affine fit is in metres.
const columns=661, rows=1441;
const airy='+proj=longlat +ellps=airy';
const british='+proj=tmerc +lat_0=49 +lon_0=-2 +k=0.9996012717 +x_0=400000 +y_0=-100000 +ellps=airy +units=m';
let projection, gridPromise;
const converter=()=>projection??=globalThis.proj4(airy,british);
export function projectOS([lat,lon]) {
  const [east,north]=converter().forward([lon,lat]);
  return [north,east];
}
async function unpack() {
  const {offsets}=await import('./ostn15-data.mjs');
  if(typeof DecompressionStream!=='function')throw Error('This browser cannot unpack the offline British grid. Update it or import a desktop-prepared WGS84 PDF.');
  let bytes;
  if(Uint8Array.fromBase64)bytes=Uint8Array.fromBase64(offsets);
  else{
    const binary=atob(offsets);
    bytes=new Uint8Array(binary.length);
    for(let i=0;i<bytes.length;i++)bytes[i]=binary.charCodeAt(i);
  }
  const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  const packed=new Uint8Array(await new Response(stream).arrayBuffer());
  const count=columns*rows*2;
  if(packed.length!==4*count)throw Error('The offline British National Grid file is incomplete.');
  const words=new Uint32Array(count);
  for(let i=0;i<count;i++){
    const delta=packed[i]|packed[i+count]<<8|packed[i+2*count]<<16|packed[i+3*count]<<24;
    words[i]=delta+(i%columns===0?0:words[i-1]);
  }
  return new Float32Array(words.buffer);
}
const gridX=lon=>(lon+9)*60, gridY=lat=>(61-lat)*120;
export async function gridFor(corners) {
  const xs=corners.map(p=>gridX(p[1])), ys=corners.map(p=>gridY(p[0]));
  if(Math.min(...xs)<0||Math.max(...xs)>columns-1||Math.min(...ys)<0||Math.max(...ys)>rows-1)
    throw Error('This sheet extends beyond the OSTN15 transformation grid.');
  // Padding lets the inverse iteration start at the GPS coordinate.
  const left=Math.max(0,Math.floor(Math.min(...xs))-3), top=Math.max(0,Math.floor(Math.min(...ys))-3);
  const right=Math.min(columns,Math.ceil(Math.max(...xs))+4), bottom=Math.min(rows,Math.ceil(Math.max(...ys))+4);
  const width=right-left,height=bottom-top;
  gridPromise??=unpack().catch(error=>{gridPromise=undefined;throw error;});
  const grid=await gridPromise, values=new Float32Array(width*height*2);
  for(let band=0;band<2;band++)for(let y=0;y<height;y++){
    const index=band*columns*rows+(top+y)*columns+left;
    values.set(grid.subarray(index,index+width),(band*height+y)*width);
  }
  return {left,top,width,height,values};
}
function offsetsAt(tile,lat,lon) {
  const {left,top,width,height,values}=tile, x=gridX(lon)-left,y=gridY(lat)-top;
  if(!Number.isFinite(x+y)||x<0||y<0||x>width-1||y>height-1)return null;
  const col=Math.min(Math.floor(x),width-2),row=Math.min(Math.floor(y),height-2);
  const dx=x-col,dy=y-row;
  return [0,1].map(band=>{
    const i=(band*height+row)*width+col;
    return ((values[i]*(1-dx)+values[i+1]*dx)*(1-dy)
      +(values[i+width]*(1-dx)+values[i+width+1]*dx)*dy)/3600;
  });
}
export function toGeographic(tile,[north,east]) {
  const [lon,lat]=converter().inverse([east,north]);
  const shift=offsetsAt(tile,lat,lon);
  return shift && [lat+shift[0],lon+shift[1]];
}
export function fromGeographic(tile,lat,lon) {
  let rawLat=lat,rawLon=lon;
  for(let i=0;i<8;i++){
    const offset=offsetsAt(tile,rawLat,rawLon);
    if(!offset)return null;
    const nextLat=lat-offset[0],nextLon=lon-offset[1];
    if(Math.max(Math.abs(nextLat-rawLat),Math.abs(nextLon-rawLon))<1e-11)
      return projectOS([nextLat,nextLon]);
    rawLat=nextLat; rawLon=nextLon;
  }
  return null;
}

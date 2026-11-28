// Map coordinates are PDF user-space points, measured from the lower left.
import {fromGeographic, gridFor, projectOS, toGeographic} from './british-grid.mjs';
function readControls(doc, lib) {
  const { PDFName, PDFNumber, PDFArray, PDFDict } = lib;
  const fail = message => { throw new Error(message); };
  const get = (dict, key) => dict instanceof PDFDict ? dict.lookup(PDFName.of(key)) : undefined;
  function numbers(dict, key, count) {
    const list = get(dict, key);
    if (!(list instanceof PDFArray) || list.size() !== count) fail('Unsupported PDF array: ' + key);
    return Array.from({length: count}, (_, i) => {
      const value = list.lookup(i);
      if (!(value instanceof PDFNumber) || !Number.isFinite(value.asNumber())) fail('Invalid ' + key);
      return value.asNumber();
    });
  }
  if (doc.getPageCount() !== 1) fail('Use a single-page geospatial PDF.');
  const page = doc.getPages()[0].node;
  const vp = get(page, 'VP');
  if (!(vp instanceof PDFArray) || vp.size() !== 1 || get(page,'LGIDict')) fail('Expected one ISO geospatial viewport. Ordinary, legacy and inset PDFs are unsupported.');
  const view = vp.lookup(0, PDFDict), measure = get(view, 'Measure');
  if (String(get(measure,'Subtype')) !== '/GEO') fail('Missing GEO measurement.');
  const crs = get(measure,'GCS');
  const type=String(get(crs,'Type')), epsg=String(get(crs,'EPSG'));
  if (!(type==='/GEOGCS'&&epsg==='4326') && !(type==='/PROJCS'&&epsg==='27700'))
    fail('Expected a WGS84 (EPSG 4326) or British National Grid (EPSG 27700) frame. Prepare this PDF in GIS.');
  const local = numbers(measure,'LPTS',8), earth = numbers(measure,'GPTS',8);
  const corners = [[0,0],[1,0],[0,1],[1,1]];
  function indices(array) {
    return corners.map(([x,y]) => {
      const i = [0,1,2,3].find(i => Math.abs(array[2*i]-x)<1e-7 && Math.abs(array[2*i+1]-y)<1e-7);
      if(i === undefined) fail('Expected a rectangular four-corner map frame.');
      return i;
    });
  }
  if(get(measure,'Bounds')) indices(numbers(measure,'Bounds',8));
  const ordered=indices(local).map(i=>earth.slice(2*i,2*i+2));
  for(const [lat,lon] of ordered) if(Math.abs(lat)>85 || Math.abs(lon)>180) fail('Coordinate outside pilot range.');
  for(const axis of [0,1]){
    const values=ordered.map(p=>p[axis]);
    if(Math.max(...values)-Math.min(...values)>0.15)fail('This pilot supports small site sheets only.');
  }
  const box=numbers(view,'BBox',4);
  if(box[0]>=box[2] || box[1]>=box[3]) fail('Invalid viewport bounds.');
  return {ordered,box,epsg};
}
function fit([o,h,v,d],box,tolerance) {
  const axis = point => point.map((n,i)=>n-o[i]);
  const a=axis(h), b=axis(v);
  if(d.some((n,i)=>Math.abs(n-o[i]-a[i]-b[i])>tolerance)) throw Error('Control points do not fit the pilot affine transform.');
  const det=a[0]*b[1]-a[1]*b[0];
  if(Math.abs(det)<1e-12) throw Error('Degenerate map control points.');
  return {o,a,b,det,box};
}
// The desktop converter uses this stricter entry point to validate its WGS84 output.
export function readFrame(doc,lib) {
  const {ordered,box,epsg}=readControls(doc,lib);
  if(epsg!=='4326')throw Error('Prepared output must use EPSG 4326.');
  return fit(ordered,box,0.00001);
}
export async function readSiteFrame(doc,lib) {
  const {ordered,box,epsg}=readControls(doc,lib);
  if(epsg==='4326')return fit(ordered,box,0.00001);
  const frame=fit(ordered.map(projectOS),box,1);
  frame.grid=await gridFor(ordered);
  return frame;
}
export function pointAt(frame,u,v) {
  const point=frame.o.map((value,i)=>value+u*frame.a[i]+v*frame.b[i]);
  return frame.grid?toGeographic(frame.grid,point):point;
}
export function gridReference(frame,lat,lon){
  if(!frame.grid)return '';
  const point=fromGeographic(frame.grid,lat,lon);
  return point?'E '+Math.round(point[1])+' · N '+Math.round(point[0]):'';
}
export function locate(frame,lat,lon) {
  const {o,a,b,det,box}=frame;
  const p=frame.grid?fromGeographic(frame.grid,lat,lon):[lat,lon];
  if(!p)return null;
  const y=p[0]-o[0], x=p[1]-o[1];
  const u=(y*b[1]-x*b[0])/det, v=(a[0]*x-a[1]*y)/det;
  if(!Number.isFinite(u+v) || Math.min(u,v)<-1e-8 || Math.max(u,v)>1+1e-8) return null;
  return [box[0]+u*(box[2]-box[0]), box[1]+v*(box[3]-box[1])];
}
export function pageToRaster(map,[px,py]) {
  const [a,b,c,d,e,f]=map.matrix;
  return [a*px+c*py+e,b*px+d*py+f];
}
export function pointFromRaster(map,x,y) {
  const [a,b,c,d,e,f]=map.matrix,det=a*d-b*c;
  const px=(d*(x-e)-c*(y-f))/det,py=(a*(y-f)-b*(x-e))/det;
  const [left,bottom,right,top]=map.frame.box;
  const u=(px-left)/(right-left),v=(py-bottom)/(top-bottom);
  if(!Number.isFinite(u+v)||Math.min(u,v)<0||Math.max(u,v)>1)return null;
  const point=pointAt(map.frame,u,v);
  return point&&{lat:point[0],lon:point[1]};
}

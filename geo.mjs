// Map coordinates are PDF user-space points, measured from the lower left.
export function readFrame(doc, lib) {
  const { PDFName, PDFNumber, PDFArray, PDFDict } = lib;
  const fail = message => { throw new Error(message); };
  const get = (dict, key) => dict?.lookup(PDFName.of(key));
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
  if (String(get(crs,'Type')) !== '/GEOGCS' || String(get(crs,'EPSG')) !== '4326') fail('This pilot requires an explicit geographic WGS84 / EPSG 4326 frame.');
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
  const [o,h,v,d] = indices(local).map(i=>earth.slice(2*i,2*i+2));
  for(const [lat,lon] of [o,h,v,d]) if(Math.abs(lat)>85 || Math.abs(lon)>180) fail('Coordinate outside pilot range.');
  const axis = point => point.map((n,i)=>n-o[i]);
  const a=axis(h), b=axis(v);
  if([...a,...b,...axis(d)].some(n=>Math.abs(n)>0.15)) fail('This pilot supports small site sheets only.');
  if(d.some((n,i)=>Math.abs(n-o[i]-a[i]-b[i])>0.00001)) fail('Control points do not fit the pilot affine transform.');
  const det=a[0]*b[1]-a[1]*b[0];
  if(Math.abs(det)<1e-12) fail('Degenerate map control points.');
  const box=numbers(view,'BBox',4);
  if(box[0]>=box[2] || box[1]>=box[3]) fail('Invalid viewport bounds.');
  return {o,a,b,det,box};
}
export function locate(frame,lat,lon) {
  const {o,a,b,det,box}=frame;
  const y=lat-o[0], x=lon-o[1];
  const u=(y*b[1]-x*b[0])/det, v=(a[0]*x-a[1]*y)/det;
  if(!Number.isFinite(u+v) || Math.min(u,v)<-1e-8 || Math.max(u,v)>1+1e-8) return null;
  return [box[0]+u*(box[2]-box[0]), box[1]+v*(box[3]-box[1])];
}

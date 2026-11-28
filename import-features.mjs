import {metrics,metres,outline} from './measure.mjs';
import {locate} from './geo.mjs';
export function parseFeatures(data,map,layer) {
  if(data?.type!=='FeatureCollection'||!Array.isArray(data.features)||data.features.length>600) throw Error('Choose a GeoJSON FeatureCollection with up to 600 features.');
  if(data.crs) throw Error('Export as standard WGS84 longitude/latitude GeoJSON first.');
  const pins=[],features=[];
  let total=0;
  function point(c) {
    if(!Array.isArray(c)||!Number.isFinite(c[0])||!Number.isFinite(c[1])||!locate(map.frame,c[1],c[0])) throw Error('A feature lies outside this sheet or has invalid coordinates.');
    if(++total>30000) throw Error('Split this collection into smaller files.');
    return {lat:c[1],lon:c[0]};
  }
  data.features.forEach((f,i)=>{
    if(f?.type!=='Feature')throw Error('Invalid GeoJSON feature.');
    const p=f.properties||{},name=(typeof p.name==='string'&&p.name.trim()?p.name.trim():'Feature '+(i+1)).slice(0,80);
    const c=f.geometry?.coordinates, type=f.geometry?.type;
    const base={name,map:map.id,layer};
    if(type==='Point') {
      pins.push({...base,...point(c),symbol:['gate','trees','water','hazard'].includes(p.symbol)?p.symbol:'pin',source:'import'});
      return;
    }
    let kind,coords;
    if(type==='LineString') {kind='line';coords=c;}
    else if(type==='Polygon'&&Array.isArray(c)&&c.length===1) {
      kind='area';coords=c[0];
      if(!Array.isArray(coords)||coords.length<4||!Array.isArray(coords[0])||coords[0][0]!==coords.at(-1)?.[0]||coords[0][1]!==coords.at(-1)?.[1]) throw Error('Invalid polygon ring.');
      coords=coords.slice(0,-1);
    } else throw Error('Use points, simple lines or polygons with one boundary.');
    if(!Array.isArray(coords)||coords.length>(kind==='area'?500:10000))throw Error('Too many vertices in one feature.');
    let points=coords.map(point);
    if(!metrics(kind,points).valid)throw Error('A geometry is empty, crossed or too small.');
    if(kind==='line'&&p.kind==='track'&&Array.isArray(p.timestamps)&&p.timestamps.length===points.length&&p.timestamps.every(t=>Number.isFinite(t)&&Math.abs(t)<8.64e15)){
      kind='track';points.forEach((pt,j)=>pt.time=p.timestamps[j]);
    }
    if(kind==='area'&&p.kind==='circle'&&Array.isArray(p.centre)&&points.length===96){
      const centre=point(p.centre), candidate={kind:'circle',points:[centre,points[0]]};
      if(outline(candidate).every((pt,j)=>metres(pt,points[j])<0.1)) {kind='circle';points=candidate.points;}
    }
    features.push({...base,id:crypto.randomUUID(),kind,points});
  });
  if(!pins.length&&!features.length) throw Error('This collection is empty.');
  return {pins,features};
}

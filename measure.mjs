// Local WGS84 geometry for the small site sheets accepted by readFrame.
const rad = Math.PI / 180;
const major = 6378137, minor = major * (1 - 1 / 298.257223563);
const eccentricity2 = 1 - (minor / major) ** 2;
function surface({lat, lon}) {
  const p = lat * rad, l = lon * rad;
  const n = major / Math.sqrt(1 - eccentricity2 * Math.sin(p) ** 2);
  return [n * Math.cos(p) * Math.cos(l), n * Math.cos(p) * Math.sin(l), n * (1 - eccentricity2) * Math.sin(p)];
}
function basis({lat, lon}) {
  const p = lat * rad, l = lon * rad;
  return [[-Math.sin(l), Math.cos(l), 0], [-Math.sin(p)*Math.cos(l), -Math.sin(p)*Math.sin(l), Math.cos(p)]];
}
const dot = (a,b) => a.reduce((sum,x,i) => sum + x*b[i],0);
export function metres(a,b) {
  const x = surface(a), y = surface(b);
  return Math.hypot(...x.map((v,i) => v - y[i]));
}
function flat(points) {
  const base = surface(points[0]), [east,north] = basis(points[0]);
  return points.map(p => {
    const d = surface(p).map((v,i) => v - base[i]);
    return [dot(d,east),dot(d,north)];
  });
}
const cross = (a,b,c) => (b[0]-a[0])*(c[1]-a[1]) - (b[1]-a[1])*(c[0]-a[0]);
function intersects(a,b,c,d) {
  for (const axis of [0,1]) {
    if (Math.max(a[axis],b[axis]) < Math.min(c[axis],d[axis]) || Math.max(c[axis],d[axis]) < Math.min(a[axis],b[axis])) return false;
  }
  return cross(a,b,c)*cross(a,b,d)<=0 && cross(c,d,a)*cross(c,d,b)<=0;
}
export function metrics(kind, points) {
  const count = points.length;
  let length = 0, area = 0, radius = 0, valid = count >= 2, reason = '';
  for (let i=1; i<count; i++) length += metres(points[i-1],points[i]);
  if (kind === 'circle') {
    radius=length; valid=count===2 && radius>=0.1;
    area=Math.PI*radius**2; length=2*Math.PI*radius;
  } else if (kind === 'area') {
    valid=count>=3;
    if (valid) {
      const xy=flat(points);
      length+=metres(points[count-1],points[0]);
      for (let i=0;i<count;i++) {
        const next=(i+1)%count;
        area+=cross([0,0],xy[i],xy[next])/2;
        for(let j=i+2;j<count;j++){
          if ((j+1)%count!==i && intersects(xy[i],xy[next],xy[j],xy[(j+1)%count])) reason='The boundary crosses itself. Undo the last corner.';
        }
      }
      area=Math.abs(area);
      if(!reason && area<0.01) reason='Choose corners that enclose an area.';
      valid=!reason;
    }
  } else valid=valid && length>=0.1;
  return {length,area,radius,valid,reason};
}
// Intersect the ellipsoid with a line parallel to the centre normal. This puts
// each sampled circumference point back on WGS84 after the local metre offset.
export function ring(centre,radius) {
  const base=surface(centre), [east,north]=basis(centre);
  const normal=[Math.cos(centre.lat*rad)*Math.cos(centre.lon*rad),Math.cos(centre.lat*rad)*Math.sin(centre.lon*rad),Math.sin(centre.lat*rad)];
  const weight=[1/major**2,1/major**2,1/minor**2];
  return Array.from({length:96},(_,i)=>{
    const angle=i*2*Math.PI/96;
    const q=base.map((v,j)=>v+radius*(Math.cos(angle)*east[j]+Math.sin(angle)*north[j]));
    const A=dot(normal,normal.map((v,j)=>v*weight[j])), B=2*dot(q,normal.map((v,j)=>v*weight[j])), C=dot(q,q.map((v,j)=>v*weight[j]))-1;
    const height=-2*C/(B+Math.sqrt(B*B-4*A*C)), [x,y,z]=q.map((v,j)=>v+height*normal[j]);
    return {lat:Math.atan2(z,(1-eccentricity2)*Math.hypot(x,y))/rad,lon:Math.atan2(y,x)/rad};
  });
}
export function outline(f) {
  return f.kind==='circle' && f.points.length===2 ? ring(f.points[0],metres(...f.points)) : f.points;
}
const number=(n,d=1)=>n.toLocaleString('en-GB',{maximumFractionDigits:d});
export function reading(kind,m) {
  const distance=m=>m<1000?number(m)+' m':number(m/1000,3)+' km';
  if(kind==='area'||kind==='circle') return number(m.area/10000,3)+' ha · '+number(m.area/4046.8564224,2)+' ac · '+distance(m.length)+' perimeter'+(kind==='circle'?' · '+distance(m.radius)+' radius':'');
  return distance(m.length);
}
export function collection(pins,features) {
  const xy=p=>[p.lon,p.lat];
  const feat=(geometry,properties)=>({type:'Feature',geometry,properties});
  return {type:'FeatureCollection',features:[
    ...pins.map(p=>feat({type:'Point',coordinates:xy(p)},{name:p.name,kind:'pin',layer:p.layer||'Field pins',symbol:p.symbol||'pin'})),
    ...features.filter(f=>f.kind==='track'&&f.points.length===1).map(f=>feat({type:'Point',coordinates:xy(f.points[0])},{name:f.name,kind:'track-fix',layer:f.layer,time:f.points[0].time})),
    ...features.filter(f=>metrics(f.kind,f.points).valid).map(f=>{
      const m=metrics(f.kind,f.points),coords=outline(f).map(xy);
      const isArea=['circle','area'].includes(f.kind);
      // RFC 7946 exterior rings run counterclockwise in longitude/latitude.
      if(isArea && coords.reduce((a,p,i)=>a+cross(coords[0],p,coords[(i+1)%coords.length]),0)<0)coords.reverse();
      const properties={name:f.name,kind:f.kind,layer:f.layer,length_m:m.length};
      if(isArea) properties.area_m2=m.area;
      if(f.kind==='circle') {properties.radius_m=m.radius;properties.centre=xy(f.points[0]);}
      if(f.kind==='track') properties.timestamps=f.points.map(p=>p.time);
      return feat(isArea?{type:'Polygon',coordinates:[[...coords,coords[0]]]}:{type:'LineString',coordinates:coords},properties);
    })
  ]};
}

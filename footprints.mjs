import {pointAt} from './geo.mjs';
// An offline overview of embedded map frames. No tiles are required.
export function showFootprints(svg,maps,open) {
  svg.replaceChildren();
  if(!maps.length)return;
  const corners=maps.map(m=>[[0,0],[1,0],[1,1],[0,1]].map(([u,v])=>pointAt(m.frame,u,v)));
  const all=corners.flat(), lats=all.map(p=>p[0]),lons=all.map(p=>p[1]);
  const midLat=(Math.min(...lats)+Math.max(...lats))/2,midLon=(Math.min(...lons)+Math.max(...lons))/2;
  const width=(Math.max(...lons)-Math.min(...lons))*Math.cos(midLat*Math.PI/180),height=Math.max(...lats)-Math.min(...lats);
  const scale=Math.min(535/Math.max(width,1e-8),185/Math.max(height,1e-8));
  const project=([lat,lon])=>[300+(lon-midLon)*Math.cos(midLat*Math.PI/180)*scale,120-(lat-midLat)*scale];
  const make=tag=>document.createElementNS(svg.namespaceURI,tag);
  maps.forEach((m,i)=>{
    const group=make('g'),polygon=make('polygon'),marker=make('circle'),text=make('text'),title=make('title');
    const points=corners[i].map(project), centre=[0,1].map(axis=>points.reduce((n,p)=>n+p[axis],0)/4);
    group.setAttribute('role','button');group.setAttribute('tabindex','0');group.setAttribute('aria-label','Open '+m.name);
    title.textContent=m.name;polygon.setAttribute('points',points.map(p=>p.join(',')).join(' '));
    marker.setAttribute('cx',centre[0]);marker.setAttribute('cy',centre[1]);marker.setAttribute('r','11');
    text.setAttribute('x',centre[0]);text.setAttribute('y',centre[1]+4);text.textContent=i+1;
    group.onclick=()=>open(m.id);group.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();open(m.id);}};
    group.append(title,polygon,marker,text);svg.append(group);
  });
}

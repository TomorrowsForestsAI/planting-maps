import {collection} from './measure.mjs';
const escapeXml=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
export function exchange(format,pins,features) {
  const fc=collection(pins,features);
  if(format==='geojson') return {mime:'application/geo+json',text:JSON.stringify(fc,null,2)};
  const kmlCoords=coords=>coords.map(c=>c.join(',')).join(' ');
  if(format==='kml') {
    const marks=fc.features.map(({geometry:g,properties:p})=>{
      const name='<name>'+escapeXml(p.name)+'</name>';
      let geom;
      if(g.type==='Point')geom='<Point><coordinates>'+g.coordinates.join(',')+'</coordinates></Point>';
      if(g.type==='LineString')geom='<LineString><coordinates>'+kmlCoords(g.coordinates)+'</coordinates></LineString>';
      if(g.type==='Polygon')geom='<Polygon><outerBoundaryIs><LinearRing><coordinates>'+kmlCoords(g.coordinates[0])+'</coordinates></LinearRing></outerBoundaryIs></Polygon>';
      return '<Placemark>'+name+geom+'</Placemark>';
    });
    return {mime:'application/vnd.google-earth.kml+xml',text:'<?xml version="1.0" encoding="UTF-8"?><kml xmlns="http://www.opengis.net/kml/2.2"><Document>'+marks.join('')+'</Document></kml>'};
  }
  // GPX has no polygon geometry. Export the boundary as a closed track.
  const attrs=([lon,lat])=>' lat="'+lat+'" lon="'+lon+'"';
  const tracks=[], waypoints=[];
  for(const {geometry:g,properties:p} of fc.features) {
    const name='<name>'+escapeXml(p.name)+'</name>';
    if(g.type==='Point')waypoints.push('<wpt'+attrs(g.coordinates)+'>'+name+'</wpt>');
    else {
      const coords=g.type==='Polygon'?g.coordinates[0]:g.coordinates;
      const pts=coords.map((c,i)=>'<trkpt'+attrs(c)+'>'+(Number.isFinite(p.timestamps?.[i])?'<time>'+new Date(p.timestamps[i]).toISOString()+'</time>':'')+'</trkpt>');
      tracks.push('<trk>'+name+'<trkseg>'+pts.join('')+'</trkseg></trk>');
    }
  }
  return {mime:'application/gpx+xml',text:'<?xml version="1.0" encoding="UTF-8"?><gpx version="1.1" creator="Tomorrows Forests Maps" xmlns="http://www.topografix.com/GPX/1/1">'+waypoints.join('')+tracks.join('')+'</gpx>'};
}

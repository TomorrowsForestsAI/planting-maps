const children=(el,name)=>Array.from(el.children).filter(c=>c.localName===name);
const child=(el,name)=>children(el,name)[0];
const xmlName=el=>child(el,'name')?.textContent.trim();
function feature(type,coordinates,name,extra={}) {
  return {type:'Feature',geometry:{type,coordinates},properties:{name,...extra}};
}
function readKml(root){
  if(root.getElementsByTagNameNS('*','NetworkLink').length)throw Error('Download the actual KML features first. Linked documents are unsupported.');
  const features=[];
  function coords(el){
    const text=child(el,'coordinates')?.textContent.trim();
    if(!text)throw Error('Missing KML coordinates.');
    return text.split(/\s+/).map(s=>{
      const fields=s.split(',');
      if(fields.length<2||!fields[0]||!fields[1])throw Error('Invalid KML coordinates.');
      return [Number(fields[0]),Number(fields[1])];
    });
  }
  for(const place of root.getElementsByTagNameNS('*','Placemark')){
    const shapes=Array.from(place.children).filter(c=>['Point','LineString','Polygon','MultiGeometry','Track','Model','MultiTrack'].includes(c.localName));
    if(shapes.length!==1)throw Error('Each placemark needs one supported geometry.');
    const g=shapes[0],name=xmlName(place);
    if(g.localName==='Polygon'){
      const outer=children(g,'outerBoundaryIs'),ring=outer[0]&&child(outer[0],'LinearRing');
      if(!ring||outer.length!==1||child(g,'innerBoundaryIs'))throw Error('KML polygons must have one outer ring and no holes.');
      features.push(feature('Polygon',[coords(ring)],name));
    }else if(g.localName==='Point'||g.localName==='LineString'){
      const c=coords(g);if(g.localName==='Point'&&c.length!==1)throw Error('Invalid KML point.');
      features.push(feature(g.localName,g.localName==='Point'?c[0]:c,name));
    }else throw Error('Unsupported KML geometry. Use simple points, lines or polygons.');
  }
  return features;
}
function readGpx(root){
  const features=[];
  function coord(el){
    if(!el.getAttribute('lon')?.trim()||!el.getAttribute('lat')?.trim())throw Error('Invalid GPX coordinate.');
    return [Number(el.getAttribute('lon')),Number(el.getAttribute('lat'))];
  }
  function route(pts,name,isTrack){
    if(!pts.length)throw Error('Empty GPX track segment or route.');
    if(pts.length===1){features.push(feature('Point',coord(pts[0]),name));return;}
    const times=pts.map(p=>Date.parse(child(p,'time')?.textContent||''));
    features.push(feature('LineString',pts.map(coord),name,isTrack&&times.every(Number.isFinite)?{kind:'track',timestamps:times}:{}));
  }
  for(const item of root.children){
    const name=xmlName(item);
    if(item.localName==='wpt')features.push(feature('Point',coord(item),name));
    if(item.localName==='rte')route(children(item,'rtept'),name,false);
    if(item.localName==='trk'){
      const segments=children(item,'trkseg');
      if(!segments.length)throw Error('GPX track has no segments.');
      segments.forEach((s,i)=>route(children(s,'trkpt'),segments.length>1?(name||'Track')+' · '+(i+1):name,true));
    }
  }
  return features;
}
export function readExchange(text) {
  if(!text.trimStart().startsWith('<'))return JSON.parse(text);
  if(/<!DOCTYPE|<!ENTITY/i.test(text))throw Error('Choose a KML or GPX file without an XML document type.');
  const doc=new DOMParser().parseFromString(text,'application/xml'),root=doc.documentElement;
  if(!root||doc.getElementsByTagNameNS('*','parsererror').length)throw Error('Invalid XML file.');
  if(!['kml','gpx'].includes(root.localName))throw Error('Choose GeoJSON, KML or GPX.');
  return {type:'FeatureCollection',features:root.localName==='kml'?readKml(root):readGpx(root)};
}

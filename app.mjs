import {getDocument,GlobalWorkerOptions} from './pdf-render.js';
import {mount} from './library.mjs';
import {fieldTools} from './field-tools.mjs';
import {icon} from './symbols.mjs';
import {readSiteFrame,locate,pageToRaster,pointFromRaster,gridReference} from './geo.mjs';
import {freshFix,maxFixAge,fingerprint,pdfHeader} from './device.mjs';
GlobalWorkerOptions.workerSrc=window.TF_REVIEW?.worker || new URL('./pdf-worker.js',import.meta.url).href;
const el=id=>document.getElementById(id);
const say=text=>{ el('message').textContent=text; };
let db,active,fix,watch,pins=[],expiry,ui,field,placing=false,pending=null,working=false,gpsGeneration=0;
function tx(store,mode,action) {
  return new Promise((resolve,reject)=>{
    const t=db.transaction(store,mode);
    let request;
    try{request=action(t.objectStore(store));}
    catch(error){t.abort();reject(error);return;}
    t.oncomplete=()=>resolve(request?.result);
    t.onabort=()=>reject(t.error || Error('Device storage transaction failed.'));
  });
}
function resetGPS(){
  gpsGeneration++;
  if(watch!==undefined) navigator.geolocation.clearWatch(watch);
  clearTimeout(expiry); watch=undefined; fix=null; el('save').disabled=true;
}
function marker(point,live,label,symbol='pin',candidate=false) {
  if(!point) return;
  const {width,height}=active, [x,y]=pageToRaster(active,point);
  const dot=document.createElement('span');
  dot.className=live?'dot live':'dot'; dot.title=label; if(!live)dot.innerHTML=icon(symbol); if(candidate)dot.classList.add('pending');
  dot.style.left=(100*x/width)+'%';
  dot.style.top=(100*y/height)+'%';
  el('overlay').append(dot);
}
function drawMarkers(){
  el('overlay').replaceChildren();
  for(const pin of pins)if(ui.visible(pin.layer || 'Field pins'))
    marker(locate(active.frame,pin.lat,pin.lon),false,pin.name,pin.symbol);
  if(pending) marker(locate(active.frame,pending.lat,pending.lon),false,'Selected point',ui.getSymbol(),true);
  if(fix) marker(locate(active.frame,fix.lat,fix.lon),true,'Current location');
}
function draw(){
  drawMarkers();
  el('pins').replaceChildren();
  el('pin-empty').hidden=pins.length>0;
  for(const pin of pins){
    if(!ui.visible(pin.layer || 'Field pins'))continue;
    if(!ui.matches(pin.name,pin.layer||'Field pins'))continue;
    const item=document.createElement('li');
    const detail=[pin.lat.toFixed(6)+', '+pin.lon.toFixed(6),gridReference(active.frame,pin.lat,pin.lon)].filter(Boolean).join(' · ');
    item.append(ui.featureButton(pin.name,detail,()=>focusPoint(pin)));
    el('pins').append(item);
  }
  el('pin-empty').hidden=el('pins').children.length>0;
  el('pin-empty').textContent=el('feature-search').value.trim()?'No matching visible pins.':'No visible pins on this sheet.';
  field?.render();
}
function focusPoint(point) {
  const page=locate(active.frame,point.lat,point.lon);
  if(!page)return;
  const [x,y]=pageToRaster(active,page);
  ui.focusAt(x/active.width,y/active.height);
}
async function display(map){
  const url=URL.createObjectURL(map.image), img=new Image();
  try{img.src=url; await img.decode();
    const canvas=el('canvas'); canvas.width=img.width; canvas.height=img.height;
    canvas.getContext('2d').drawImage(img,0,0); canvas.hidden=false;
  }finally{URL.revokeObjectURL(url);}
  resetGPS();pending=null;placing=false;el('save').textContent='Save pin at GPS';
  el('feature-search').value='';
  active=map;
  document.querySelector('.field').style.setProperty('--sheet-ratio',String(map.width/map.height));
  pins=await tx('pins','readonly',s=>s.index('map').getAll(map.id));
  await field.open(map);
  ui.selectMap(map.id);ui.navigate('viewer'); el('title').textContent=map.name;
  await tx('settings','readwrite',s=>s.put(map.id,'last'));
  draw(); say('Map saved on this device. Blue shows GPS. Rust marks saved pins.');
}
async function importFile(file){
  if(file.size>30*1024*1024) throw Error('Pilot file limit is 30 MiB.');
  const bytes=await file.arrayBuffer();
  if(!pdfHeader(bytes))throw Error('Choose the original georeferenced PDF. An image or screenshot has no embedded PDF map frame.');
  const id=await fingerprint(bytes);
  let map=await tx('maps','readonly',s=>s.get(id));
  if(!map){
    const metadata=await PDFLib.PDFDocument.load(bytes);
    const frame=await readSiteFrame(metadata,PDFLib);
    const pdf=await getDocument({data:new Uint8Array(bytes),isEvalSupported:false,useWasm:false,useSystemFonts:true}).promise;
    try{
      const page=await pdf.getPage(1), original=page.getViewport({scale:1});
      const [left,bottom,right,top]=page.view;
      if(frame.box[0]<left-.01 || frame.box[1]<bottom-.01 || frame.box[2]>right+.01 || frame.box[3]>top+.01) throw Error('Map frame falls outside the visible PDF page.');
      const view=page.getViewport({scale:2300/Math.max(original.width,original.height)});
      const canvas=document.createElement('canvas'); canvas.width=Math.ceil(view.width); canvas.height=Math.ceil(view.height);
      await page.render({canvasContext:canvas.getContext('2d'),viewport:view}).promise;
      const image=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
      if(!image) throw Error('Device could not store the rendered map.');
      map={id,name:file.name,importedAt:Date.now(),frame,width:canvas.width,height:canvas.height,matrix:Array.from(view.transform),image,pdf:file};
      await tx('maps','readwrite',s=>s.put(map));
    }finally{await pdf.destroy();}
  }
  ui.addMap(map); await display(map);
}
async function busy(action){
  if(working)return;
  working=true;el('save').disabled=true;
  for(const id of ['file','gps','demo','place'])el(id).disabled=true;
  try{await action();}catch(e){say(e.message);}
  finally{working=false;el('file').disabled=false;el('gps').disabled=!active;el('place').disabled=!active;el('demo').disabled=false;el('save').disabled=!pending&&!freshFix(fix);}
}
async function openSample(sheet){
  await busy(async()=>{
    const response=await fetch(window.TF_REVIEW?.pdfs[sheet.file]||'./'+sheet.file);
    if(!response.ok)throw Error('Practice sheet unavailable.');
    await importFile(new File([await response.blob()],sheet.title+'.pdf',{type:'application/pdf'}));
  });
}
el('file').onchange=()=>{const file=el('file').files[0];el('file').value='';if(file)busy(()=>importFile(file));};
el('place').onclick=()=>{resetGPS();pending=null;placing=true;draw();el('save').textContent='Save selected pin';say('Tap a point inside the mapped area.');};
el('canvas').onclick=e=>{
  if((!placing&&field.mode==='pin')||field.mode==='track'||!active||working)return;
  const rect=el('canvas').getBoundingClientRect(),x=(e.clientX-rect.left)*active.width/rect.width,y=(e.clientY-rect.top)*active.height/rect.height;
  const point=pointFromRaster(active,x,y);
  if(!point){say('Tap inside the mapped frame.');return;}
  if(field.add(point))return;
  pending={...point,source:'map'};
  draw();el('save').disabled=false;say('Point selected. Choose a symbol and enter a pin name.');
};
el('gps').onclick=()=>{
  pending=null;placing=false;el('save').textContent='Save pin at GPS';resetGPS();draw();say('Waiting for a fresh location…');
  if(!navigator.geolocation){say('Location is unavailable. Open this app over HTTPS.');return;}
  const generation=gpsGeneration;
  watch=navigator.geolocation.watchPosition(pos=>{
    if(generation!==gpsGeneration)return;
    clearTimeout(expiry);
    const {latitude:lat,longitude:lon,accuracy}=pos.coords;
    const candidate={lat,lon,accuracy,time:pos.timestamp}, age=Date.now()-candidate.time;
    const inside=locate(active.frame,lat,lon);
    fix=inside && freshFix(candidate) ? candidate:null;
    el('save').disabled=working||!fix; drawMarkers();
    say(!inside?'GPS is outside this sheet.':!fix?'Waiting for a fresh fix.':'GPS on map · reported accuracy ±'+Math.round(accuracy)+' m');
    if(fix) expiry=setTimeout(()=>{fix=null;el('save').disabled=true;drawMarkers();say('Fix expired. Waiting for GPS…');},Math.max(0,maxFixAge-age));
  },err=>{if(generation!==gpsGeneration)return;fix=null;el('save').disabled=true;draw();say('GPS: '+err.message);},{enableHighAccuracy:true,maximumAge:0,timeout:20000});
};
el('save').onclick=async()=>{
  const name=el('name').value.trim();
  if(!name){say('Enter a pin name.');el('name').focus();return;}
  if(!pending && !freshFix(fix)){say('Wait for a fresh GPS fix.');return;}
  const pin={...(pending||fix),map:active.id,name,layer:el('layer-choice').value,symbol:ui.getSymbol()};
  await busy(async()=>{
    pin.id=await tx('pins','readwrite',s=>s.add(pin));
    pins.push(pin);resetGPS();pending=null;placing=false;
    el('save').textContent='Save pin at GPS';el('name').value='';draw();say('Pin saved: '+name);
  });
};
async function start(){
  db=await new Promise((resolve,reject)=>{
    const req=indexedDB.open('tf-planting-maps',2);
    req.onblocked=()=>say('Close older tabs of this app to finish updating your library.');
    req.onupgradeneeded=event=>{
      req.result.createObjectStore('features',{keyPath:'id'}).createIndex('map','map');
      if(event.oldVersion!==0)return;
      req.result.createObjectStore('maps',{keyPath:'id'}).createIndex('name','name');
      req.result.createObjectStore('pins',{keyPath:'id',autoIncrement:true}).createIndex('map','map');
      req.result.createObjectStore('settings');
    };
    req.onsuccess=()=>resolve(req.result); req.onerror=()=>reject(req.error);
  });
  db.onversionchange=()=>{db.close();say('A newer version is available. Reopen this app.');};
  function resetPin(){resetGPS();placing=false;pending=null;el('save').textContent='Save pin at GPS';if(active)draw();}
  ui=mount({
    loadMap:id=>busy(async()=>display(await tx('maps','readonly',s=>s.get(id)))),
    importSheet:openSample,refresh:draw,stopGPS:()=>{resetPin();field.leave();},
    saveSetting:(key,value)=>tx('settings','readwrite',s=>s.put(value,key))
  });
  field=fieldTools({tx,getPins:()=>pins,visible:ui.visible,resetPin,say,focusPoint,matches:ui.matches,featureButton:ui.featureButton,
    refreshPins:async id=>{const saved=await tx('pins','readonly',s=>s.index('map').getAll(id));if(active.id===id){pins=saved;draw();}},
    importBatch:(data,key)=>new Promise((resolve,reject)=>{
      const t=db.transaction(['settings','pins','features'],'readwrite');
      t.oncomplete=resolve;t.onabort=()=>reject(t.error||Error('Import failed.'));
      t.objectStore('settings').add(true,key);
      for(const pin of data.pins)t.objectStore('pins').add(pin);
      for(const feature of data.features)t.objectStore('features').add(feature);
    })
  });
  const settings=new Map();
  await tx('settings','readonly',store=>{
    const request=store.openCursor();
    request.onsuccess=()=>{
      const cursor=request.result;
      if(!cursor)return;
      if(typeof cursor.key==='string'&&!cursor.key.startsWith('import/'))settings.set(cursor.key,cursor.value);
      cursor.continue();
    };
  });
  ui.restore(settings);
  await tx('maps','readonly',s=>{
    const req=s.index('name').openCursor();
    req.onsuccess=()=>{const c=req.result;if(c){ui.addMap(c.value,false);c.continue();}};
  });
  ui.listMaps();
  const id=settings.get('last');
  await busy(async()=>{if(id) await display(await tx('maps','readonly',s=>s.get(id)));});
}
async function offline(){
  if(window.TF_REVIEW){el('offline').textContent='Local preview';el('offline').dataset.ready='true';return;}
  const reg=await navigator.serviceWorker.register('./sw.js');
  const installing=reg.installing;
  if(installing) installing.addEventListener('statechange',()=>{if(installing.state==='redundant') el('offline').textContent='Offline setup failed. Reopen online to retry.';});
  await navigator.serviceWorker.ready;
  el('offline').textContent='Ready offline';
  el('offline').dataset.ready='true';
}
start().catch(e=>say('Storage unavailable: '+e.message));
offline().catch(e=>{el('offline').textContent='Offline setup failed: '+e.message;});

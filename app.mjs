import {getDocument,GlobalWorkerOptions} from './pdf-render.js';
import {readFrame,locate} from './geo.mjs';
GlobalWorkerOptions.workerSrc=new URL('./pdf-worker.js',import.meta.url).href;
const el=id=>document.getElementById(id);
const say=text=>{ el('message').textContent=text; };
let db,active,fix,watch,pins=[],expiry;
function tx(store,mode,action) {
  return new Promise((resolve,reject)=>{
    const t=db.transaction(store,mode), request=action(t.objectStore(store));
    t.oncomplete=()=>resolve(request?.result);
    t.onabort=()=>reject(t.error || Error('Device storage transaction failed.'));
    t.onerror=()=>reject(t.error);
  });
}
function resetGPS(){
  if(watch!==undefined) navigator.geolocation.clearWatch(watch);
  clearTimeout(expiry); watch=undefined; fix=null; el('save').disabled=true;
}
function marker(point,live,label) {
  if(!point) return;
  const {matrix:[a,b,c,d,e,f],width,height}=active;
  const dot=document.createElement('span');
  dot.className=live?'dot live':'dot'; dot.title=label;
  dot.style.left=(100*(a*point[0]+c*point[1]+e)/width)+'%';
  dot.style.top=(100*(b*point[0]+d*point[1]+f)/height)+'%';
  el('overlay').append(dot);
}
function draw(){
  el('overlay').replaceChildren(); el('pins').replaceChildren();
  el('pin-empty').hidden=pins.length>0;
  for(const pin of pins){
    marker(locate(active.frame,pin.lat,pin.lon),false,pin.name);
    const item=document.createElement('li'); item.textContent=pin.name+' · '+pin.lat.toFixed(6)+', '+pin.lon.toFixed(6); el('pins').append(item);
  }
  if(fix) marker(locate(active.frame,fix.lat,fix.lon),true,'Current location');
}
async function display(map){
  const url=URL.createObjectURL(map.image), img=new Image();
  try{img.src=url; await img.decode();
    const canvas=el('canvas'); canvas.width=img.width; canvas.height=img.height;
    canvas.getContext('2d').drawImage(img,0,0); canvas.hidden=false; el('empty').hidden=true;
  }finally{URL.revokeObjectURL(url);}
  active=map;
  pins=await tx('pins','readonly',s=>s.index('map').getAll(map.id));
  el('maps').value=map.id; el('title').textContent=map.name;
  await tx('settings','readwrite',s=>s.put(map.id,'last'));
  draw(); say('Map saved on this device. Blue shows GPS. Rust marks saved pins.');
}
function option(id,name){if(!Array.from(el('maps').options).some(o=>o.value===id)) el('maps').add(new Option(name,id));}
async function importFile(file){
  if(file.size>30*1024*1024) throw Error('Pilot file limit is 30 MiB.');
  const bytes=await file.arrayBuffer();
  const id=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('');
  let map=await tx('maps','readonly',s=>s.get(id));
  if(!map){
    const metadata=await PDFLib.PDFDocument.load(bytes);
    const frame=readFrame(metadata,PDFLib);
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
      map={id,name:file.name,frame,width:canvas.width,height:canvas.height,matrix:Array.from(view.transform),image,pdf:file};
      await tx('maps','readwrite',s=>s.put(map));
    }finally{await pdf.destroy();}
  }
  option(id,map.name); await display(map);
}
async function busy(action){
  resetGPS(); if(active) draw();
  for(const id of ['file','maps','gps','demo']) el(id).disabled=true;
  try{await action();}catch(e){say(e.message); if(active) el('maps').value=active.id;}
  finally{el('file').disabled=false; el('maps').disabled=!active; el('gps').disabled=!active; el('demo').disabled=false;}
}
el('demo').onclick=()=>busy(async()=>{
  const response=await fetch('./sample.pdf');
  if(!response.ok) throw Error('Could not open the practice sheet.');
  await importFile(new File([await response.blob()],'Practice woodland.pdf',{type:'application/pdf'}));
});
el('file').onchange=()=>{const file=el('file').files[0]; el('file').value=''; if(file) busy(()=>importFile(file));};
el('maps').onchange=()=>busy(async()=>display(await tx('maps','readonly',s=>s.get(el('maps').value))));
el('gps').onclick=()=>{
  resetGPS();draw();say('Waiting for a fresh location…');
  if(!navigator.geolocation){say('Location is unavailable. Open this app over HTTPS.');return;}
  watch=navigator.geolocation.watchPosition(pos=>{
    clearTimeout(expiry);
    const {latitude:lat,longitude:lon,accuracy}=pos.coords;
    const age=Date.now()-pos.timestamp, inside=locate(active.frame,lat,lon);
    fix=inside && age<30000 ? {lat,lon,accuracy,time:pos.timestamp}:null;
    el('save').disabled=!fix; draw();
    say(!inside?'GPS is outside this sheet.':!fix?'Waiting for a fresh fix.':'GPS on map · reported accuracy ±'+Math.round(accuracy)+' m');
    if(fix) expiry=setTimeout(()=>{fix=null;el('save').disabled=true;draw();say('Fix expired. Waiting for GPS…');},Math.max(0,30000-age));
  },err=>{fix=null;el('save').disabled=true;draw();say('GPS: '+err.message);},{enableHighAccuracy:true,maximumAge:0,timeout:20000});
};
el('save').onclick=async()=>{
  const name=el('name').value.trim();
  if(!name){say('Enter a pin name.');el('name').focus();return;}
  if(!fix || Date.now()-fix.time>=30000){say('Wait for a fresh GPS fix.');return;}
  const pin={...fix,map:active.id,name};
  await busy(async()=>{await tx('pins','readwrite',s=>s.add(pin)); pins.push(pin);draw();el('name').value='';say('Pin saved: '+name);});
};
async function start(){
  db=await new Promise((resolve,reject)=>{
    const req=indexedDB.open('tf-planting-maps',1);
    req.onupgradeneeded=()=>{
      req.result.createObjectStore('maps',{keyPath:'id'}).createIndex('name','name');
      req.result.createObjectStore('pins',{keyPath:'id',autoIncrement:true}).createIndex('map','map');
      req.result.createObjectStore('settings');
    };
    req.onsuccess=()=>resolve(req.result); req.onerror=()=>reject(req.error);
  });
  await tx('maps','readonly',s=>{
    const req=s.index('name').openKeyCursor();
    req.onsuccess=()=>{const c=req.result;if(c){option(c.primaryKey,c.key);c.continue();}};
  });
  const last=await tx('settings','readonly',s=>s.get('last'));
  const id=last || el('maps').value;
  await busy(async()=>{if(id) await display(await tx('maps','readonly',s=>s.get(id)));});
}
async function offline(){
  const reg=await navigator.serviceWorker.register('./sw.js');
  const installing=reg.installing;
  if(installing) installing.addEventListener('statechange',()=>{if(installing.state==='redundant') el('offline').textContent='Offline setup failed. Reopen online to retry.';});
  await navigator.serviceWorker.ready;
  el('offline').textContent='Ready offline';
  el('offline').dataset.ready='true';
}
start().catch(e=>say('Storage unavailable: '+e.message));
offline().catch(e=>{el('offline').textContent='Offline setup failed: '+e.message;});

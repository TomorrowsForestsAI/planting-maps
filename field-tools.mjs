import {metrics,reading,metres,outline} from './measure.mjs';
import {locate,pageToRaster} from './geo.mjs';
import {freshFix,fingerprint} from './device.mjs';
import {exchange} from './exchange.mjs';
import {parseFeatures} from './import-features.mjs';
import {readExchange} from './read-exchange.mjs';
const el=id=>document.getElementById(id);
const titles={pin:'Pin',line:'Distance',area:'Area',circle:'Circle',track:'GPS track'};
const hints={line:'Tap at least two points along a ride or fence.',area:'Tap at least three corners in boundary order. The last edge closes automatically.',circle:'Tap the centre, then a point on the circumference.',track:'Enter a name and keep this map visible while walking. Each accepted fix is saved on this device.'};
function download(blob,name) {
  const url=URL.createObjectURL(blob), a=document.createElement('a');
  a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
}
export function fieldTools({tx,getPins,visible,resetPin,say,importBatch,refreshPins,focusPoint,matches,featureButton}) {
  let map,features=[],drafts={},mode='pin',recording=null,watch,saving=false;
  const draftsFor=()=>drafts[mode]??=( {kind:mode,points:[],name:'',layer:el('layer-choice').value} );
  const layer=()=>el('feature-layer').value;
  function stop(message) {
    if(watch!==undefined)navigator.geolocation.clearWatch(watch);
    watch=undefined; recording=null;
    if(message)say(message);
    if(map)render();
  }
  function modeTo(next) {
    if(mode!=='pin'&&map){draftsFor().name=el('feature-name').value;draftsFor().layer=layer();}
    if(recording)stop('Track stopped. Recorded fixes are saved.');
    resetPin(); mode=next;
    el('pin-tools').hidden=mode!=='pin';el('measure-tools').hidden=mode==='pin';
    document.querySelectorAll('[data-tool]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tool===mode)));
    if(mode!=='pin'){
      el('feature-layer').replaceChildren(...Array.from(el('layer-choice').options,o=>new Option(o.text,o.value)));
      el('feature-layer').value=draftsFor().layer||el('layer-choice').value;
      el('feature-name').value=draftsFor().name;
    }
    if(map)render();
  }
  function shape(f,draft=false) {
    if(!f.points.length)return;
    const svg=el('draw-overlay'), pts=outline(f).map(p=>{
      const q=locate(map.frame,p.lat,p.lon);
      if(!q)return null;
      return pageToRaster(map,q);
    });
    if(pts.some(p=>!p))return;
    const closed=(f.kind==='circle'&&f.points.length===2)||(f.kind==='area'&&pts.length>=3);
    const path=document.createElementNS(svg.namespaceURI,'path');
    path.setAttribute('d',pts.map((p,i)=>(i?'L':'M')+p.join(' ')).join(' ')+(closed?'Z':''));
    path.setAttribute('class',(draft?'draft-':'saved-')+f.kind);
    path.setAttribute('fill',closed?(draft?'#fb903d3d':'#2c805647'):'none');
    path.setAttribute('vector-effect','non-scaling-stroke');
    const title=document.createElementNS(svg.namespaceURI,'title');title.textContent=f.name||titles[f.kind];path.append(title);svg.append(path);
    if(draft||pts.length===1){
      const vertices=f.kind==='circle'&&pts.length>2?[pts[0]]:pts;
      for(const [x,y] of vertices){
        const handle=document.createElementNS(svg.namespaceURI,'circle');
        handle.setAttribute('cx',x);handle.setAttribute('cy',y);handle.setAttribute('r',map.width*0.006);
        handle.setAttribute('fill','#fff');handle.setAttribute('stroke','#824523');handle.setAttribute('vector-effect','non-scaling-stroke');svg.append(handle);
      }
    }
  }
  const summaries=new WeakMap();
  function describe(f){
    let cached=summaries.get(f);
    if(!cached||cached.length!==f.points.length){
      const result=f.points.length===1?'One GPS fix':reading(f.kind,metrics(f.kind,f.points));
      cached={length:f.points.length,text:titles[f.kind]+' · '+result+' · '+f.layer};
      summaries.set(f,cached);
    }
    return cached.text;
  }
  function render() {
    if(!map)return;
    el('draw-overlay').setAttribute('viewBox','0 0 '+map.width+' '+map.height);
    el('draw-overlay').replaceChildren();el('features').replaceChildren();
    for(const f of features) {
      if(!visible(f.layer))continue;
      shape(f);
      if(!matches(f.name,f.layer,titles[f.kind]))continue;
      const li=document.createElement('li');
      li.append(featureButton(f.name,describe(f),()=>focusPoint(f.points[0])));el('features').append(li);
    }
    el('feature-empty').hidden=el('features').children.length>0;
    el('feature-empty').textContent=el('feature-search').value.trim()?'No matching visible measurements or tracks.':'No visible measurements or tracks on this sheet.';
    if(mode==='pin')return;
    const isTrack=mode==='track',f=isTrack&&recording?recording:draftsFor(),m=metrics(mode,f.points);
    if(!isTrack)shape(f,true);
    el('tool-title').textContent=recording?'Recording · '+f.points.length+(f.points.length===1?' fix':' fixes'):titles[mode];
    el('measure-value').textContent=f.points.length?(m.reason?'Check boundary':reading(mode,m)):(isTrack?'Ready to record':'Choose the first point');
    el('tool-hint').textContent=m.reason||hints[mode];
    el('finish-feature').textContent=isTrack?(recording?'Stop track':'Start recording'):'Save '+(mode==='line'?'distance':mode);
    el('finish-feature').disabled=saving||(!isTrack&&!m.valid);
    el('feature-name').disabled=el('feature-layer').disabled=!!recording;
    for(const id of ['undo-point','clear-draft']){el(id).hidden=isTrack;el(id).disabled=saving||!f.points.length;}
  }
  function add(p) {
    if(!['line','area','circle'].includes(mode))return false;
    const d=draftsFor();
    if(saving)return true;
    if(d.points.length>=(mode==='circle'?2:500)){say(mode==='circle'?'Use Undo to change the radius.':'Vertex limit reached.');return true;}
    if(d.points.length&&metres(d.points.at(-1),p)<0.1){say('Choose a distinct point.');return true;}
    if(mode==='circle'&&d.points.length&&outline({kind:mode,points:[d.points[0],p]}).some(v=>!locate(map.frame,v.lat,v.lon))){say('The circle must fit within the sheet. Choose a smaller radius.');return true;}
    d.points.push(p);say('');render();return true;
  }
  function startTrack(name) {
    if(!navigator.geolocation){say('GPS requires location permission and a secure browser origin.');return;}
    const track={id:crypto.randomUUID(),map:map.id,name,layer:layer(),kind:'track',points:[]};
    let lastSignal,lastAccepted,failed=false;
    let writes=Promise.resolve();
    recording=track;render();say('Waiting for an on-sheet GPS fix.');
    watch=navigator.geolocation.watchPosition(pos=>{
      if(recording!==track)return;
      const {latitude:lat,longitude:lon,accuracy}=pos.coords,time=pos.timestamp;
      const p={lat,lon,accuracy,time};
      if(!freshFix(p)||time<= (lastSignal??0))return;
      if(!locate(map.frame,lat,lon)){stop('GPS is outside this sheet. Recording stopped.');return;}
      if(lastSignal&&time-lastSignal>120000){stop('A two-minute gap interrupted this track. Start a new track to continue.');return;}
      lastSignal=time;
      if(lastAccepted&&metres(lastAccepted,p)<1)return;
      lastAccepted=p;
      // Commit in observation order. Only committed fixes reach the map and exports.
      writes=writes.then(async()=>{
        if(failed)return;
        const next={...track,points:[...track.points,p]};
        await tx('features','readwrite',s=>s.put(next));
        track.points=next.points;
        if(map.id!==track.map)return;
        const existing=features.findIndex(f=>f.id===track.id);
        if(existing<0)features.push(track);else features[existing]=track;
        if(recording===track)say('Track saved through '+new Date(time).toLocaleTimeString('en-GB')+' · GPS ±'+Math.round(accuracy)+' m');
        render();
      }).catch(err=>{
        failed=true;
        if(recording===track)stop();
        if(map.id===track.map)say('Track storage failed. '+track.points.length+' fixes saved. '+err.message);
      });
    },err=>{
      if(recording!==track)return;
      if(err.code===1)stop('Track stopped. Location permission was denied.');
      else say('GPS signal interrupted. Waiting for a fresh fix.');
    },{enableHighAccuracy:true,maximumAge:0,timeout:30000});
  }
  async function finish() {
    if(saving||!map)return;
    if(recording){stop('Track stopped. Recorded fixes stay on this sheet.');return;}
    const name=el('feature-name').value.trim();
    if(!name){say('Enter a feature name.');el('feature-name').focus();return;}
    if(mode==='track'){startTrack(name);return;}
    const d=draftsFor();if(!metrics(mode,d.points).valid)return;
    const feature={id:crypto.randomUUID(),name,map:map.id,kind:mode,layer:layer(),points:d.points.slice()};
    saving=true;render();
    try{await tx('features','readwrite',s=>s.add(feature));if(map.id===feature.map){
      features.push(feature);delete drafts[feature.kind];if(mode===feature.kind)el('feature-name').value='';say('Saved '+name+'.');
    }}catch(err){say(err.message);}finally{saving=false;render();}
  }
  document.querySelectorAll('[data-tool]').forEach(b=>b.onclick=()=>{if(!saving&&b.dataset.tool!==mode){say('');modeTo(b.dataset.tool);}});
  el('finish-feature').onclick=finish;
  el('undo-point').onclick=()=>{draftsFor().points.pop();say('');render();};
  el('clear-draft').onclick=()=>{draftsFor().points=[];say('');render();};
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&recording)stop('Track stopped when the app left the foreground. Start a new track to continue.');});
  for(const b of document.querySelectorAll('[data-format]')) b.onclick=()=>{
    const format=b.dataset.format, data=exchange(format,getPins(),features);
    download(new Blob([data.text],{type:data.mime}),map.name.replace(/\.pdf$/i,'')+'.'+format);
    say('Exported '+format.toUpperCase()+'.');
  };
  el('export-map').onclick=()=>download(map.pdf,map.name);
  el('feature-file').onchange=async()=>{
    const file=el('feature-file').files[0],sheet=map,destination=el('import-layer').value;el('feature-file').value='';if(!file)return;
    try {
      if(file.size>5*1024*1024)throw Error('Maximum feature file size is 5 MiB.');
      const bytes=await file.arrayBuffer();
      const data=parseFeatures(readExchange(new TextDecoder().decode(bytes)),sheet,destination);
      const hash=await fingerprint(bytes);
      await importBatch(data,'import/'+sheet.id+'/'+hash);
      if(map.id===sheet.id){
        await refreshPins(sheet.id);const saved=await tx('features','readonly',s=>s.index('map').getAll(sheet.id));
        if(map.id!==sheet.id)return;
        features=saved.map(f=>recording?.id===f.id?recording:f);render();
        say('Imported '+(data.pins.length+data.features.length)+' features.');
      }
    }catch(err){if(map.id===sheet.id)say(err.name==='ConstraintError'?'This file has already been imported on this sheet.':err.message);}
  };
  return {get mode(){return mode;},add,render,leave(){stop();},
    async open(sheet){stop();map=sheet;features=[];drafts={};mode='pin';modeTo('pin');
      const saved=await tx('features','readonly',s=>s.index('map').getAll(sheet.id));
      if(map===sheet){features=saved;render();}}
  };
}

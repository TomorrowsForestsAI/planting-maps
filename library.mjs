import {icon,pinSymbols} from './symbols.mjs';
import {showFootprints} from './footprints.mjs';
const el=id=>document.getElementById(id);
const sheets=[{file:'sample.pdf',title:'Practice woodland',category:'Woodland establishment',image:'woodland.png'},
  {file:'access.pdf',title:'Valley access routes',category:'Access and watercourses',image:'valley.png'},
  {file:'hectare.pdf',title:'One-hectare field check',category:'Measurement reference · 100 m sides',image:'woodland.png'}];
export function mount({loadMap,importSheet,saveSetting,refresh,stopGPS}){
  const names=new Map(), frames=new Map(), folders=new Map(), layers=new Map([['Field pins',true]]);
  const imported=new Map();
  let currentMap;
  let screen='library', tab='maps', symbol='pin', zoom=1;
  document.querySelectorAll('[data-icon]').forEach(e=>e.innerHTML=icon(e.dataset.icon));
  function empty(target,glyph,title,hint){
    const box=document.createElement('div');box.className='empty';
    box.innerHTML='<i>'+icon(glyph)+'</i><b></b><p></p>';
    box.querySelector('b').textContent=title; box.querySelector('p').textContent=hint;target.append(box);
  }
  function row(target,glyph,title,info,action){
    const button=document.createElement('button');button.className='row';
    button.innerHTML='<i>'+icon(glyph)+'</i><span><b></b><small></small></span><i>'+icon('chevron')+'</i>';
    button.querySelector('b').textContent=title;button.querySelector('small').textContent=info;
    button.onclick=action;target.append(button);return button;
  }
  function listMaps(){
    const currentFolder=el('folder-filter').value, folderNames=[...new Set([...folders.values()].filter(Boolean))].sort();
    el('folder-filter').replaceChildren(new Option('All folders','all'),new Option('Unfiled','loose'),...folderNames.map(f=>new Option(f,'f/'+f)));
    if([...el('folder-filter').options].some(o=>o.value===currentFolder))el('folder-filter').value=currentFolder;
    el('known-folders').replaceChildren(...folderNames.map(f=>new Option(f,f)));
    const folder=el('folder-filter').value,query=el('map-search').value.trim().toLowerCase();
    const matches=[...names].reverse().filter(([id,name])=>name.toLowerCase().includes(query)&&(folder==='all'||(folder==='loose'?!folders.get(id):folders.get(id)===folder.slice(2))));
    el('library-filter').hidden=!names.size;
    el('count').textContent=names.size+' saved';
    for(const id of ['map-rows','recent']){
      const target=el(id);target.replaceChildren();
      if(!names.size)empty(target,'map','No saved maps',id==='recent'?'Your imports will appear here.':'Tap + to import a georeferenced site PDF.');
      const rows=id==='recent'?[...names].sort(([a],[b])=>(imported.get(b)||0)-(imported.get(a)||0)):matches;
      if(names.size&&!rows.length)empty(target,'search','No matching sheets','Change the folder or search text.');
      for(const [i,[key,name]] of rows.entries()){
        const prefix=id==='map-rows'&&!el('footprints').hidden?(i+1)+' · ':'';
        row(target,'map',prefix+name,folders.get(key)||'Stored on this device',()=>loadMap(key));
      }
    }
    if(!el('footprints').hidden)showFootprints(document.querySelector('#footprints svg'),matches.filter(([id])=>frames.has(id)).map(([id,name])=>({id,name,frame:frames.get(id)})),loadMap);
  }
  el('map-search').oninput=el('folder-filter').onchange=listMaps;
  el('footprints-toggle').onclick=()=>{el('footprints').hidden=!el('footprints').hidden;el('footprints-toggle').setAttribute('aria-expanded',String(!el('footprints').hidden));listMaps();};
  el('move-map').onclick=async()=>{const id=currentMap,value=el('map-folder').value.trim();
    try{await saveSetting('folder/'+id,value);folders.set(id,value);listMaps();el('message').textContent=value?'Filed in '+value+'.':'Map is unfiled.';}catch(e){el('message').textContent=e.message;}
  };
  function listLayers(){
    const previous=el('layer-choice').value;
    el('layer-rows').replaceChildren();el('layer-choice').replaceChildren();
    for(const [name,visible] of layers){
      el('layer-choice').add(new Option(name,name));
      const button=row(el('layer-rows'),'layers',name,visible?'Visible on maps':'Hidden on maps',async()=>{
        const show=!layers.get(name);
        try{await saveSetting('layer/'+name,show);layers.set(name,show);listLayers();refresh();}catch(e){el('message').textContent=e.message;}
      });button.setAttribute('aria-pressed',String(visible));button.title='Toggle layer visibility';
    }
    if(layers.has(previous))el('layer-choice').value=previous;
    const target=el('import-layer'),saved=target.value;
    target.replaceChildren(...Array.from(el('layer-choice').options,o=>new Option(o.text,o.value)));if(layers.has(saved))target.value=saved;
  }
  function selectTab(next){
    tab=next;
    for(const id of ['maps','layers'])el(id+'-tab').setAttribute('aria-pressed',String(id===tab));
    el('map-list').hidden=tab!=='maps';el('layer-list').hidden=tab!=='layers';
    closeMenu();
  }
  function closeMenu(){el('menu').hidden=true;el('add').setAttribute('aria-expanded','false');}
  function navigate(next){
    if(screen==='viewer' && next!=='viewer')stopGPS();
    screen=next;closeMenu();el('message').textContent='';
    if(next==='viewer')document.querySelector('.field').after(el('message'));else document.querySelector('main').append(el('message'));
    for(const id of ['library','discover','importer','viewer'])el(id).hidden=id!==next;
    el('add').hidden=next!=='library';
    for(const [id,on] of [['nav-lib',next!=='discover'],['nav-dis',next==='discover']]){
      if(on)el(id).setAttribute('aria-current','page');else el(id).removeAttribute('aria-current');
    }
    if(next==='viewer'){setZoom(1);el('focus-ring')?.remove();}
    window.scrollTo(0,0);
  }
  function catalogue(){
    const target=el('catalogue'),query=el('query').value.toLowerCase().trim();
    target.replaceChildren();
    for(const s of sheets.filter(s=>(s.title+' '+s.category+' Dorset').toLowerCase().includes(query))){
      const card=document.createElement('button');card.className='card';
      card.innerHTML='<img alt=""><div><span class="badge">Open map</span><h3></h3><small></small><small>Dorset · Practice PDF</small></div>';
      card.querySelector('img').src=window.TF_REVIEW?.images[s.image]||s.image;
      card.querySelector('h3').textContent=s.title;card.querySelector('small').textContent=s.category;
      card.onclick=()=>importSheet(s);target.append(card);
    }
    if(!target.children.length)empty(target,'search','No matching maps','Try woodland, valley or Dorset.');
  }
  function changeTheme(light){
    document.documentElement.classList.toggle('light',light);
    el('theme').innerHTML=icon(light?'moon':'sun');el('theme').setAttribute('aria-label','Switch to '+(light?'dark':'light')+' mode');
  }
  el('theme').onclick=async()=>{
    const light=!document.documentElement.classList.contains('light');
    try{await saveSetting('light',light);changeTheme(light);}catch(e){el('message').textContent=e.message;}
  };
  el('add').onclick=()=>{el('menu').hidden=!el('menu').hidden;el('add').setAttribute('aria-expanded',String(!el('menu').hidden));};
  function createLayer(){closeMenu();el('layer-name').value='';el('layer-dialog').returnValue='';el('layer-dialog').showModal();el('layer-name').focus();}
  el('new-layer').onclick=createLayer;el('layer-action').onclick=createLayer;el('cancel').onclick=()=>el('layer-dialog').close('cancel');
  el('layer-dialog').addEventListener('close',async()=>{
    const name=el('layer-name').value.trim();
    if(el('layer-dialog').returnValue!=='create'||!name)return;
    navigate('library');selectTab('layers');
    if(layers.has(name)){el('message').textContent='A layer with that name already exists.';return;}
    try{await saveSetting('layer/'+name,true);layers.set(name,true);listLayers();el('layer-choice').value=name;}catch(e){el('message').textContent=e.message;}
  });
  for(const id of ['maps','layers'])el(id+'-tab').onclick=()=>selectTab(id);
  document.querySelectorAll('.back').forEach(b=>b.onclick=()=>navigate('library'));
  el('nav-lib').onclick=()=>navigate('library');el('nav-dis').onclick=el('to-discover').onclick=()=>navigate('discover');
  el('view-layers').onclick=()=>{navigate('library');selectTab('layers');};
  el('import-action').onclick=()=>navigate('importer');
  el('demo').onclick=()=>importSheet(sheets[0]);el('query').oninput=catalogue;
  const scroll=document.querySelector('.paper-scroll'),sheet=el('sheet');
  function setZoom(next,x,y){
    const before=sheet.getBoundingClientRect(),view=scroll.getBoundingClientRect();
    x??=(view.left+scroll.clientWidth/2-before.left)/before.width;
    y??=(view.top+scroll.clientHeight/2-before.top)/before.height;
    zoom=Math.min(4,Math.max(1,next));
    sheet.style.setProperty('--zoom',String(zoom));
    const after=sheet.getBoundingClientRect();
    scroll.scrollLeft+=after.left-view.left+x*after.width-scroll.clientWidth/2;
    scroll.scrollTop+=after.top-view.top+y*after.height-scroll.clientHeight/2;
    el('zoom-in').disabled=zoom===4;el('zoom-out').disabled=el('zoom-fit').disabled=zoom===1;
  }
  el('zoom-in').onclick=()=>setZoom(zoom+.5);el('zoom-out').onclick=()=>setZoom(zoom-.5);
  el('zoom-fit').onclick=()=>setZoom(1,.5,.5);
  function focusAt(x,y) {
    setZoom(Math.max(zoom,2),x,y);
    el('focus-ring')?.remove();
    const ring=document.createElement('span');ring.id='focus-ring';ring.setAttribute('aria-hidden','true');
    ring.style.left=x*100+'%';ring.style.top=y*100+'%';sheet.append(ring);
    scroll.scrollIntoView({block:'center'});
  }
  function featureButton(name,detail,action){
    const button=document.createElement('button'),title=document.createElement('b'),info=document.createElement('small');
    button.type='button';button.className='saved-feature';button.title='Show on map';
    title.textContent=name;info.textContent=detail;button.append(title,info);
    button.onclick=()=>{action();el('message').textContent='Showing '+name+' on this sheet.';};return button;
  }
  const matches=(...values)=>values.join(' ').toLowerCase().includes(el('feature-search').value.trim().toLowerCase());
  el('feature-search').oninput=refresh;
  for(const [key,label] of Object.entries(pinSymbols)){
    const button=document.createElement('button');button.className='symbol';button.innerHTML=icon(key);button.title=label;button.setAttribute('aria-label',label);
    button.setAttribute('aria-pressed',String(key===symbol));button.onclick=()=>{symbol=key;el('symbols').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));};
    el('symbols').append(button);
  }
  listMaps();listLayers();catalogue();
  return {navigate,listMaps,focusAt,matches,featureButton,getSymbol:()=>symbol,visible:name=>layers.get(name)!==false,
    addMap:({id,name,frame,importedAt},render=true)=>{names.set(id,name);if(frame)frames.set(id,frame);if(importedAt)imported.set(id,importedAt);if(render)listMaps();},
    selectMap:id=>{currentMap=id;el('map-folder').value=folders.get(id)||'';},
    restore(settings){
      for(const [key,value] of settings){
        if(key.startsWith('layer/'))layers.set(key.slice(6),value);
        if(key.startsWith('folder/'))folders.set(key.slice(7),value);
      }
      changeTheme(!!settings.get('light'));listLayers();
    }
  };
}

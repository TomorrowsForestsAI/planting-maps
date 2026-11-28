// Build an offline local design review from the same source files as the web app.
const fs=require('node:fs'),path=require('node:path');
const read=file=>fs.readFileSync(path.join(__dirname,file));
const data=(file,mime)=>'data:'+mime+';base64,'+read(file).toString('base64');
const output=process.argv[2];
if(!output)throw Error('Supply the output HTML path.');
let html=read('index.html').toString(),css=read('style.css').toString();
for(const [file,mime] of [['Inter.ttf','font/ttf'],['EB-Garamond.ttf','font/ttf'],['woodland.png','image/png']])css=css.replaceAll(file,data(file,mime));
html=html.replace('<link rel="stylesheet" href="style.css">','<style>'+css+'</style>')
  .replace(/<link rel="manifest"[^>]*>/,'').replaceAll('href="icon.png"','href="'+data('icon.png','image/png')+'"')
  .replace('src="tf-logo.png"','src="'+data('tf-logo.png','image/png')+'"');
require('./assets.js');
const {modules,sheets,images,scripts}=globalThis.TF_ASSETS;
const assets=Object.fromEntries(modules.map(f=>[f,read(f).toString('base64')]));
const cfg={pdfs:{},images:{}};
for(const f of sheets)cfg.pdfs[f]=data(f,'application/pdf');
for(const f of images)cfg.images[f]=data(f,'image/png');
const bootstrap=`const decode=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const url=s=>URL.createObjectURL(new Blob([decode(s)],{type:'text/javascript'}));
window.TF_REVIEW=${JSON.stringify(cfg)};window.TF_REVIEW.worker=url('${read('pdf-worker.js').toString('base64')}');
const source=${JSON.stringify(assets)},imports={};
for(const file of Object.keys(source)){
  let code=new TextDecoder().decode(decode(source[file]));
  if(file.endsWith('.mjs')&&file!=='ostn15-data.mjs'){for(const [name,href] of Object.entries(imports))code=code.replaceAll("'./"+name+"'","'"+href+"'");}
  imports[file]=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));
}
import(imports['app.mjs']).catch(e=>document.getElementById('message').textContent=e.message);`;
for(const script of scripts)html=html.replace('src="'+script+'"',()=>'src="'+data(script,'text/javascript')+'"');
const licences=['LICENSE','PDF-LIB-LICENSE.md','PDFJS-LICENSE.txt','PROJ4-LICENSE.md','OSTN15-LICENSE.txt','Garamond-OFL.txt','Inter-OFL.txt'];
const notices=licences.map(f=>f+'\n'+read(f)).join('\n\n').replaceAll('<','&lt;');
html=html.replace('<script type="module" src="app.mjs"></script>',()=>'<template id="licences"><pre>'+notices+'</pre></template><script>'+bootstrap+'</script>');
fs.writeFileSync(output,html);

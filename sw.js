const cacheName='tf-planting-maps-v2';
const files=['./','index.html','app.mjs','geo.mjs','pdf-lib.js','pdf-render.js','pdf-worker.js','style.css','manifest.webmanifest','icon.png','tf-logo.png','woodland.png','EB-Garamond.ttf','Inter.ttf','sample.pdf'];
self.addEventListener('install',event=>event.waitUntil(caches.open(cacheName).then(cache=>cache.addAll(files)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET' || !event.request.url.startsWith(self.registration.scope)) return;
  event.respondWith(caches.open(cacheName).then(async cache=>(await cache.match(event.request)) || fetch(event.request)));
});

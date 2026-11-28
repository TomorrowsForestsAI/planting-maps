importScripts('./assets.js');
const cacheName='tf-planting-maps-v7';
const files=Object.values(self.TF_ASSETS).flat().map(url=>new Request(new URL(url,self.registration.scope),{cache:'reload'}));
self.addEventListener('install',event=>event.waitUntil(caches.open(cacheName).then(cache=>cache.addAll(files)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const name of await caches.keys())if(name.startsWith('tf-planting-maps-v')&&name!==cacheName)await caches.delete(name);
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET' || !event.request.url.startsWith(self.registration.scope)) return;
  event.respondWith(caches.open(cacheName).then(async cache=>(await cache.match(event.request)) || fetch(event.request)));
});

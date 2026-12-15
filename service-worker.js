// Cache-version bump replaces the older split-page game on installed devices.
const CACHE='my-world-little-talk-v6';
const FILES=['./','./index.html','./build.html','./activities.css','./activities.js','./motion.css','./motion.js','./manifest.webmanifest','./icon.svg','./icon-192.png','./icon-512.png'];

self.addEventListener('install',event=>{
 event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(FILES)).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',event=>{
 event.waitUntil(caches.keys().then(keys=>Promise.all(
  keys.filter(key=>key.startsWith('my-world-little-talk-')&&key!==CACHE)
   .map(key=>caches.delete(key))
 )).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',event=>{
 const request=event.request;
 if(request.method!=='GET')return;
 const url=new URL(request.url);
 if(url.origin!==self.location.origin)return;

 // Always check online for HTML updates, falling back to our installed copy
 // when offline. Cache-first HTML previously hid new features after deploys.
 if(request.mode==='navigate'||url.pathname.endsWith('/index.html')||url.pathname.endsWith('/build.html')){
  event.respondWith(fetch(request).then(response=>{
   if(response.ok){
    const copy=response.clone();
    event.waitUntil(caches.open(CACHE).then(cache=>cache.put(request,copy)));
   }
   return response;
  }).catch(async()=>{
   const cache=await caches.open(CACHE);
   return await cache.match(request,{ignoreSearch:true})||
    await cache.match('./index.html')||
    Response.error();
  }));
  return;
 }
 event.respondWith(caches.match(request,{ignoreSearch:true}).then(hit=>hit||fetch(request)));
});

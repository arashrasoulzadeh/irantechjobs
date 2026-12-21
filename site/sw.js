const CACHE='itj-offline-v2'
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.add(new URL('./',self.registration.scope))).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('itj-offline-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())))
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||e.request.mode!=='navigate'||!e.request.url.startsWith(self.registration.scope))return
 e.respondWith(fetch(e.request,{cache:'no-cache'}).catch(()=>caches.match(new URL('./',self.registration.scope))))
})

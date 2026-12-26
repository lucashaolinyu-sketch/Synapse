const prefix='synapse-study-'+self.registration.scope+'@',key=prefix+'synapse-v4a8250b9aa1575',urls=['./','./index.html','./app.webmanifest','./icon-192.png','./icon-512.png'];
self.oninstall=e=>e.waitUntil(caches.open(key).then(c=>c.addAll(urls)));
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==key).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
self.onfetch=e=>{
 const request=e.request
 if(request.method!=='GET'||!urls.some(p=>new URL(p,self.registration.scope).href===request.url))return
 e.respondWith((async()=>{
  const cache=await caches.open(key)
  try {
   const r=await fetch(request,{cache:'no-cache'})
   if(r.ok)await cache.put(request,r.clone())
   return r
  } catch(err) {const hit=await cache.match(request);if(hit)return hit;throw err}
 })())
}

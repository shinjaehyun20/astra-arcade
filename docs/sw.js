const version="astra-e4a2b4638a2cd522",files=["THIRD-PARTY.txt","apex.html","apex.js","app.js","art/0.webp","art/1.webp","art/10.webp","art/11.webp","art/2.webp","art/3.webp","art/4.webp","art/5.webp","art/6.webp","art/7.webp","art/8.webp","art/9.webp","art/cars.png","art/s0-0.webp","art/s0-1.webp","art/s0-2.webp","art/s0-3.webp","art/s1-0.webp","art/s1-1.webp","art/s1-2.webp","art/s1-3.webp","art/s2-0.webp","art/s2-1.webp","art/s2-2.webp","art/s2-3.webp","art/s3-0.webp","art/s3-1.webp","art/s3-2.webp","art/s3-3.webp","art/s4-0.webp","art/s4-1.webp","art/s4-2.webp","art/s4-3.webp","art/s5-0.webp","art/s5-1.webp","art/s5-2.webp","art/s5-3.webp","art/seoul.png","art/tracks.png","barlow-condensed.woff2","index.html","kanit.woff2","rajdhani.woff2","style.css"];
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(version)
 await cache.addAll(files.map(path=>new Request(new URL(path,self.registration.scope),{cache:'reload'})))
 await self.skipWaiting()
})()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith('astra-')&&k!==version)await caches.delete(k)
 await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return
 const u=new URL(e.request.url);u.search='';if(u.pathname.endsWith('/'))u.pathname+='index.html'
 e.respondWith(caches.open(version).then(cache=>cache.match(u.href)).then(r=>r||fetch(e.request)))
})

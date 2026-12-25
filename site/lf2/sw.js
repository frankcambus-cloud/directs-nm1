const N="lf2-v2";
self.addEventListener("install",e=>{self.skipWaiting();e.waitUntil(caches.open(N).then(c=>c.addAll(["./","manifest.webmanifest"])))});
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith("lf2-")&&x!=N).map(x=>caches.delete(x)))).then(()=>clients.claim())));
self.addEventListener("fetch",e=>{const r=e.request;if(r.method!="GET"||new URL(r.url).origin!=location.origin)return;e.respondWith(fetch(r).then(x=>{if(x.ok){const y=x.clone();caches.open(N).then(c=>c.put(r,y))}return x}).catch(()=>caches.match(r)))});

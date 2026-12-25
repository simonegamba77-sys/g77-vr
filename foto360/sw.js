/* G77 Foto 360 - dopo la prima volta l'app si apre anche senza internet. by Simone Gamba */
const C="g77-foto360-1",BASE=["./","app.js","abbina.js","profondita.js","icona.png","../lib/three.js"],AI=["ai/ort.wasm.min.js","ai/ort-wasm-simd-threaded.mjs","ai/ort-wasm-simd-threaded.wasm","ai/profondita.onnx"];
self.addEventListener("install",e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(BASE)))});
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith("g77-foto360-")&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",e=>{const u=new URL(e.request.url);if(e.request.method!=="GET"||u.origin!==location.origin||u.pathname.endsWith("lista.json")||u.pathname.includes("/foto/")||u.pathname.endsWith("versione.json"))return;
 const ai=AI.some(a=>u.pathname.endsWith(a)),k=u.origin+u.pathname;
 const rete=()=>fetch(e.request).then(r=>{if(r.ok&&r.status===200){const d=r.clone();e.waitUntil(caches.open(C).then(c=>c.put(k,d)))}return r});
 e.respondWith(ai?caches.match(k).then(r=>r||rete()):rete().catch(()=>caches.match(k).then(r=>r||Response.error())))});

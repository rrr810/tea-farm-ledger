const CACHE = "tea-v2";
// bump v2 forces update; never cache /admin or /intake or /api
self.addEventListener("install", (e)=> self.skipWaiting());
self.addEventListener("activate", (e)=> e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener("fetch", (e)=>{
  const u = e.request.url;
  if (u.includes("/api/") || u.includes("/admin") || u.includes("/intake") ) return;
  // only cache GET same-origin
  if (e.request.method !== "GET") return;
  e.respondWith(caches.open(CACHE).then(c=> c.match(e.request).then(r=> r || fetch(e.request).then(res=>{ if(res.ok && res.type==="basic") c.put(e.request, res.clone()); return res; }))).catch(()=> fetch(e.request)));
});

const CACHE = "tea-shell-v2";
self.addEventListener("install", (e) => self.skipWaiting());
self.addEventListener("activate", (e) =>
  e.waitUntil(
    caches.keys().then((ks) =>
      Promise.all(
        ks.filter((k) => k.startsWith("tea-") && k !== CACHE).map((k) => caches.delete(k))
      )
    ).then(() => self.clients.claim())
  )
);
self.addEventListener("fetch", (e) => {
  const u = e.request.url;
  if (u.includes("/api/") || u.includes("/admin") || u.includes("/intake")) return;
  if (e.request.method !== "GET") return;
  const isNavigation = e.request.mode === "navigate";
  if (isNavigation) {
    e.respondWith(
      fetch(e.request)
        .then((res) => {
          if (res.ok) caches.open(CACHE).then((c) => c.put(e.request, res.clone()));
          return res;
        })
        .catch(() => caches.match(e.request))
    );
    return;
  }
  e.respondWith(
    caches.open(CACHE).then((c) =>
      c.match(e.request).then((r) =>
        r ||
        fetch(e.request).then((res) => {
          if (res.ok && res.type === "basic") c.put(e.request, res.clone());
          return res;
        })
      )
    )
  );
});

const cacheName = "preppath-vercel-v1",
  assets = ["/preppath/revision.html", "/preppath/revision.js", "/preppath/revision.css"];
self.oninstall = (e) =>
  e.waitUntil(caches.open(cacheName).then((c) => c.addAll(assets)));
self.onactivate = (e) => e.waitUntil(self.clients.claim());
self.onfetch = (e) => {
  const url = new URL(e.request.url);
  if (
    url.origin !== location.origin || !url.pathname.startsWith("/preppath/") ||
    e.request.method !== "GET" ||
    url.pathname.startsWith("/api/")
  )
    return;
  if (assets.includes(url.pathname))
    e.respondWith(
      caches.match(url.pathname).then((x) => x || fetch(e.request)),
    );
  else if (e.request.mode === "navigate")
    e.respondWith(fetch(e.request).catch(() => caches.match("/preppath/revision.html")));
};

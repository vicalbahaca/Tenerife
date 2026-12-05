const CACHE = "tenerife-v3-12";
const CORE = ["./tenerife.html","./tenerife.css","./reference.css","./tenerife.js","./data.json","./manifest.json","./icon-192.png","./icon-512.png"];
self.addEventListener("install", event => event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(CORE)).then(() => self.skipWaiting())));
self.addEventListener("activate", event => event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith("tenerife-v") && key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim())));
self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  const scope = new URL(self.registration.scope);
  const appFile = url.origin === scope.origin && url.pathname.startsWith(scope.pathname) && (request.mode === "navigate" || CORE.some(path => new URL(path, scope).pathname === url.pathname));
  const frameworkLibrary = url.origin === "https://cdn.jsdelivr.net" && url.pathname.startsWith("/npm/framework7@9.4.0/");
  const mapLibrary = url.origin === "https://unpkg.com" && url.pathname.startsWith("/leaflet@1.9.4/dist/");
  if (!appFile && !mapLibrary && !frameworkLibrary) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const response = await fetch(request);
      if (response.ok || response.type === "opaque") await cache.put(request, response.clone());
      else if (await cache.match(request, {ignoreSearch:true})) return cache.match(request, {ignoreSearch:true});
      return response;
    } catch (error) {
      const cached = await cache.match(request, {ignoreSearch:true});
      if (cached) return cached;
      if (request.mode === "navigate") return cache.match("./tenerife.html");
      throw error;
    }
  })());
});


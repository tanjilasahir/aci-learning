// Shows a friendly page when there is no connection. Private pages are never stored on the phone.
const C = "aci-1", OFF = "/offline.html";
self.addEventListener("install", (e) => e.waitUntil(caches.open(C).then((c) => c.addAll([OFF, "/brand/aci.png"])).then(() => self.skipWaiting())));
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== C).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener("fetch", (e) => { if (e.request.mode === "navigate") e.respondWith(fetch(e.request).catch(() => caches.match(OFF))); });

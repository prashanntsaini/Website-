self.addEventListener("push", e => {
  let d = {};
  try { d = e.data.json().data || {}; } catch (x) {}
  e.waitUntil(self.registration.showNotification(d.title || "Gyaan Hub", { body: d.body || "नया message", icon: "/icon-192.png", tag: d.cid }));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  e.waitUntil(clients.openWindow("/messages.html"));
});

/* Offline: internet se pehle (hamesha nayi file), internet na ho to saved copy */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(clients.claim()));
self.addEventListener("fetch", e => {
  const r = e.request, u = new URL(r.url);
  const sdk = u.hostname === "www.gstatic.com" && u.pathname.startsWith("/firebasejs/");
  if (r.method !== "GET" || (u.origin !== location.origin && !sdk)) return;
  e.respondWith(fetch(r).then(res => {
    if (res.status === 200) { const copy = res.clone(); caches.open("gyaan-offline-v1").then(c => c.put(r, copy)); }
    return res;
  }).catch(async () => (await caches.match(r, { ignoreSearch: r.mode === "navigate" })) || Response.error()));
});

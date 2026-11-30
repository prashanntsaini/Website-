self.addEventListener("push", e => {
  let d = {};
  try { d = e.data.json().data || {}; } catch (x) {}
  e.waitUntil(self.registration.showNotification(d.title || "Gyaan Hub", { body: d.body || "नया message", icon: "/icon-192.png", tag: d.cid }));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  e.waitUntil(clients.openWindow("/messages.html"));
});

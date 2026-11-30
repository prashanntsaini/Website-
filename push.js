/* Push notifications. Fill these two values (see PUSH_SETUP.md). While empty, nothing happens. */
const VAPID_KEY = "";      // Firebase Console > Project settings > Cloud Messaging > Web Push certificates
const WORKER_URL = "";     // your Cloudflare Worker address
import { getFbApp, fsSetPath, currentUser, onUser } from "./auth.js?v=35";
const SDK = "https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging.js";
const ready = VAPID_KEY && WORKER_URL && "serviceWorker" in navigator && "PushManager" in window;

async function register(uid) {
  const m = await import(SDK);
  const reg = await navigator.serviceWorker.register("/sw.js");
  await navigator.serviceWorker.ready;
  const token = await m.getToken(m.getMessaging(await getFbApp()), { vapidKey: VAPID_KEY, serviceWorkerRegistration: reg });
  const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token)));
  const id = [...hash.slice(0, 16)].map(b => b.toString(16).padStart(2, "0")).join("");
  await fsSetPath(["users", uid, "push", id], { token, ts: Date.now() });
}
export async function notify(cid, mid) {
  const u = currentUser();
  if (!WORKER_URL || !u) return;
  await fetch(WORKER_URL, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ idToken: await u.getIdToken(), cid, mid }) });
}
if (/settings(\.html)?$/.test(location.pathname)) onUser(u => {
  if (!u || document.getElementById("push-btn")) return;
  const b = document.createElement("button");
  b.id = "push-btn"; b.className = "btn btn-gold btn-block"; b.style.margin = "12px 0";
  b.textContent = ready ? "🔔 Notification चालू करें" : "🔕 Notification अभी setup नहीं है";
  b.disabled = !ready;
  b.onclick = async () => {
    try {
      if (await Notification.requestPermission() !== "granted") { b.textContent = "Browser में notification की अनुमति दें"; return; }
      await register(u.uid); b.textContent = "✅ Notification चालू है";
    } catch (e) { console.error(e); b.textContent = "चालू नहीं हुआ, दोबारा दबाएँ"; }
  };
  (document.querySelector("main .container") || document.querySelector("main") || document.body).prepend(b);
});

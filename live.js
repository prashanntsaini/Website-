// Feed (ETag / 304) aur unread badge.
import { currentUser, fsWhere } from "./auth.js?v=48";
import { http, token } from "./net.js?v=48";

const subs = new Set();
let tag = "", timer = 0;
const key = () => "gyaan_cache_live_" + currentUser()?.uid + "_feed";
export const cached = () => { try { return JSON.parse(localStorage.getItem(key())); } catch { return null; } };

async function refresh() {
  if (!currentUser() || !subs.size) return;
  try {
    const t = await token();
    const r = await http("/api/feed", { headers: { Authorization: "Bearer " + t, ...(tag && cached() ? { "If-None-Match": tag } : {}) } });
    if (r.status !== 200) return;            // 304 = kuch nahi badla
    tag = r.headers.get("ETag") || "";
    const d = await r.json();
    try { localStorage.setItem(key(), JSON.stringify(d)); } catch {}
    subs.forEach(f => f({ t: "list", name: "feed", data: d }));
  } catch {}
}
export function on(f) {
  subs.add(f);
  refresh();
  timer ||= setInterval(() => { if (!document.hidden) refresh(); }, 20000);
  return () => { subs.delete(f); if (!subs.size) { clearInterval(timer); timer = 0; } };
}
export const likePing = () => refresh();
export const syncChats = uid => fsWhere("chats", [["participants", "array-contains", uid]]);

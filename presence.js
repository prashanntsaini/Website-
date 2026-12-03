// Gyaan Hub - "Active now" status (like Instagram), built to use very few Firestore reads and writes.
//
//  WRITING  one tiny document presence/{uid} = { t: last time active, hide: true/false }.
//           Written when a page opens, then every 4 minutes while the page is visible (never more than once a minute,
//           even with many tabs open). Nothing is written when you leave, so leaving costs nothing.
//  READING  nobody listens to it live (a live listener would be billed on every heartbeat of every friend).
//           - an open chat reads the other person once and then at most every 2 minutes while the page is visible
//           - the chat list reads at most 10 people, each at most once every 3 minutes
//           - everything is cached in memory, so repainting the list costs nothing
//  PRIVACY  Settings > "Show activity status". When it is off, only { hide: true } is stored (no time at all) and you do
//           not see anyone else's status either - same rule as Instagram.
import * as A from "./auth.js?v=37";
import { getPrefs } from "./prefs.js?v=37";

const HB_MS = 4 * 60000;          // heartbeat while the page is visible
const ON_MS = 6 * 60000;          // "Active now" while the last heartbeat is newer than this
const SHOW_MS = 24 * 3600000;     // after a day nothing is shown (like Instagram)
const cache = new Map();          // uid -> { at, p }
let me = null;

const wants = () => getPrefs().showActive !== false;
const mem = () => { try { return JSON.parse(localStorage.getItem("gh_pres") || "{}"); } catch (e) { return {}; } };

function put() {
  if (!me) return;
  const now = Date.now(), s = mem(), state = wants() ? "on" : "hide";
  if (s.u === me && s.st === state && now - s.at < 60000) return;      // another tab / page wrote a moment ago
  try { localStorage.setItem("gh_pres", JSON.stringify({ u: me, st: state, at: now })); } catch (e) {}
  const data = state === "on" ? { hide: false, t: now } : { hide: true, t: 0 };
  A.fsSetPath(["presence", me], data).catch(() => {});
}

export function init(user) {
  if (me || !user || A.isDemo()) return;
  me = user.uid;
  put();
  setInterval(() => { if (!document.hidden) put(); }, HB_MS);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) put(); });
  window.addEventListener("prefs-changed", put);
}

/* ---------- reading ---------- */
export const peek = uid => { const c = cache.get(uid); return c ? c.p : undefined; };

export async function get(uid, ttl = 120000) {
  if (!wants()) return null;
  const c = cache.get(uid);
  if (c && Date.now() - c.at < ttl) return c.p;
  let p = null;
  try { p = await A.fsGetPath(["presence", uid]); } catch (e) {}
  cache.set(uid, { at: Date.now(), p });
  return p;
}

// Fetch the stale ones (max 10). Resolves true when something changed, so the list can repaint once.
export async function warm(uids, max = 10, ttl = 180000) {
  if (!wants()) return false;
  const todo = uids.filter(u => { const c = cache.get(u); return !c || Date.now() - c.at >= ttl; }).slice(0, max);
  if (!todo.length) return false;
  const before = todo.map(u => key(peek(u)));
  await Promise.all(todo.map(u => get(u, 0)));
  return todo.some((u, i) => key(peek(u)) !== before[i]);
}
const key = p => { const s = status(p); return s ? s.text : ""; };

// -> { on: true|false, text: "Active now" | "Active 12m ago" | "Active 3h ago" } or null (hidden / too old / unknown)
export function status(p) {
  if (!p || p.hide || !wants()) return null;
  const t = A.toMs(p.t); if (!t) return null;
  const age = Date.now() - t;
  if (age < ON_MS) return { on: true, text: "Active now" };
  if (age >= SHOW_MS) return null;
  const m = Math.max(1, Math.round(age / 60000));
  return { on: false, text: m < 60 ? "Active " + m + "m ago" : "Active " + Math.floor(m / 60) + "h ago" };
}

// green dot for the chat list
export function dot(uid) { const s = status(peek(uid)); return s && s.on ? '<i class="act-dot" title="Active now"></i>' : ""; }

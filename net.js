// Server se baat: login tokens (SuperTokens), data API aur live updates (ek WebSocket).
export const API = "https://gyaan-backend-zk65.onrender.com";

const ls = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  del(k) { try { localStorage.removeItem(k); } catch {} },
};
export const err = (code, message) => Object.assign(new Error(message || code), { code });

let slot = 0, onExpired = () => {};
export const setSlot = (n, expired) => { slot = n; if (expired) onExpired = expired; };
export const sessionKey = (n = slot) => "gyaan_session_" + n;
export const getSession = () => ls.get(sessionKey());
export const setSession = (s, n = slot) => (s ? ls.set(sessionKey(n), s) : ls.del(sessionKey(n)));

const claims = t => { try { return JSON.parse(atob(t.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))); } catch { return {}; } };
export const issuedAt = t => (claims(t).iat || 0) * 1000;
const fresh = t => (claims(t).exp || 0) * 1000 - Date.now() > 60000;

export async function http(path, { method = "GET", body, headers = {}, timeout = 60000 } = {}) {
  const c = new AbortController(), timer = setTimeout(() => c.abort(), timeout);
  try {
    return await fetch(API + path, { method, signal: c.signal,
      headers: { ...(body ? { "Content-Type": "application/json" } : {}), ...headers },
      body: body ? JSON.stringify(body) : undefined });
  } catch { throw err("unavailable", "Could not reach the server. It may be waking up, try again in a minute."); }
  finally { clearTimeout(timer); }
}
export const tokensFrom = r => ({ access: r.headers.get("st-access-token"), refresh: r.headers.get("st-refresh-token") });

// access token; purana ho to refresh (ek time par ek hi tab)
let refreshing = null;
export function token() {
  const s = getSession();
  if (!s) return Promise.resolve(null);
  if (fresh(s.access)) return Promise.resolve(s.access);
  const work = async () => {
    const now = getSession();
    if (!now) return null;
    if (fresh(now.access)) return now.access;
    const r = await http("/auth/session/refresh", { method: "POST", headers: { Authorization: "Bearer " + now.refresh, "st-auth-mode": "header" } });
    if (r.status === 401) { setSession(null); onExpired(); return null; }
    const t = tokensFrom(r);
    if (!r.ok || !t.access) throw err("unavailable", "Server error, try again");
    setSession({ ...now, access: t.access, refresh: t.refresh || now.refresh });
    return t.access;
  };
  const name = sessionKey();
  return (refreshing ||= (navigator.locks ? navigator.locks.request(name, work) : work()).finally(() => (refreshing = null)));
}

export async function call(path, body, method = body ? "POST" : "GET") {
  const t = await token();
  const r = await http(path, { method, body, headers: t ? { Authorization: "Bearer " + t } : {} });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw err(j.code || (r.status === 429 ? "resource-exhausted" : "unavailable"), j.error);
  return j;
}
// Naya server: sirf padhne ke liye. Likhna hamesha purane server (API) par hi hota hai.
const READ_API = "https://gyaan-backend-zqli.onrender.com";
let skipUntil = 0;
async function readExtra(body) {
  if (Date.now() < skipUntil) return [];
  try {
    const t = await token();
    const r = await fetch(READ_API + "/api/data", { method: "POST", signal: AbortSignal.timeout(2500),
      headers: { "Content-Type": "application/json", ...(t ? { Authorization: "Bearer " + t } : {}) }, body: JSON.stringify(body) });
    if (!r.ok) throw 0;
    return (await r.json()).docs || [];
  } catch { skipUntil = Date.now() + 300000; return []; }
}
export const data = async body => {
  if (body.op !== "query") return call("/api/data", body);
  const [main, extra] = await Promise.all([call("/api/data", body), readExtra(body)]);
  const key = d => d.path || d.id, seen = new Set(main.docs.map(key));
  return { ...main, docs: [...main.docs, ...extra.filter(d => !seen.has(key(d)))] };
};

/* ---------- live updates ---------- */
const subs = new Map();
let ws = null, nextId = 1, wait = 1000, retry = 0, idle = 0;
const open = () => ws?.readyState === 1;
const sendSub = (id, s) => open() && ws.authed && ws.send(JSON.stringify({ sub: id, ...s.spec }));

async function connect() {
  clearTimeout(retry);
  if (ws || !subs.size) return;
  const mine = (ws = { readyState: 0 });             // jagah rok lo jab tak token aa raha hai
  let t = null;
  try { t = await token(); } catch {}
  if (ws !== mine) return;
  if (!t) { ws = null; return again(); }
  const s = (ws = new WebSocket(API.replace(/^http/, "ws") + "/ws"));
  s.onopen = () => { s.send(JSON.stringify({ token: t })); s.authed = true; wait = 1000; subs.forEach((v, id) => sendSub(id, v)); };
  s.onmessage = e => {
    const m = JSON.parse(e.data), sub = subs.get(m.id);
    if (!sub) return;
    if (m.error) { subs.delete(m.id); sub.fail?.(err(m.error)); } else sub.ok(m);
  };
  s.onclose = () => { if (ws === s) { ws = null; again(); } };
}
function again() {
  if (!subs.size) return;
  clearTimeout(retry);
  retry = setTimeout(connect, wait);
  wait = Math.min(wait * 2, 30000);
}

// spec: { path: [...] } ya { path, where, order, limit }. Lautata hai: band karne ka function
export function watch(spec, ok, fail) {
  const id = nextId++, sub = { spec, ok, fail };
  subs.set(id, sub);
  clearTimeout(idle);
  if (ws) sendSub(id, sub); else connect();
  return () => {
    subs.delete(id);
    if (open()) ws.send(JSON.stringify({ unsub: id }));
    if (!subs.size) idle = setTimeout(() => { if (!subs.size) { ws?.close?.(1000); ws = null; } }, 45000);   // khali connection band
  };
}
addEventListener("online", connect);
document.addEventListener("visibilitychange", () => { if (!document.hidden) connect(); });

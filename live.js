// Ek hi realtime connection (Render server). Server band/so raha ho to sab kuch pehle jaisa Firestore se chalta hai.
import { currentUser, isDemo } from "./auth.js?v=44";

export const API = "https://gyaan-backend-zk65.onrender.com";
const subs = new Set(), waiters = new Set(), got = {};
let uid = "", state = null, running = false, abort = null;

const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};
const listKey = name => "gyaan_cache_live_" + uid + "_" + name;

async function api(path, opts = {}) {
  const r = await fetch(API + path, { ...opts, headers: { ...opts.headers, Authorization: "Bearer " + await currentUser().getIdToken() } });
  if (!r.ok) throw new Error("live " + r.status);
  return r;
}

function start() {
  const u = currentUser();
  if (!u || isDemo()) return false;
  if (uid !== u.uid) { uid = u.uid; state = null; for (const k in got) delete got[k]; abort?.abort(); }
  if (!running) loop();
  return true;
}

async function loop() {
  running = true;
  for (let wait = 1000; currentUser(); wait = Math.min(wait * 2, 30000)) {
    try {
      abort = new AbortController();
      let q = "?hide=" + (store.get("gyaan_prefs")?.showActive === false ? 1 : 0);
      for (const n of ["tests", "materials", "feed"]) q += "&" + n + "=" + (store.get(listKey(n))?.v || "");
      const res = await api("/api/stream" + q, { signal: abort.signal });
      const rd = res.body.getReader(), dec = new TextDecoder();
      let text = "";
      for (;;) {
        const { value, done } = await rd.read();
        if (done) break;
        text += dec.decode(value, { stream: true });
        const parts = text.split("\n\n");
        text = parts.pop();
        parts.forEach(p => p.startsWith("data: ") && handle(JSON.parse(p.slice(6))));
        wait = 1000;
      }
    } catch {}
    state = null;
    emit({ t: "down" });
    await new Promise(r => setTimeout(r, wait));
  }
  running = false;
}

function handle(m) {
  if (m.t === "hello" || m.t === "ping") state = { msg: m.msg, from: m.from, off: m.now - Date.now() };
  if (m.t === "list") { store.set(listKey(m.name), { v: m.v, data: m.data }); got[m.name] = m.data; }
  if (m.t === "same") got[m.name] = store.get(listKey(m.name))?.data;
  emit(m);
}
const emit = m => { subs.forEach(f => f(m)); waiters.forEach(f => f()); };
export const on = f => (start(), subs.add(f), () => subs.delete(f));
export const connected = () => !!state;

function until(test, ms) {
  return new Promise(done => {
    if (!start()) return done(null);
    const check = () => { const v = test(); if (v) end(v); };
    const end = v => { clearTimeout(t); waiters.delete(check); done(v); };
    const t = setTimeout(end, ms, null);
    waiters.add(check);
    check();
  });
}

// tests / materials / feed: server se, warna null
export const get = (name, ms = 2000) => until(() => got[name], ms);
export const cached = name => (start(), store.get(listKey(name))?.data);

export async function presence(id) {
  if (!state) return undefined;
  try { return (await (await api("/api/presence?ids=" + encodeURIComponent(id))).json())[id]; } catch { return undefined; }
}
export const likePing = id => api("/api/feed/ping", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) }).catch(() => {});

/* ---------- cache + realtime (messages aur chat list) ---------- */
function apply(map, cache, e) {
  if (e.gone) return map.delete(e.id);
  map.set(e.id, { id: e.id, ...e.data });
  const c = cache.since;
  if (e.cur && (!c || e.cur[0] > c[0] || (e.cur[0] === c[0] && e.cur[1] > c[1]))) cache.since = e.cur;
}

async function catchUp(cache, cid) {
  const s = await until(() => state, 2500);
  if (!s?.msg || !cache.syncedLocal) return null;
  const after = cache.syncedLocal + s.off;
  if (after < s.from) return null;
  try {
    const j = await (await api("/api/sync?after=" + Math.floor(after) + (cid ? "&cid=" + encodeURIComponent(cid) : ""))).json();
    return j.miss ? null : j.events;
  } catch { return null; }
}

// key: localStorage cache, cid: khali = chat list. fallback: purana Firestore listener
export function watch({ key, cid, valid, sort, cb, fallback }) {
  const cache = store.get(key);
  if (!cache || !cache.syncedLocal || !valid(cache) || !start()) return fallback();
  const map = new Map(cache.rows.map(r => [r.id, r]));
  const mine = e => cid ? e.t === "msg" && e.cid === cid : e.t === "chat";
  let off = null, fs = null, dead = false, timer = 0, pending = [], ready = false;
  const save = () => { cache.rows = sort([...map.values()]); cache.syncedLocal = Date.now(); store.set(key, cache); };
  const show = () => { save(); cb(cache.rows); };
  const giveUp = () => { if (!dead && !fs) { off?.(); fs = fallback(); } };
  const resync = async () => {
    ready = false;
    const ev = await catchUp(cache, cid);
    if (dead || fs) return;
    if (!ev) return giveUp();
    [...ev, ...pending].forEach(e => apply(map, cache, e));
    pending = []; ready = true; show();
  };
  cb(sort([...map.values()]));
  off = on(e => {
    if (e.t === "down") { ready = false; clearTimeout(timer); timer = setTimeout(giveUp, 6000); }
    else if (e.t === "hello") { clearTimeout(timer); resync(); }
    else if (e.t === "ping") { if (!e.msg) giveUp(); else if (ready) save(); }
    else if (mine(e)) { if (ready) { apply(map, cache, e); show(); } else pending.push(e); }
  });
  if (state) resync(); else timer = setTimeout(giveUp, 2500);
  return () => { dead = true; clearTimeout(timer); off?.(); fs?.(); };
}

// unread badge: cache + server, Firestore read 0
export async function syncChats(forUid) {
  const key = "gyaan_cache_chats_" + forUid, cache = store.get(key);
  if (!cache) return null;
  const ev = await catchUp(cache);
  if (!ev) return null;
  const map = new Map(cache.rows.map(r => [r.id, r]));
  ev.forEach(e => apply(map, cache, e));
  cache.rows = [...map.values()]; cache.syncedLocal = Date.now();
  store.set(key, cache);
  return cache.rows;
}

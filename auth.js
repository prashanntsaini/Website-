// Login: SuperTokens (email+password, Google). Data: apna backend (net.js). fs* naam wahi hain jo pages use karte hain.
import { API, err, http, tokensFrom, token, call, data, watch, setSlot, sessionKey, getSession, setSession, issuedAt } from "./net.js?v=48";

/* ---------- multiple accounts (slots) ---------- */
const ACCOUNTS = "gyaan_accounts", SLOT = "gyaan_slot", ADD_SLOT = "gyaan_add_slot", MAX = 5;
const onAuthPage = /\/(login|signup)(\.html)?\/?$/i.test(location.pathname);
const getAll = () => { try { const t = JSON.parse(localStorage.getItem(ACCOUNTS) || "[]"); return Array.isArray(t) ? t.filter(e => e && Number.isInteger(e.slot)) : []; } catch { return []; } };
const putAll = list => { try { localStorage.setItem(ACCOUNTS, JSON.stringify(list)); } catch {} };
const stored = (store, key) => { try { const n = parseInt(store.getItem(key), 10); return n >= 0 && n < MAX ? n : -1; } catch { return -1; } };
const adding = () => (onAuthPage ? stored(sessionStorage, ADD_SLOT) : -1);
const slot = adding() >= 0 ? adding() : Math.max(0, stored(localStorage, SLOT));
const clearCache = () => { try { Object.keys(localStorage).filter(k => k.startsWith("gyaan_cache_")).forEach(k => localStorage.removeItem(k)); } catch {} };

export const getAccounts = () => getAll().sort((a, b) => a.slot - b.slot);
export const accountSlot = () => slot;
export const maxAccounts = () => MAX;
export const isAddingAccount = () => adding() >= 0;

export function switchAccount(n) {
  clearCache();
  try { sessionStorage.removeItem(ADD_SLOT); localStorage.setItem(SLOT, String(n)); } catch {}
  if (onAuthPage) location.href = "dashboard.html"; else location.reload();
}
export function startAddAccount() {
  const used = new Set(getAll().map(a => a.slot)).add(slot);
  for (let n = 0; n < MAX; n++) if (!used.has(n)) {
    try { sessionStorage.setItem(ADD_SLOT, String(n)); } catch {}
    location.href = "login.html";
    return true;
  }
  return false;
}
export function cancelAddAccount() {
  try { sessionStorage.removeItem(ADD_SLOT); } catch {}
  location.href = getAccounts().length ? "dashboard.html" : "index.html";
}
function dropSlot(reason) {
  const rest = getAll().filter(a => a.slot !== slot).sort((a, b) => a.slot - b.slot);
  setSession(null); putAll(rest); clearCache();
  try { localStorage.setItem(SLOT, String(rest.length ? rest[0].slot : 0)); sessionStorage.removeItem(ADD_SLOT); } catch {}
  location.href = rest.length ? "dashboard.html" : "login.html" + (reason ? "?reason=" + reason : "");
}

/* ---------- current user ---------- */
let user = null, endReason = "";
const listeners = new Set();
const makeUser = s => s && {
  uid: s.user.uid, email: s.user.email, displayName: s.user.name || "", emailVerified: false,
  providerData: s.user.providers.map(providerId => ({ providerId })),
  metadata: { creationTime: new Date(s.user.created).toUTCString(), lastSignInTime: new Date(s.user.signedIn).toUTCString() },
  getIdToken: () => token(),
};
export const currentUser = () => user;
export const isDemo = () => false;
function setUser(next) {
  const changed = user?.uid !== next?.uid;
  user = next;
  if (changed) listeners.forEach(f => f(user));
}
setSlot(slot, () => setUser(null));
user = makeUser(getSession()) || null;
const ready = token().catch(() => {});               // purana token ho to pehle refresh
export function onUser(f) { listeners.add(f); ready.then(() => f(user)); return () => listeners.delete(f); }
addEventListener("storage", e => { if (e.key === sessionKey()) setUser(makeUser(getSession())); });   // dusre tab mai logout
window.__authReady = true;

// signin/signup ke baad: token save karo, profile lao
async function startSession(response) {
  const t = tokensFrom(response);
  if (!t.access || !t.refresh) throw err("unavailable", "Sign in failed, try again");
  const auth = { Authorization: "Bearer " + t.access };
  const meRes = await http("/api/me", { headers: auth });
  if (!meRes.ok) throw err("unavailable", "Sign in failed, try again");
  const me = await meRes.json();
  const same = getAll().find(a => a.uid === me.uid && a.slot !== slot);
  if (same) {                                        // ye account pehle se dusre slot mai hai
    await http("/auth/signout", { method: "POST", headers: auth }).catch(() => {});
    try { sessionStorage.removeItem(ADD_SLOT); localStorage.setItem(SLOT, String(same.slot)); } catch {}
    location.href = "dashboard.html";
    return new Promise(() => {});
  }
  setSession({ ...t, user: { ...me, name: "", signedIn: issuedAt(t.access) } });
  const saved = await fsGetPath(["users", me.uid]).catch(() => null);
  const name = saved?.name || "";
  setSession({ ...getSession(), user: { ...getSession().user, name } });
  const list = getAll().filter(a => a.slot !== slot);
  putAll([...list, { slot, uid: me.uid, email: me.email, name }]);
  if (isAddingAccount()) try { localStorage.setItem(SLOT, String(slot)); sessionStorage.removeItem(ADD_SLOT); } catch {}
  setUser(makeUser(getSession()));
}

/* ---------- SuperTokens calls ---------- */
async function authPost(path, body) {
  const r = await http(path, { method: "POST", body, headers: { "st-auth-mode": "header" } });
  if (r.status === 429) throw err("auth/too-many-requests");
  const j = await r.json().catch(() => ({}));
  if (j.status === "OK") return { res: r, json: j };
  if (j.status === "WRONG_CREDENTIALS_ERROR") throw err("auth/invalid-credential");
  if (j.status === "FIELD_ERROR") throw err("auth/field", j.formFields?.[0]?.error);
  throw err("unavailable", j.message || j.reason || "Sign in failed, try again");
}
const fields = obj => ({ formFields: Object.entries(obj).map(([id, value]) => ({ id, value })) });
const signIn = async (email, password) => (await authPost("/auth/signin", fields({ email, password }))).res;
const signUp = async (email, password) => (await authPost("/auth/signup", fields({ email, password }))).res;

/* ---------- Google (redirect) ---------- */
const OAUTH = "gyaan_oauth";
const redirectURI = () => location.origin + "/login.html";
async function googleStart() {
  const r = await http("/auth/authorisationurl?thirdPartyId=google&redirectURIOnProviderDashboard=" + encodeURIComponent(redirectURI()));
  const j = await r.json().catch(() => ({}));
  if (j.status !== "OK") throw err("auth/operation-not-allowed");
  const state = deviceRandom(), url = new URL(j.urlWithQueryParams);
  url.searchParams.set("state", state);
  sessionStorage.setItem(OAUTH, JSON.stringify({ state, verifier: j.pkceCodeVerifier }));
  location.href = url.href;
}
async function googleFinish() {
  const q = Object.fromEntries(new URLSearchParams(location.search));
  if (!q.code && !q.error) return;
  let saved = null;
  try { saved = JSON.parse(sessionStorage.getItem(OAUTH)); sessionStorage.removeItem(OAUTH); } catch {}
  history.replaceState(null, "", location.pathname);
  if (q.error) throw err("auth/popup-closed-by-user");
  if (!saved || saved.state !== q.state) throw err("auth/cancelled-popup-request");
  const { res } = await authPost("/auth/signinup", { thirdPartyId: "google",
    redirectURIInfo: { redirectURIOnProviderDashboard: redirectURI(), redirectURIQueryParams: q, pkceCodeVerifier: saved.verifier } });
  await startSession(res);
  location.href = takeNext();
}

/* ---------- login / signup pages ---------- */
function show(text, kind = "err") {
  const el = document.getElementById("msg");
  if (el) { el.className = "msg " + kind; el.textContent = text; }
}
export function friendly(e) {
  return {
    "auth/invalid-email": "Please enter a valid email address.",
    "auth/missing-password": "Please enter your password.",
    "auth/invalid-credential": "Incorrect email or password.",
    "auth/wrong-password": "Incorrect password.",
    "auth/email-already-in-use": "This email is already in use.",
    "auth/too-many-requests": "Too many attempts. Please try again in a few minutes.",
    "auth/popup-closed-by-user": "Google sign-in was cancelled.",
    "auth/cancelled-popup-request": "Google sign-in expired. Please try again.",
    "auth/operation-not-allowed": "This sign-in method is not enabled.",
    "permission-denied": "Permission denied.",
  }[e?.code] || e?.message || "Something went wrong. Please try again.";
}
export function takeNext() {
  let next = "";
  try { next = sessionStorage.getItem("gyaan_next") || ""; sessionStorage.removeItem("gyaan_next"); } catch {}
  return /^[a-z0-9_-]+\.html(\?[a-zA-Z0-9_=&%.-]*)?$/i.test(next) ? next : "dashboard.html";
}
let busy = false;                                    // form chal raha ho to auto-redirect na ho
function wireForm(submit) {
  const form = document.getElementById("form"), btn = form.querySelector("button[type=submit]");
  form.addEventListener("submit", async e => {
    e.preventDefault();
    const label = btn.textContent;
    busy = true; btn.disabled = true; btn.textContent = "Please wait...";
    try { await submit(form.email.value.trim(), form.password.value); }
    catch (x) { show(friendly(x)); btn.disabled = false; btn.textContent = label; busy = false; }
  });
  document.getElementById("google").addEventListener("click", () => googleStart().catch(x => show(friendly(x))));
}
const skipIfSignedIn = () => onUser(u => { if (u && !busy) location.href = takeNext(); });

export function setupLogin() {
  if (new URLSearchParams(location.search).has("code") || new URLSearchParams(location.search).has("error")) {
    busy = true;
    show("Signing you in...", "ok");
    googleFinish().catch(x => { busy = false; show(friendly(x)); });
  }
  skipIfSignedIn();
  document.getElementById("reset")?.addEventListener("click", async e => {
    e.preventDefault();
    const email = document.getElementById("email").value.trim();
    if (!email) return show('Enter your email address above, then click "Forgot password?".');
    try { await sendReset(email); show("If this email is registered, a reset link has been sent. Check inbox and spam.", "ok"); }
    catch (x) { show(friendly(x)); }
  });
  wireForm(async (email, password) => { await startSession(await signIn(email, password)); location.href = takeNext(); });
}
export function setupSignup() {
  skipIfSignedIn();
  wireForm(async (email, password) => {
    const name = (document.getElementById("name")?.value || "").trim();
    await startSession(await signUp(email, password));
    if (name) await setDisplayName(name).catch(() => {});
    location.href = "verify.html";
  });
}

/* ---------- verification, onboarding, consent ---------- */
export function isVerified(u) {
  if (!u) return false;
  if (u.emailVerified || u.providerData.some(p => p.providerId === "google.com")) return true;
  try { return localStorage.getItem("gyaan_verified_" + u.uid) === "1"; } catch { return false; }
}
export function markVerified(u) { try { localStorage.setItem("gyaan_verified_" + u.uid, "1"); } catch {} }
const onboardKey = u => "gyaan_onboard_" + u.uid;
export const needsPassword = () => false;
export async function onboardDone(u) {
  if (!u) return false;
  try { if (localStorage.getItem(onboardKey(u)) === "1") return true; } catch {}
  const doc = await fsGetPath(["users", u.uid]).catch(() => null);
  if (!doc?.onboard) return false;
  try { localStorage.setItem(onboardKey(u), "1"); } catch {}
  return true;
}
export async function saveOnboarding(u, { dob, gender, cls }) {
  await fsSetPath(["users", u.uid], { onboard: { dob, gender, cls, ts: new Date().toISOString() } });
  try { localStorage.setItem(onboardKey(u), "1"); } catch {}
}
const CONSENT_V = 1;
const consentKey = u => "gyaan_consent_" + u.uid;
const valid = c => !!(c && c.terms && c.privacy && c.v >= CONSENT_V);
export function hasConsent(u) { try { return valid(JSON.parse(localStorage.getItem(consentKey(u)) || "null")); } catch { return false; } }
function keepConsent(u, c) {
  try {
    localStorage.setItem(consentKey(u), JSON.stringify(c));
    localStorage.setItem("gyaan_consent", JSON.stringify({ v: 2, policies: true, analytics: false, ts: c.ts }));
  } catch {}
  window.dispatchEvent(new Event("consent-changed"));
}
export async function giveConsent(u) {
  const c = { v: CONSENT_V, terms: true, privacy: true, ts: new Date().toISOString() };
  keepConsent(u, c);
  if (u?.uid) await fsSetPath(["users", u.uid], { consent: c }).catch(() => {});
}
export async function consentOk(u) {
  if (!u) return false;
  if (hasConsent(u)) return true;
  const doc = await fsGetPath(["users", u.uid]).catch(() => null);
  if (!valid(doc?.consent)) return false;
  keepConsent(u, doc.consent);
  return true;
}
export async function withdrawConsent() {
  try { if (user) localStorage.removeItem(consentKey(user)); localStorage.removeItem("gyaan_consent"); } catch {}
  if (user) await fsSetPath(["users", user.uid], { consent: null }).catch(() => {});
  window.dispatchEvent(new Event("consent-changed"));
  await logout();
}

export function protectPage(run, opts = {}) {
  const strict = opts.requireVerified !== false;
  let done = false;
  onUser(async u => {
    if (!u) { location.href = "login.html" + (endReason ? "?reason=" + endReason : ""); return; }
    if (done) return;
    if (strict && !isVerified(u)) { location.href = "verify.html"; return; }
    if (strict && !(await consentOk(u))) {
      try {
        const page = location.pathname.split("/").pop();
        if (page) sessionStorage.setItem("gyaan_next", (/\.html?$/i.test(page) ? page : page + ".html") + location.search);
      } catch {}
      location.href = "verify.html";
      return;
    }
    done = true;
    session = watchSession(u);
    run(u, false);
  });
}

export async function setDisplayName(name) {
  const s = getSession();
  if (!s) return;
  setSession({ ...s, user: { ...s.user, name } });
  user = makeUser(getSession());
  await fsSetPath(["users", user.uid], { name });
}

export async function logout() {
  if (user) {
    stopSession();
    try { localStorage.removeItem(registered(user.uid)); } catch {}
    await fsDeletePath(["users", user.uid, "devices", deviceId()]).catch(() => {});
  }
  await endSession("");
}
async function endSession(reason) {
  const t = await token().catch(() => null);
  if (t) await http("/auth/signout", { method: "POST", headers: { Authorization: "Bearer " + t }, timeout: 8000 }).catch(() => {});
  dropSlot(reason);
}

/* ---------- data ---------- */
export const toMs = t => (!t ? 0 : t.toMillis ? t.toMillis() : t.seconds !== undefined ? t.seconds * 1000 : typeof t === "number" ? t : Date.parse(t) || 0);
const now = () => ({ $ts: 1 });                      // server apna time lagata hai
const segments = path => path.flatMap(p => String(p).split("/"));
const withId = d => ({ id: d.id, ...d.data });

async function query(path, extra = {}) { return (await data({ op: "query", path: segments(path), ...extra })).docs; }
export async function fsGetPath(path) {
  const r = await data({ op: "get", path: segments(path) });
  return r.exists ? { id: r.id, ...r.data } : null;
}
export async function fsSetPath(path, value, merge = true) {
  await data({ op: merge ? "merge" : "set", path: segments(path), data: { ...value, updatedAt: now() } });
}
export async function fsUpdatePath(path, value) { await data({ op: "update", path: segments(path), data: value }); }
export async function fsDeletePath(path) { await data({ op: "delete", path: segments(path) }); }
export async function fsListPath(path) { return (await query(path)).map(withId); }
export const fsList = col => fsListPath([col]);
export const fsGet = (col, id) => fsGetPath([col, id]);
export const fsSet = (col, id, value) => fsSetPath([col, id], value);
export async function fsSave(col, id, value) {
  if (id) { await fsSetPath([col, id], value); return id; }
  return (await data({ op: "add", path: segments([col]), data: { ...value, createdAt: now() } })).id;
}
export const fsDelete = (col, id) => fsDeletePath([col, id]);
export async function fsRecent(col, limit = 200) { return (await query([col], { order: ["createdAt", "desc"], limit })).map(withId); }
export async function fsWhere(col, where) { return (await query([col], { where })).map(withId); }
export const fsQuery = (col, field, value) => fsWhere(col, [[field, "==", value]]);
export async function fsCount(col, where) { return (await data({ op: "count", path: segments([col]), where })).count; }
export async function fsGroup(group, limit = 300) {
  return (await data({ op: "query", group, limit })).docs.map(d => ({ id: d.id, path: d.path, ...d.data }));
}

export const fsWatchDoc = (path, cb, fail) => watch({ path: segments(path) }, m => cb(m.doc ? withId(m.doc) : null), fail);
const watchRows = (path, extra, cb, fail) => watch({ path: segments(path), ...extra }, m => cb(m.docs.map(withId)), fail);
export const fsWatchCol = (path, cb, fail) => watchRows(path, {}, cb, fail);
export const fsWatchColLast = (path, limit, cb, fail) => watchRows(path, { order: ["ts", "desc"], limit }, cb, fail);
export const fsWatchColCached = fsWatchColLast;
export const fsWatchWhere = (col, where, cb, fail) => watchRows([col], { where }, cb, fail);
export const fsWatchChatsCached = (uid, cb, fail) => fsWatchWhere("chats", [["participants", "array-contains", uid]], rows => {
  try { localStorage.setItem("gyaan_cache_chats_" + uid, JSON.stringify({ at: Date.now(), rows })); } catch {}
  cb(rows);
}, fail);

export function cacheGet(key) { try { return JSON.parse(localStorage.getItem("gyaan_cache_" + key) || "null"); } catch { return null; } }
export async function fsListFresh(col) {
  const rows = await fsList(col);
  try { localStorage.setItem("gyaan_cache_" + col, JSON.stringify(rows)); } catch {}
  return rows;
}
export async function checkAdmin(u) { return !!u && !!(await fsGet("admins", u.uid).catch(() => null)); }
export async function adminDiag(u) {
  try { return (await fsGet("admins", u.uid)) ? "ok" : "missing"; } catch (e) { return e.code || e.message || "error"; }
}

/* ---------- device id/info, export, images (pehle jaisa) ---------- */
const deviceRandom=()=>crypto.randomUUID?crypto.randomUUID():Array.from(crypto.getRandomValues(new Uint8Array(16)),t=>t.toString(16).padStart(2,"0")).join("");
const Pt="gyaan_device_id";const registered=t=>"gyaan_devreg_"+t;export function deviceId(){let t=null;try{t=localStorage.getItem(Pt)}catch{}if(!t){t=deviceRandom();try{localStorage.setItem(Pt,t)}catch{}}return t}export function deviceInfo(){const t=navigator.userAgent||"";let e="Unknown OS",a;(a=t.match(/Windows NT ([\d.]+)/))?e="Windows"+({"10.0":" 10/11","6.3":" 8.1","6.1":" 7"}[a[1]]||""):(a=t.match(/Android ([\d.]+)/))?e="Android "+a[1].split(".")[0]:/iPhone|iPod/.test(t)?e="iOS":/iPad/.test(t)||navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1?e="iPadOS":/Mac OS X/.test(t)?e="macOS":/CrOS/.test(t)?e="ChromeOS":/Linux/.test(t)&&(e="Linux");let o="Browser";/Edg\//.test(t)?o="Edge":/OPR\/|Opera/.test(t)?o="Opera":/SamsungBrowser/.test(t)?o="Samsung Internet":/Firefox\/|FxiOS/.test(t)?o="Firefox":/Chrome\/|CriOS/.test(t)?o="Chrome":/Safari\//.test(t)&&(o="Safari");const n=/iPad|Tablet/.test(t)||e==="iPadOS"||/Android/.test(t)&&!/Mobi/.test(t),r=!n&&/Mobi|iPhone|iPod|Android/.test(t);return{browser:o,os:e,type:n?"Tablet":r?"Phone":"Computer"}}function zt(t){if(t=String(t||""),t.includes(":"))return t.split(":").slice(0,2).join(":")+":••••";const e=t.split(".");return e.length===4?e[0]+"."+e[1]+".•.•":""}async function location_(){if((window.SITE_CONFIG||{}).locationLookup===!1)return{};try{const e=JSON.parse(sessionStorage.getItem("gyaan_loc")||"null");if(e)return e}catch{}try{const e=new AbortController,a=setTimeout(()=>e.abort(),4e3),o=await fetch("https://ipapi.co/json/",{signal:e.signal});clearTimeout(a);const n=await o.json();if(!o.ok||n.error)throw new Error("lookup failed");const r={city:n.city||"",region:n.region||"",country:n.country_name||"",ipMasked:zt(n.ip)};try{sessionStorage.setItem("gyaan_loc",JSON.stringify(r))}catch{}return r}catch{return{}}}
export async function exportData(t){const e=async m=>{try{return await m()}catch{return null}},a=t.uid,[o,n,r,i,l]=await Promise.all([e(()=>fsGetPath(["users",a])),e(()=>fsListPath(["users",a,"devices"])),e(()=>fsListPath(["users",a,"progress"])),e(()=>fsQuery("results","uid",a)),e(()=>fsQuery("scores","uid",a))]);return o&&o.avatar&&(o.avatar="(profile photo omitted from export)"),{exportedAt:new Date().toISOString(),account:{uid:a,email:t.email,displayName:t.displayName||"",providers:(t.providerData||[]).map(m=>m.providerId),created:t.metadata&&t.metadata.creationTime,lastSignIn:t.metadata&&t.metadata.lastSignInTime},profile:o,devices:n,learningProgress:r,testResults:i,bestScores:l}}
const L={};export async function saveImage(t){const e=deviceRandom().replace(/-/g,"").slice(0,20);return await fsSetPath(["images",e],{data:t,by:(currentUser()||{}).uid||""},!1),L[e]=t,e}export async function getImage(t){if(L[t])return L[t];const e=await fsGetPath(["images",t]);return L[t]=e?e.data:"",L[t]}

/* ---------- devices / remote logout ---------- */
let session = null, stops = [], beat = 0;
export const sessionReady = () => session || Promise.resolve();
function stopSession() { stops.forEach(f => f()); stops = []; clearInterval(beat); }
function revoked(reason) {
  endReason ||= reason;
  stopSession();
  try { localStorage.removeItem(registered(user.uid)); } catch {}
  endSession(reason);
}
async function watchSession(u) {
  try {
    const uid = u.uid, path = ["users", uid, "devices", deviceId()], signedIn = toMs(u.metadata.lastSignInTime);
    let known = false;
    try { known = localStorage.getItem(registered(uid)) === "1"; } catch {}
    const root = await fsGetPath(["users", uid]);
    if (root && toMs(root.sessionsValidFrom) > signedIn) return revoked("revoked");
    const device = await fsGetPath(path);
    if (device) {
      try { localStorage.setItem(registered(uid), "1"); } catch {}
      if (Date.now() - toMs(device.lastActive) > 5 * 60000) fsUpdatePath(path, { lastActive: now() }).catch(() => {});
    } else {
      if (known) return revoked("removed");
      await fsSetPath(path, { ...deviceInfo(), ...(await location_()), uid, email: u.email, name: u.displayName, loginAt: now(), lastActive: now() }, false);
      try { localStorage.setItem(registered(uid), "1"); } catch {}
    }
    fsSetPath(["users", uid], { email: u.email }).catch(() => {});
    stops.push(fsWatchDoc(path, d => { if (!d) revoked("removed"); }, () => {}));
    stops.push(fsWatchDoc(["users", uid], d => { if (d && toMs(d.sessionsValidFrom) > signedIn) revoked("revoked"); }, () => {}));
    beat = setInterval(() => { if (!document.hidden) fsUpdatePath(path, { lastActive: now() }).catch(() => {}); }, 5 * 60000);
  } catch {}
}
export async function listDevices(uid) { return (await fsListPath(["users", uid, "devices"])).sort((a, b) => toMs(b.lastActive) - toMs(a.lastActive)); }
export const removeDevice = (uid, id) => fsDeletePath(["users", uid, "devices", id]);
export async function logoutOthers(uid) {
  const mine = deviceId();
  for (const d of await fsListPath(["users", uid, "devices"])) if (d.id !== mine) await fsDeletePath(["users", uid, "devices", d.id]);
}
export async function logoutEverywhere(uid) {
  endReason = "all";
  try { await fsSetPath(["users", uid], { sessionsValidFrom: now() }); } catch (e) { endReason = ""; throw e; }
  stopSession();
  for (const d of await fsListPath(["users", uid, "devices"])) await fsDeletePath(["users", uid, "devices", d.id]).catch(() => {});
  try { localStorage.removeItem(registered(uid)); } catch {}
  await call("/api/account/signout-all", {}).catch(() => {});
  dropSlot("all");
}

/* ---------- account ---------- */
export async function getUserDoc(uid) { return fsGetPath(["users", uid]).catch(() => null); }
export async function saveUserDoc(value) { if (user) await fsSetPath(["users", user.uid], value); }
export const savePrefsUp = prefs => saveUserDoc({ prefs });
export const hasPassword = u => !!u && u.providerData.some(p => p.providerId === "password");
export const isGoogleUser = u => !!u && u.providerData.some(p => p.providerId === "google.com");

export async function changePassword(current, password) {
  if (!current) throw err("auth/missing-password");
  await call("/api/account/update", { current, password });
}
export async function changeEmail(current, email) {
  await call("/api/account/update", { current, email });
  const s = getSession();
  setSession({ ...s, user: { ...s.user, email: email.trim().toLowerCase() } });
  user = makeUser(getSession());
}
export async function sendReset(email) { await authPost("/auth/user/password/reset/token", fields({ email })); }

export async function deleteAccount(current) {
  const uid = user.uid;
  if (hasPassword(user)) await signIn(user.email, current);      // data mitane se pehle password jaancho
  stopSession();
  endReason = "deleted";
  const wipe = async col => { for (const r of await fsQuery(col, "uid", uid).catch(() => [])) await fsDelete(col, r.id).catch(() => {}); };
  await wipe("results"); await wipe("scores");
  for (const sub of ["devices", "progress"])
    for (const r of await fsListPath(["users", uid, sub]).catch(() => [])) await fsDeletePath(["users", uid, sub, r.id]).catch(() => {});
  for (const col of ["profiles", "profileStats"]) await fsDeletePath([col, uid]).catch(() => {});
  for (const field of ["follower", "target"])
    for (const r of await fsQuery("follows", field, uid).catch(() => [])) await fsDelete("follows", r.id).catch(() => {});
  await fsDeletePath(["users", uid]).catch(() => {});
  await call("/api/account/delete", { current });
  setSession(null);
  putAll(getAll().filter(a => a.slot !== slot));
  try {
    const rest = getAll();
    localStorage.setItem(SLOT, String(rest.length ? rest[0].slot : 0));
    Object.keys(localStorage).filter(k => k.includes(uid) || k.startsWith("gyaan_cache_") || k === "gyaan_prefs").forEach(k => localStorage.removeItem(k));
  } catch {}
  user = null;
}

/* ---------- progress, site settings ---------- */
export async function saveProgress(id, value) { if (user) await fsSetPath(["users", user.uid, "progress", id], value); }
export async function getProgress(id) { return user ? fsGetPath(["users", user.uid, "progress", id]) : null; }
export async function listProgress() { return user ? fsListPath(["users", user.uid, "progress"]) : []; }

export async function loadPublic() {
  try { const c = JSON.parse(localStorage.getItem("gyaan_public") || "null"); if (c && Date.now() - c.at < 6e5) return c.d; } catch {}
  let d = null;
  try { const r = await http("/api/public", { timeout: 2500 }); if (r.ok) d = await r.json(); } catch {}
  if (!d) return { site: null, banner: null };
  try { localStorage.setItem("gyaan_public", JSON.stringify({ at: Date.now(), d })); } catch {}
  return d;
}
export async function loadSite() { return (await loadPublic()).site || null; }
export async function saveSite(site) { await fsSetPath(["settings", "site"], site); localStorage.removeItem("gyaan_public"); }
export async function saveBanner(items) { await fsSetPath(["settings", "banner"], { items }, false); localStorage.removeItem("gyaan_public"); }

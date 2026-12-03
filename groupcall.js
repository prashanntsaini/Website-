// Gyaan Hub - GROUP voice & video calls (WebRTC mesh, up to 6 people in one call).
// Signalling goes through Firestore, the voice / video itself goes straight between the phones (never through Firebase).
//
//   groupCalls/{gid}                : the call (type, who started it, "allowed" = the group members)
//   groupCalls/{gid}/members/{uid}  : people who are in the call right now (heartbeat every minute, mic / camera state)
//   groupCalls/{gid}/sig/{id}       : offer / answer / ICE messages between two people (deleted as soon as they are read)
//   callInvites/{id}                : "X started a call in <group>" ring, shown on every page (see calls.js)
//
// Exports:  start(gid, chat, "audio"|"video")   join(gid, chat)   peek(gid)   onInvites(user, rows)   inCall()
// Needs: HTTPS, the new rules in firestore.rules, microphone / camera permission.
// Reads are kept low: nothing is polled; the only live listeners are the call's own members + my own signalling inbox.
import * as A from "./auth.js?v=37";
import * as C from "./community.js?v=37";
import { isBusy } from "./calls.js?v=37";

const ICE = (window.SITE_CONFIG && window.SITE_CONFIG.iceServers) || [
  { urls: ["stun:stun.l.google.com:19302", "stun:stun1.l.google.com:19302", "stun:stun2.l.google.com:19302"] }
];
const MAX = 6;                 // people in one call (mesh: everybody sends video to everybody)
const HB_MS = 60000;           // member heartbeat
const STALE_MS = 150000;       // a member without a heartbeat for this long is treated as gone
const INVITE_MS = 45000;       // an invite rings for this long
const ic = n => (window.ic ? window.ic(n) : "");
const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const rid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
const dur = s => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
const $ = id => document.getElementById(id);
const fresh = m => Date.now() - (m.ts || 0) < STALE_MS;
const changed = () => window.dispatchEvent(new Event("gc-change"));

let g = null;                  // the call I am in
let ui = null;
export const inCall = () => !!g;

/* ------------------------------------------------------------------ small helpers */
async function getMedia(type) {
  if (!window.isSecureContext) throw new Error("Calls need a secure (https) connection.");
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.RTCPeerConnection) throw new Error("This browser does not support calls. Please use the latest Chrome, Edge, Firefox or Safari.");
  const audio = { echoCancellation: true, noiseSuppression: true, autoGainControl: true };
  const video = { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 24, max: 30 } };   // small on purpose: every person sends it to everybody
  try { return { stream: await navigator.mediaDevices.getUserMedia({ audio, video: type === "video" ? video : false }) }; }
  catch (e) {
    if (type === "video" && e && ["NotFoundError", "OverconstrainedError", "NotReadableError"].includes(e.name)) {
      try { return { stream: await navigator.mediaDevices.getUserMedia({ audio, video: false }), noCam: true }; } catch (e2) { e = e2; }
    }
    if (e && (e.name === "NotAllowedError" || e.name === "SecurityError")) throw new Error("Please allow microphone" + (type === "video" ? " and camera" : "") + " access in your browser, then try again.");
    if (e && e.name === "NotFoundError") throw new Error("No microphone found on this device.");
    throw new Error("Could not start the microphone" + (type === "video" ? " / camera" : "") + ".");
  }
}

// ringtone (same melody as 1:1 calls)
let ringCtx = null, ringInt = null;
function startRing() {
  stopRing();
  try {
    ringCtx = new (window.AudioContext || window.webkitAudioContext)();
    const beep = (f, at, len) => {
      const o = ringCtx.createOscillator(), gn = ringCtx.createGain();
      o.type = "sine"; o.frequency.value = f; gn.gain.value = 0.0001; o.connect(gn); gn.connect(ringCtx.destination);
      const t = ringCtx.currentTime + at;
      gn.gain.exponentialRampToValueAtTime(0.16, t + 0.03); gn.gain.exponentialRampToValueAtTime(0.0001, t + len);
      o.start(t); o.stop(t + len + 0.05);
    };
    const pat = () => { beep(523, 0, 0.3); beep(659, 0.35, 0.3); beep(784, 0.7, 0.4); };
    pat(); ringInt = setInterval(pat, 3000);
  } catch (e) {}
  try { if (navigator.vibrate) navigator.vibrate([400, 200, 400, 1200, 400, 200, 400]); } catch (e) {}
}
function stopRing() {
  clearInterval(ringInt); ringInt = null;
  try { if (ringCtx) ringCtx.close(); } catch (e) {} ringCtx = null;
  try { if (navigator.vibrate) navigator.vibrate(0); } catch (e) {}
}

/* ------------------------------------------------------------------ call screen */
function buildUi() {
  if (ui) return ui;
  ui = document.createElement("div");
  ui.className = "gc-ui"; ui.hidden = true;
  ui.setAttribute("role", "dialog"); ui.setAttribute("aria-label", "Group call");
  ui.innerHTML = `
    <div class="gc-top"><b id="gc-name"></b><small id="gc-st"></small></div>
    <div class="gc-grid" id="gc-grid" data-n="1"></div>
    <div class="gc-bar">
      <button type="button" data-c="mic" aria-label="Mute microphone"><span class="cb-i">${ic("mic")}</span><em>Mute</em></button>
      <button type="button" data-c="cam" aria-label="Camera on or off"><span class="cb-i">${ic("video")}</span><em>Camera</em></button>
      <button type="button" data-c="flip" aria-label="Switch camera"><span class="cb-i">${ic("flip")}</span><em>Flip</em></button>
      <button type="button" data-c="end" class="end" aria-label="Leave call"><span class="cb-i">${ic("call")}</span><em>Leave</em></button>
    </div>`;
  document.body.appendChild(ui);
  ui.addEventListener("click", e => {
    const b = e.target.closest("[data-c]"); if (!b || !g) return;
    const k = b.dataset.c;
    if (k === "end") leave(); else if (k === "mic") toggleMic(b); else if (k === "cam") toggleCam(b); else if (k === "flip") flipCam();
  });
  return ui;
}
const setStatus = t => { const el = $("gc-st"); if (el) el.textContent = t; };

function tile(uid) {
  let t = g.tiles[uid]; if (t) return t;
  const mine = uid === me();
  const el = document.createElement("div");
  el.className = "gc-tile novid" + (mine ? " me" : "");
  el.innerHTML = `<video autoplay playsinline ${mine ? "muted" : ""}></video><div class="gc-ava"></div><span class="gc-nm"></span><span class="gc-mic" hidden>${ic("mic-off")}</span><span class="gc-wait">Connecting...</span>`;
  $("gc-grid").appendChild(el);
  t = g.tiles[uid] = { el, v: el.querySelector("video") };
  layout();
  return t;
}
function removeTile(uid) {
  const t = g.tiles[uid]; if (!t) return;
  try { t.v.srcObject = null; } catch (e) {}
  t.el.remove(); delete g.tiles[uid]; layout();
}
function layout() { const n = Math.max(1, Object.keys(g.tiles).length); $("gc-grid").dataset.n = Math.min(n, MAX); }
function paintTile(uid) {
  const t = tile(uid), mine = uid === me(), m = g.members[uid] || {};
  const p = g.profs[uid] || { name: m.name || "Student" };
  t.el.querySelector(".gc-nm").textContent = mine ? "You" : (p.name || m.name || "Student");
  t.el.querySelector(".gc-ava").innerHTML = C.avatarHtml(p, "xl");
  const cam = mine ? g.camOn : m.cam === true, mic = mine ? g.micOn : m.mic !== false;
  t.el.classList.toggle("novid", !cam);
  t.el.querySelector(".gc-mic").hidden = mic;
}
function ensureProfile(uid) {
  if (g.profs[uid]) return;
  g.profs[uid] = { name: (g.members[uid] && g.members[uid].name) || "Student" };
  C.getProfile(uid).then(p => { if (p && g && g.tiles[uid]) { g.profs[uid] = p; paintTile(uid); } }).catch(() => {});
}
const me = () => (g && g.uid) || (A.currentUser() || {}).uid;

/* ------------------------------------------------------------------ signalling + peers */
function sendSig(to, kind, data, oid) {
  if (!g) return Promise.resolve();
  return A.fsSetPath(["groupCalls", g.gid, "sig", rid()], { from: g.uid, to, kind, oid, data: JSON.stringify(data), ts: Date.now() }, false).catch(() => {});
}
function killPeer(uid) {
  const p = g && g.peers[uid]; if (!p) return;
  delete g.peers[uid];
  try { p.pc.ontrack = p.pc.onicecandidate = p.pc.onconnectionstatechange = null; p.pc.close(); } catch (e) {}
  const t = g.tiles[uid]; if (t) { try { t.v.srcObject = null; } catch (e) {} }
}
function newPeer(uid, oid, rsid) {
  const pc = new RTCPeerConnection({ iceServers: ICE });
  const p = g.peers[uid] = { uid, pc, oid, rsid, pending: [], stream: new MediaStream() };
  p.pending = (g.early[uid] || []).filter(x => x.oid === oid).map(x => x.c); delete g.early[uid];
  g.local.getTracks().forEach(t => pc.addTrack(t, g.local));
  pc.ontrack = e => {
    (e.streams[0] ? e.streams[0].getTracks() : [e.track]).forEach(t => { if (!p.stream.getTracks().includes(t)) p.stream.addTrack(t); });
    const t = tile(uid); t.v.srcObject = p.stream; t.v.play().catch(() => {});
  };
  pc.onicecandidate = e => { if (e.candidate && g && g.peers[uid] === p) sendSig(uid, "ice", e.candidate.toJSON(), p.oid); };
  pc.onconnectionstatechange = () => {
    if (!g || g.peers[uid] !== p) return;
    const s = pc.connectionState, t = tile(uid);
    if (s === "connected") { t.el.classList.remove("wait", "lost"); g.tries[uid] = 0; }
    else if (s === "disconnected") t.el.classList.add("lost");
    else if (s === "failed") { t.el.classList.add("lost"); retry(uid); }
  };
  const t = tile(uid); if (!t.el.classList.contains("lost")) t.el.classList.add("wait");
  return p;
}
async function flush(p) { const l = p.pending; p.pending = []; for (const c of l) { try { await p.pc.addIceCandidate(c); } catch (e) {} } }

async function callPeer(uid, rsid) {                       // I make the offer (the person with the smaller id always does)
  if (!g) return;
  killPeer(uid);
  const oid = rid(), p = newPeer(uid, oid, rsid);
  try {
    const offer = await p.pc.createOffer();
    await p.pc.setLocalDescription(offer);
    if (g && g.peers[uid] === p) await sendSig(uid, "offer", { type: offer.type, sdp: offer.sdp }, oid);
  } catch (e) {}
}
function retry(uid) {                                      // connection failed: the offering side tries again (max 4 times)
  if (!g || g.uid > uid) return;
  g.tries[uid] = (g.tries[uid] || 0) + 1; if (g.tries[uid] > 4) return;
  setTimeout(() => { const m = g && g.members[uid], p = g && g.peers[uid]; if (m && (!p || p.pc.connectionState !== "connected")) callPeer(uid, m.sid); }, 1500 * g.tries[uid]);
}
async function onSig(r) {
  if (!g) return;
  const from = r.from;
  if (!from || from === g.uid || !g.allowed.includes(from)) return;
  if (!g.members[from] && r.kind === "offer") {            // their member document may arrive a moment after their offer
    if ((r._try || 0) < 4) setTimeout(() => { if (g) g.q = g.q.then(() => onSig({ ...r, _try: (r._try || 0) + 1 })).catch(() => {}); }, 1200);
    return;
  }
  let data; try { data = JSON.parse(r.data); } catch (e) { return; }
  if (r.kind === "offer") {
    const old = g.peers[from]; if (old && old.oid === r.oid) return;
    killPeer(from);
    const p = newPeer(from, r.oid, (g.members[from] && g.members[from].sid) || "");
    await p.pc.setRemoteDescription(data); await flush(p);
    const ans = await p.pc.createAnswer(); await p.pc.setLocalDescription(ans);
    if (g && g.peers[from] === p) await sendSig(from, "answer", { type: ans.type, sdp: ans.sdp }, p.oid);
  } else if (r.kind === "answer") {
    const p = g.peers[from]; if (!p || p.oid !== r.oid || p.pc.signalingState !== "have-local-offer") return;
    await p.pc.setRemoteDescription(data); await flush(p);
  } else if (r.kind === "ice") {
    const p = g.peers[from];
    if (p && p.oid === r.oid) { if (p.pc.remoteDescription) p.pc.addIceCandidate(data).catch(() => {}); else p.pending.push(data); }
    else (g.early[from] = g.early[from] || []).push({ oid: r.oid, c: data });
  }
}

// who is in the call now (live list of members)
function syncMembers() {
  if (!g) return;
  const rows = g.rawMembers.filter(fresh);
  g.members = {}; rows.forEach(r => { g.members[r.id] = r; });
  Object.keys(g.peers).forEach(u => { if (!g.members[u]) killPeer(u); });
  Object.keys(g.tiles).forEach(u => { if (u !== g.uid && !g.members[u]) removeTile(u); });
  rows.forEach(r => {
    const u = r.id; ensureProfile(u); paintTile(u);
    if (u === g.uid) return;
    const p = g.peers[u];
    if (p && !p.rsid && r.sid) p.rsid = r.sid;
    const rejoined = p && p.rsid && r.sid && p.rsid !== r.sid;
    if (g.uid < u) { if (!p || rejoined) callPeer(u, r.sid); }          // I call people with a bigger id ...
    else if (rejoined) killPeer(u);                                       // ... and wait for the offer of people with a smaller id
  });
  const n = rows.length;
  g.n = Math.max(g.n || 1, n);
  paintStatus();
}
function paintStatus() {
  if (!g) return;
  const n = Object.keys(g.members).length || 1;
  const t = g.startedAtMs ? dur((Date.now() - g.startedAtMs) / 1000) : "";
  setStatus(n < 2 ? "Waiting for others to join..." : n + " in the call" + (t ? " · " + t : ""));
}

/* ------------------------------------------------------------------ in-call controls */
function pushState() { if (g) A.fsSetPath(["groupCalls", g.gid, "members", g.uid], { mic: g.micOn, cam: g.camOn }).catch(() => {}); }
function toggleMic(b) {
  const t = g.local && g.local.getAudioTracks()[0]; if (!t) return;
  t.enabled = !t.enabled; g.micOn = t.enabled;
  b.classList.toggle("off", !t.enabled); b.querySelector(".cb-i").innerHTML = ic(t.enabled ? "mic" : "mic-off");
  paintTile(g.uid); pushState();
}
function toggleCam(b) {
  const t = g.local && g.local.getVideoTracks()[0]; if (!t) return C.toast("There is no camera in this call.", 2200);
  t.enabled = !t.enabled; g.camOn = t.enabled;
  b.classList.toggle("off", !t.enabled); b.querySelector(".cb-i").innerHTML = ic(t.enabled ? "video" : "video-off");
  paintTile(g.uid); pushState();
}
async function flipCam() {
  const c = g; if (!c || !c.local || !c.local.getVideoTracks()[0]) return;
  const old = c.local.getVideoTracks()[0], prev = c.facing || "user";
  c.facing = prev === "environment" ? "user" : "environment";
  const grab = f => navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: f }, width: { ideal: 640 }, height: { ideal: 480 } } }).then(st => st.getVideoTracks()[0]);
  old.stop();
  let nt;
  try { nt = await grab(c.facing); } catch (e) { try { nt = await grab(prev); c.facing = prev; } catch (e2) { return C.toast("Could not switch the camera.", 2500); } }
  nt.enabled = c.camOn;
  try {
    Object.values(c.peers).forEach(p => { const s = p.pc.getSenders().find(x => x.track && x.track.kind === "video"); if (s) s.replaceTrack(nt).catch(() => {}); });
    c.local.removeTrack(old); c.local.addTrack(nt);
    const lt = c.tiles[c.uid]; if (lt) { lt.v.srcObject = c.local; lt.v.style.transform = c.facing === "user" ? "scaleX(-1)" : "none"; }
  } catch (e) { C.toast("Could not switch the camera.", 2500); }
}

/* ------------------------------------------------------------------ chat messages ("Started a video call", "Call ended") */
async function logMsg(c, status, secs) {
  const kind = c.type === "video" ? "video" : "voice";
  const text = status === "started" ? "Started a " + kind + " call" : status === "completed" ? "Group " + kind + " call ended · " + dur(secs) : "Missed " + kind + " call";
  const id = rid(), now = Date.now();
  try {
    await A.fsSetPath(["chats", c.gid, "messages", id], { from: c.uid, text, ts: now, call: { type: c.type, group: true, status, secs: Math.round(secs || 0) } }, false);
    await A.fsSetPath(["chats", c.gid], { lastText: text, lastFrom: c.uid, lastSys: false, lastTs: now, ["seen_" + c.uid]: now });
  } catch (e) {}
}

/* ------------------------------------------------------------------ start / join / leave */
export async function peek(gid) {                          // is a call running in this group? { type, count, allowed } or null
  const d = await A.fsGetPath(["groupCalls", gid]);
  if (!d || d.active === false) return null;
  const ms = (await A.fsListPath(["groupCalls", gid, "members"])).filter(fresh);
  return ms.length ? { type: d.type, count: ms.length, allowed: d.allowed || [] } : null;
}
function ready() {
  const u = A.currentUser();
  if (!u) { C.toast("Please sign in again.", 3000); return null; }
  if (A.isDemo()) { C.toast("Calls need a real account (not demo mode).", 3500); return null; }
  if (g || isBusy()) { C.toast("You are already in a call.", 3000); return null; }
  return u;
}
export async function start(gid, chat, type) {
  const u = ready(); if (!u) return;
  try {
    chat = chat || await A.fsGetPath(["chats", gid]);
    if (!chat || !(chat.participants || []).includes(u.uid)) return C.toast("You are not in this group.", 3000);
    const info = await peek(gid).catch(() => null);
    if (info) return join(gid, chat);                       // a call is already running: just join it
    return begin(u, gid, chat, type, null);
  } catch (e) { C.toast(C.errText ? C.errText(e) : "Could not start the call.", 4000); }
}
export async function join(gid, chat) {
  const u = ready(); if (!u) return;
  try {
    const info = await peek(gid);
    if (!info) return C.toast("This call has ended.", 3000);
    if (info.count >= MAX) return C.toast("This call is full (up to " + MAX + " people).", 3500);
    chat = chat || await A.fsGetPath(["chats", gid]);
    if (!chat || !(chat.participants || []).includes(u.uid)) return C.toast("You are not in this group.", 3000);
    return begin(u, gid, chat, info.type, info);
  } catch (e) { C.toast(C.errText ? C.errText(e) : "Could not join the call.", 4000); }
}

async function begin(u, gid, chat, type, info) {
  const starting = !info;
  const c = g = {
    uid: u.uid, gid, type, name: chat.name || "Group", allowed: (info && info.allowed.length ? info.allowed : chat.participants).slice(),
    peers: {}, tiles: {}, members: {}, rawMembers: [], profs: {}, early: {}, tries: {}, unsubs: [], q: Promise.resolve(), seen: new Set(),
    sid: rid(), micOn: true, camOn: false, myName: "Student", n: 1
  };
  window.__ghInGroupCall = true;
  buildUi(); ui.hidden = false; ui.className = "gc-ui " + (type === "video" ? "video" : "audio");
  ui.querySelectorAll(".gc-tile").forEach(x => x.remove());
  ["mic", "cam"].forEach(k => { const b = ui.querySelector(`[data-c="${k}"]`); b.classList.remove("off"); b.querySelector(".cb-i").innerHTML = ic(k === "mic" ? "mic" : "video"); });
  $("gc-name").textContent = c.name; setStatus("Starting...");
  document.body.classList.add("noscroll");
  try {
    const prof = await C.getProfile(u.uid).catch(() => null);
    if (prof && prof.name) c.myName = prof.name;
    const m = await getMedia(type);
    if (g !== c) { m.stream.getTracks().forEach(t => t.stop()); return; }
    c.local = m.stream; c.camOn = type === "video" && !m.noCam;
    if (m.noCam) C.toast("No camera found. You joined with the microphone only.", 3500);
    c.profs[u.uid] = prof || { name: c.myName };
    tile(u.uid); paintTile(u.uid);
    const lt = c.tiles[u.uid]; lt.v.srcObject = c.local; lt.v.play().catch(() => {});

    if (starting) {
      c.startedAtMs = Date.now();
      await A.fsSetPath(["groupCalls", gid], { gid, type, startedBy: u.uid, startedAt: Date.now(), active: true, allowed: c.allowed }, false);
    }
    // my signalling inbox first, then I appear in the member list
    c.unsubs.push(A.fsWatchWhere("groupCalls/" + gid + "/sig", [["to", "==", u.uid]], rows => rows.forEach(r => {
      if (c.seen.has(r.id)) return; c.seen.add(r.id);
      A.fsDeletePath(["groupCalls", gid, "sig", r.id]).catch(() => {});
      c.q = c.q.then(() => onSig(r)).catch(() => {});
    }), () => {}));
    c.unsubs.push(A.fsWatchCol(["groupCalls", gid, "members"], rows => {
      c.rawMembers = rows;
      if (!c.startedAtMs) { const mine = rows.find(x => x.id === u.uid); c.startedAtMs = (mine && mine.joinedAt) || Date.now(); }
      syncMembers();
    }, () => leave("Could not join. Make sure the latest Firestore rules are published.")));
    await A.fsSetPath(["groupCalls", gid, "members", u.uid], { uid: u.uid, name: c.myName, sid: c.sid, ts: Date.now(), joinedAt: Date.now(), mic: true, cam: c.camOn }, false);
    if (g !== c) return;
    c.hb = setInterval(() => { A.fsSetPath(["groupCalls", gid, "members", u.uid], { ts: Date.now() }).catch(() => {}); }, HB_MS);
    c.tick = setInterval(() => { paintStatus(); }, 1000);
    c.stale = setInterval(syncMembers, 20000);              // drops people whose heartbeat stopped (closed the tab / lost signal)
    try { if (navigator.wakeLock) navigator.wakeLock.request("screen").then(w => { c.wake = w; }).catch(() => {}); } catch (e) {}
    if (starting) {
      logMsg(c, "started");
      const others = c.allowed.filter(x => x !== u.uid).slice(0, 29);
      others.forEach(to => A.fsSetPath(["callInvites", rid()], { to, from: u.uid, fromName: c.myName, gid, gname: c.name, type, ts: Date.now() }, false).catch(() => {}));
    }
    changed();
  } catch (e) {
    const msg = (e && e.code === "permission-denied") ? "Group calls are not allowed yet. Publish the new firestore.rules first." : (e && e.message) || "Could not start the call.";
    setStatus(msg);
    if (g === c) { await leave(msg, 2400, true); }
  }
}

async function leave(msg, hideAfter = 1500, quiet = false) {
  const c = g; if (!c) return;
  g = null; window.__ghInGroupCall = false;
  [c.hb, c.tick, c.stale].forEach(clearInterval);
  (c.unsubs || []).forEach(u => { try { u(); } catch (e) {} });
  Object.keys(c.peers).forEach(u => { const p = c.peers[u]; try { p.pc.ontrack = p.pc.onicecandidate = p.pc.onconnectionstatechange = null; p.pc.close(); } catch (e) {} });
  try { if (c.local) c.local.getTracks().forEach(t => t.stop()); } catch (e) {}
  try { if (c.wake) c.wake.release(); } catch (e) {}
  setStatus(msg || "You left the call");
  if (ui) ui.classList.add("ended");
  setTimeout(() => { if (g) return; if (ui) { ui.hidden = true; ui.classList.remove("ended"); ui.querySelectorAll(".gc-tile").forEach(x => x.remove()); } document.body.classList.remove("noscroll"); }, hideAfter);
  if (quiet && !c.startedAtMs) { changed(); return; }
  try {
    await A.fsDeletePath(["groupCalls", c.gid, "members", c.uid]);
    const rest = (await A.fsListPath(["groupCalls", c.gid, "members"])).filter(m => m.id !== c.uid && fresh(m));
    if (!rest.length) {                                    // I was the last one: close the call and write the log line
      await A.fsDeletePath(["groupCalls", c.gid]);
      const secs = c.startedAtMs ? (Date.now() - c.startedAtMs) / 1000 : 0;
      await logMsg(c, c.n > 1 ? "completed" : "missed", secs);
    }
  } catch (e) {}
  changed();
}
window.addEventListener("beforeunload", () => { if (g) { try { A.fsDeletePath(["groupCalls", g.gid, "members", g.uid]); } catch (e) {} } });

/* ------------------------------------------------------------------ invites (ring on every page) */
const seenInv = new Set();
let invEl = null, invTimer = null;
function closeInvite(id) {
  stopRing(); clearTimeout(invTimer); invTimer = null;
  if (invEl) { invEl.remove(); invEl = null; }
  if (id) A.fsDeletePath(["callInvites", id]).catch(() => {});
}
export function onInvites(user, rows) {
  rows.forEach(async r => {
    if (seenInv.has(r.id)) return; seenInv.add(r.id);
    const t = A.toMs(r.updatedAt) || r.ts || 0;
    if (Date.now() - t > INVITE_MS + 15000 || g || isBusy() || invEl) { A.fsDeletePath(["callInvites", r.id]).catch(() => {}); return; }
    const info = await peek(r.gid).catch(() => null);      // only ring when the call is really running
    if (!info || g || isBusy() || invEl) { A.fsDeletePath(["callInvites", r.id]).catch(() => {}); return; }
    const prof = await C.getProfile(r.from).catch(() => null) || { name: r.fromName || "Student" };
    invEl = document.createElement("div");
    invEl.className = "gc-invite";
    invEl.innerHTML = `<span class="gci-ava">${C.avatarHtml(prof, "sm")}</span>
      <div class="grow"><b>${esc(prof.name || r.fromName || "Student")}</b><small>${r.type === "video" ? "Video" : "Voice"} call in ${esc(r.gname || "your group")}</small></div>
      <button type="button" class="gci-no" aria-label="Decline">${ic("call")}</button><button type="button" class="gci-yes" aria-label="Join">${ic(r.type === "video" ? "video" : "call")}</button>`;
    document.body.appendChild(invEl);
    invEl.querySelector(".gci-no").addEventListener("click", () => closeInvite(r.id));
    invEl.querySelector(".gci-yes").addEventListener("click", () => { closeInvite(r.id); join(r.gid); });
    startRing();
    invTimer = setTimeout(() => closeInvite(r.id), INVITE_MS);
  });
}

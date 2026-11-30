// Gyaan Hub - shared layout: left slide-out menu + consent guard + site name + preference sync
import { getPrefs, savePrefs, mergeRemote } from "./prefs.js?v=35";
import { t, applyI18n } from "./i18n.js?v=35";
let page = location.pathname.split("/").pop() || "index.html";
if (!/\.html?$/i.test(page)) page += ".html";          // clean URLs: /messages -> messages.html
const linkSel = h => `a[href="${h}"], a[href="${h.replace(/\.html$/, "")}"]`;
const onLegalPage = ["privacy.html", "terms.html"].includes(page);
const onAuthPage = ["login.html", "signup.html", "verify.html"].includes(page);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

/* ---------- Left menu (hamburger) ---------- */
const items = [
  ["index.html", "home", "nav.home"],
  ["dashboard.html", "library", "nav.dashboard"],
  ["reels.html", "film", "nav.reels"],
  ["messages.html", "chat", "nav.messages"],
  ["settings.html", "gear", "nav.settings"],
  ["profile.html", "user", "nav.profile"]      // Profile is the last item of the menu
];
const legal = [["privacy.html", "nav.privacy"], ["terms.html", "nav.terms"]];
const avatarKey = uid => "gyaan_avatar_" + uid;
const initials = u => ((u.displayName || u.email || "?").trim()[0] || "?").toUpperCase();
function avatarHtml(u, cls = "") {
  let a = ""; try { a = localStorage.getItem(avatarKey(u.uid)) || ""; } catch (e) {}
  return a ? `<img class="avatar ${cls}" src="${a}" alt="">` : `<span class="avatar ${cls}">${esc(initials(u))}</span>`;
}

// Premium "Switch account" button: stacked avatars of the accounts on this device + chevron (Instagram / Facebook style)
function switchBtn(a) {
  const list = a.getAccounts(), cur = a.accountSlot();
  const ord = [...list.filter(x => x.slot === cur), ...list.filter(x => x.slot !== cur)].slice(0, 3);
  const av = x => {
    let img = ""; try { img = localStorage.getItem(avatarKey(x.uid)) || ""; } catch (e) {}
    const nm = x.name || (x.email ? x.email.split("@")[0] : "?");
    return img ? `<img class="avatar" src="${img}" alt="">` : `<span class="avatar">${esc((nm[0] || "?").toUpperCase())}</span>`;
  };
  const sub = list.length > 1 ? list.length + " accounts on this device" : "Add or switch accounts";
  return `<button class="drawer-switch" id="drawer-switch" type="button"><span class="acc-stack" aria-hidden="true">${ord.map(av).join("")}</span><span class="ds-t"><b>${t("acc.switch")}</b><small>${sub}</small></span><span class="ds-ch" aria-hidden="true">${window.ic ? window.ic("chevron") : "›"}</span></button>`;
}

function buildMenu() {
  const btn = document.createElement("button");
  btn.className = "menu-btn";
  btn.setAttribute("aria-label", "Open menu");
  btn.setAttribute("aria-expanded", "false");
  btn.innerHTML = "<span></span><span></span><span></span>";

  const logo = document.querySelector(".nav .logo");
  if (logo) {
    const left = document.createElement("div");
    left.className = "nav-left";
    logo.parentNode.insertBefore(left, logo);
    left.append(btn, logo);
  } else {
    btn.classList.add("menu-fab");
    document.body.appendChild(btn);
  }

  const overlay = document.createElement("div");
  overlay.className = "drawer-overlay";
  const drawer = document.createElement("aside");
  drawer.className = "drawer";
  drawer.setAttribute("aria-label", "Main menu");
  drawer.innerHTML = `
    <div class="drawer-head">
      <a href="index.html" class="logo"><i>G</i> Gyaan Hub</a>
      <button class="drawer-close" aria-label="Close menu">✕</button>
    </div>
    <nav class="drawer-nav">
      ${items.map(([h, i, k]) => `<a href="${h}" class="${h === page ? "active" : ""}"><span>${window.ic ? window.ic(i) : ""}</span><em data-i18n="${k}">${t(k)}</em></a>`).join("")}
      <div class="drawer-sep"></div>
      ${legal.map(([h, k]) => `<a href="${h}" class="small ${h === page ? "active" : ""}" data-i18n="${k}">${t(k)}</a>`).join("")}
    </nav>
    <div class="drawer-auth" id="drawer-auth"></div>`;
  document.body.append(overlay, drawer);

  const open = () => { drawer.classList.add("open"); overlay.classList.add("open"); btn.setAttribute("aria-expanded", "true"); document.body.classList.add("noscroll"); };
  const close = () => { drawer.classList.remove("open"); overlay.classList.remove("open"); btn.setAttribute("aria-expanded", "false"); document.body.classList.remove("noscroll"); };
  btn.addEventListener("click", open);
  overlay.addEventListener("click", close);
  drawer.querySelector(".drawer-close").addEventListener("click", close);
  document.addEventListener("keydown", e => { if (e.key === "Escape") close(); });

  const box = drawer.querySelector("#drawer-auth");
  const signedOut = () => { box.innerHTML = `<a href="login.html" class="btn btn-ghost btn-block">${t("nav.signin")}</a><a href="signup.html" class="btn btn-gold btn-block">${t("nav.signup")}</a>`; };
  const paintUser = (u, a) => {
    box.innerHTML = `<div class="who-row">${avatarHtml(u)}<div class="who">${t("nav.signedAs")}<br><b>${esc(u.displayName || u.email || "")}</b><small>${esc(u.displayName ? (u.email || "") : "")}</small></div></div>${a.isDemo() ? "" : switchBtn(a)}<button class="btn btn-ghost btn-block" id="drawer-logout">${t("nav.logout")}</button>`;
    box.querySelector("#drawer-logout").addEventListener("click", a.logout);
    const sw = box.querySelector("#drawer-switch");
    if (sw) sw.addEventListener("click", () => import("./accounts-ui.js?v=35").then(m => m.openAccountSheet()));
  };
  import("./auth.js?v=35").then(a => a.onUser(u => {
    if (!u) return signedOut();
    paintUser(u, a);
    window.addEventListener("avatar-changed", () => paintUser(u, a));
    // sync preferences + profile photo with the account (so every device looks the same)
    if (!a.isDemo()) {
      a.getUserDoc(u.uid).then(d => {
        if (!d) return;
        if (d.prefs) mergeRemote(d.prefs);
        try { if (d.avatar) localStorage.setItem(avatarKey(u.uid), d.avatar); else localStorage.removeItem(avatarKey(u.uid)); } catch (e) {}
        paintUser(u, a);
      });
      let tm; window.addEventListener("prefs-saved", e => { clearTimeout(tm); tm = setTimeout(() => a.savePrefsUp(e.detail).catch(() => {}), 800); });
    }
    if (!a.isDemo()) import("./community.js?v=35").then(async c => {
      // Read saver: badge counts are reused for 1 minute while moving between pages (always fresh on Messages / Profile).
      const BK = "gyaan_badges_" + u.uid;
      let hit = null; try { hit = JSON.parse(sessionStorage.getItem(BK)); } catch (e) {}
      if (/(messages|profile)(\.html)?$/.test(location.pathname) || (hit && Date.now() - hit.at > 60000)) hit = null;
      const [unread, reqs] = hit ? hit.v : await Promise.all([c.unreadCount(u.uid), a.fsWhere("follows", [["target", "==", u.uid], ["status", "==", "pending"]]).then(r => r.length).catch(() => 0)]);
      if (!hit) try { if (/(messages|profile)(\.html)?$/.test(location.pathname)) sessionStorage.removeItem(BK); else sessionStorage.setItem(BK, JSON.stringify({ at: Date.now(), v: [unread, reqs] })); } catch (e) {}
      const badge = (href, n) => { const el = n && drawer.querySelector(".drawer-nav " + linkSel(href).replace(", a[", ", .drawer-nav a[")); if (el && !el.querySelector(".nav-badge")) el.insertAdjacentHTML("beforeend", `<i class="nav-badge">${n > 9 ? "9+" : n}</i>`); };
      badge("messages.html", unread); badge("profile.html", reqs);
      const tb = (href, n) => { const el = n && document.querySelector(".tabbar " + linkSel(href).replace(", a[", ", .tabbar a[")); if (el && !el.querySelector(".nav-badge")) el.insertAdjacentHTML("beforeend", `<i class="nav-badge">${n > 9 ? "9+" : n}</i>`); };
      tb("messages.html", unread);
    }).catch(() => {});
    // "Active now" status
    if (!a.isDemo()) import("./presence.js?v=35").then(m => m.init(u)).catch(() => {});
    // incoming voice / video calls ring on every page
    if (!a.isDemo()) import("./calls.js?v=35").then(m => m.initCalls(u)).catch(() => {});
    // uploads that were left behind by the previous page (photo / video / file being sent) continue here, like in Instagram
    if (!a.isDemo()) import("./uploads.js?v=35").then(m => m.resume(u.uid)).catch(() => {});
    a.checkAdmin(u).then(ok => {
      const s = drawer.querySelector(linkSel("settings.html"));
      if (ok && s && !drawer.querySelector(linkSel("admin.html"))) s.insertAdjacentHTML("afterend", `<a href="admin.html" class="${page === "admin.html" ? "active" : ""}"><span>${window.ic("tools")}</span><em data-i18n="nav.admin">${t("nav.admin")}</em></a><a href="moderation.html" class="${page === "moderation.html" ? "active" : ""}"><span>${window.ic("flag")}</span><em>Community reports</em></a>`);
    });
  })).catch(signedOut);
}

/* ---------- Bottom tab bar (phones): floating pill with a sliding highlight ----------
   Tap a tab, or press and drag along the bar: the highlight follows your finger and the page opens on release. */
function buildTabBar() {
  const skip = ["reels.html", "login.html", "signup.html", "verify.html", "player.html", "privacy.html", "terms.html"];
  if (skip.includes(page) || !document.querySelector(".nav")) return;
  const tabs = [["index.html", "home", "nav.home"], ["dashboard.html", "library", "nav.dashboard"], ["reels.html", "film", "nav.reels"], ["messages.html", "chat", "nav.messages"], ["profile.html", "user", "nav.profile"]];
  const cur = tabs.findIndex(x => x[0] === page);
  const bar = document.createElement("nav");
  bar.className = "tabbar" + (cur < 0 ? " no-active" : "");
  bar.setAttribute("aria-label", "Quick navigation");
  bar.innerHTML = '<i class="tb-pill" aria-hidden="true"></i>' + tabs.map(([h, i, k]) => `<a href="${h}" class="${h === page ? "active" : ""}"><span>${window.ic ? window.ic(i) : ""}</span><em data-i18n="${k}">${t(k)}</em></a>`).join("");
  document.body.appendChild(bar);
  document.body.classList.add("has-tabbar");

  // Start the highlight where it was on the previous page, then slide it to this page's tab.
  let prev = cur;
  try { const p = parseInt(sessionStorage.getItem("gyaan_tab"), 10); if (p >= 0 && p < tabs.length) prev = p; if (cur >= 0) sessionStorage.setItem("gyaan_tab", String(cur)); } catch (e) {}
  bar.style.setProperty("--i", Math.max(prev, 0));
  bar.classList.add("tb-init");
  requestAnimationFrame(() => requestAnimationFrame(() => { bar.classList.remove("tb-init"); bar.style.setProperty("--i", Math.max(cur, 0)); }));

  const links = [...bar.querySelectorAll("a")], pill = bar.querySelector(".tb-pill");
  let down = false, moved = false, startX = 0, pid = null, hover = -1, swallow = false;
  const geo = () => { const r = bar.getBoundingClientRect(), pad = 6, slot = (r.width - pad * 2) / tabs.length; return { r, pad, slot }; };
  const idxAt = x => { const { r, pad, slot } = geo(); return Math.max(0, Math.min(tabs.length - 1, Math.floor((x - r.left - pad) / slot))); };
  bar.addEventListener("pointerdown", e => { if (e.pointerType === "mouse" && e.button !== 0) return; down = true; moved = false; startX = e.clientX; pid = e.pointerId; bar.classList.add("pressing"); });
  bar.addEventListener("pointermove", e => {
    if (!down) return;
    if (!moved && Math.abs(e.clientX - startX) > 8) { moved = true; bar.classList.add("dragging"); bar.classList.remove("no-active"); try { bar.setPointerCapture(pid); } catch (x) {} }
    if (!moved) return;
    const { r, pad, slot } = geo();
    const x = Math.max(0, Math.min(slot * (tabs.length - 1), e.clientX - r.left - pad - slot / 2));
    pill.style.transform = `translateX(${x}px)`;
    const h = idxAt(e.clientX);
    if (h !== hover) { hover = h; links.forEach((a, n) => a.classList.toggle("peek", n === h)); if (navigator.vibrate) navigator.vibrate(8); }
  });
  const end = e => {
    if (!down) return; down = false; bar.classList.remove("pressing");
    if (!moved) return;
    swallow = true; setTimeout(() => { swallow = false; }, 400);
    const n = idxAt(e.clientX);
    bar.classList.remove("dragging"); pill.style.transform = ""; links.forEach(a => a.classList.remove("peek")); hover = -1;
    bar.style.setProperty("--i", n);
    if (n === cur || e.type === "pointercancel") { bar.style.setProperty("--i", Math.max(cur, 0)); if (cur < 0) bar.classList.add("no-active"); return; }
    setTimeout(() => { location.href = tabs[n][0]; }, 170);
  };
  bar.addEventListener("pointerup", end);
  bar.addEventListener("pointercancel", end);
  bar.addEventListener("click", e => {
    if (swallow) { e.preventDefault(); e.stopPropagation(); return; }
    const a = e.target.closest("a"); if (!a) return;
    const n = links.indexOf(a);
    if (n >= 0 && n !== cur) { bar.classList.remove("no-active"); bar.style.setProperty("--i", n); links.forEach((l, k) => l.classList.toggle("active", k === n)); }
  }, true);
}

buildMenu();
buildTabBar();
applyI18n();
window.addEventListener("prefs-changed", () => {
  const d = document.querySelector(".drawer");
  if (d) d.querySelectorAll("[data-i18n]").forEach(el => { el.textContent = t(el.dataset.i18n); });
});
// site name / logo / contact: cached copy is applied by theme.js at once, the fresh copy is fetched here
import("./auth.js?v=35").then(async a => {
  const site = await a.loadSite();
  if (!site) return;
  const fresh = { name: site.name || "", logo: site.logo || "", contact: site.contact || "" };
  let old = null; try { old = localStorage.getItem("gyaan_site"); } catch (e) {}
  try { localStorage.setItem("gyaan_site", JSON.stringify(fresh)); } catch (e) {}
  if (JSON.stringify(fresh) !== old && window.__siteApply) window.__siteApply(fresh);
}).catch(() => {});
const toc = document.getElementById("toc");
if (toc) document.querySelectorAll(".doc-body h2").forEach((h, i) => {
  h.id = "s" + (i + 1);
  const a = document.createElement("a");
  a.href = "#s" + (i + 1); a.textContent = h.textContent.replace(/^\d+\.\s*/, "");
  toc.appendChild(a);
});
// Signed in but the Terms of Use / Privacy Policy are not confirmed yet: finish that step first.
// (Public visitors see no popup; the Terms and Privacy pages stay readable.)
if (!onLegalPage && !onAuthPage) {
  import("./auth.js?v=35").then(a => a.onUser(async u => {
    if (u && a.isVerified(u) && !(await a.consentOk(u))) location.href = "verify.html";
  })).catch(() => {});
}

/* "no internet" strip */
const netBar = () => {
  let b = document.getElementById("net-bar");
  if (navigator.onLine) { if (b) b.remove(); return; }
  if (!b) { b = document.createElement("div"); b.id = "net-bar"; b.textContent = "📡 इंटरनेट नहीं है";
    b.style.cssText = "position:fixed;top:env(safe-area-inset-top,0);left:0;right:0;z-index:10000;background:#c0392b;color:#fff;text-align:center;padding:6px"; document.body.appendChild(b); }
};
addEventListener("online", netBar); addEventListener("offline", netBar); netBar();

/* Chat media viewers: videos play in the site's own player (no browser controls), photos open in a swipe gallery. */
const I = {
  play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10-6.5a1 1 0 0 0 0-1.72l-10-6.5A1 1 0 0 0 8 5.5z"/></svg>',
  pause: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1.2"/><rect x="14" y="5" width="4" height="14" rx="1.2"/></svg>',
  vol: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M15.5 9a4 4 0 0 1 0 6"/></svg>',
  mute: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/></svg>',
  close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
};
const t = s => { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
const lock = on => { document.documentElement.style.overflow = on ? "hidden" : ""; };

function openVideo(src) {
  const ov = document.createElement("div"); ov.className = "cmv";
  ov.innerHTML = `<video playsinline autoplay webkit-playsinline disablepictureinpicture controlslist="nodownload noplaybackrate noremoteplayback" src="${src}"></video>
    <button class="cmv-x" aria-label="Close">${I.close}</button><div class="cmv-big">${I.play}</div>
    <div class="cmv-bar"><button class="cmv-pp" aria-label="Play or pause">${I.pause}</button><span class="cmv-t">0:00</span>
      <input type="range" class="cmv-seek" min="0" max="1000" value="0"><span class="cmv-d">0:00</span>
      <button class="cmv-sp">1×</button><button class="cmv-mu" aria-label="Sound">${I.vol}</button></div>`;
  document.body.appendChild(ov); lock(true);
  const v = ov.querySelector("video"), $ = s => ov.querySelector(s); let hideT, drag = false;
  const show = () => { ov.classList.remove("idle"); clearTimeout(hideT); hideT = setTimeout(() => { if (!v.paused) ov.classList.add("idle"); }, 2600); };
  const sync = () => { $(".cmv-pp").innerHTML = v.paused ? I.play : I.pause; ov.classList.toggle("paused", v.paused); };
  const close = () => { clearTimeout(hideT); v.pause(); v.removeAttribute("src"); v.load(); ov.remove(); lock(false); document.removeEventListener("keydown", key); };
  const key = e => { if (e.key === "Escape") close(); else if (e.key === " ") { e.preventDefault(); toggle(); } };
  const toggle = () => { v.paused ? v.play().catch(() => {}) : v.pause(); show(); };
  v.addEventListener("play", sync); v.addEventListener("pause", sync);
  v.addEventListener("loadedmetadata", () => { $(".cmv-d").textContent = t(v.duration); });
  v.addEventListener("timeupdate", () => { if (!drag && v.duration) $(".cmv-seek").value = v.currentTime / v.duration * 1000; $(".cmv-t").textContent = t(v.currentTime); });
  v.addEventListener("ended", () => { ov.classList.remove("idle"); });
  $(".cmv-seek").addEventListener("input", e => { drag = true; if (v.duration) v.currentTime = e.target.value / 1000 * v.duration; });
  $(".cmv-seek").addEventListener("change", () => { drag = false; });
  $(".cmv-pp").onclick = $(".cmv-big").onclick = e => { e.stopPropagation(); toggle(); };
  $(".cmv-mu").onclick = e => { e.stopPropagation(); v.muted = !v.muted; $(".cmv-mu").innerHTML = v.muted ? I.mute : I.vol; };
  $(".cmv-sp").onclick = e => { e.stopPropagation(); const n = { 1: 1.5, 1.5: 2, 2: 1 }[v.playbackRate] || 1; v.playbackRate = n; $(".cmv-sp").textContent = n + "×"; };
  $(".cmv-x").onclick = close; v.onclick = () => { ov.classList.contains("idle") ? show() : toggle(); };
  ov.addEventListener("pointermove", show); document.addEventListener("keydown", key); show(); sync();
}

function openPhotos(list, start) {
  let i = start; const ov = document.createElement("div"); ov.className = "cmp";
  ov.innerHTML = `<button class="cmv-x" aria-label="Close">${I.close}</button><span class="cmp-n"></span><div class="cmp-strip"></div>`;
  const strip = ov.querySelector(".cmp-strip");
  strip.innerHTML = list.map(s => `<div class="cmp-s"><img src="${s}" alt="" draggable="false"></div>`).join("");
  document.body.appendChild(ov); lock(true);
  const go = (n, smooth = true) => { i = Math.max(0, Math.min(list.length - 1, n)); strip.scrollTo({ left: i * strip.clientWidth, behavior: smooth ? "smooth" : "auto" }); ov.querySelector(".cmp-n").textContent = list.length > 1 ? (i + 1) + " / " + list.length : ""; };
  strip.addEventListener("scroll", () => { const n = Math.round(strip.scrollLeft / strip.clientWidth); if (n !== i) { i = n; ov.querySelector(".cmp-n").textContent = (i + 1) + " / " + list.length; } });
  const close = () => { ov.remove(); lock(false); document.removeEventListener("keydown", key); };
  const key = e => { if (e.key === "Escape") close(); else if (e.key === "ArrowRight") go(i + 1); else if (e.key === "ArrowLeft") go(i - 1); };
  ov.querySelector(".cmv-x").onclick = close; ov.addEventListener("click", e => { if (e.target.tagName !== "IMG" && !e.target.closest("button")) close(); });
  document.addEventListener("keydown", key); go(start, false);
}

document.addEventListener("click", e => {
  const vid = e.target.closest && e.target.closest(".mx-vid");
  if (vid) { e.preventDefault(); openVideo(vid.dataset.src); return; }
  const ph = e.target.closest && e.target.closest("#msgs .cm-ph");
  if (ph) { e.preventDefault(); const all = [...document.querySelectorAll("#msgs .cm-ph")]; openPhotos(all.map(x => x.currentSrc || x.src), all.indexOf(ph)); }
});
document.addEventListener("loadedmetadata", e => {            // length badge on the video tiles
  const b = e.target.closest && e.target.closest(".mx-vid"); const d = b && b.querySelector(".mx-dur");
  if (d && e.target.duration) d.textContent = t(e.target.duration);
}, true);

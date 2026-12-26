// Home/Dashboard banner: admin ke 4 images, swipe + auto scroll. Server se aata hai, Firestore read 0.
import { loadPublic } from "./auth.js?v=44";

const safe = u => /^(https:\/\/|[\w./-]+\.html)/i.test(u || "") ? u : "";

export async function showBanner(before) {
  if (!before) return;
  const items = ((await loadPublic()).banner?.items || []).filter(i => /^data:image\/|^https:\/\//.test(i.img)).slice(0, 4);
  if (!items.length) return;
  const box = document.createElement("div");
  box.className = "hb";
  box.innerHTML = '<div class="hb-track"></div><div class="hb-dots"></div>';
  const track = box.firstChild, dots = box.lastChild;
  items.forEach((it, n) => {
    const a = document.createElement(safe(it.link) ? "a" : "div"), img = new Image();
    if (safe(it.link)) a.href = it.link;
    a.className = "hb-slide";
    img.src = it.img; img.alt = it.title || "Banner " + (n + 1); img.decoding = "async";
    a.append(img);
    if (it.title) { const b = document.createElement("b"); b.textContent = it.title; a.append(b); }
    track.append(a);
    dots.append(document.createElement("i"));
  });
  before.parentNode.insertBefore(box, before);
  let at = 0, hold = 0;
  const mark = () => { at = Math.round(track.scrollLeft / (track.clientWidth || 1)); [...dots.children].forEach((d, i) => d.classList.toggle("on", i === at)); };
  track.addEventListener("scroll", mark, { passive: true });
  track.addEventListener("pointerdown", () => (hold = Date.now() + 8000));
  mark();
  if (items.length > 1) setInterval(() => {
    if (!document.hidden && Date.now() > hold) track.scrollTo({ left: ((at + 1) % items.length) * track.clientWidth, behavior: "smooth" });
  }, 4000);
}

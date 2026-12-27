import { A } from "./community.js?v=51";
const W = 9e5, rid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
export async function notify(to, type, post) {
  const u = A.currentUser(); if (!u || !to || to === u.uid) return;
  await A.fsSetPath(["notifs", to, "items", rid()], { from: u.uid, name: u.displayName || "Student", type, post, ts: Date.now() }, false).catch(() => {});
}
let replyTo = null;   // { post, id, uid }
export async function add(post, uid, text, input) {
  text = String(text || "").trim().slice(0, 300); if (!text) throw new Error("Write a comment first.");
  const r = replyTo?.post === post ? replyTo : null, id = rid(), c = { uid, text, ts: Date.now(), ...(r && { parent: r.id }) };
  await A.fsSetPath(["posts", post, "comments", id], c, false);
  replyTo = null; if (input) input.placeholder = "Add a comment...";
  const owner = (await A.fsGetPath(["posts", post]).catch(() => null))?.uid;
  if (r) notify(r.uid, "reply", post);
  if (owner !== r?.uid) notify(owner, "comment", post);
  return { id, ...c };
}
export function draw(list, o) {
  list._o = o;
  const ids = new Set(o.cm.map(c => c.id)), name = u => o.pm[u]?.name || "Student";
  const row = (c, d) => {
    const likes = c.likes || {}, mine = c.uid === o.me, n = Object.keys(likes).length;
    return `<div class="th" data-c="${esc(c.id)}" style="margin-left:${Math.min(d, 4) * 22}px"><div><b>${esc(name(c.uid))}</b> ${esc(c.text)}${c.edited ? " <small>(edited)</small>" : ""}<p>
      <button type="button" data-th="reply">Reply</button>${mine && Date.now() - c.ts < W ? '<button type="button" data-th="edit">Edit</button>' : ""}${mine || o.owner === o.me ? `<button type="button" ${o.del}="${esc(c.id)}" ${o.delAct || ""}>Delete</button>` : ""}</p></div>
      <button type="button" data-th="like" class="${likes[o.me] ? "on" : ""}">♥ ${n || ""}</button></div>` + o.cm.filter(x => x.parent === c.id).map(x => row(x, d + 1)).join("");
  };
  list.innerHTML = o.cm.filter(c => !ids.has(c.parent)).map(c => row(c, 0)).join("");
  if (list._th) return; list._th = true;
  list.addEventListener("click", async e => {
    const b = e.target.closest("[data-th]"); if (!b) return;
    const o = list._o, c = o.cm.find(x => x.id === b.closest("[data-c]").dataset.c), path = ["posts", o.post, "comments", c.id];
    try {
      if (b.dataset.th === "reply") { replyTo = { post: o.post, id: c.id, uid: c.uid }; o.input.placeholder = "Reply to " + (o.pm[c.uid]?.name || "Student"); o.input.focus(); return; }
      if (b.dataset.th === "like") { const likes = { ...c.likes }; likes[o.me] ? delete likes[o.me] : likes[o.me] = true; await A.fsUpdatePath(path, { likes }); c.likes = likes; }
      else { const t = (prompt("Edit comment", c.text) || "").trim().slice(0, 300); if (!t) return; await A.fsUpdatePath(path, { text: t, edited: true }); c.text = t; c.edited = true; }
      draw(list, o);
    } catch { alert("Could not save. Please try again."); }
  });
}

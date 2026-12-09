/* Gyaan Hub - cartoon avatar maker.
   "Cartoon" = Avataaars art by Pablo Stanley (free for personal and commercial use), drawn by the DiceBear API (needs internet).
   "Simple" = our own flat drawing (works offline).
   openAvatarMaker({ cfg, gender, onSave(pngDataUrl, cfg) })  - the result is a small PNG, same as a profile photo. */
const SKIN = ["#ffe0c7", "#f5cba7", "#e0ac7e", "#c68642", "#a0643a", "#6f4326"];
const HAIRC = ["#1b1b1b", "#4a2c1a", "#7b4a26", "#d9b35b", "#a8431f", "#9aa0a6", "#2f5fd0", "#e0559b"];
const OUTC = ["#2f6fed", "#e5484d", "#2fa36b", "#f2b01e", "#8b5cf6", "#111827", "#f4f4f5", "#ec7ab8"];
const BGC = ["#cfe8ff", "#ffe3d1", "#e1f5d8", "#f3dcff", "#fff3b8", "#d9d9e3", "#ffd1dc", "#c9f2ee"];
const OPTS = {
  hair: ["Short", "Side part", "Spiky", "Curly", "Long", "Bob", "Bun", "Ponytail", "Buzz", "Bald"],
  eyes: ["Round", "Happy", "Cool"], brows: ["Normal", "Thick", "Raised"], mouth: ["Smile", "Grin", "Open", "Calm"],
  gear: ["None", "Glasses", "Sunglasses", "Headphones"], outfit: ["T-shirt", "Hoodie", "Collar"]
};
const TABS = [["skin", "Skin"], ["hair", "Hair"], ["hairC", "Hair colour"], ["eyes", "Eyes"], ["brows", "Brows"], ["mouth", "Mouth"], ["gear", "Extras"], ["outfit", "Outfit"], ["outC", "Outfit colour"], ["bg", "Background"]];
const PAL = { skin: SKIN, hairC: HAIRC, outC: OUTC, bg: BGC };
const shade = (hex, k) => "#" + [1, 3, 5].map(i => Math.round(parseInt(hex.substr(i, 2), 16) * (1 - k)).toString(16).padStart(2, "0")).join("");
const pick = a => Math.floor(Math.random() * a);

export function randomCfg(gender) {
  const f = gender === "Female", m = gender === "Male";
  const hair = f ? [4, 5, 6, 7, 1][pick(5)] : m ? [0, 1, 2, 8, 3][pick(5)] : pick(10);
  return { skin: pick(6), hair, hairC: pick(8), eyes: pick(3), brows: pick(3), mouth: pick(4), gear: pick(4) === 0 ? 1 : 0, outfit: pick(3), outC: pick(8), bg: pick(8) };
}

export function avatarSvg(c) {
  const sk = SKIN[c.skin] || SKIN[1], dk = shade(sk, .14), hc = HAIRC[c.hairC] || HAIRC[0], oc = OUTC[c.outC] || OUTC[0], bg = BGC[c.bg] || BGC[0];
  const h = c.hair, ink = "#2b2230";
  let back = "", front = "";
  if (h === 4) back = `<path d="M56 80C46 140 52 168 62 176L138 176C148 168 154 140 144 80Z" fill="${hc}"/>`;
  if (h === 5) back = `<path d="M54 70C46 118 54 134 62 136L138 136C146 134 154 118 146 70Z" fill="${hc}"/>`;
  if (h === 7) back = `<path d="M138 80C168 92 170 134 150 154C152 124 148 104 138 92Z" fill="${hc}"/>`;
  const cap = `<path d="M60 86C56 50 80 38 100 38C122 38 144 50 140 86C132 66 118 60 100 60C82 60 68 66 60 86Z" fill="${hc}"/>`;
  if ([0, 4, 5, 6, 7].includes(h)) front = cap;
  if (h === 1) front = `<path d="M60 90C54 50 86 36 106 38C132 40 146 60 140 90C128 62 108 54 82 62C72 66 64 76 60 90Z" fill="${hc}"/>`;
  if (h === 2) front = `<path d="M58 88L54 56L72 64L76 38L92 54L102 32L112 54L128 38L130 64L146 56L142 88C132 66 118 62 100 62C82 62 68 66 58 88Z" fill="${hc}"/>`;
  if (h === 3) front = [[66, 66], [84, 52], [108, 50], [128, 60], [138, 78], [62, 84]].map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="15" fill="${hc}"/>`).join("");
  if (h === 6) front = cap + `<circle cx="100" cy="30" r="15" fill="${hc}"/>`;
  if (h === 8) front = `<path d="M60 84C60 54 80 46 100 46C120 46 140 54 140 84C130 68 118 64 100 64C82 64 70 68 60 84Z" fill="${hc}" opacity=".85"/>`;
  const body = `<path d="M26 200C26 160 62 148 100 148C138 148 174 160 174 200Z" fill="${oc}"/>` +
    (c.outfit === 1 ? `<path d="M64 152C80 140 120 140 136 152" stroke="${shade(oc, .25)}" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M92 160V184M108 160V184" stroke="${shade(oc, .3)}" stroke-width="3" stroke-linecap="round"/>` :
     c.outfit === 2 ? `<path d="M80 150L100 176L120 150Z" fill="#fff"/><path d="M80 150L88 146L100 160L112 146L120 150L100 178Z" fill="${shade(oc, .2)}"/>` : `<path d="M82 149Q100 168 118 149" fill="${dk}"/>`);
  const eyeY = 96, eyes = [84, 116].map(x => c.eyes === 1 ? `<path d="M${x - 8} ${eyeY + 3}Q${x} ${eyeY - 8} ${x + 8} ${eyeY + 3}" stroke="${ink}" stroke-width="3.5" fill="none" stroke-linecap="round"/>` :
    `<ellipse cx="${x}" cy="${eyeY}" rx="7" ry="6.5" fill="#fff"/><circle cx="${x}" cy="${eyeY + .5}" r="3.8" fill="${ink}"/><circle cx="${x + 1.4}" cy="${eyeY - 1}" r="1.2" fill="#fff"/>` +
    (c.eyes === 2 ? `<path d="M${x - 8} ${eyeY - 7}H${x + 8}V${eyeY - 1}H${x - 8}Z" fill="${sk}"/><path d="M${x - 8} ${eyeY - 1}H${x + 8}" stroke="${ink}" stroke-width="2"/>` : "")).join("");
  const bw = c.brows === 1 ? 5 : 3, by = c.brows === 2 ? 77 : 83;
  const brows = [[76, 92], [108, 124]].map((p, i) => `<path d="M${p[0]} ${by + 2}Q${(p[0] + p[1]) / 2} ${by - 4 - (i ? 0 : 0)} ${p[1]} ${by + 2}" stroke="${h === 9 ? shade(hc, 0) : hc}" stroke-width="${bw}" fill="none" stroke-linecap="round"/>`).join("");
  const mouth = [`<path d="M86 118Q100 130 114 118" stroke="#8a3b3b" stroke-width="3.5" fill="none" stroke-linecap="round"/>`,
    `<path d="M84 116Q100 136 116 116Z" fill="#fff" stroke="#8a3b3b" stroke-width="3" stroke-linejoin="round"/>`,
    `<path d="M88 117Q100 136 112 117Z" fill="#8a3b3b"/><path d="M92 125Q100 130 108 125" stroke="#e8808a" stroke-width="3" fill="none"/>`,
    `<path d="M90 122H110" stroke="#8a3b3b" stroke-width="3.5" stroke-linecap="round"/>`][c.mouth] || "";
  const gear = c.gear === 1 ? `<g stroke="${ink}" stroke-width="3" fill="rgba(255,255,255,.18)"><circle cx="84" cy="96" r="12"/><circle cx="116" cy="96" r="12"/><path d="M96 96H104" fill="none"/></g>` :
    c.gear === 2 ? `<g fill="${ink}"><rect x="70" y="86" width="26" height="18" rx="7"/><rect x="104" y="86" width="26" height="18" rx="7"/><rect x="95" y="91" width="10" height="3"/></g>` :
    c.gear === 3 ? `<path d="M58 92C58 38 142 38 142 92" stroke="#333" stroke-width="6" fill="none"/><rect x="50" y="84" width="14" height="26" rx="6" fill="#444"/><rect x="136" y="84" width="14" height="26" rx="6" fill="#444"/>` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200"><rect width="200" height="200" fill="${bg}"/>${back}<rect x="88" y="124" width="24" height="30" rx="8" fill="${dk}"/>${body}` +
    `<circle cx="60" cy="98" r="8" fill="${sk}"/><circle cx="140" cy="98" r="8" fill="${sk}"/><ellipse cx="100" cy="92" rx="40" ry="46" fill="${sk}"/>${front}` +
    `<circle cx="74" cy="110" r="6" fill="#ff7b8a" opacity=".22"/><circle cx="126" cy="110" r="6" fill="#ff7b8a" opacity=".22"/>${brows}${eyes}<path d="M100 100Q95 112 100 114" stroke="${dk}" stroke-width="3" fill="none" stroke-linecap="round"/>${mouth}${gear}</svg>`;
}


/* ---------- Cartoon (Avataaars via DiceBear) ---------- */
const DB = "https://api.dicebear.com/11.x/avataaars/svg";
const D = {
  skin: ["ffdbb4", "f8d25c", "edb98a", "fd9841", "d08b5b", "ae5d29", "614335"],
  hairC: ["2c1b18", "4a312c", "724133", "a55728", "b58143", "d6b370", "c93305", "e8e1e1", "f59797", "3b6ee6"],
  clothesC: ["262e33", "3c4f5c", "5199e4", "65c9ff", "25557c", "a7ffc4", "ffafb9", "ffffb1", "ff488e", "ff5c5c", "929598", "e6e6e6", "ffffff"],
  bg: ["cfe8ff", "ffe3d1", "e1f5d8", "f3dcff", "fff3b8", "d9d9e3", "ffd1dc", "c9f2ee", "262e33"],
  top: ["shortFlat", "shortRound", "shortWaved", "shortCurly", "theCaesar", "theCaesarAndSidePart", "sides", "shavedSides", "frizzle", "fro", "froBand", "dreads01", "dreads02", "shaggy", "shaggyMullet", "bob", "bun", "curly", "curvy", "longButNotTooLong", "miaWallace", "straight01", "straight02", "straightAndStrand", "frida", "bigHair", "dreads", "hat", "winterHat1", "winterHat02", "winterHat03", "winterHat04", "hijab", "turban"],
  beard: ["", "beardLight", "beardMedium", "beardMajestic", "moustacheFancy", "moustacheMagnum"],
  eyes: ["default", "happy", "wink", "winkWacky", "squint", "surprised", "side", "eyeRoll", "hearts", "closed", "cry", "xDizzy"],
  brows: ["defaultNatural", "default", "flatNatural", "raisedExcitedNatural", "raisedExcited", "upDownNatural", "upDown", "angryNatural", "angry", "sadConcernedNatural", "sadConcerned", "frownNatural", "unibrowNatural"],
  mouth: ["smile", "default", "twinkle", "tongue", "serious", "concerned", "disbelief", "eating", "grimace", "sad", "screamOpen", "vomit"],
  acc: ["", "prescription01", "prescription02", "round", "kurt", "wayfarers", "sunglasses", "eyepatch"],
  clothes: ["shirtCrewNeck", "shirtVNeck", "shirtScoopNeck", "hoodie", "graphicShirt", "collarAndSweater", "blazerAndShirt", "blazerAndSweater", "overall"],
  gfx: ["bat", "bear", "cumbia", "deer", "diamond", "hola", "pizza", "resist", "skull", "skullOutline"]
};
const pretty = v => v ? v.replace(/([a-z])([A-Z0-9])/g, "$1 $2").replace(/^./, c => c.toUpperCase()) : "None";
const DTABS = [["skin", "Skin"], ["top", "Hair / hat"], ["hairC", "Hair colour"], ["beard", "Beard"], ["eyes", "Eyes"], ["brows", "Brows"], ["mouth", "Mouth"], ["acc", "Glasses"], ["clothes", "Outfit"], ["clothesC", "Outfit colour"], ["gfx", "Shirt print"], ["bg", "Background"]];
const DPAL = { skin: D.skin, hairC: D.hairC, clothesC: D.clothesC, bg: D.bg };

export function randomDice(gender) {
  const f = gender === "Female", m = gender === "Male", pk = (a, b) => a[b[pick(b.length)]];
  const tops = f ? [15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25] : m ? [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 11] : [...Array(26).keys()];
  return { kind: "dice", skin: pick(7), top: tops[pick(tops.length)], hairC: pick(10), beard: m && pick(3) === 0 ? 1 + pick(5) : 0, eyes: pick(3), brows: pick(4), mouth: pick(3), acc: pick(4) === 0 ? 1 + pick(7) : 0, clothes: pick(9), clothesC: pick(13), gfx: pick(10), bg: pick(8) };
}
export function diceUrl(c) {
  const g = (a, i) => a[i] !== undefined ? a[i] : a[0];
  const q = new URLSearchParams({
    seed: "gyaan", skinColor: g(D.skin, c.skin), backgroundColor: g(D.bg, c.bg),
    topVariant: g(D.top, c.top), topProbability: "100", hairColor: g(D.hairC, c.hairC), hatColor: g(D.clothesC, c.clothesC),
    eyesVariant: g(D.eyes, c.eyes), eyebrowsVariant: g(D.brows, c.brows), mouthVariant: g(D.mouth, c.mouth),
    clothesVariant: g(D.clothes, c.clothes), clothesColor: g(D.clothesC, c.clothesC), clothesProbability: "100",
    clothesGraphicVariant: g(D.gfx, c.gfx), clothesGraphicProbability: "100"
  });
  const beard = g(D.beard, c.beard), acc = g(D.acc, c.acc);
  if (beard) { q.set("facialHairVariant", beard); q.set("facialHairProbability", "100"); q.set("facialHairColor", g(D.hairC, c.hairC)); } else q.set("facialHairProbability", "0");
  if (acc) { q.set("accessoriesVariant", acc); q.set("accessoriesProbability", "100"); } else q.set("accessoriesProbability", "0");
  return DB + "?" + q.toString();
}
const svgCache = new Map();
async function diceSvg(c) {
  const u = diceUrl(c);
  if (svgCache.has(u)) return svgCache.get(u);
  const r = await fetch(u); if (!r.ok) throw new Error("avatar service " + r.status);
  const t = await r.text(); if (!/<svg/.test(t)) throw new Error("bad svg");
  svgCache.set(u, t); return t;
}
function svgToPng(svgText) {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => {
      for (const [sz, type, q] of [[256, "image/png"], [192, "image/png"], [160, "image/png"], [256, "image/webp", .9], [192, "image/webp", .85], [128, "image/png"]]) {
        const cv = document.createElement("canvas"); cv.width = cv.height = sz;
        cv.getContext("2d").drawImage(img, 0, 0, sz, sz);
        let d = ""; try { d = cv.toDataURL(type, q); } catch (e) { return rej(e); }
        if (d.startsWith("data:" + type) && d.length < 36000) return res(d);
      }
      rej(new Error("Avatar too large"));
    };
    img.onerror = () => rej(new Error("Could not draw the avatar"));
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svgText);
  });
}

export function avatarPng(cfg) {
  if (cfg && cfg.kind === "dice") return diceSvg(cfg).then(svgToPng);
  return svgToPng(avatarSvg(cfg));
}

export function openAvatarMaker({ cfg, gender, onSave } = {}) {
  const isSimple = !!cfg && (cfg.kind === "simple" || (!cfg.kind && cfg.hairC !== undefined && cfg.top === undefined));
  let mode = isSimple ? "simple" : "dice";
  let cs = Object.assign(randomCfg(gender), isSimple ? cfg : {}), cd = Object.assign(randomDice(gender), !isSimple && cfg ? cfg : {});
  cs.kind = "simple"; cd.kind = "dice";
  let tab = "skin", seq = 0, ready = false;
  const ov = document.createElement("div");
  ov.style.cssText = "position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.72);display:flex;align-items:flex-end;justify-content:center;font-family:inherit";
  ov.innerHTML = `<div style="background:var(--card,#1c1c24);color:var(--text,#fff);width:100%;max-width:480px;max-height:96vh;overflow:auto;border-radius:20px 20px 0 0;padding:16px 16px calc(16px + env(safe-area-inset-bottom,0px))">
    <div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:18px">Create your avatar</b><button type="button" id="am-x" aria-label="Close" style="background:none;border:0;color:inherit;font-size:22px">✕</button></div>
    <div id="am-mode" style="display:flex;gap:8px;margin:10px 0 0"></div>
    <div id="am-pv" style="width:190px;height:190px;margin:12px auto;border-radius:50%;overflow:hidden;display:grid;place-items:center;background:rgba(127,127,127,.15)"></div>
    <div id="am-tabs" style="display:flex;gap:6px;overflow-x:auto;padding:4px 0"></div>
    <div id="am-opts" style="display:flex;flex-wrap:wrap;gap:8px;margin:10px 0;min-height:48px"></div>
    <div id="am-err" style="color:#ff6b6b;font-size:13px;min-height:16px"></div>
    <div style="display:flex;gap:8px"><button type="button" id="am-rnd" class="btn btn-ghost" style="flex:1">🎲 Shuffle</button><button type="button" id="am-save" class="btn btn-gold" style="flex:1">Save avatar</button></div>
    <div style="font-size:11px;color:var(--muted,#999);margin-top:10px;text-align:center">Cartoon art: Avataaars by Pablo Stanley, via DiceBear.</div></div>`;
  document.body.appendChild(ov);
  const $ = id => ov.querySelector("#" + id);
  const pill = (on, inner, extra = "") => `<button type="button" style="border:2px solid ${on ? "#f2b01e" : "rgba(127,127,127,.35)"};background:${on ? "rgba(242,176,30,.15)" : "transparent"};color:inherit;border-radius:999px;padding:7px 13px;font-size:14px;${extra}">${inner}</button>`;
  const tabs = () => mode === "dice" ? DTABS.filter(t => t[0] !== "gfx" || D.clothes[cd.clothes] === "graphicShirt") : TABS;
  async function preview() {
    const my = ++seq;
    if (mode === "simple") { $("am-pv").innerHTML = avatarSvg(cs); ready = true; return; }
    ready = false; $("am-pv").innerHTML = '<span style="width:30px;height:30px;border-radius:50%;border:3px solid rgba(127,127,127,.3);border-top-color:currentColor;animation:am-s .8s linear infinite;display:inline-block"></span><style>@keyframes am-s{to{transform:rotate(360deg)}}</style>';
    $("am-err").textContent = "";
    try { const t = await diceSvg(cd); if (my !== seq) return; $("am-pv").innerHTML = t.replace(/<svg /, '<svg style="width:100%;height:100%" '); ready = true; }
    catch (e) { if (my !== seq) return; $("am-pv").innerHTML = '<span style="font-size:13px;padding:14px;text-align:center">Cartoon avatars need internet</span>'; $("am-err").textContent = "Could not load the cartoon art. Check your internet, or switch to Simple."; }
  }
  function paint(redraw = true) {
    const c = mode === "dice" ? cd : cs, tt = tabs();
    if (!tt.some(t => t[0] === tab)) tab = tt[0][0];
    $("am-mode").innerHTML = pill(mode === "dice", "Cartoon", "flex:1").replace("<button", '<button data-m="dice"') + pill(mode === "simple", "Simple", "flex:1").replace("<button", '<button data-m="simple"');
    $("am-tabs").innerHTML = tt.map(t => pill(t[0] === tab, t[1], "white-space:nowrap").replace("<button", `<button data-t="${t[0]}"`)).join("");
    const pal = mode === "dice" ? DPAL[tab] : PAL[tab];
    $("am-opts").innerHTML = pal ? pal.map((col, i) => `<button type="button" data-i="${i}" aria-label="Option ${i + 1}" style="width:38px;height:38px;border-radius:50%;background:${col[0] === "#" ? col : "#" + col};border:3px solid ${c[tab] === i ? "#f2b01e" : "rgba(127,127,127,.4)"}"></button>`).join("") :
      (mode === "dice" ? D[tab].map(pretty) : OPTS[tab]).map((n, i) => pill(c[tab] === i, n).replace("<button", `<button data-i="${i}"`)).join("");
    if (redraw) preview();
  }
  ov.addEventListener("click", async e => {
    const t = e.target.closest("button"); if (!t) return;
    if (t.dataset.m) { mode = t.dataset.m; paint(); }
    else if (t.dataset.t) { tab = t.dataset.t; paint(false); }
    else if (t.dataset.i !== undefined) { (mode === "dice" ? cd : cs)[tab] = +t.dataset.i; paint(); }
    else if (t.id === "am-x") ov.remove();
    else if (t.id === "am-rnd") { if (mode === "dice") cd = randomDice(gender); else { cs = randomCfg(gender); cs.kind = "simple"; } paint(); }
    else if (t.id === "am-save") {
      t.disabled = true; t.textContent = "Saving...";
      try { const c = mode === "dice" ? cd : cs; const png = await avatarPng(c); await onSave(png, c); ov.remove(); }
      catch (err) { $("am-err").textContent = mode === "dice" ? "Could not save the cartoon avatar. Check your internet, or use Simple." : "Could not save. Please try again."; t.disabled = false; t.textContent = "Save avatar"; }
    }
  });
  paint();
}

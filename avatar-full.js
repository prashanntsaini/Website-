/* Gyaan Hub - avatar studio (Snapchat/Bitmoji style, our own flat SVG art, works offline).
   openStudio({ cfg, gender, save(cfg) })  -> save() runs when the user taps Save.
   fullSvg(cfg, { view:[x,y,w,h], size, bg })  -> SVG string.  randomCfg(gender, seed)  -> a ready-made look. */

const SKIN = ["#ffe3cf", "#f7d1b0", "#eab98f", "#d39a6a", "#b97a4c", "#94593a", "#6b3f2a", "#4a2c1f"];
const HAIRC = ["#1a1a1f", "#3b2417", "#6a4128", "#a0592b", "#d8b36a", "#8d9199", "#eeeeee", "#2f5fd0", "#e0559b", "#7a3fc4"];
const CL = ["#ffffff", "#15181d", "#c8202f", "#2f6fed", "#8fb8e8", "#2fa36b", "#f2b01e", "#8b5cf6", "#ec7ab8", "#8a5a3b", "#9aa0a6", "#ff7a3d", "#1f3a5f", "#f6e7a3"];
const BG = ["#cfe8ff", "#ffe3d1", "#e1f5d8", "#f3dcff", "#fff3b8", "#d9d9e3", "#ffd1dc", "#c9f2ee", "#ffcf5c", "#7fb7ff", "#2b2f3a", "#ff8a7a"];
const INK = "#2a2024", GOLD = "#f2b01e";

export const NAMES = {
  face: ["Round", "Oval", "Square"],
  hair: ["Bald", "Buzz", "Short", "Side part", "Spiky", "Curly", "Quiff", "Wavy", "Long", "Long waves", "Bob", "Bun", "Ponytail", "Afro", "Pigtails"],
  eyes: ["Natural", "Happy", "Sleepy", "Wink", "Big", "Lashes"], brows: ["Soft", "Thick", "Flat", "Raised", "Angry"],
  mouth: ["Smile", "Grin", "Open", "Smirk", "Calm", "Tongue"], beard: ["None", "Stubble", "Moustache", "Goatee", "Full beard"],
  glasses: ["None", "Round", "Square", "Aviator", "Cat-eye", "Sunglasses"], hat: ["None", "Cap", "Beanie", "Bucket hat", "Hijab", "Turban"],
  top: ["T-shirt", "Long sleeve", "Hoodie", "Polo", "Shirt", "Tank top", "Sweater", "Jersey", "Kurta", "Uniform", "Turtleneck", "Henley"],
  dress: ["None", "Sundress", "Gown", "Kurti", "Saree", "Lehenga", "Frock", "Shirt dress"],
  outer: ["None", "Denim jacket", "Blazer", "Bomber", "Nehru jacket", "Puffer vest", "Cardigan", "Biker jacket"],
  bottom: ["Jeans", "Shorts", "Joggers", "Skirt", "Trousers", "Cargo"], acc: ["None", "Studs", "Hoops", "Necklace", "Bindi", "Tilak", "Headphones", "Nose pin"]
};
const MAX = { skin: 8, face: 3, hair: 15, hairC: 10, eyes: 6, brows: 5, mouth: 6, beard: 5, glasses: 6, hat: 6, hatC: 14, top: 12, topC: 14, dress: 8, dressC: 14, outer: 8, outerC: 14, bottom: 6, botC: 14, acc: 8, bg: 12 };

export function norm(c) {
  const o = { v: 2, kind: "full" };
  for (const k in MAX) { const n = +(c && c[k]); o[k] = Number.isFinite(n) && n >= 0 && n < MAX[k] ? Math.floor(n) : 0; }
  return o;
}
function rng(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export function randomCfg(g, seed) {
  const r = seed ? rng(seed) : Math.random, p = n => Math.floor(r() * n), f = g === "Female", m = g === "Male", fem = f || (!m && r() < .5);
  const nat = [0, 0, 1, 1, 2, 3, 4];
  const hat = r() < .12 ? 1 + p(3) : (fem && r() < .06 ? 4 : 0);
  return norm({
    skin: p(8), face: p(3), hair: fem ? [7, 8, 9, 10, 11, 12, 14, 13][p(8)] : [1, 2, 3, 4, 5, 6, 13][p(7)], hairC: r() < .85 ? nat[p(7)] : p(10),
    eyes: fem ? [0, 1, 4, 5][p(4)] : p(5), brows: p(5), mouth: p(6), beard: !fem && r() < .3 ? 1 + p(4) : 0, glasses: r() < .25 ? 1 + p(5) : 0, hat, hatC: p(14),
    top: p(12), topC: p(14), dress: fem && r() < .45 ? 1 + p(7) : 0, dressC: p(14), outer: r() < .3 ? 1 + p(7) : 0, outerC: p(14),
    bottom: fem ? [0, 3, 2, 4][p(4)] : [0, 1, 2, 4, 5][p(5)], botC: [12, 1, 3, 10, 9][p(5)], acc: fem ? p(8) : (r() < .2 ? p(8) : 0), bg: p(12)
  });
}

/* ---------- drawing helpers ---------- */
const sh = (h, k) => "#" + [1, 3, 5].map(i => Math.round(parseInt(h.substr(i, 2), 16) * (1 - k)).toString(16).padStart(2, "0")).join("");
const tn = (h, k) => "#" + [1, 3, 5].map(i => { const v = parseInt(h.substr(i, 2), 16); return Math.round(v + (255 - v) * k).toString(16).padStart(2, "0"); }).join("");
const P = (d, f, x = "") => `<path d="${d}" fill="${f}" ${x}/>`;
const L = (d, c, w = 3, x = "") => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x}/>`;
const mir = s => s + `<g transform="translate(240 0) scale(-1 1)">${s}</g>`;
const dot = (x, y, r, f) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;

/* ---------- hair: [behind the head, in front] ---------- */
const CAP = "M80 108C74 66 98 54 120 54S166 66 160 108C156 88 146 76 120 76S84 88 80 108Z";
const HR = [
  () => ["", ""],
  h => ["", P("M83 104C80 70 98 59 120 59S160 70 157 104C152 86 140 78 120 78S88 86 83 104Z", h, 'opacity=".9"')],
  h => ["", P(CAP, h)],
  h => ["", P("M80 112C70 64 100 50 126 52C152 54 168 78 160 112C156 90 146 76 126 74C106 76 90 84 80 112Z", h) + L("M98 70C114 62 134 66 150 82", sh(h, .3), 2)],
  h => ["", P("M80 108L74 74L92 84L92 52L110 70L122 44L134 70L150 52L150 84L166 74L160 108C152 88 142 78 120 78S88 88 80 108Z", h)],
  h => ["", [[72, 84, 16], [88, 64, 17], [110, 54, 18], [132, 56, 17], [150, 68, 16], [160, 88, 14]].map(q => dot(q[0], q[1], q[2], h)).join("")],
  h => ["", P(CAP, h) + P("M84 90C78 50 118 34 148 54C160 64 162 84 158 98C150 78 138 68 120 68S92 74 84 90Z", h)],
  h => [P("M76 100C68 140 72 166 90 172L150 172C168 166 172 140 164 100Z", sh(h, .12)), P(CAP, h)],
  h => [P("M74 100C62 170 66 236 82 268L158 268C174 236 178 170 166 100Z", sh(h, .1)), P(CAP, h) + L("M120 56C112 70 100 80 84 100", sh(h, .3), 2)],
  h => [P("M74 98C58 150 82 170 66 210C58 240 84 262 96 262L146 262C162 258 182 240 174 210C158 170 182 150 166 98Z", sh(h, .1)), P("M78 112C70 64 100 50 126 52C154 54 170 80 160 112C150 88 138 74 104 80C92 86 84 98 78 112Z", h)],
  h => [P("M74 100C64 140 68 162 86 170L154 170C172 162 176 140 166 100Z", sh(h, .1)), P("M78 112C72 66 98 54 120 54S168 66 162 112C158 94 146 80 120 80C98 80 84 94 78 112Z", h)],
  h => ["", P(CAP, h) + dot(120, 42, 17, h) + L("M108 52Q120 58 132 52", sh(h, .3), 2)],
  h => [P("M150 76C196 80 204 140 180 190C182 150 172 118 148 100Z", sh(h, .08)), P(CAP, h) + dot(160, 84, 4, "#e0559b")],
  h => [dot(120, 86, 62, h), P(CAP, h)],
  h => [mir(P("M84 90C54 96 46 140 62 170C66 140 74 120 90 108Z", sh(h, .08))), P(CAP, h) + mir(dot(80, 98, 4, "#e0559b"))]
];

/* ---------- hats ---------- */
const HAT = [
  null,
  k => P("M80 92C78 56 100 46 120 46S162 56 160 92Z", k) + P("M84 88Q120 80 172 96Q150 104 118 98Z", sh(k, .25)) + L("M82 90H160", sh(k, .2), 2),
  k => P("M78 98C74 52 98 40 120 40S166 52 162 98C140 90 100 90 78 98Z", k) + `<rect x="76" y="88" width="88" height="14" rx="6" fill="${sh(k, .2)}"/>`,
  k => P("M84 90C84 56 104 48 120 48S156 56 156 90Z", k) + P("M64 92Q120 80 176 92Q166 106 120 102Q74 106 64 92Z", sh(k, .2)),
  null,
  k => P("M78 98C72 50 98 36 120 36S168 50 162 98C140 84 100 84 78 98Z", k) + L("M84 78Q120 58 158 80M82 90Q120 70 160 92", sh(k, .3), 2.5) + dot(120, 62, 4, GOLD)
];

/* ---------- face parts ---------- */
const FACE = ["M82 108C82 76 100 62 120 62S158 76 158 108C158 140 142 162 120 162S82 140 82 108Z", "M84 106C84 74 100 60 120 60S156 74 156 106C156 142 140 166 120 166S84 142 84 106Z", "M82 100C82 72 100 62 120 62S158 72 158 100L156 134C152 154 138 162 120 162S88 154 84 134Z"];
const eyeN = (x, r = 5.8, w = 6.5) => `<ellipse cx="${x}" cy="112" rx="${w}" ry="${r}" fill="#fff"/>` + dot(x, 112.5, r * .64, "#3b2a22") + dot(x + 1.2, 111, 1.2, "#fff");
const EY = [
  x => eyeN(x), x => L(`M${x - 7} 114Q${x} 104 ${x + 7} 114`, INK, 3),
  (x, s, sk) => eyeN(x) + P(`M${x - 8} 112Q${x} 103 ${x + 8} 112V106H${x - 8}Z`, sk) + L(`M${x - 7} 112H${x + 7}`, INK, 2),
  (x, s) => s < 0 ? eyeN(x) : L(`M${x - 7} 114Q${x} 104 ${x + 7} 114`, INK, 3),
  x => eyeN(x, 7.6, 7.6),
  x => eyeN(x) + L(`M${x + (x < 120 ? -7 : 7)} 110l${x < 120 ? -4 : 4} -4M${x - 4} 106.5L${x - 5} 102.5M${x + 3} 106.5L${x + 4} 103`, INK, 1.8)
];
const BR = [
  (x, d, c) => L(`M${x - 9} 101Q${x} 95 ${x + 9} 101`, c, 3),
  (x, d, c) => L(`M${x - 9} 100Q${x} 94 ${x + 9} 100`, c, 5.5),
  (x, d, c) => L(`M${x - 9} 99H${x + 9}`, c, 3.5),
  (x, d, c) => L(`M${x - 9} 97Q${x} 89 ${x + 9} 97`, c, 3),
  (x, d, c) => L(`M${x - d * 9} 96L${x + d * 9} 102`, c, 4)
];
const MO = [
  () => L("M107 140Q120 152 133 140", "#8a3b3b", 3.2),
  () => P("M105 138Q120 158 135 138Z", "#fff", 'stroke="#8a3b3b" stroke-width="3" stroke-linejoin="round"'),
  () => P("M108 140Q120 160 132 140Z", "#7a2e3a") + `<ellipse cx="120" cy="150" rx="6" ry="3" fill="#e8808a"/>`,
  () => L("M110 145Q122 149 133 138", "#8a3b3b", 3.2),
  () => L("M110 145H130", "#8a3b3b", 3.2),
  () => L("M107 140Q120 152 133 140", "#8a3b3b", 3.2) + P("M114 147Q120 160 126 147Z", "#e8808a")
];
const BEARD = [null,
  h => P("M84 118C86 150 104 164 120 164S154 150 156 118C150 138 138 142 120 142S90 138 84 118Z", h, 'opacity=".3"'),
  h => P("M104 134Q112 128 120 132Q128 128 136 134Q128 140 120 137Q112 140 104 134Z", h),
  h => P("M104 134Q112 128 120 132Q128 128 136 134Q128 140 120 137Q112 140 104 134Z", h) + P("M110 150Q120 156 130 150Q128 164 120 166Q112 164 110 150Z", h),
  h => P("M82 112C82 152 98 172 120 172S158 152 158 112C156 134 144 138 134 133Q120 128 106 133C96 138 84 134 82 112Z", h)
];
const GL = [null,
  () => `<g stroke="${INK}" stroke-width="2.6" fill="rgba(255,255,255,.14)"><circle cx="102" cy="112" r="13"/><circle cx="138" cy="112" r="13"/></g>` + L("M115 111H125M89 110L82 108M151 110L158 108", INK, 2.6),
  () => `<g stroke="${INK}" stroke-width="2.6" fill="rgba(255,255,255,.14)"><rect x="88" y="101" width="27" height="21" rx="5"/><rect x="125" y="101" width="27" height="21" rx="5"/></g>` + L("M115 108H125M88 108L82 107M152 108L158 107", INK, 2.6),
  () => `<g stroke="${GOLD}" stroke-width="2.4" fill="rgba(60,70,90,.35)"><path d="M88 102H116Q116 124 102 124Q88 122 88 102Z"/><path d="M124 102H152Q152 122 138 124Q124 124 124 102Z"/></g>` + L("M116 106H124M88 104L82 106M152 104L158 106", GOLD, 2.4),
  () => `<g stroke="${INK}" stroke-width="2.6" fill="rgba(255,255,255,.14)"><path d="M86 104Q100 100 116 108Q114 122 102 122Q88 122 86 104Z"/><path d="M154 104Q140 100 124 108Q126 122 138 122Q152 122 154 104Z"/></g>` + L("M116 109H124", INK, 2.6),
  () => `<g fill="#15181d"><rect x="86" y="101" width="30" height="21" rx="9"/><rect x="124" y="101" width="30" height="21" rx="9"/></g>` + L("M116 106H124M86 104L81 106M154 104L159 106", "#15181d", 3) + P("M92 106H104L98 112Z", "#fff", 'opacity=".25"')
];
const ACC = [null,
  () => dot(82, 126, 2.8, GOLD) + dot(158, 126, 2.8, GOLD),
  () => `<circle cx="82" cy="133" r="6" fill="none" stroke="${GOLD}" stroke-width="2.4"/><circle cx="158" cy="133" r="6" fill="none" stroke="${GOLD}" stroke-width="2.4"/>`,
  () => L("M104 190Q120 226 136 190", GOLD, 2.4) + dot(120, 215, 4, "#c8202f"),
  () => dot(120, 92, 2.8, "#d62839"),
  () => P("M118 80Q120 76 122 80L121.5 98Q120 100 118.5 98Z", "#d62839") ,
  () => L("M80 112C74 34 166 34 160 112", "#2b2f3a", 5) + `<rect x="72" y="100" width="14" height="30" rx="6" fill="#2b2f3a"/><rect x="154" y="100" width="14" height="30" rx="6" fill="#2b2f3a"/>`,
  () => dot(110.5, 130, 1.8, GOLD)
];

/* ---------- body ---------- */
const TT = (col, n = "c") => P(`M50 214C50 195 78 189 104 188${n === "v" ? "L120 222L136 188" : n === "s" ? "Q120 230 136 188" : "Q120 208 136 188"}C162 189 190 195 190 214L176 300L64 300Z`, col);
const slv = (len, col) => mir(P(`M50 214C40 ${(214 + len) / 2} 37 ${len - 18} 38 ${len}L64 ${len}C64 ${len - 30} 66 244 70 226Z`, col));
const cuff = (len, col) => mir(P(`M38 ${len - 9}L64 ${len - 9}L64 ${len}L38 ${len}Z`, col));
const btn = (x, ys, c) => ys.map(y => dot(x, y, 2, c)).join("");
const COLLAR = (col, y = 214) => P(`M98 186L114 ${y}L120 ${y - 10}L126 ${y}L142 186L132 182L120 194L108 182Z`, col);
const TOPS = [
  k => TT(k) + slv(258, k),
  (k, d) => TT(k) + slv(312, k) + cuff(312, d),
  (k, d) => P("M88 196C84 170 156 170 152 196L160 212Q120 236 80 212Z", sh(k, .28)) + TT(k) + slv(312, k) + cuff(312, d) + P("M84 258Q120 248 156 258L162 292L78 292Z", sh(k, .08)) + L("M112 208V240M128 208V240", "#fff", 2),
  (k, d) => TT(k, "v") + slv(258, k) + COLLAR(tn(k, .55), 212) + L("M120 212V250", d, 2) + btn(120, [222, 236], d),
  (k, d) => TT(k, "v") + slv(312, k) + cuff(312, tn(k, .6)) + COLLAR("#fff") + L("M120 214V296", d, 2) + btn(120, [232, 252, 272], d),
  k => P("M72 212C78 196 100 192 108 188Q120 210 132 188C140 192 162 196 168 212L172 300L68 300Z", k),
  (k, d) => TT(k) + slv(312, k) + L("M102 190Q120 212 138 190", d, 8) + P("M64 288H176V300H64Z", d) + cuff(312, d) + P("M60 248H180L179 260H61Z", tn(k, .3)),
  (k, d) => TT(k, "v") + slv(262, k) + L("M104 188L120 222L136 188", "#fff", 3) + mir(P("M37 248L65 254L64 262L37 258Z", "#fff")) + `<text x="120" y="268" text-anchor="middle" font-size="34" font-weight="800" font-family="Arial,sans-serif" fill="#fff">10</text>`,
  (k, d) => P("M64 296L54 346H186L176 296Z", k) + TT(k) + slv(312, k) + L("M104 188Q120 200 136 188", d, 5) + L("M120 200V280", d, 2) + btn(120, [212, 230, 248], d) + L("M54 340H186", tn(k, .45), 3) + cuff(312, tn(k, .4)),
  (k, d) => TT(k, "v") + slv(262, k) + COLLAR("#fff") + P("M120 206L113 218L120 266L127 218Z", "#1f3a5f") + L("M115 226L125 232M116 240L124 246", "#c8202f", 2) + `<rect x="138" y="244" width="22" height="22" rx="3" fill="${d}" opacity=".5"/>`,
  (k, d) => P("M50 214C50 195 78 189 104 186L136 186C162 189 190 195 190 214L176 300L64 300Z", k) + slv(312, k) + `<rect x="102" y="168" width="36" height="28" rx="10" fill="${k}"/>` + L("M104 180H136", d, 2) + cuff(312, d),
  (k, d) => TT(k) + slv(312, k) + cuff(312, d) + L("M120 206V238", d, 2) + btn(120, [214, 226, 238], d)
];
const panel = k => mir(P("M50 214C50 196 76 190 100 190L110 214L108 300L64 300Z", k));
const OUTER = [null,
  (k, d) => panel(k) + slv(312, k) + mir(P("M98 188L110 214L100 214L92 196Z", d)) + mir(L("M72 232V296", tn(k, .4), 1.5, 'stroke-dasharray="3 3"')) + cuff(312, d),
  (k, d) => mir(P("M50 214C50 196 76 190 100 190L116 230L108 330L62 330Z", k)) + slv(312, k) + mir(P("M100 190L116 230L104 238L90 204Z", d)) + dot(112, 292, 2.5, tn(k, .5)) + dot(128, 292, 2.5, tn(k, .5)),
  (k, d) => panel(k) + mir(P("M64 290H108V300H64Z", d)) + slv(312, k) + cuff(312, d) + mir(P("M98 188L110 206L102 210L92 196Z", d)) + L("M120 210V300", tn(k, .5), 1.5),
  (k, d) => mir(P("M50 214C50 196 76 190 100 190L112 214L110 312L66 312L58 262Z", k)) + L("M100 188Q120 198 140 188", d, 4) + btn(120, [222, 240, 258, 276, 294], tn(k, .5)),
  (k, d) => P("M52 214C52 196 80 190 104 190L120 200L136 190C160 190 188 196 188 214L178 296H62Z", k) + L("M58 236H182M60 262H180M62 288H178", d, 2.5) + L("M120 200V296", d, 2) + P("M100 186Q120 176 140 186L136 198Q120 204 104 198Z", sh(k, .15)),
  (k, d) => mir(P("M50 214C50 196 76 190 100 190L118 230L112 330L60 330Z", k)) + slv(312, k) + cuff(312, d) + mir(`<rect x="70" y="270" width="24" height="26" rx="3" fill="${d}" opacity=".55"/>`) + dot(118, 250, 2.4, d) + dot(118, 276, 2.4, d),
  (k, d) => mir(P("M50 214C50 196 76 190 100 190L112 218L106 300L62 300Z", k)) + slv(312, k) + cuff(312, d) + mir(P("M100 190L112 218L96 226L88 204Z", d)) + L("M112 222L104 298", tn(k, .5), 2)
];
const DRESS = [null,
  (k, d) => P("M82 290L50 348H190L158 290Z", k) + P("M84 214C86 200 92 192 98 190L106 192Q120 214 134 192L142 190C148 192 154 200 156 214L158 296L82 296Z", k) + P("M80 288H160V298H80Z", d),
  (k, d) => P("M82 290C60 320 44 346 36 360H204C196 346 180 320 158 290Z", k) + P("M84 214C86 200 92 192 98 190L106 192Q120 214 134 192L142 190C148 192 154 200 156 214L158 296L82 296Z", k) + L("M120 304V360", tn(k, .3), 3, 'opacity=".5"') + P("M80 288H160V298H80Z", GOLD),
  (k, d) => mir(P("M70 330H118L116 360H72Z", sh(k, .22))) + P("M64 296L54 336H186L176 296Z", k) + TT(k) + slv(290, k) + L("M104 190Q120 210 136 190", tn(k, .6), 4) + L("M54 332H186", tn(k, .5), 4) + cuff(290, tn(k, .5)),
  (k, d) => P("M64 296L52 360H188L176 296Z", k) + L("M96 300L90 360M120 300V360M144 300L150 360", d, 2) + TT(sh(k, .35)) + slv(250, sh(k, .35)) + P("M52 214L84 206L178 300L150 304Z", k) + L("M84 206L178 300", GOLD, 2.5),
  (k, d) => P("M70 276L40 360H200L170 276Z", sh(k, .1)) + L("M44 346H196", GOLD, 5) + P("M66 270H174V282H66Z", GOLD) + P("M50 214C50 195 78 189 104 188Q120 210 136 188C162 189 190 195 190 214L186 262H54Z", k) + slv(250, k) + L("M104 190Q120 210 136 190", GOLD, 2.5),
  (k, d) => P("M78 282L52 336H188L162 282Z", k) + P("M72 214C76 198 92 190 104 188Q120 206 136 188C148 190 164 198 168 214L162 286H78Z", k) + slv(238, k) + P("M78 278H162V288H78Z", d),
  (k, d) => P("M64 296L52 340H188L176 296Z", k) + TT(k, "v") + slv(262, k) + COLLAR(tn(k, .5)) + P("M64 280H176V292H64Z", sh(k, .35)) + L("M120 214V280", d, 2) + btn(120, [232, 256], d)
];
const LEGS = mir(P("M72 318H116L114 360H74Z", "SK"));
const BOT = [
  k => P("M62 292H178L184 360H124L120 322L116 360H56Z", k) + L("M120 296V322", sh(k, .3), 2) + P("M62 288H178V298H62Z", sh(k, .4)),
  k => P("M62 292H178L184 336H124L120 318L116 336H56Z", k) + P("M62 288H178V298H62Z", sh(k, .3)),
  k => P("M64 292H176L172 360H128L120 324L112 360H68Z", k) + mir(P("M68 350H116V360H68Z", sh(k, .22))),
  k => P("M64 290H176L196 336H44Z", k) + P("M64 286H176V296H64Z", sh(k, .25)),
  k => P("M66 292H174L176 360H126L120 324L114 360H64Z", sh(k, .08)) + L("M92 300V360M148 300V360", sh(k, .3), 1.5) + P("M66 288H174V298H66Z", sh(k, .45)),
  k => P("M62 292H178L184 360H124L120 322L116 360H56Z", k) + mir(`<rect x="62" y="318" width="22" height="22" rx="3" fill="${sh(k, .18)}"/>`) + P("M62 288H178V298H62Z", sh(k, .35))
];

export function fullSvg(cfg, o = {}) {
  const c = norm(cfg), sk = SKIN[c.skin], sd = sh(sk, .13), hc = HAIRC[c.hairC], v = o.view || [0, 0, 240, 360];
  const hijab = c.hat === 4, hat = CL[c.hatC], hair = hijab ? ["", ""] : HR[c.hair](hc);
  const tk = CL[c.topC], bk = CL[c.botC], dk = CL[c.dressC], ok = CL[c.outerC];
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${v.join(" ")}"${o.size ? ` width="${o.size}" height="${o.size}"` : ""}>`;
  if (o.bg) s += `<rect x="${v[0]}" y="${v[1]}" width="${v[2]}" height="${v[3]}" fill="${BG[c.bg]}"/>`;
  s += hair[0];
  s += LEGS.replace(/SK/g, sk);
  if (!c.dress) s += BOT[c.bottom](bk);
  s += mir(P("M50 214C40 250 36 285 38 312L64 312C64 280 64 250 70 226Z", sk) + `<ellipse cx="51" cy="318" rx="11" ry="12" fill="${sk}"/>`);
  s += TT(sk) + P("M105 150H135V196Q120 206 105 196Z", sd);
  if (c.dress) s += DRESS[c.dress](dk, sh(dk, .2)); else s += TOPS[c.top](tk, sh(tk, .2));
  if (c.outer) s += OUTER[c.outer](ok, sh(ok, .22));
  if (hijab) s += P("M66 112C62 56 98 40 120 40S178 56 174 112C174 160 182 190 196 212L44 212C58 190 66 160 66 112Z", hat);
  s += `<ellipse cx="82" cy="116" rx="7" ry="10" fill="${sk}"/><ellipse cx="158" cy="116" rx="7" ry="10" fill="${sk}"/>` + P(FACE[c.face], sk);
  s += `<circle cx="94" cy="130" r="8" fill="#ff7b8a" opacity=".16"/><circle cx="146" cy="130" r="8" fill="#ff7b8a" opacity=".16"/>`;
  s += L("M115 128Q120 134 125 128", sd, 2.6);
  if (c.beard) s += BEARD[c.beard](hc) + (c.beard === 4 ? `<ellipse cx="120" cy="146" rx="15" ry="8" fill="${sk}" opacity=".0"/>` : "");
  s += MO[c.mouth]();
  const bc = hijab || c.hair === 0 ? sh(sd, .3) : sh(hc, .1);
  s += EY[c.eyes](102, -1, sk) + EY[c.eyes](138, 1, sk) + BR[c.brows](102, 1, bc) + BR[c.brows](138, -1, bc);
  if (c.glasses) s += GL[c.glasses]();
  s += hair[1];
  if (c.hat && !hijab) s += HAT[c.hat](hat);
  if (hijab) s += P("M78 108C76 70 98 56 120 56S164 70 162 108C156 88 142 80 120 80S84 88 78 108Z", sh(hat, .12)) + P("M80 128C84 160 104 170 120 170S156 160 160 128L170 140C170 188 150 204 120 204S70 188 70 140Z", sh(hat, .12));
  if (c.acc) s += ACC[c.acc]();
  return s + "</svg>";
}

/* ---------- editor ---------- */
const V = { head: [44, 24, 152, 152], eyes: [70, 80, 100, 100], mouth: [70, 100, 100, 100], body: [0, 150, 240, 240] };
const CATS = [
  { id: "skin", t: "Skin", pk: "skin", pal: SKIN, view: "head" },
  { id: "face", t: "Face", k: "face", view: "head" },
  { id: "hair", t: "Hair", k: "hair", view: "head", pk: "hairC", pal: HAIRC },
  { id: "eyes", t: "Eyes", k: "eyes", view: "eyes" },
  { id: "brows", t: "Brows", k: "brows", view: "eyes" },
  { id: "mouth", t: "Mouth", k: "mouth", view: "mouth" },
  { id: "beard", t: "Beard", k: "beard", view: "mouth", none: 1, pk: "hairC", pal: HAIRC },
  { id: "glasses", t: "Glasses", k: "glasses", view: "eyes", none: 1 },
  { id: "hat", t: "Hats", k: "hat", view: "head", none: 1, pk: "hatC", pal: CL },
  { id: "top", t: "Tops", k: "top", view: "body", pk: "topC", pal: CL },
  { id: "dress", t: "Dresses", k: "dress", view: "body", none: 1, pk: "dressC", pal: CL },
  { id: "outer", t: "Jackets", k: "outer", view: "body", none: 1, pk: "outerC", pal: CL },
  { id: "bottom", t: "Bottoms", k: "bottom", view: "body", pk: "botC", pal: CL },
  { id: "acc", t: "Extras", k: "acc", view: "head", none: 1 },
  { id: "bg", t: "Background", pk: "bg", pal: BG }
];
const CSS = `.avs{position:fixed;inset:0;z-index:9999;background:#0f1117;color:#fff;font-family:inherit;display:flex;justify-content:center;animation:avsIn .22s ease-out}
@keyframes avsIn{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
.avs *{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
.avs button{font:inherit;color:inherit;border:0;cursor:pointer}
.avs-app{width:100%;max-width:520px;height:100%;display:flex;flex-direction:column}
.avs-stage{position:relative;flex:1 1 44%;min-height:0;transition:background .3s}
.avs-fig{position:absolute;inset:48px 0 0}.avs-fig svg{width:100%;height:100%;display:block}
.avs-top{position:absolute;left:0;right:0;top:0;display:flex;align-items:center;justify-content:space-between;padding:calc(10px + env(safe-area-inset-top,0px)) 12px 0}
.avs-top button{height:38px;min-width:38px;border-radius:19px;background:rgba(15,17,23,.55);font-weight:700;font-size:15px;padding:0 14px}
.avs-top .save{background:#fffc00;color:#111}.avs-top .save:disabled{opacity:.6}
.avs-sheet{flex:0 0 52%;min-height:0;background:#1a1d27;border-radius:22px 22px 0 0;display:flex;flex-direction:column;padding-bottom:env(safe-area-inset-bottom,0px);box-shadow:0 -8px 30px rgba(0,0,0,.35)}
.avs-tabs{display:flex;gap:8px;overflow-x:auto;padding:14px 12px 8px;scrollbar-width:none;flex:none}.avs-tabs::-webkit-scrollbar{display:none}
.avs-tabs button{flex:none;background:#262a37;padding:8px 14px;border-radius:18px;font-size:14px;font-weight:600;color:#c9cdd8}
.avs-tabs button.on{background:#fff;color:#111}
.avs-sw{display:flex;gap:10px;overflow-x:auto;padding:6px 14px 10px;flex:none;scrollbar-width:none}.avs-sw::-webkit-scrollbar{display:none}
.avs-sw button{flex:none;width:30px;height:30px;border-radius:50%;border:2px solid rgba(255,255,255,.25)!important;box-shadow:inset 0 0 0 2px #1a1d27}
.avs-sw button.on{border-color:#fff!important;transform:scale(1.12)}
.avs-grid{flex:1;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch;display:grid;grid-template-columns:repeat(4,1fr);gap:10px;padding:6px 14px 18px;align-content:start}
.avs-c{position:relative;aspect-ratio:1;background:#262a37;border-radius:14px;border:2px solid transparent!important;overflow:hidden;padding:0}
.avs-c svg{width:100%;height:100%;display:block}
.avs-c.on{border-color:#8b7bff!important;background:#2f3350}
.avs-c .nn{display:grid;place-items:center;height:100%;font-size:12px;color:#9aa0b4}
.avs-c i{position:absolute;left:0;right:0;bottom:0;font-size:10.5px;font-weight:600;line-height:1.5;font-family:inherit;font-style:normal;background:rgba(15,17,23,.6);text-align:center;padding:1px 2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.avs-note{grid-column:1/-1;font-size:12.5px;color:#9aa0b4;padding:2px 2px 0}`;
const esc = s => String(s).replace(/[&<>"]/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));

export function openStudio({ cfg, gender, save } = {}) {
  const old = document.getElementById("avs-root"); if (old) old.remove();
  let c = cfg && cfg.v === 2 ? norm(cfg) : randomCfg(gender), cat = "hair", dirty = false, busy = false;
  const ov = document.createElement("div"); ov.className = "avs"; ov.id = "avs-root"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-label", "Avatar editor");
  ov.innerHTML = `<style>${CSS}</style><div class="avs-app"><div class="avs-stage"><div class="avs-fig"></div><div class="avs-top"><button type="button" data-a="close" aria-label="Close">✕</button><span><button type="button" data-a="rand">🎲 Random</button> <button type="button" class="save" data-a="save">Save</button></span></div></div>
  <div class="avs-sheet"><div class="avs-tabs"></div><div class="avs-sw"></div><div class="avs-grid"></div></div></div>`;
  document.body.appendChild(ov);
  const prevOv = document.body.style.overflow; document.body.style.overflow = "hidden";
  const $ = s => ov.querySelector(s), grid = $(".avs-grid");
  const thumb = (patch, view) => fullSvg(Object.assign({}, c, patch), { view: V[view] });
  function drawFigure() { $(".avs-fig").innerHTML = fullSvg(c); $(".avs-stage").style.background = `radial-gradient(circle at 50% 40%, ${tn(BG[c.bg], .45)}, ${BG[c.bg]})`; }
  function drawTabs() { $(".avs-tabs").innerHTML = CATS.map(x => `<button type="button" data-a="tab" data-id="${x.id}" class="${x.id === cat ? "on" : ""}">${x.t}</button>`).join(""); }
  function drawBody() {
    const k = CATS.find(x => x.id === cat), top = grid.scrollTop;
    $(".avs-sw").style.display = k.pal ? "flex" : "none";
    $(".avs-sw").innerHTML = k.pal ? k.pal.map((col, i) => `<button type="button" data-a="col" data-i="${i}" class="${c[k.pk] === i ? "on" : ""}" style="background:${col}" aria-label="Colour ${i + 1}"></button>`).join("") : "";
    let h = "";
    if (k.k) {
      const dressOn = c.dress > 0 && (cat === "top" || cat === "bottom");
      h = NAMES[k.k].map((n, i) => {
        const patch = { [k.k]: i }; if (cat === "hair") patch.hat = 0; if (cat === "top" || cat === "dress" || cat === "bottom") patch.outer = 0; if (cat === "top" || cat === "bottom") patch.dress = 0;
        const on = c[k.k] === i && !dressOn, none = k.none && i === 0;
        return `<button type="button" class="avs-c${on ? " on" : ""}" data-a="item" data-i="${i}" aria-label="${esc(n)}" aria-pressed="${on}">${none ? `<span class="nn">None</span>` : thumb(patch, k.view)}<i>${esc(n)}</i></button>`;
      }).join("");
      if (cat === "hair" && c.hat === 4) h += `<div class="avs-note">Hijab hides the hair. Choose Hats → None to see it.</div>`;
      if (dressOn) h += `<div class="avs-note">A dress is on. Pick an item to wear separates again.</div>`;
    }
    grid.innerHTML = h; grid.scrollTop = top;
  }
  function set(patch) { Object.assign(c, patch); dirty = true; drawFigure(); drawBody(); }
  function close(force) { if (!force && dirty && !confirm("Discard your changes?")) return; document.body.style.overflow = prevOv; document.removeEventListener("keydown", onKey); ov.remove(); }
  function onKey(e) { if (e.key === "Escape") close(); }
  document.addEventListener("keydown", onKey);
  ov.addEventListener("click", async e => {
    const b = e.target.closest("[data-a]"); if (!b) return; const a = b.dataset.a, k = CATS.find(x => x.id === cat);
    if (a === "close") close();
    else if (a === "tab") { cat = b.dataset.id; grid.scrollTop = 0; drawTabs(); drawBody(); const on = $(".avs-tabs .on"); if (on && on.scrollIntoView) on.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" }); }
    else if (a === "col") set({ [k.pk]: +b.dataset.i });
    else if (a === "item") { const i = +b.dataset.i, p = { [k.k]: i }; if ((cat === "top" || cat === "bottom") && c.dress) p.dress = 0; set(p); }
    else if (a === "rand") { c = randomCfg(gender); dirty = true; drawFigure(); drawBody(); }
    else if (a === "save" && !busy) {
      busy = true; b.disabled = true; b.textContent = "Saving...";
      try { await save(c); close(true); } catch (err) { busy = false; b.disabled = false; b.textContent = "Save"; alert((err && err.message) || "Could not save. Try again."); }
    }
  });
  drawFigure(); drawTabs(); drawBody();
}

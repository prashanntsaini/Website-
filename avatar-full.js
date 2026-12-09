/* Gyaan Hub - avatar studio with interactive procedural 3D character preview (Bitmoji-inspired, original artwork).
   openStudio({ cfg, gender, save(cfg) })  -> save() runs when the user taps Save.
   fullSvg(cfg, { view:[x,y,w,h], size, bg })  -> SVG string.  randomCfg(gender, seed)  -> a ready-made look. */

const SKIN = ["#f8e8df","#f4e2d2","#f2d8ca","#f0d9bd","#f4d2b5","#eed7c7","#f3dfc4","#ead1c1","#e9d0b9","#f0d1b8","#e8c49f","#e5c8a9","#e4c49b","#d9bd9e","#e8bf9a","#d9ad8d","#d6b18e","#d4b59a","#d8b27e","#cbb28a","#d7ad83","#d4a477","#c98d67","#bd946d","#c9966c","#c7a080","#bd936d","#bd855f","#b98b69","#c28b68","#b8794f","#b77a4d","#ad704e","#a97857","#a96d4b","#a96f42","#98704e","#a65f42","#9d704f","#a66b4e","#89563f","#75452f","#704331","#683d31","#6b422e","#5a3b2d","#65402d","#49352e","#583a2c","#3f2c25"];
const SKIN_NAMES = ["alabaster snow porcelain","ivory pearl","soft rosewater fair","vanilla cream","pastel peach fair","milk-silk fair","champagne ivory","blossom bisque","warm linen fair","sunlit porcelain","warm sand beige","soft cashmere beige","honey oat","natural buff","sunlit apricot beige","toasted almond light","desert sand","soft fawn beige","golden custard","muted olive sand","classic Indian wheatish","warm honey wheat","sun-kissed ochre","golden olive medium","soft saffron tan","spiced chai beige","toasted sesame","warm gingerbread light","dusky wheatish glow","radiant marzipan tan","rich caramel tan","golden bronze","warm cinnamon brown","toasted hazelnut","terracotta clay","maple syrup brown","deep olive bronze","burnt sienna tan","roasted almond","copper chestnut","rich mocha brown","dark chocolate velvet","deep mahogany","espresso roast","dark cocoa bean","obsidian umber","roasted coffee","ebony satin","deep teakwood","midnight truffle"];
const IRIS = ["#171717","#3b2417","#c58a32","#b68b3e","#26734d","#75834a","#2878a8","#8fc9ee","#77808c","#8060a8","#2b6b75","#7a4b32"];
const LIPS = ["#c98282","#e9a2a8","#b52e45","#74334f","#a85c45","#e88d78","#ad7185"];
const HAIRC = ["#1a1a1f", "#3b2417", "#6a4128", "#a0592b", "#d8b36a", "#8d9199", "#eeeeee", "#2f5fd0", "#e0559b", "#7a3fc4"];
const CL = ["#ffffff", "#15181d", "#c8202f", "#2f6fed", "#8fb8e8", "#2fa36b", "#f2b01e", "#8b5cf6", "#ec7ab8", "#8a5a3b", "#9aa0a6", "#ff7a3d", "#1f3a5f", "#f6e7a3"];
const BG = ["#cfe8ff", "#ffe3d1", "#e1f5d8", "#f3dcff", "#fff3b8", "#d9d9e3", "#ffd1dc", "#c9f2ee", "#ffcf5c", "#7fb7ff", "#2b2f3a", "#ff8a7a"];
const INK = "#2a2024", GOLD = "#f2b01e";

export const NAMES = {
  face: ["Round", "Oval", "Square"],
  hair: ["Bald", "Buzz", "Textured fringe crop", "90s middle-part curtain waves", "Spiky", "Voluminous curly top", "Pompadour quiff", "Long straight hair", "Waist-length silky hair", "Layered blowout waves", "French bob", "Messy claw-clip updo", "High sleek ponytail", "Natural 3C coils", "Twin space buns"],
  eyes: ["Natural", "Happy", "Sleepy", "Wink", "Big", "Lashes"], makeup: ["No makeup", "Winged eyeliner", "Dark kajal", "Rose-gold shimmer", "Soft brown smoky eye", "Pastel graphic liner", "Glitter inner-corner"], brows: ["Soft", "Thick", "Flat", "Raised", "Angry"],
  mouth: ["Smile", "Grin", "Open", "Smirk", "Calm", "Tongue"], beard: ["None", "Stubble", "Moustache", "Goatee", "Full beard"],
  glasses: ["None", "Round", "Square", "Aviator", "Cat-eye", "Sunglasses"], hat: ["None", "Cap", "Beanie", "Bucket hat", "Hijab", "Turban"],
  top: ["T-shirt", "Long sleeve", "Hoodie", "Polo", "Shirt", "Tank top", "Sweater", "Jersey", "Kurta", "Uniform", "Turtleneck", "Henley"],
  dress: ["None", "Sundress", "Gown", "Kurti", "Saree", "Lehenga", "Frock", "Shirt dress"],
  outer: ["None", "Denim jacket", "Blazer", "Bomber", "Nehru jacket", "Puffer vest", "Cardigan", "Biker jacket"],
  bottom: ["Jeans", "Shorts", "Joggers", "Skirt", "Trousers", "Cargo"], acc: ["None", "Diamond studs", "Gold hoops", "Layered necklace", "Black bindi", "Tilak", "Headphones", "Nose pin", "Oxidized silver jhumkas", "Gold chandbali earrings", "Crystal drop earrings", "Diamond nose stud", "Gold nose hoop (nath)", "Pearl bridal nath", "Silver septum ring", "Kundan maang tikka", "Jasmine gajra", "Glass bangles", "Gold rings", "Smartwatch"]
};
const MAX = { skin: 50, eyeC: 12, lipC: 7, makeup: 7, face: 3, hair: 15, hairC: 10, eyes: 6, brows: 5, mouth: 6, beard: 5, glasses: 6, hat: 6, hatC: 14, top: 12, topC: 14, dress: 8, dressC: 14, outer: 8, outerC: 14, bottom: 6, botC: 14, acc: 20, bg: 12 };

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
    skin: p(50), eyeC: p(12), lipC: p(7), makeup: p(7), face: p(3), hair: fem ? [7, 8, 9, 10, 11, 12, 14, 13][p(8)] : [1, 2, 3, 4, 5, 6, 13][p(7)], hairC: r() < .85 ? nat[p(7)] : p(10),
    eyes: fem ? [0, 1, 4, 5][p(4)] : p(5), brows: p(5), mouth: p(6), beard: !fem && r() < .3 ? 1 + p(4) : 0, glasses: r() < .25 ? 1 + p(5) : 0, hat, hatC: p(14),
    top: p(12), topC: p(14), dress: fem && r() < .45 ? 1 + p(7) : 0, dressC: p(14), outer: r() < .3 ? 1 + p(7) : 0, outerC: p(14),
    bottom: fem ? [0, 3, 2, 4][p(4)] : [0, 1, 2, 4, 5][p(5)], botC: [12, 1, 3, 10, 9][p(5)], acc: fem ? p(20) : (r() < .2 ? p(20) : 0), bg: p(12)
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
const eyeN = (x, r = 5.8, w = 6.5, iris = "#3b2a22") => `<ellipse cx="${x}" cy="112" rx="${w}" ry="${r}" fill="#fff"/>` + dot(x, 112.5, r * .64, iris) + dot(x + 1.2, 111, 1.2, "#fff");
const EY = [
  (x, s, sk, iris) => eyeN(x, 5.8, 6.5, iris), x => L(`M${x - 7} 114Q${x} 104 ${x + 7} 114`, INK, 3),
  (x, s, sk, iris) => eyeN(x, 5.8, 6.5, iris) + P(`M${x - 8} 112Q${x} 103 ${x + 8} 112V106H${x - 8}Z`, sk) + L(`M${x - 7} 112H${x + 7}`, INK, 2),
  (x, s, sk, iris) => s < 0 ? eyeN(x, 5.8, 6.5, iris) : L(`M${x - 7} 114Q${x} 104 ${x + 7} 114`, INK, 3),
  (x, s, sk, iris) => eyeN(x, 7.6, 7.6, iris),
  (x, s, sk, iris) => eyeN(x, 5.8, 6.5, iris) + L(`M${x + (x < 120 ? -7 : 7)} 110l${x < 120 ? -4 : 4} -4M${x - 4} 106.5L${x - 5} 102.5M${x + 3} 106.5L${x + 4} 103`, INK, 1.8)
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
  () => dot(110.5, 130, 1.8, GOLD),
  () => `<g fill="none" stroke="#c0c3cc" stroke-width="3"><path d="M82 124q-13 5-7 20q7 8 13-1q5-8-6-19M158 124q13 5 7 20q-7 8-13-1q-5-8 6-19"/></g>` + dot(82,145,2,GOLD) + dot(158,145,2,GOLD),
  () => `<g fill="none" stroke="${GOLD}" stroke-width="3"><path d="M82 124q-10 8 0 17q10-9 0-17M158 124q10 8 0 17q-10-9 0-17"/></g>` + dot(82,142,3,"#fff") + dot(158,142,3,"#fff"),
  () => L("M82 126Q70 142 82 151Q94 142 82 126M158 126Q170 142 158 151Q146 142 158 126","#b9c5dc",2.5),
  () => dot(82,126,3,"#fff") + dot(158,126,3,"#fff"),
  () => `<circle cx="82" cy="132" r="6" fill="none" stroke="${GOLD}" stroke-width="2.5"/>`,
  () => `<path d="M82 125Q64 136 82 150Q100 136 82 125Z" fill="#f2d9bd" stroke="${GOLD}" stroke-width="2"/>`,
  () => `<path d="M120 74Q110 83 120 90Q130 83 120 74Z" fill="${GOLD}"/>` + dot(120,92,2,"#fff"),
  () => `<path d="M104 190Q120 218 136 190" fill="none" stroke="#fff" stroke-width="2"/>` + [0,1,2,3,4].map(i=>`<circle cx="${105+i*7.5}" cy="201" r="2.2" fill="${GOLD}"/>`).join(""),
  () => `<g fill="none" stroke="${GOLD}" stroke-width="2.5"><circle cx="82" cy="132" r="5"/><circle cx="158" cy="132" r="5"/></g>`,
  () => `<rect x="148" y="190" width="18" height="24" rx="4" fill="#2a2f3a" stroke="${GOLD}" stroke-width="2"/>`,
  () => `<path d="M82 130q-8 12 0 20q8-8 0-20M158 130q8 12 0 20q-8-8 0-20" fill="none" stroke="#c0c3cc" stroke-width="2.5"/>`,
  () => `<path d="M104 140Q120 156 136 140" fill="none" stroke="${GOLD}" stroke-width="2.5"/>`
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
  s += MO[c.mouth]().replace(/#8a3b3b/g, LIPS[c.lipC]).replace(/#7a2e3a/g, LIPS[c.lipC]);
  const bc = hijab || c.hair === 0 ? sh(sd, .3) : sh(hc, .1);
  s += EY[c.eyes](102, -1, sk, IRIS[c.eyeC]) + EY[c.eyes](138, 1, sk, IRIS[c.eyeC]) + BR[c.brows](102, 1, bc) + BR[c.brows](138, -1, bc);
  if (c.makeup === 1) s += L("M94 106L84 100M146 106L156 100", "#171217", 2.2);
  if (c.makeup === 2) s += L("M94 115Q102 122 110 115M130 115Q138 122 146 115", "#171217", 2.5);
  if (c.makeup === 3) s += `<path d="M92 104Q102 96 112 104M128 104Q138 96 148 104" fill="none" stroke="#bd8b9b" stroke-width="3" opacity=".8"/>`;
  if (c.makeup === 4) s += `<path d="M92 104Q102 98 112 104M128 104Q138 98 148 104" fill="none" stroke="#765344" stroke-width="3"/>`;
  if (c.makeup === 5) s += L("M92 105L100 101L108 105M132 105L140 101L148 105", "#8b5cf6", 2.4);
  if (c.makeup === 6) s += dot(110, 105, 1.5, "#fff") + dot(130, 105, 1.5, "#fff");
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
  { id: "skin", t: "Skin · 50 shades", pk: "skin", pal: SKIN, view: "head" },
  { id: "iris", t: "Eye colour", pk: "eyeC", pal: IRIS, view: "eyes" },
  { id: "lips", t: "Lip shade", pk: "lipC", pal: LIPS, view: "mouth" },
  { id: "makeup", t: "Makeup", k: "makeup", view: "eyes" },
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
.avs-fig{position:absolute;inset:48px 0 0}.avs-fig svg,.avs-fig canvas{width:100%;height:100%;display:block}.avs-fig canvas{touch-action:none;outline:0}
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
  let threeState = null, threeLoading = false, threeFailed = false;
  async function ensure3D() {
    if (threeState || threeLoading || threeFailed) return;
    threeLoading = true;
    try {
      const THREE = await import("https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js");
      const host = $(".avs-fig"); host.innerHTML = "";
      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.setSize(host.clientWidth, host.clientHeight);
      renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
      renderer.domElement.setAttribute("aria-label", "Interactive 3D avatar preview. Drag to rotate."); host.appendChild(renderer.domElement);
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(32, host.clientWidth / host.clientHeight, .1, 100); camera.position.set(0, 1.65, 7.8);
      scene.add(new THREE.HemisphereLight(0xffffff, 0x8b7890, 2.1));
      const key = new THREE.DirectionalLight(0xffffff, 3.1); key.position.set(-3, 5, 5); scene.add(key);
      const rim = new THREE.DirectionalLight(0xb8c8ff, 2.2); rim.position.set(3, 3, -4); scene.add(rim);
      const fill = new THREE.PointLight(0xffd6bd, 65, 12); fill.position.set(2, 1, 4); scene.add(fill);
      const root = new THREE.Group(); scene.add(root);
      const mat = (color, roughness=.58, metalness=0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
      const sph = (parent, color, pos, scale, seg=32) => { const m=new THREE.Mesh(new THREE.SphereGeometry(1,seg,seg),mat(color)); m.position.set(...pos); m.scale.set(...scale); parent.add(m); return m; };
      const cyl = (parent,color,pos,r1,r2,h) => { const m=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,32),mat(color));m.position.set(...pos);parent.add(m);return m; };
      const build = cfg => {
        scene.background = new THREE.Color(BG[cfg.bg] || BG[0]);
        while(root.children.length) { const obj=root.children.pop(); obj.traverse?.(x=>{x.geometry?.dispose?.(); if(Array.isArray(x.material))x.material.forEach(m=>m.dispose());else x.material?.dispose?.();}); }
        const skin=SKIN[cfg.skin]||SKIN[20], hair=HAIRC[cfg.hairC]||HAIRC[0], shirt=CL[cfg.dress?cfg.dressC:cfg.topC]||"#5266a8", pants=CL[cfg.botC]||"#29364b", dark=mat(hair), skinMat=mat(skin,.48), cloth=mat(shirt,.82), trouser=mat(pants,.88), white=mat("#fff",.25), iris=mat("#3b2417",.25), accent=mat(GOLD,.25,.65);
        const limb=(a,b,r,material)=>{const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),d=new THREE.Vector3().subVectors(B,A);const mesh=new THREE.Mesh(new THREE.CylinderGeometry(r*.82,r,d.length(),24),material);mesh.position.copy(A).add(B).multiplyScalar(.5);mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());root.add(mesh);return mesh;};
        // Rounded stylized body, shoulders, arms and legs
        sph(root,shirt,[0,.55,0],[.72,.83,.38]); sph(root,skin,[0,1.12,0],[.25,.34,.23]);
        limb([-.48,.85,0],[-.68,-.05,.02],.17,skinMat); limb([.48,.85,0],[.68,-.05,.02],.17,skinMat);
        sph(root,skin,[-.68,-.08,.02],[.18,.2,.17]); sph(root,skin,[.68,-.08,.02],[.18,.2,.17]);
        limb([-.25,-.05,0],[-.28,-1.05,0],.22,trouser); limb([.25,-.05,0],[.28,-1.05,0],.22,trouser);
        sph(root,"#f4f0eb",[-.28,-1.12,.08],[.25,.13,.38]); sph(root,"#f4f0eb",[.28,-1.12,.08],[.25,.13,.38]);
        // Neck and oversized friendly head
        cyl(root,skin,[0,1.32,0],.19,.22,.32); sph(root,skin,[0,2.05,0],[.83,.96,.72]);
        // ears
        sph(root,skin,[-.81,1.98,0],[.16,.23,.15]); sph(root,skin,[.81,1.98,0],[.16,.23,.15]);
        // ears details, cheeks, nose
        sph(root,"#ed9a91",[-.38,1.78,.59],[.19,.11,.045]); sph(root,"#ed9a91",[.38,1.78,.59],[.19,.11,.045]);
        sph(root,skin,[0,1.87,.69],[.12,.17,.12]);
        // eyes and brows on front of head
        for(const x of [-.31,.31]) { sph(root,"#fff",[x,2.13,.625],[.19,.23,.09]); sph(root,"#38251e",[x,2.12,.71],[.105,.14,.055]); sph(root,"#fff",[x-.035,2.18,.76],[.035,.045,.02]); sph(root,hair,[x,2.39,.62],[.22,.055,.07]); }
        // smile
        const smile=new THREE.Mesh(new THREE.TorusGeometry(.19,.025,8,32,Math.PI),mat("#8a3b3b")); smile.position.set(0,1.62,.68); smile.rotation.z=Math.PI; root.add(smile);
        // Sculpted hair cap and style-specific volume
        sph(root,hair,[0,2.73,-.02],[.84,.42,.72]);
        const hairStyle=cfg.hair||0;
        if(hairStyle>=3) { for(let i=0;i<7;i++){const x=-.68+i*.22;sph(root,hair,[x,2.57,.24],[.16,.34,.2]);} }
        if(hairStyle>=7) { sph(root,hair,[-.68,1.95,-.08],[.22,.95,.25]); sph(root,hair,[.68,1.95,-.08],[.22,.95,.25]); }
        if(cfg.beard) sph(root,hair,[0,1.45,.55],[.48,.25,.2]);
        // Clothing layers and visible garment accents
        if(cfg.dress) { sph(root,shirt,[0,.05,.02],[.78,.9,.43]); } else { sph(root,shirt,[0,.55,.01],[.74,.8,.42]); }
        if(cfg.outer) { const jacket=mat(CL[cfg.outerC]); sph(root,CL[cfg.outerC],[-.48,.55,.05],[.22,.75,.43]); sph(root,CL[cfg.outerC],[.48,.55,.05],[.22,.75,.43]); }
        if(cfg.glasses) { for(const x of [-.31,.31]) {const ring=new THREE.Mesh(new THREE.TorusGeometry(.2,.025,8,32),mat("#25232a",.25,.3));ring.position.set(x,2.13,.73);root.add(ring);} }
        if(cfg.acc===1||cfg.acc===2) { for(const x of [-.9,.9]) {const e=new THREE.Mesh(new THREE.TorusGeometry(.12,.035,8,24),accent);e.position.set(x,1.86,0);root.add(e);} }
        if(cfg.acc===3) {const chain=new THREE.Mesh(new THREE.TorusGeometry(.36,.025,8,48,Math.PI),accent);chain.position.set(0,1.04,.35);chain.rotation.x=Math.PI/2;root.add(chain);}
        if(cfg.acc===4||cfg.acc===5) sph(root,cfg.acc===4?"#171717":"#d83a2e",[0,2.88,.55],[.07,.07,.035]);
        if(cfg.hat===1) {cyl(root,CL[cfg.hatC],[0,3.02,0],.55,.55,.18);sph(root,CL[cfg.hatC],[0,3.12,0],[.48,.25,.48]);}
        root.rotation.y = threeState?.rotation ?? -.12;
      };
      const state={THREE,renderer,scene,camera,root,build,rotation:-.12,drag:false,lastX:0,raf:0,host}; threeState=state; build(c);
      const render=()=>{if(!threeState)return;renderer.render(scene,camera);state.raf=requestAnimationFrame(render);};render();
      let down=false; renderer.domElement.addEventListener("pointerdown",e=>{down=true;state.lastX=e.clientX;renderer.domElement.setPointerCapture(e.pointerId);});
      renderer.domElement.addEventListener("pointermove",e=>{if(!down)return;state.rotation+=(e.clientX-state.lastX)*.012;state.lastX=e.clientX;root.rotation.y=state.rotation;});
      renderer.domElement.addEventListener("pointerup",()=>down=false); renderer.domElement.addEventListener("pointercancel",()=>down=false);
      if(typeof ResizeObserver!=="undefined"){state.ro=new ResizeObserver(()=>{if(!threeState)return;const w=host.clientWidth,h=host.clientHeight;renderer.setSize(w,h);camera.aspect=w/Math.max(h,1);camera.updateProjectionMatrix();});state.ro.observe(host);}
    } catch(err) { threeFailed=true; $(".avs-fig").innerHTML=fullSvg(c); console.warn("3D avatar renderer unavailable; using preview fallback",err); }
    finally { threeLoading=false; }
  }
  async function capture3D() {
    if (!threeState && !threeFailed) await ensure3D();
    if (!threeState) return null;
    threeState.renderer.render(threeState.scene, threeState.camera);
    const source = threeState.renderer.domElement, size = Math.min(source.width, source.height);
    const canvas = document.createElement("canvas"); canvas.width = canvas.height = 256;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(source, (source.width-size)/2, (source.height-size)/2, size, size, 0, 0, 256, 256);
    return canvas.toDataURL("image/png");
  }
  function drawFigure() {
    $(".avs-stage").style.background = `radial-gradient(circle at 50% 40%, ${tn(BG[c.bg], .45)}, ${BG[c.bg]})`;
    if(threeState) threeState.build(c); else if(!threeFailed) ensure3D(); else $(".avs-fig").innerHTML=fullSvg(c);
  }
  function drawTabs() { $(".avs-tabs").innerHTML = CATS.map(x => `<button type="button" data-a="tab" data-id="${x.id}" class="${x.id === cat ? "on" : ""}">${x.t}</button>`).join(""); }
  function drawBody() {
    const k = CATS.find(x => x.id === cat), top = grid.scrollTop;
    $(".avs-sw").style.display = k.pal ? "flex" : "none";
    $(".avs-sw").innerHTML = k.pal ? k.pal.map((col, i) => `<button type="button" data-a="col" data-i="${i}" class="${c[k.pk] === i ? "on" : ""}" style="background:${col}" aria-label="${k.id === "skin" ? SKIN_NAMES[i] : `Colour ${i + 1}`}" title="${k.id === "skin" ? SKIN_NAMES[i] : `Colour ${i + 1}`}"></button>`).join("") : "";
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
  function close(force) { if (!force && dirty && !confirm("Discard your changes?")) return; if(threeState){cancelAnimationFrame(threeState.raf);threeState.ro?.disconnect();threeState.renderer.dispose();threeState=null;} document.body.style.overflow = prevOv; document.removeEventListener("keydown", onKey); ov.remove(); }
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
      try { const preview3D = await capture3D(); await save(c, preview3D); close(true); } catch (err) { busy = false; b.disabled = false; b.textContent = "Save"; alert((err && err.message) || "Could not save. Try again."); }
    }
  });
  drawFigure(); drawTabs(); drawBody();
}

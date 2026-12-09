/* Gyaan Hub - full-body avatar studio (phone-style editor: stage on top, bottom sheet with Fashion / Wardrobe / Avatar).
   All art is our own flat SVG drawing (no external service, works offline).
   openStudio({ cfg, gender, save(cfg) })  -> save() is called when the user presses Save.
   fullSvg(cfg, { view:[x,y,w,h], size, bg })  -> SVG string of the avatar. */

const SKIN = ["#ffe0c7", "#f5cba7", "#e0ac7e", "#c68642", "#a0643a", "#6f4326"];
const HAIRC = ["#1b1b1b", "#4a2c1a", "#7b4a26", "#d9b35b", "#a8431f", "#9aa0a6", "#2f5fd0", "#e0559b"];
const CLOTH = ["#f4f4f5", "#15181d", "#c8202f", "#2f6fed", "#9dbbdc", "#2fa36b", "#f2b01e", "#8b5cf6", "#ec7ab8", "#8a5a3b", "#9aa0a6", "#f6e7a3"];
/* backdrop: [stage centre, stage edge, floor, solid colour used behind the saved photo] */
const BG = [["#fdfdfe", "#c9ccd3", "#eceef1", "#dfe2e7"], ["#f4faff", "#a9cdf2", "#e2effb", "#cfe8ff"], ["#fff8f2", "#f1c3a6", "#fbe9dd", "#ffe3d1"], ["#f7fff3", "#b5dca5", "#e6f5df", "#e1f5d8"],
  ["#fcf6ff", "#d3aef0", "#f1e4fa", "#f3dcff"], ["#fffdf0", "#efd96b", "#faf1c4", "#fff3b8"], ["#fff6f8", "#f2a9bd", "#fbe4ea", "#ffd1dc"], ["#f2fffd", "#83d5cc", "#d9f4f0", "#c9f2ee"]];

export const NAMES = {
  hair: ["Short", "Side part", "Spiky", "Curly", "Long", "Bob", "Bun", "Ponytail", "Buzz", "Bald"],
  eyes: ["Round", "Happy", "Sleepy"], brows: ["Normal", "Thick", "Raised"], mouth: ["Smile", "Grin", "Open", "Calm"],
  beard: ["None", "Stubble", "Goatee", "Full beard"], gear: ["None", "Glasses", "Sunglasses", "Headphones"],
  hat: ["None", "Cap", "Beanie", "Bucket hat"], top: ["T-shirt", "Long sleeve", "Hoodie", "Half-zip", "Polo", "Tank top"],
  outer: ["None", "Puffer vest", "Jacket", "Blazer", "Cardigan"], bottom: ["Wide jeans", "Slim jeans", "Shorts", "Joggers", "Skirt"],
  dress: ["None", "Sundress", "Long dress", "Shirt dress"], shoes: ["Sneakers", "Boots", "Loafers", "High-tops"], bag: ["None", "Backpack", "Tote bag", "Crossbody"]
};

export const DEFAULT = { kind: "full", skin: 1, hair: 1, hairC: 1, eyes: 0, brows: 0, mouth: 0, beard: 0, gear: 0, bg: 0,
  hat: 1, hatC: 2, top: 3, topC: 0, outer: 1, outerC: 2, bottom: 0, botC: 4, dress: 0, dressC: 8, shoes: 0, shoeC: 0, bag: 1, bagC: 11 };
const MAX = { skin: 6, hair: 10, hairC: 8, eyes: 3, brows: 3, mouth: 4, beard: 4, gear: 4, bg: 8, hat: 4, hatC: 12, top: 6, topC: 12, outer: 5, outerC: 12, bottom: 5, botC: 12, dress: 4, dressC: 12, shoes: 4, shoeC: 12, bag: 4, bagC: 12 };

export function norm(c) {
  const o = Object.assign({}, DEFAULT, c && c.kind === "full" ? c : {});
  for (const k in MAX) { const v = +o[k]; o[k] = Number.isFinite(v) && v >= 0 && v < MAX[k] ? Math.floor(v) : DEFAULT[k]; }
  o.kind = "full"; return o;
}
const pick = n => Math.floor(Math.random() * n);
export function randomFull(gender) {
  const f = gender === "Female", m = gender === "Male";
  const o = Object.assign({}, DEFAULT, {
    skin: pick(6), hair: f ? [4, 5, 6, 7, 1][pick(5)] : m ? [0, 1, 2, 8, 3][pick(5)] : pick(10), hairC: pick(8), eyes: pick(3), brows: pick(3), mouth: pick(4),
    beard: m && pick(4) === 0 ? 1 + pick(3) : 0, gear: pick(5) === 0 ? 1 + pick(3) : 0, bg: pick(8),
    hat: pick(3) === 0 ? 1 + pick(3) : 0, hatC: pick(12), top: pick(6), topC: pick(12), outer: pick(2) ? 0 : 1 + pick(4), outerC: pick(12),
    bottom: f ? pick(5) : pick(4), botC: pick(12), dress: f && pick(3) === 0 ? 1 + pick(3) : 0, dressC: pick(12), shoes: pick(4), shoeC: pick(12), bag: pick(3) === 0 ? 1 + pick(3) : 0, bagC: pick(12)
  });
  return norm(o);
}

const shade = (hex, k) => "#" + [1, 3, 5].map(i => Math.round(parseInt(hex.substr(i, 2), 16) * (1 - k)).toString(16).padStart(2, "0")).join("");
const tint = (hex, k) => "#" + [1, 3, 5].map(i => { const v = parseInt(hex.substr(i, 2), 16); return Math.round(v + (255 - v) * k).toString(16).padStart(2, "0"); }).join("");
const lum = hex => (0.299 * parseInt(hex.substr(1, 2), 16) + 0.587 * parseInt(hex.substr(3, 2), 16) + 0.114 * parseInt(hex.substr(5, 2), 16)) / 255;
const mirror = s => `<g transform="translate(300 0) scale(-1 1)">${s}</g>`;
const both = s => s + mirror(s);
const mixHex = (a, b, t) => "#" + [1, 3, 5].map(i => { const x = parseInt(a.substr(i, 2), 16), y = parseInt(b.substr(i, 2), 16); return Math.round(x + (y - x) * t).toString(16).padStart(2, "0"); }).join("");
/* "live" mode: skin colours come from CSS variables on the <svg>, so the stage can fade between skin tones without redrawing anything */
let LIVE = false;
const skinC = c => LIVE ? "var(--av-sk)" : SKIN[c.skin];
const skinD = c => LIVE ? "var(--av-sk2)" : shade(SKIN[c.skin], .14);
const INK = "#2b2230";
const HT = "translate(150 160) scale(1.7) translate(-100 -92)";

/* ---------- head (drawn in a 200x200 local space, then scaled) ---------- */
function hairBack(c) {
  const hc = HAIRC[c.hairC], h = c.hair; let s = "";
  if (h === 4) s = `<path d="M56 80C44 140 50 170 62 180L138 180C150 170 156 140 144 80Z" fill="${hc}"/>`;
  if (h === 5) s = `<path d="M54 70C44 118 54 136 62 138L138 138C146 136 156 118 146 70Z" fill="${hc}"/>`;
  if (h === 7) s = `<path d="M138 80C170 92 172 136 150 156C154 126 148 104 138 92Z" fill="${hc}"/>`;
  return s ? `<g transform="${HT}">${s}</g>` : "";
}
function hatSvg(c) {
  const col = CLOTH[c.hatC], dk = shade(col, .2);
  if (c.hat === 1) return `<path d="M57 76C52 22 148 22 143 76Q100 66 57 76Z" fill="${col}"/><path d="M100 38V68" stroke="${dk}" stroke-width="2" opacity=".6"/><path d="M82 41Q76 56 73 70M118 41Q124 56 127 70" stroke="${dk}" stroke-width="1.6" fill="none" opacity=".5"/><circle cx="100" cy="37" r="3.2" fill="${dk}"/><path d="M54 74Q100 62 146 74Q148 80 142 80Q100 70 58 80Q52 80 54 74Z" fill="${dk}"/><path d="M62 78Q100 68 138 78Q100 74 62 78Z" fill="${shade(col, .35)}" opacity=".5"/>`;
  if (c.hat === 2) return `<path d="M58 80C52 26 148 26 142 80Z" fill="${col}"/><path d="M57 66H143V84Q100 90 57 84Z" fill="${dk}"/><path d="M68 68V86M80 69V88M92 70V89M104 70V89M116 69V88M128 68V86" stroke="${shade(col, .38)}" stroke-width="1.6" opacity=".55"/>`;
  if (c.hat === 3) return `<path d="M64 72C62 36 138 36 136 72Z" fill="${col}"/><path d="M62 62Q100 68 138 62" stroke="${dk}" stroke-width="3" fill="none"/><path d="M44 74Q100 56 156 74Q160 84 100 82Q40 84 44 74Z" fill="${dk}"/><path d="M52 75Q100 62 148 75Q100 70 52 75Z" fill="${tint(col, .25)}" opacity=".6"/>`;
  return "";
}
function headFront(c) {
  const sk = skinC(c), dk = skinD(c), hc = HAIRC[c.hairC], h = c.hair, hat = c.hat; let front = "";
  const cap = `<path d="M60 86C56 50 80 38 100 38C122 38 144 50 140 86C132 66 118 60 100 60C82 60 68 66 60 86Z" fill="${hc}"/>`;
  if (hat) { if (h !== 8 && h !== 9) front = `<path d="M62 90C62 72 76 68 100 70C124 68 138 72 138 90C128 80 114 76 100 78C86 76 72 80 62 90Z" fill="${hc}"/>`; }
  else {
    if ([0, 4, 5, 6, 7].includes(h)) front = cap;
    if (h === 1) front = `<path d="M60 90C54 50 86 36 106 38C132 40 146 60 140 90C128 62 108 54 82 62C72 66 64 76 60 90Z" fill="${hc}"/>`;
    if (h === 2) front = `<path d="M58 88L54 56L72 64L76 38L92 54L102 32L112 54L128 38L130 64L146 56L142 88C132 66 118 62 100 62C82 62 68 66 58 88Z" fill="${hc}"/>`;
    if (h === 3) front = [[66, 66], [84, 52], [108, 50], [128, 60], [138, 78], [62, 84], [100, 46]].map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="15" fill="${hc}"/>`).join("");
    if (h === 6) front = cap + `<circle cx="100" cy="30" r="15" fill="${hc}"/>`;
    if (h === 8) front = `<path d="M60 84C60 54 80 46 100 46C120 46 140 54 140 84C130 68 118 64 100 64C82 64 70 68 60 84Z" fill="${hc}" opacity=".85"/>`;
  }
  const ears = `<circle cx="60" cy="98" r="8" fill="${sk}"/><circle cx="140" cy="98" r="8" fill="${sk}"/>`;
  const face = `<ellipse cx="100" cy="92" rx="40" ry="46" fill="${sk}"/>`;
  const eyeY = 96;
  const eyes = [84, 116].map(x => {
    const s = x < 100 ? -1 : 1;
    if (c.eyes === 1) return `<path d="M${x - 8} ${eyeY + 3}Q${x} ${eyeY - 8} ${x + 8} ${eyeY + 3}" stroke="${INK}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`;
    let e = `<ellipse cx="${x}" cy="${eyeY}" rx="7" ry="6.6" fill="#fff"/><circle cx="${x}" cy="${eyeY + .6}" r="4" fill="${INK}"/><circle cx="${x + 1.5}" cy="${eyeY - 1}" r="1.3" fill="#fff"/>`;
    if (c.eyes === 2) e += `<path d="M${x - 8} ${eyeY - 7}H${x + 8}V${eyeY - 1}H${x - 8}Z" fill="${sk}"/><path d="M${x - 8} ${eyeY - 1}H${x + 8}" stroke="${INK}" stroke-width="2.2"/>`;
    else e += `<path d="M${x - 8} ${eyeY - 2.5}Q${x} ${eyeY - 9} ${x + 8} ${eyeY - 2.5}" stroke="${INK}" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M${x + s * 7.5} ${eyeY - 3}l${s * 4} -3M${x + s * 6.5} ${eyeY - 5}l${s * 3} -4" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/>`;
    return e;
  }).join("");
  const bw = c.brows === 1 ? 5 : 3, by = c.brows === 2 ? 77 : 83;
  const brows = [[76, 92], [108, 124]].map(p => `<path d="M${p[0]} ${by + 2}Q${(p[0] + p[1]) / 2} ${by - 4} ${p[1]} ${by + 2}" stroke="${hc}" stroke-width="${bw}" fill="none" stroke-linecap="round"/>`).join("");
  const mouth = [`<path d="M86 118Q100 130 114 118" stroke="#8a3b3b" stroke-width="3.5" fill="none" stroke-linecap="round"/>`,
    `<path d="M84 116Q100 136 116 116Z" fill="#fff" stroke="#8a3b3b" stroke-width="3" stroke-linejoin="round"/>`,
    `<path d="M88 117Q100 136 112 117Z" fill="#8a3b3b"/><path d="M92 125Q100 130 108 125" stroke="#e8808a" stroke-width="3" fill="none"/>`,
    `<path d="M90 122H110" stroke="#8a3b3b" stroke-width="3.5" stroke-linecap="round"/>`][c.mouth] || "";
  const beard = [``, `<path d="M60 96C58 128 76 148 100 148C124 148 142 128 140 96C136 108 128 112 100 112C72 112 64 108 60 96Z" fill="${hc}" opacity=".3"/>`,
    `<path d="M88 133Q100 152 112 133Q100 138 88 133Z" fill="${hc}"/><path d="M86 113Q100 107 114 113Q107 117 100 115Q93 117 86 113Z" fill="${hc}"/>`,
    `<path fill-rule="evenodd" d="M60 96C58 128 76 148 100 148C124 148 142 128 140 96C136 108 128 112 100 112C72 112 64 108 60 96ZM84 123a16 8 0 1 0 32 0a16 8 0 1 0 -32 0Z" fill="${hc}"/>`][c.beard] || "";
  const gear = c.gear === 1 ? `<g stroke="${INK}" stroke-width="3" fill="rgba(255,255,255,.18)"><circle cx="84" cy="96" r="12"/><circle cx="116" cy="96" r="12"/><path d="M96 96H104" fill="none"/></g>` :
    c.gear === 2 ? `<g fill="${INK}"><rect x="70" y="86" width="26" height="18" rx="7"/><rect x="104" y="86" width="26" height="18" rx="7"/><rect x="95" y="91" width="10" height="3"/></g>` : "";
  const phones = c.gear === 3 ? `<path d="M58 92C58 38 142 38 142 92" stroke="#333" stroke-width="6" fill="none"/><rect x="50" y="84" width="14" height="26" rx="6" fill="#444"/><rect x="136" y="84" width="14" height="26" rx="6" fill="#444"/>` : "";
  return `<g transform="${HT}">${ears}${face}${front}<circle cx="74" cy="110" r="6" fill="#ff7b8a" opacity=".22"/><circle cx="126" cy="110" r="6" fill="#ff7b8a" opacity=".22"/>${brows}${eyes}<path d="M100 100Q95 112 100 114" stroke="${dk}" stroke-width="3" fill="none" stroke-linecap="round"/>${beard}${mouth}${gear}${hatSvg(c)}${phones}</g>`;
}

/* ---------- body parts (300 x 600 space, figure centred on x=150, left side drawn then mirrored) ---------- */
const ARM = "M106 262Q88 300 90 326Q88 360 87 380";
const sleeveLong = (col, w = 25) => `<path d="${ARM}" stroke="${col}" stroke-width="${w}" fill="none" stroke-linecap="round"/><rect x="${87 - w / 2 - 1}" y="376" width="${w + 2}" height="13" rx="2" fill="${shade(col, .1)}"/>`;
const sleeveShort = col => `<path d="M106 262Q94 285 92 308" stroke="${col}" stroke-width="26" fill="none" stroke-linecap="round"/><path d="M80 312Q92 318 104 312" stroke="${shade(col, .22)}" stroke-width="3" fill="none"/>`;

function legsSkin(sk) { return both(`<path d="M110 326L148 326L146 558L114 558Z" fill="${sk}"/>`); }
function shoesSvg(c) {
  const col = CLOTH[c.shoeC], acc = lum(col) > .6 ? "#2a2c33" : "#f3f3f5", dk = shade(col, .3); let L = "";
  if (c.shoes === 0) L = `<path d="M86 552H147V576Q147 584 138 584H90Q80 584 80 574Q80 562 86 552Z" fill="${col}"/><path d="M80 574H147V584H90Q80 584 80 574Z" fill="${acc}"/><path d="M96 568Q116 560 136 568" stroke="${acc}" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M118 554l6 8M110 554l6 8" stroke="${acc}" stroke-width="2" stroke-linecap="round"/>`;
  if (c.shoes === 1) L = `<path d="M95 514H147V576Q147 584 138 584H90Q80 584 80 574Q80 564 90 558Z" fill="${col}"/><path d="M80 574H147V584H90Q80 584 80 574Z" fill="#26272c"/><path d="M95 514H147V524H95Z" fill="${dk}"/><path d="M100 540H146" stroke="${dk}" stroke-width="2"/>`;
  if (c.shoes === 2) L = `<path d="M84 566Q92 556 120 556H147V576Q147 583 138 583H90Q80 583 80 574Q80 570 84 566Z" fill="${col}"/><path d="M80 575H147V583H90Q80 583 80 575Z" fill="#26272c"/><path d="M104 560Q118 566 134 560" stroke="${dk}" stroke-width="2.4" fill="none"/>`;
  if (c.shoes === 3) L = `<path d="M94 522H147V576Q147 584 138 584H90Q80 584 80 574Q80 564 92 558Z" fill="${col}"/><path d="M80 572H147V584H90Q80 584 80 574Z" fill="#f3f3f5"/><path d="M80 566Q82 558 96 558L104 572H80Z" fill="${tint(col, .45)}"/><path d="M100 530H146M100 538H146M100 546H146" stroke="${acc}" stroke-width="2" opacity=".6"/>`;
  return both(L);
}
function bottomSvg(c) {
  const col = CLOTH[c.botC], dk = shade(col, .16), b = c.bottom; let s = "";
  if (b === 4) return `<path d="M103 326H197L218 442Q150 456 82 442Z" fill="${col}"/><path d="M122 330L112 448M150 330V452M178 330L188 448" stroke="${dk}" stroke-width="2" opacity=".55"/><rect x="101" y="322" width="98" height="14" rx="5" fill="${dk}"/>`;
  if (b === 0) s = `<path d="M102 326H150L149 552H84C90 470 96 400 102 326Z" fill="${col}"/><path d="M118 410L112 548" stroke="${dk}" stroke-width="2" opacity=".5"/><path d="M86 540H149" stroke="${dk}" stroke-width="2" opacity=".6"/>`;
  if (b === 1) s = `<path d="M104 326H150L148 552H110C108 470 104 400 104 326Z" fill="${col}"/><path d="M126 410L124 548" stroke="${dk}" stroke-width="2" opacity=".5"/>`;
  if (b === 2) s = `<path d="M102 326H150L149 432L96 432Z" fill="${col}"/><path d="M98 424H149" stroke="${dk}" stroke-width="2" opacity=".6"/>`;
  if (b === 3) s = `<path d="M102 326H150L148 540H106C112 470 98 400 102 326Z" fill="${col}"/><path d="M104 538H148V556H107Z" fill="${dk}"/>`;
  return both(s) + `<rect x="101" y="322" width="98" height="14" rx="5" fill="${dk}"/><path d="M150 336V372" stroke="${dk}" stroke-width="2" opacity=".6"/>` + (b === 0 || b === 1 ? `<path d="M110 344Q122 352 134 344" stroke="${dk}" stroke-width="2" fill="none" opacity=".6"/>` + `<path d="M166 344Q178 352 190 344" stroke="${dk}" stroke-width="2" fill="none" opacity=".6"/>` : "");
}
const TORSO = "M104 254C122 244 178 244 196 254L195 342C172 350 128 350 105 342Z";
function topSvg(c) {
  const col = CLOTH[c.topC], dk = shade(col, .16), t = c.top, sk2 = skinD(c); let back = "", out = "";
  if (t === 0 || t === 4) out += both(sleeveShort(col)); else if (t !== 5) out += both(sleeveLong(col));
  out += t === 5 ? `<path d="M114 252L128 252Q150 284 172 252L186 252L190 342Q150 350 110 342Z" fill="${col}"/>` : `<path d="${TORSO}" fill="${col}"/>`;
  if (t === 0 || t === 1) out += `<path d="M127 247Q150 274 173 247Z" fill="${sk2}"/><path d="M127 247Q150 274 173 247" stroke="${dk}" stroke-width="4" fill="none"/>`;
  if (t === 1) out += `<path d="M106 338Q150 348 194 338" stroke="${dk}" stroke-width="3" fill="none" opacity=".6"/>`;
  if (t === 2) {
    back = `<path d="M108 252Q150 222 192 252L194 270Q150 296 106 270Z" fill="${dk}"/>`;
    out += `<path d="M126 247Q150 276 174 247Z" fill="${sk2}"/><path d="M126 247Q150 276 174 247" stroke="${dk}" stroke-width="5" fill="none"/><path d="M140 268V302M160 268V302" stroke="${tint(col, .55)}" stroke-width="3" stroke-linecap="round"/><path d="M116 318Q150 306 184 318L188 342Q150 350 112 342Z" fill="${dk}" opacity=".55"/>`;
  }
  if (t === 3) out += `<path d="M124 240Q150 250 176 240L178 262Q150 276 122 262Z" fill="${dk}"/><path d="M124 240Q150 250 176 240" stroke="${shade(col, .3)}" stroke-width="2" fill="none"/><path d="M150 266V316" stroke="${shade(col, .45)}" stroke-width="2.4"/><rect x="147" y="312" width="6" height="10" rx="2" fill="${shade(col, .45)}"/><path d="M106 338Q150 348 194 338" stroke="${dk}" stroke-width="3" fill="none" opacity=".6"/>`;
  if (t === 4) out += `<path d="M126 246L150 276L136 250Z" fill="${tint(col, .3)}" stroke="${dk}" stroke-width="2"/><path d="M174 246L150 276L164 250Z" fill="${tint(col, .3)}" stroke="${dk}" stroke-width="2"/><path d="M150 276V316" stroke="${dk}" stroke-width="2"/><circle cx="150" cy="288" r="2" fill="${dk}"/><circle cx="150" cy="303" r="2" fill="${dk}"/>`;
  if (t === 5) out += `<path d="M126 252Q150 282 174 252" stroke="${dk}" stroke-width="3" fill="none"/>`;
  return { back, out };
}
function dressSvg(c) {
  const col = CLOTH[c.dressC], dk = shade(col, .16), d = c.dress, sk2 = skinD(c);
  if (d === 1) return `<path d="M118 252L126 252Q150 286 174 252L182 252L192 336C214 380 224 420 228 456Q150 474 72 456C76 420 86 380 108 336Z" fill="${col}"/><path d="M108 336Q150 346 192 336" stroke="${dk}" stroke-width="3" fill="none"/><path d="M82 448Q150 466 218 448" stroke="${dk}" stroke-width="2.4" fill="none" opacity=".6"/>`;
  if (d === 2) return `<path d="M118 252L126 252Q150 286 174 252L182 252L192 336C216 390 230 450 236 516Q150 534 64 516C70 450 84 390 108 336Z" fill="${col}"/><path d="M108 336Q150 346 192 336" stroke="${dk}" stroke-width="3" fill="none"/><path d="M126 360L108 508M150 352V526M174 360L192 508" stroke="${dk}" stroke-width="2" opacity=".35"/>`;
  return both(sleeveShort(col)) + `<path d="M104 254C122 244 178 244 196 254L196 340C216 380 222 420 226 446Q150 462 74 446C78 420 84 380 104 340Z" fill="${col}"/><path d="M127 247Q150 270 173 247Z" fill="${sk2}"/><path d="M126 246L150 274L136 250ZM174 246L150 274L164 250Z" fill="${tint(col, .3)}" stroke="${dk}" stroke-width="2"/><path d="M150 274V440" stroke="${dk}" stroke-width="2"/><path d="M104 338Q150 348 196 338" stroke="${dk}" stroke-width="6" fill="none"/>` + [292, 316, 366, 392, 418].map(y => `<circle cx="150" cy="${y}" r="2" fill="${dk}"/>`).join("");
}
function outerSvg(c) {
  const o = c.outer; if (!o) return ""; const col = CLOTH[c.outerC], dk = shade(col, .2); let L = "", sl = "", extra = "";
  if (o === 1) {
    L = `<path d="M101 258C106 249 118 246 128 247L150 276L150 352C130 357 112 353 103 346Z" fill="${col}"/><path d="M103 282Q126 289 150 282M103 308Q126 315 150 308M104 332Q126 339 150 332" stroke="${shade(col, .24)}" stroke-width="2" fill="none"/><path d="M120 243Q134 243 150 268L150 284L123 256Q117 250 120 243Z" fill="${shade(col, .08)}"/>`;
    extra = `<path d="M150 276V352" stroke="${shade(col, .5)}" stroke-width="2.6"/><rect x="148" y="284" width="5" height="9" rx="2" fill="${shade(col, .5)}"/>`;
  }
  if (o === 2) {
    L = `<path d="M101 258C106 249 118 246 126 246L150 262L150 342L150 354C130 358 112 354 103 348Z" fill="${col}"/><path d="M103 340Q126 348 150 342V354C130 358 112 354 103 348Z" fill="${dk}"/><path d="M124 240Q138 242 150 262L150 272Q134 264 121 252Z" fill="${shade(col, .1)}"/>`;
    sl = both(sleeveLong(col, 28)); extra = `<path d="M150 262V354" stroke="${shade(col, .5)}" stroke-width="2.6"/><rect x="148" y="268" width="5" height="9" rx="2" fill="${shade(col, .5)}"/>`;
  }
  if (o === 3) {
    L = `<path d="M100 258C105 249 118 246 128 247L150 330L150 374C130 380 112 376 102 368Z" fill="${col}"/><path d="M124 246L150 322L138 326L114 262Z" fill="${tint(col, .12)}" stroke="${dk}" stroke-width="1.6"/><path d="M112 362H128" stroke="${dk}" stroke-width="2.4" stroke-linecap="round"/>`;
    sl = both(sleeveLong(col, 28)); extra = `<circle cx="146" cy="346" r="2.6" fill="${dk}"/><circle cx="146" cy="361" r="2.6" fill="${dk}"/>`;
  }
  if (o === 4) {
    L = `<path d="M101 258C106 249 118 246 128 247L150 292L150 362C130 366 112 362 102 356Z" fill="${col}"/><path d="M104 348Q126 356 150 352V362C130 366 112 362 102 356Z" fill="${dk}"/><path d="M128 247L150 292V362" stroke="${dk}" stroke-width="3" fill="none"/>`;
    sl = both(sleeveLong(col, 28)); extra = `<circle cx="160" cy="306" r="2.6" fill="${dk}"/><circle cx="160" cy="326" r="2.6" fill="${dk}"/><circle cx="160" cy="346" r="2.6" fill="${dk}"/>`;
  }
  return sl + both(L) + extra;
}
function bagBack(c) { return c.bag === 1 ? `<rect x="93" y="258" width="114" height="104" rx="24" fill="${shade(CLOTH[c.bagC], .18)}"/>` : ""; }
function bagFront(c) {
  const b = c.bag; if (!b) return ""; const col = CLOTH[c.bagC], dk = shade(col, .22);
  if (b === 1) return both(`<path d="M114 252C109 290 111 322 115 350" stroke="${col}" stroke-width="12" fill="none" stroke-linecap="round"/><path d="M114 252C109 290 111 322 115 350" stroke="${dk}" stroke-width="1.5" fill="none" stroke-dasharray="3 5" opacity=".6"/><rect x="109" y="318" width="11" height="8" rx="2" fill="${dk}"/>`);
  if (b === 2) return `<path d="M207 430C207 386 245 386 245 430" stroke="${dk}" stroke-width="5" fill="none" stroke-linecap="round"/><rect x="194" y="424" width="64" height="76" rx="5" fill="${col}"/><path d="M194 436H258" stroke="${dk}" stroke-width="2" opacity=".5"/>`;
  return `<path d="M110 250L192 344" stroke="${dk}" stroke-width="8" stroke-linecap="round"/><path d="M110 250L192 344" stroke="${col}" stroke-width="5" stroke-linecap="round"/><rect x="176" y="334" width="42" height="36" rx="9" fill="${col}" stroke="${dk}" stroke-width="2"/><path d="M178 346H216" stroke="${dk}" stroke-width="2"/><circle cx="197" cy="350" r="2.6" fill="${dk}"/>`;
}

export function fullSvg(cfg, o = {}) {
  LIVE = !!o.live;
  try { return fullSvgInner(cfg, o); } finally { LIVE = false; }
}
function fullSvgInner(cfg, o) {
  const c = norm(cfg), hex = o.skinHex || SKIN[c.skin], sk = skinC(c), sk2 = skinD(c);
  const view = o.view || [0, 40, 300, 520], sz = o.size ? ` width="${o.size}" height="${o.size}"` : "";
  let s = "";
  if (o.bg) s += `<rect x="${view[0] - 50}" y="${view[1] - 50}" width="${view[2] + 100}" height="${view[3] + 100}" fill="${BG[c.bg][3]}"/>`;
  s += `<ellipse cx="150" cy="540" rx="84" ry="8" fill="rgba(0,0,0,.14)"/>`;
  s += hairBack(c) + bagBack(c);
  s += `<g transform="translate(0 326) scale(1 .82) translate(0 -326)">` + legsSkin(sk) + shoesSvg(c) + (c.dress ? "" : bottomSvg(c)) + `</g>`;
  s += `<rect x="134" y="200" width="32" height="60" rx="10" fill="${sk2}"/><path d="${TORSO}" fill="${sk}"/>`;
  s += both(`<path d="${ARM}" stroke="${sk}" stroke-width="17" fill="none" stroke-linecap="round"/><path d="M76 380Q71 414 82 424Q96 430 99 410L98 380Z" fill="${sk}"/><ellipse cx="98" cy="402" rx="4" ry="9" fill="${sk2}"/>`);
  if (c.dress) s += dressSvg(c); else { const t = topSvg(c); s += t.back + t.out; }
  s += outerSvg(c) + bagFront(c);
  s += headFront(c);
  const vars = o.live ? ` style="--av-sk:${hex};--av-sk2:${shade(hex, .14)}"` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${view.join(" ")}"${sz}${vars}>${s}</svg>`;
}

/* ---------- editor UI ---------- */
const I = {
  bolt: '<path d="M13.5 2 4.5 13.5h6L9.5 22l10-12.5h-6.4z" fill="currentColor"/>',
  hanger: '<path d="M12 8.6a2.6 2.6 0 1 0-2.6-2.6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M12 8.6V10.4L20.6 15.6a1.7 1.7 0 0 1-.9 3.1H4.3a1.7 1.7 0 0 1-.9-3.1L12 10.4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/>',
  shirt: '<path d="M8.4 3 2.8 6.6l2.4 4.2 2.3-1V21h9V9.8l2.3 1 2.4-4.2L15.6 3c-.7 1.7-2 2.6-3.6 2.6S9.1 4.7 8.4 3z" fill="currentColor"/>',
  pants: '<path d="M6.5 3h11l1.2 18.5h-5.3L12 11.5l-1.4 10H5.3z" fill="currentColor"/>',
  dress: '<path d="M8.6 2h2l1.4 4 1.4-4h2l-.8 7L20 22H4l5.4-13z" fill="currentColor"/>',
  shoe: '<path d="M2.5 15c3.2 0 4.2-3.2 4.2-6.2l3.2 2.2c1.1 1 3 2 5.2 2.2 3.2.5 6.4 1 6.4 4v2H2.5z" fill="currentColor"/>',
  bag: '<rect x="3.5" y="9" width="17" height="12.5" rx="3" fill="currentColor"/><path d="M8 9V7a4 4 0 0 1 8 0v2" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
  jacket: '<path d="M9 3 3.6 5.6 2 20.5h5.2L8 12.5h8l.8 8h5.2L20.4 5.6 15 3l-3 4.4z" fill="currentColor"/>',
  hat: '<path d="M4 15.5c0-5 3.2-8.5 8-8.5s8 3.5 8 8.5z" fill="currentColor"/><path d="M2 17.5h20v2.2H2z" fill="currentColor"/>',
  drop: '<path d="M12 2.5s7 7 7 12.2a7 7 0 0 1-14 0C5 9.5 12 2.5 12 2.5z" fill="currentColor"/>',
  hair: '<path d="M4 15C4 8 7.5 3.5 12 3.5S20 8 20 15c-2-3.4-5-4.8-8-4.8S6 11.6 4 15z" fill="currentColor"/><path d="M5 18.5c2-1.6 4.4-2.4 7-2.4s5 .8 7 2.4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
  eye: '<path d="M2 12s3.8-6.5 10-6.5S22 12 22 12s-3.8 6.5-10 6.5S2 12 2 12z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><circle cx="12" cy="12" r="3.2" fill="currentColor"/>',
  brow: '<path d="M3 13c3.4-5.4 9.6-6.6 18-2.6" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round"/>',
  mouth: '<path d="M4 9.5c3.6 8.5 12.4 8.5 16 0z" fill="currentColor"/>',
  beard: '<path d="M4.5 8c0 10 3 14 7.5 14s7.5-4 7.5-14c-1.6 3.2-4.4 4-7.5 4S6.1 11.2 4.5 8z" fill="currentColor"/>',
  glasses: '<circle cx="6.8" cy="14" r="4.2" fill="none" stroke="currentColor" stroke-width="2.4"/><circle cx="17.2" cy="14" r="4.2" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M11 13.4h2M2.6 12.5 4 7M21.4 12.5 20 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
  bg: '<rect x="3" y="4" width="18" height="16" rx="3.5" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="m4 17 5-5 4 4 3-3 4 4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><circle cx="16" cy="9" r="1.8" fill="currentColor"/>',
  store: '<path d="M3 9.5 4.8 4h14.4L21 9.5v1a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0zM5 13.6V20h14v-6.4M10 20v-4.4h4V20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>',
  heart: '<path d="M12 20.5s-8-4.8-8-11A4.6 4.6 0 0 1 12 6.6a4.6 4.6 0 0 1 8 2.9c0 6.2-8 11-8 11z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/>',
  heartplus: '<path d="M12 20.5s-8-4.8-8-11A4.6 4.6 0 0 1 12 6.6a4.6 4.6 0 0 1 8 2.9c0 6.2-8 11-8 11z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><path d="M12 10v5M9.5 12.5h5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  person: '<circle cx="11" cy="8" r="4" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M3.5 20c.6-4 3.5-6 7.5-6 1.2 0 2.3.2 3.2.6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="m14.6 20.4.7-2.8 5-5a1.4 1.4 0 0 1 2 2l-5 5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  x: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/>',
  undo: '<path d="M9 14 4 9l5-5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M4.5 9H15a5.5 5.5 0 0 1 0 11h-3" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>',
  redo: '<path d="m15 14 5-5-5-5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M19.5 9H9a5.5 5.5 0 0 0 0 11h3" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>',
  chev: '<path d="m6 9 6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>',
  none: '<circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="m6 6 12 12" stroke="currentColor" stroke-width="2.4"/>',
  snow: '<path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9M9.5 4.5 12 7l2.5-2.5M9.5 19.5 12 17l2.5 2.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
  smile: '<path d="M5 4h14a2.5 2.5 0 0 1 2.5 2.5v8A2.5 2.5 0 0 1 19 17h-5l-4 4v-4H5a2.5 2.5 0 0 1-2.5-2.5v-8A2.5 2.5 0 0 1 5 4z" fill="currentColor"/><circle cx="9" cy="9.4" r="1.3" fill="#fff"/><circle cx="15" cy="9.4" r="1.3" fill="#fff"/><path d="M8.8 12.6c1.8 1.8 4.6 1.8 6.4 0" stroke="#fff" stroke-width="1.6" fill="none" stroke-linecap="round"/>',
  gem: '<path d="M6.5 4h11l4 5.5L12 21 2.5 9.5z" fill="currentColor"/><path d="M2.5 9.5h19M9 4l-2 5.5L12 21l5-11.5L15 4" stroke="#fff" stroke-width="1.3" fill="none" stroke-linejoin="round" opacity=".75"/>',
  sun: '<circle cx="12" cy="12" r="4.4" fill="currentColor"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
  shuffle: '<path d="M3 7h3.5c5 0 5.5 10 10.5 10H21M3 17h3.5c1.7 0 2.8-.9 3.7-2.2M21 7h-4c-1.8 0-3 1-3.9 2.3M18.5 4.5 21 7l-2.5 2.5M18.5 14.5 21 17l-2.5 2.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>'
};
const ico = (n, s = 26) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" aria-hidden="true">${I[n]}</svg>`;

/* item categories: key = config field, ck = its colour field, view = thumbnail crop */
const VIEWS = { full: [-60, 40, 420, 525], head: [66, 60, 168, 210], face: [76, 116, 148, 185], torso: [62, 232, 176, 220], dress: [30, 235, 240, 300], bottom: [50, 310, 200, 250], feet: [70, 372, 160, 200], bag: [0, 170, 300, 375] };
const CATS = {
  outfits: { title: "Outfits" },
  top: { key: "top", ck: "topC", view: "torso", title: "Tops", clearDress: 1 },
  bottom: { key: "bottom", ck: "botC", view: "bottom", title: "Bottoms", clearDress: 1 },
  dress: { key: "dress", ck: "dressC", view: "dress", title: "Dresses", none: 1 },
  shoes: { key: "shoes", ck: "shoeC", view: "feet", title: "Shoes" },
  bag: { key: "bag", ck: "bagC", view: "bag", title: "Bags", none: 1 },
  outer: { key: "outer", ck: "outerC", view: "torso", title: "Outerwear", none: 1 },
  hat: { key: "hat", ck: "hatC", view: "head", title: "Hats", none: 1 },
  hair: { key: "hair", ck: "hairC", view: "head", title: "Hair", pal: HAIRC },
  eyes: { key: "eyes", view: "face", title: "Eyes" }, brows: { key: "brows", view: "face", title: "Brows" }, mouth: { key: "mouth", view: "face", title: "Mouth" },
  beard: { key: "beard", view: "face", title: "Beard", none: 1 }, gear: { key: "gear", view: "face", title: "Extras", none: 1 }
};
const FCATS = [["feat", "bolt", "Featured", 0], ["outfits", "hanger", "Outfits", 1], ["top", "shirt", "Tops", 1], ["bottom", "pants", "Bottoms", 1], ["dress", "dress", "Dresses", 0], ["shoes", "shoe", "Shoes", 1], ["bag", "bag", "Bags", 0], ["outer", "jacket", "Outerwear", 1], ["hat", "hat", "Hats", 0]];
const ACATS = [["skin", "drop", "Skin"], ["hair", "hair", "Hair"], ["eyes", "eye", "Eyes"], ["brows", "brow", "Brows"], ["mouth", "mouth", "Mouth"], ["beard", "beard", "Beard"], ["gear", "glasses", "Extras"], ["bg", "bg", "Backdrop"]];

const LOOKS = {
  street: { name: "Street", hat: 1, hatC: 2, top: 3, topC: 0, outer: 1, outerC: 2, bottom: 0, botC: 4, dress: 0, shoes: 0, shoeC: 0, bag: 1, bagC: 11 },
  festive: { name: "Festive", hat: 2, hatC: 2, top: 1, topC: 0, outer: 4, outerC: 5, bottom: 1, botC: 1, dress: 0, shoes: 1, shoeC: 9, bag: 0 },
  classic: { name: "Classic", hat: 0, top: 4, topC: 0, outer: 3, outerC: 1, bottom: 1, botC: 1, dress: 0, shoes: 2, shoeC: 9, bag: 0 },
  sport: { name: "Sport", hat: 1, hatC: 3, top: 2, topC: 10, outer: 0, bottom: 3, botC: 1, dress: 0, shoes: 3, shoeC: 0, bag: 3, bagC: 1 },
  summer: { name: "Summer", hat: 3, hatC: 11, top: 0, topC: 0, outer: 0, bottom: 2, botC: 4, dress: 0, shoes: 0, shoeC: 0, bag: 2, bagC: 8 },
  party: { name: "Party", hat: 0, dress: 1, dressC: 8, outer: 0, shoes: 2, shoeC: 1, bag: 3, bagC: 1 },
  cozy: { name: "Cozy", hat: 2, hatC: 7, top: 2, topC: 10, outer: 0, bottom: 3, botC: 10, dress: 0, shoes: 0, shoeC: 0, bag: 0 },
  night: { name: "Night out", hat: 0, top: 1, topC: 1, outer: 2, outerC: 1, bottom: 1, botC: 1, dress: 0, shoes: 1, shoeC: 1, bag: 0 }
};
const SUIT = { hat: 0, top: 0, topC: 0, outer: 3, bottom: 0, dress: 0, shoes: 0, shoeC: 0, bag: 0 };
const SUITS = [{ name: "Black suit", p: { ...SUIT, outerC: 1, botC: 1 } }, { name: "Grey suit", p: { ...SUIT, outerC: 10, botC: 10 } }, { name: "Blue suit", p: { ...SUIT, outerC: 3, botC: 3 } }, { name: "Cream suit", p: { ...SUIT, outerC: 11, botC: 11 } }, { name: "Green suit", p: { ...SUIT, outerC: 5, botC: 5 } }, { name: "Red suit", p: { ...SUIT, outerC: 2, botC: 2, top: 4, topC: 1 } }];
const TREND = [
  { name: "White sweater", p: { top: 1, topC: 0, dress: 0 }, v: "torso" }, { name: "Dark shades", p: { gear: 2 }, v: "face" }, { name: "Tote bag", p: { bag: 2, bagC: 0 }, v: "bag" },
  { name: "Bucket hat", p: { hat: 3, hatC: 1 }, v: "head" }, { name: "Denim jacket", p: { outer: 2, outerC: 4 }, v: "torso" }, { name: "High-tops", p: { shoes: 3, shoeC: 0 }, v: "feet" }];
const CHIPS = [["shuffle", "Shuffle", "#15171c", "shuffle"], ["festive", "Festive", "#e0245e", "snow"], ["street", "Street", "#1fb36b", "smile"], ["classic", "Classic", "#0e4a35", "gem"], ["sport", "Sport", "#2f6fed", "bolt"], ["summer", "Summer", "#f2a01e", "sun"], ["party", "Party", "#c04bd8", "gem"], ["cozy", "Cozy", "#8a5a3b", "snow"]];

const CSS = `
.avs{position:fixed;inset:0;z-index:99999;background:#0d0e11;display:flex;justify-content:center;font-family:"Avenir Next",Avenir,-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif;color:#15171c;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none}
.avs *{box-sizing:border-box}.avs button{font:inherit;color:inherit;cursor:pointer}.avs button:focus-visible{outline:2px solid #1a8cff;outline-offset:2px}
.avs-app{position:relative;width:100%;max-width:460px;height:100%;display:flex;flex-direction:column;background:#eceef1;overflow:hidden}
.avs-stage{position:relative;flex:1;min-height:150px;overflow:hidden}
.avs-floor{position:absolute;left:0;right:0;bottom:0;height:36%}
.avs-fig{position:absolute;left:0;right:0;top:56px;bottom:6px;display:flex;justify-content:center}
.avs-fig svg{height:100%;width:auto;max-width:100%;display:block}
.avs-x{position:absolute;left:14px;top:calc(14px + env(safe-area-inset-top,0px));width:38px;height:38px;border-radius:50%;background:rgba(98,100,106,.92);border:0;display:grid;place-items:center;color:#fff;padding:0}
.avs-save{position:absolute;right:14px;top:calc(14px + env(safe-area-inset-top,0px));height:38px;min-width:68px;padding:0 18px;border-radius:19px;background:#fff;border:0;font-weight:700;font-size:16px;box-shadow:0 1px 4px rgba(0,0,0,.12)}
.avs-save:disabled{opacity:.7}
.avs-ur{position:absolute;left:14px;bottom:14px;display:flex;gap:2px;border-radius:12px;overflow:hidden}
.avs-ur button{width:48px;height:40px;border:0;background:rgba(70,73,80,.82);color:#fff;display:grid;place-items:center;padding:0}
.avs-ur button:disabled{background:rgba(150,154,162,.5);color:rgba(255,255,255,.7);cursor:default}
.avs-sheet{position:relative;flex:none;height:52%;background:#f6f7f9;border-radius:26px 26px 0 0;box-shadow:0 -4px 24px rgba(0,0,0,.13);display:flex;flex-direction:column;transition:height .25s ease}
.avs.ex .avs-sheet{height:80%}
.avs-hw{flex:none;padding:9px 0 5px;touch-action:none;cursor:grab}.avs-h{width:54px;height:5px;border-radius:3px;background:#cdd0d6;margin:0 auto}
.avs-mt{display:flex;flex:none;border-bottom:1px solid #e1e3e7}
.avs-mt button{flex:1;background:none;border:0;padding:4px 0 8px;display:flex;flex-direction:column;align-items:center;gap:3px;font-size:13.5px;font-weight:500;color:#6d727c}
.avs-mt button.on{color:#111;font-weight:700}
.avs-cr{display:flex;overflow-x:auto;flex:none;border-bottom:1px solid #e1e3e7;scrollbar-width:none}.avs-cr::-webkit-scrollbar{display:none}
.avs-cr button{position:relative;flex:1 0 12.5%;min-width:46px;height:56px;background:none;border:0;border-bottom:3px solid transparent;color:#a9aeb7;display:grid;place-items:center;padding:0}
.avs-cr button.on{color:#15171c;border-bottom-color:#15171c}
.avs-cr .dot{position:absolute;left:50%;bottom:6px;width:7px;height:7px;margin-left:-3.5px;border-radius:50%;background:#1a8cff}
.avs-b{flex:1;overflow-y:auto;padding:14px 16px calc(28px + env(safe-area-inset-bottom,0px));background:#fafafb;overscroll-behavior:contain}
.avs-chips{display:flex;gap:10px;overflow-x:auto;margin:0 -16px 6px;padding:2px 16px 4px;scrollbar-width:none}.avs-chips::-webkit-scrollbar{display:none}
.avs-chip{flex:none;display:flex;align-items:center;gap:10px;background:#fff;border:0;border-radius:14px;padding:6px 16px 6px 6px;font-size:15.5px;font-weight:600;white-space:nowrap;box-shadow:0 1px 3px rgba(0,0,0,.07)}
.avs-chip i{width:38px;height:38px;border-radius:9px;display:grid;place-items:center;color:#fff}
.avs-t{font-size:19px;font-weight:500;margin:16px 0 12px}
.avs-more{width:100%;height:44px;border-radius:22px;background:#e8eaee;border:0;font-size:17px;font-weight:600;display:flex;gap:10px;justify-content:center;align-items:center;margin:0 0 4px}
.avs-more svg{transition:transform .2s}.avs-more.up svg{transform:rotate(180deg)}
.avs-g{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:0 0 12px}
.avs-c{position:relative;aspect-ratio:4/5;background:#eceef1;border-radius:16px;border:0;overflow:hidden;padding:0;display:block}
.avs-c svg{width:100%;height:100%;display:block}
.avs-c.on{outline:3px solid #15171c;outline-offset:-3px}
.avs-c .nn{position:absolute;inset:0;display:grid;place-items:center;color:#a2a7b0}.avs-c .nn svg{width:34px;height:34px}.avs-c .nn svg{width:34px;height:34px}
.avs-l{position:absolute;left:0;right:0;bottom:0;padding:14px 4px 6px;font-size:11.5px;font-weight:700;color:#555c67;text-align:center;background:linear-gradient(rgba(236,238,241,0),rgba(236,238,241,.96) 62%)}
.avs-x2{position:absolute;right:6px;top:6px;width:26px;height:26px;border-radius:50%;background:rgba(21,23,28,.7);color:#fff;border:0;display:grid;place-items:center;padding:0}
.avs-sw{display:flex;gap:11px;flex-wrap:wrap;margin:2px 0 16px;padding:3px}
.avs-sw button{width:34px;height:34px;border-radius:50%;border:1px solid rgba(0,0,0,.16);padding:0;touch-action:manipulation;transition:transform .18s cubic-bezier(.3,1.5,.5,1),box-shadow .2s ease}
.avs-sw button:active{transform:scale(.86)}
.avs-sw button.on{box-shadow:0 0 0 2.5px #fafafb,0 0 0 5px #15171c;transform:scale(1.08)}
.avs-sub{font-size:13px;color:#6d727c;margin:0 0 10px}
.avs-empty{text-align:center;color:#6d727c;font-size:14.5px;padding:26px 10px;line-height:1.5}
.avs-add{width:100%;height:46px;border-radius:23px;background:#15171c;color:#fff;border:0;font-size:16px;font-weight:700;display:flex;gap:9px;justify-content:center;align-items:center;margin:0 0 16px}
.avs-toast{position:absolute;left:50%;top:70px;transform:translateX(-50%);background:#15171c;color:#fff;padding:9px 16px;border-radius:20px;font-size:14px;opacity:0;pointer-events:none;transition:opacity .2s;white-space:nowrap;z-index:5}
.avs-toast.on{opacity:1}
`;

const WK = "gyaan_avwardrobe";
const loadW = () => { try { const a = JSON.parse(localStorage.getItem(WK) || "[]"); return Array.isArray(a) ? a.map(norm) : []; } catch (e) { return []; } };
const saveW = a => { try { localStorage.setItem(WK, JSON.stringify(a.slice(0, 24))); } catch (e) {} };
const esc = s => String(s).replace(/[&<>"]/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));

export function openStudio({ cfg, gender, save } = {}) {
  const old = document.getElementById("avs-root"); if (old) old.remove();
  const st = document.createElement("style"); st.textContent = CSS;
  let c = norm(cfg || Object.assign({}, DEFAULT, gender === "Female" ? { hair: 5 } : {}));
  let tab = "fashion", fcat = "feat", acat = "skin", dirty = false, saving = false;
  const exp = { suit: false, trend: false }, seen = new Set(["feat"]), un = [], re = [];
  const ov = document.createElement("div"); ov.className = "avs"; ov.id = "avs-root"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-label", "Avatar editor");
  ov.innerHTML = `<div class="avs-app"><div class="avs-stage"><div class="avs-floor"></div><div class="avs-fig"></div>
    <button type="button" class="avs-x" data-a="close" aria-label="Close">${ico("x", 20)}</button><button type="button" class="avs-save" data-a="save">Save</button>
    <div class="avs-ur"><button type="button" data-a="undo" aria-label="Undo">${ico("undo", 22)}</button><button type="button" data-a="redo" aria-label="Redo">${ico("redo", 22)}</button></div><div class="avs-toast"></div></div>
    <div class="avs-sheet"><div class="avs-hw" data-a="grip"><div class="avs-h"></div></div><div class="avs-mt"></div><div class="avs-cr"></div><div class="avs-b"></div></div></div>`;
  ov.appendChild(st);
  document.body.appendChild(ov);
  const prevOv = document.body.style.overflow; document.body.style.overflow = "hidden";
  const $ = s => ov.querySelector(s);
  let toastT = 0, shown = SKIN[c.skin], tw = 0;
  const calm = !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
  /* draw the figure; if the skin tone changed, fade the colour instead of jumping */
  function paintFigure() {
    const fig = $(".avs-fig"), target = SKIN[c.skin]; cancelAnimationFrame(tw);
    if (calm) shown = target;
    fig.innerHTML = fullSvg(c, { live: true, skinHex: shown });
    if (shown === target) return;
    const from = shown, t0 = performance.now(), D = 340;
    const step = now => {
      const p = Math.min(1, (now - t0) / D), e = 1 - Math.pow(1 - p, 3); shown = p >= 1 ? target : mixHex(from, target, e);
      const sv = fig.firstChild; if (sv) { sv.style.setProperty("--av-sk", shown); sv.style.setProperty("--av-sk2", shade(shown, .14)); }
      if (p < 1) tw = requestAnimationFrame(step);
    };
    tw = requestAnimationFrame(step);
  }
  const syncUR = () => { $(".avs-ur [data-a=undo]").disabled = !un.length; $(".avs-ur [data-a=redo]").disabled = !re.length; };
  /* skin tone tap: no rebuild of the sheet, no scroll jump - just fade the colour and move the ring */
  function pickSkin(i) {
    if (c.skin === i) return;
    un.push(JSON.stringify(c)); if (un.length > 60) un.shift(); re.length = 0; c.skin = i; dirty = true;
    paintFigure(); syncUR();
    ov.querySelectorAll('.avs-sw button[data-k="skin"]').forEach((b, j) => { b.classList.toggle("on", j === i); b.setAttribute("aria-pressed", j === i); });
  }
  function toast(m) { const t = $(".avs-toast"); t.textContent = m; t.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("on"), 2200); }
  function close(force) {
    if (!force && dirty && !confirm("Discard your changes?")) return;
    cancelAnimationFrame(tw); document.body.style.overflow = prevOv; document.removeEventListener("keydown", onKey); ov.remove();
  }
  function onKey(e) { if (e.key === "Escape") close(); }
  document.addEventListener("keydown", onKey);

  const same = p => Object.keys(p).every(k => c[k] === p[k]);
  function apply(p) {
    if (same(p)) return;
    un.push(JSON.stringify(c)); if (un.length > 60) un.shift(); re.length = 0; Object.assign(c, p); dirty = true; draw();
  }
  function setCfg(n) { un.push(JSON.stringify(c)); re.length = 0; c = norm(n); dirty = true; draw(); }
  const thumb = (p, view) => fullSvg(Object.assign({}, c, p), { view: VIEWS[view] });
  const card = (attrs, inner, label, on) => `<button type="button" class="avs-c${on ? " on" : ""}" ${attrs} aria-label="${esc(label)}" aria-pressed="${!!on}">${inner}<span class="avs-l">${esc(label)}</span></button>`;
  const swatches = (key, pal, cur, solid) => `<div class="avs-sw" role="group">${pal.map((col, i) => `<button type="button" data-a="col" data-k="${key}" data-i="${i}" class="${cur === i ? "on" : ""}" style="background:${solid ? solid[i] : col}" aria-label="Colour ${i + 1}" aria-pressed="${cur === i}"></button>`).join("")}</div>`;
  const more = (k, label) => `<button type="button" class="avs-more${exp[k] ? " up" : ""}" data-a="exp" data-k="${k}">${ico("chev", 20)}${exp[k] ? "View Less" : "View More"}</button>`;

  function pageItems(id) {
    const k = CATS[id], names = NAMES[k.key], isNone = k.none, cur = c[k.key]; let h = "";
    if (id === "hair") h += swatches("hairC", HAIRC, c.hairC);
    else if (k.ck && !(isNone && cur === 0)) h += swatches(k.ck, CLOTH, c[k.ck]);
    const dressOn = (id === "top" || id === "bottom") && c.dress > 0;
    h += `<div class="avs-g">` + names.map((n, i) => {
      const p = { [k.key]: i }; if (k.clearDress) p.dress = 0;
      const tp = id === "hair" ? { ...p, hat: 0 } : p;
      const on = cur === i && !dressOn;
      const inner = isNone && i === 0 ? `<span class="nn">${ico("none", 34)}</span>` : thumb(tp, k.view);
      return card(`data-a="item" data-c="${id}" data-i="${i}"`, inner, isNone && i === 0 ? "None" : n, on);
    }).join("") + `</div>`;
    return h;
  }
  function pageFeat() {
    let h = `<div class="avs-chips">` + CHIPS.map(ch => `<button type="button" class="avs-chip" data-a="look" data-k="${ch[0]}"><i style="background:${ch[2]}">${ico(ch[3], 22)}</i>${ch[1]}</button>`).join("") + `</div>`;
    h += `<div class="avs-t">Oversized Suiting</div>`;
    if (exp.suit) h += `<div class="avs-g">` + SUITS.map((s, i) => card(`data-a="patch" data-j="s${i}"`, thumb(s.p, "full"), s.name, same(s.p))).join("") + `</div>`;
    h += more("suit");
    h += `<div class="avs-t">Trending</div><div class="avs-g">` + TREND.slice(0, exp.trend ? 6 : 3).map((t, i) => card(`data-a="patch" data-j="t${i}"`, thumb(t.p, t.v), t.name, same(t.p))).join("") + `</div>`;
    h += more("trend");
    return h;
  }
  function pageOutfits() {
    const keys = Object.keys(LOOKS);
    return `<div class="avs-sub">Pick a complete look. Your face and hair stay the same.</div><div class="avs-g">` + keys.map(k => card(`data-a="look" data-k="${k}"`, thumb(LOOKS[k], "full"), LOOKS[k].name, same(LOOKS[k]))).join("") + `</div>`;
  }
  function pageWardrobe() {
    const w = loadW();
    let h = `<button type="button" class="avs-add" data-a="wsave">${ico("heartplus", 22)}Save current look</button>`;
    if (!w.length) return h + `<div class="avs-empty">Your saved looks will show up here.<br>Dress up your avatar, then tap "Save current look".</div>`;
    return h + `<div class="avs-g">` + w.map((x, i) => `<div style="position:relative">${card(`data-a="wload" data-i="${i}"`, fullSvg(x, { view: VIEWS.full }), "Look " + (i + 1), JSON.stringify(x) === JSON.stringify(c))}<button type="button" class="avs-x2" data-a="wdel" data-i="${i}" aria-label="Delete look ${i + 1}">${ico("x", 13)}</button></div>`).join("") + `</div>`;
  }
  function pageAvatar() {
    if (acat === "skin") return `<div class="avs-sub">Skin tone</div>` + swatches("skin", SKIN, c.skin);
    if (acat === "bg") return `<div class="avs-sub">Backdrop colour (also used behind your profile photo)</div>` + swatches("bg", BG.map(b => b[1]), c.bg, BG.map(b => b[3]));
    return pageItems(acat);
  }

  function draw() {
    paintFigure();
    const b = BG[c.bg], stg = $(".avs-stage");
    stg.style.background = `radial-gradient(ellipse 85% 62% at 50% 46%,${b[0]} 0%,${b[0]} 22%,${b[1]} 100%)`;
    $(".avs-floor").style.background = `linear-gradient(180deg,rgba(255,255,255,0) 0%,${b[2]} 55%,${b[2]} 100%)`;
    syncUR();
    const T = [["fashion", "store", "Fashion"], ["wardrobe", "heart", "Wardrobe"], ["avatar", "person", "Avatar"]];
    $(".avs-mt").innerHTML = T.map(t => `<button type="button" class="${tab === t[0] ? "on" : ""}" data-a="tab" data-k="${t[0]}" aria-pressed="${tab === t[0]}">${ico(t[1], 28)}${t[2]}</button>`).join("");
    const cr = $(".avs-cr");
    if (tab === "wardrobe") cr.style.display = "none"; else {
      cr.style.display = "";
      const list = tab === "fashion" ? FCATS : ACATS, cur = tab === "fashion" ? fcat : acat;
      cr.innerHTML = list.map(x => `<button type="button" class="${cur === x[0] ? "on" : ""}" data-a="cat" data-k="${x[0]}" aria-label="${x[2]}" aria-pressed="${cur === x[0]}">${ico(x[1], 30)}${tab === "fashion" && x[3] && !seen.has(x[0]) ? '<span class="dot"></span>' : ""}</button>`).join("");
    }
    const body = $(".avs-b"), keep = body.scrollTop;
    body.innerHTML = tab === "wardrobe" ? pageWardrobe() : tab === "avatar" ? pageAvatar() : fcat === "feat" ? pageFeat() : fcat === "outfits" ? pageOutfits() : pageItems(fcat);
    body.scrollTop = keep;
  }

  const patchById = j => j[0] === "s" ? SUITS[+j.slice(1)].p : TREND[+j.slice(1)].p;
  ov.addEventListener("click", async e => {
    const t = e.target.closest("[data-a]"); if (!t || !ov.contains(t)) return;
    const a = t.dataset.a, k = t.dataset.k, i = +t.dataset.i;
    if (a === "close") close();
    else if (a === "save") {
      if (saving) return; saving = true; t.disabled = true; t.textContent = "Saving...";
      try { await save(c); close(true); } catch (err) { saving = false; t.disabled = false; t.textContent = "Save"; toast("Could not save. Please try again."); }
    }
    else if (a === "undo" && un.length) { re.push(JSON.stringify(c)); c = norm(JSON.parse(un.pop())); draw(); }
    else if (a === "redo" && re.length) { un.push(JSON.stringify(c)); c = norm(JSON.parse(re.pop())); draw(); }
    else if (a === "tab") { tab = k; draw(); $(".avs-b").scrollTop = 0; }
    else if (a === "cat") { if (tab === "fashion") { fcat = k; seen.add(k); } else acat = k; draw(); $(".avs-b").scrollTop = 0; }
    else if (a === "exp") { exp[k] = !exp[k]; draw(); }
    else if (a === "col") { if (k === "skin") pickSkin(i); else apply({ [k]: i }); }
    else if (a === "item") { const cat = CATS[t.dataset.c], p = { [cat.key]: i }; if (cat.clearDress) p.dress = 0; apply(p); }
    else if (a === "patch") apply(patchById(t.dataset.j));
    else if (a === "look") { if (k === "shuffle") setCfg(Object.assign({}, c, (({ hair, hairC, eyes, brows, mouth, beard, gear, skin, bg, ...rest }) => rest)(randomFull(gender)))); else { const l = Object.assign({}, LOOKS[k]); delete l.name; apply(l); } }
    else if (a === "wsave") { const w = loadW(); if (w.some(x => JSON.stringify(x) === JSON.stringify(c))) toast("This look is already saved"); else { w.unshift(c); saveW(w); toast("Look saved"); draw(); } }
    else if (a === "wload") { const w = loadW(); if (w[i]) { setCfg(w[i]); toast("Look applied"); } }
    else if (a === "wdel") { e.stopPropagation(); const w = loadW(); w.splice(i, 1); saveW(w); draw(); }
  });
  /* drag the little handle (or tap it) to make the sheet taller / shorter */
  let y0 = null;
  const grip = $(".avs-hw");
  grip.addEventListener("pointerdown", e => { y0 = e.clientY; try { grip.setPointerCapture(e.pointerId); } catch (x) {} });
  grip.addEventListener("pointerup", e => { if (y0 === null) return; const d = e.clientY - y0; y0 = null; ov.classList.toggle("ex", d < -20 ? true : d > 20 ? false : !ov.classList.contains("ex")); });
  grip.addEventListener("pointercancel", () => { y0 = null; });
  draw();
  return { close };
}

/* Gyaan Hub - "This page sank" water scene for error.html / 404.html.
   Plain canvas, no libraries. Built to stay smooth on every device:
   - 60 Hz fixed physics step, rendering capped at DPR 2
   - quality drops by itself when frames get slow (fewer fish/particles, DPR 1)
   - pauses when the tab is hidden, static picture for "reduce motion"
   - touch + mouse dragging, shake (phones) or the Stir button

   import { mountWater } from "./error-water.js";
   const sea = mountWater(canvas, { digits: ["4","0","4"], getTop: () => px });   // returns { stir, enableMotion, still, relayout } */

export function mountWater(canvas, opts = {}) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const digits = (opts.digits || ["4", "0", "4"]).slice(0, 3);
  const getTop = opts.getTop || (() => 0);
  const still = !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
  const rnd = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const TAU = Math.PI * 2;
  const FONT = '"SF Pro Rounded",ui-rounded,system-ui,"Segoe UI",Roboto,Arial,sans-serif';

  let W = 0, H = 0, dpr = 1, q = 1, S = 100, surf = 0, sandH = 40, N = 2, gap = 1, time = 0;
  let hg = new Float32Array(2), vl = new Float32Array(2), ld = new Float32Array(2), rd = new Float32Array(2), ys = new Float32Array(2);
  let bodies = [], fish = [], weeds = [], bubbles = [], parts = [];
  const crab = { x: 0, dir: 1, pause: 0, hy: 0, hv: 0 };
  const ptr = { x: -999, y: -999, lx: 0, ly: 0, down: false, grab: null };
  let first = true, running = false, raf = 0;

  /* ---------- layout ---------- */
  function size() {
    const r = canvas.getBoundingClientRect();
    W = Math.max(200, r.width); H = Math.max(240, r.height);
    dpr = Math.min(window.devicePixelRatio || 1, q > 0.7 ? 2 : 1);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function build() {
    sandH = clamp(H * 0.08, 34, 70);
    const top = getTop();
    S = clamp(Math.min(W * 0.24, H * 0.3), 44, 210);
    const minDepth = 140 + sandH * 0.5;
    let s = top + S * 0.6 + 18;
    if (s > H - minDepth) { S = Math.max(40, (H - minDepth - top - 18) / 0.6); s = top + S * 0.6 + 18; }
    surf = Math.min(s, H - 110);

    const n = clamp(Math.round(W / 9), 40, 150);
    if (n !== N) { N = n; hg = new Float32Array(N); vl = new Float32Array(N); ld = new Float32Array(N); rd = new Float32Array(N); ys = new Float32Array(N); }
    gap = W / (N - 1);

    const step = S * 0.74;
    bodies = digits.map((ch, i) => {
      const hx = W / 2 + (i - 1) * step;
      return { ch, hx, x: hx, y: still || !first ? surf + S * 0.12 : surf - S * (1.7 + i * 0.35), vx: 0, vy: 0, a: 0, va: 0, px: hx, py: 0, grab: null };
    });

    const low = H - sandH - 14, high = surf + S * 0.55;
    const colors = ["#4aa8ff", "#e8f1ff", "#ff9a3d", "#7be0c3"];
    fish = Array.from({ length: W < 560 ? 4 : 7 }, (_, i) => {
      const sz = rnd(7, 12) * (S / 100 + 0.5);
      return { x: rnd(40, W - 40), y: rnd(high, Math.max(high + 1, low)), ty: rnd(high, Math.max(high + 1, low)), vx: (Math.random() < 0.5 ? -1 : 1) * rnd(0.35, 0.9), sz, ph: rnd(0, TAU), c: colors[i % colors.length] };
    });

    const wc = clamp(Math.round(W / 60), 5, 16), greens = ["#2f8f5b", "#3aa86a", "#1f7a55", "#58b878"];
    weeds = Array.from({ length: wc }, (_, i) => ({ x: (i + rnd(0.2, 0.8)) * (W / wc), h: rnd(0.2, 0.42) * (H - surf), w: rnd(4, 7), ph: rnd(0, TAU), c: greens[i % 4] }));
    bubbles = Array.from({ length: 12 }, () => ({ x: rnd(0, W), y: rnd(surf, H), r: rnd(1.5, 4), vy: rnd(0.25, 0.7), ph: rnd(0, TAU) }));
    crab.x = clamp(crab.x || W * 0.3, 40, W - 40);
    first = false;
  }

  /* ---------- water ---------- */
  function wy(x) {
    const f = clamp(x / gap, 0, N - 1), i = Math.floor(f), j = Math.min(i + 1, N - 1), t = f - i;
    return surf + hg[i] * (1 - t) + hg[j] * t + Math.sin(x * 0.02 + time * 0.035) * 1.4 + Math.sin(x * 0.008 - time * 0.021) * 2.2;
  }
  function splash(x, amt) {
    const i = Math.round(x / gap), a = clamp(amt, -40, 40);
    for (let k = -2; k <= 2; k++) { const j = i + k; if (j >= 0 && j < N) vl[j] += a * (1 - Math.abs(k) * 0.3); }
  }
  function burst(x, y, power) {
    const n = Math.min(Math.round(power * 1.4 * q), 22), max = 160 * q;
    for (let i = 0; i < n && parts.length < max; i++) parts.push({ x, y, vx: rnd(-2.2, 2.2), vy: -rnd(2, Math.min(9, power * 0.9 + 2)), l: 1, r: rnd(1, 2.8) });
  }
  function stir() {
    for (let i = 0; i < N; i++) vl[i] += Math.sin(i * 0.35) * 8 + rnd(-3, 3);
    for (const b of bodies) { if (b.grab) continue; b.vy -= rnd(6, 11); b.vx += rnd(-3, 3); b.va += rnd(-0.15, 0.15); }
    for (let k = 0; k < 4; k++) burst(rnd(W * 0.1, W * 0.9), surf, 8);
  }

  /* ---------- simulation (one 1/60 s step) ---------- */
  function update() {
    time++;
    for (let i = 0; i < N; i++) { vl[i] += -0.018 * hg[i] - 0.022 * vl[i]; hg[i] = clamp(hg[i] + vl[i], -S * 0.8, S * 0.8); }
    for (let p = 0; p < 3; p++) {
      for (let i = 0; i < N; i++) { ld[i] = i > 0 ? 0.2 * (hg[i] - hg[i - 1]) : 0; rd[i] = i < N - 1 ? 0.2 * (hg[i] - hg[i + 1]) : 0; }
      for (let i = 0; i < N; i++) {
        if (i > 0) { vl[i - 1] += ld[i]; hg[i - 1] += ld[i]; }
        if (i < N - 1) { vl[i + 1] += rd[i]; hg[i + 1] += rd[i]; }
      }
    }

    const floorY = H - sandH - S * 0.45;
    for (const b of bodies) {
      if (b.grab) {
        b.vx = b.vx * 0.6 + (b.x - b.px) * 0.4; b.vy = b.vy * 0.6 + (b.y - b.py) * 0.4; b.px = b.x; b.py = b.y;
        b.a += (clamp(b.vx * 0.02, -0.5, 0.5) - b.a) * 0.15; b.va = 0;
        continue;
      }
      const before = b.y - wy(b.x), dep = before;
      const sl = (wy(b.x + S * 0.3) - wy(b.x - S * 0.3)) / (S * 0.6);
      b.vy += 0.45;
      if (dep > 0) {
        b.vy -= dep * 0.035; b.vy *= 0.9; b.vx = b.vx * 0.95 + sl * 0.3;
        b.va += (Math.atan(sl) * 1.1 - b.a) * 0.06; b.va *= 0.9;
        vl[clamp(Math.round(b.x / gap), 0, N - 1)] += b.vy * 0.06;
      } else { b.vy *= 0.998; b.va *= 0.995; }
      b.vx += (b.hx - b.x) * 0.0006; b.vx *= 0.995;
      b.x = clamp(b.x + b.vx, S * 0.4, W - S * 0.4); b.y += b.vy; b.a += b.va;
      if (b.y > floorY) { b.y = floorY; b.vy *= -0.2; }
      if (before <= 0 && b.y - wy(b.x) > 0 && b.vy > 2) { splash(b.x, clamp(b.vy * 1.6 * (S / 100), 0, 36)); burst(b.x, wy(b.x), b.vy); }
    }

    const nf = Math.ceil(fish.length * q), low = H - sandH - 10;
    for (let i = 0; i < nf; i++) {
      const f = fish[i];
      f.x += f.vx; f.ph += 0.2;
      if (f.x < 30) f.vx = Math.abs(f.vx); else if (f.x > W - 30) f.vx = -Math.abs(f.vx);
      if (Math.random() < 0.003) f.ty = rnd(surf + S * 0.55, Math.max(surf + S * 0.56, low));
      f.y += (f.ty - f.y) * 0.01 + Math.sin(time * 0.03 + f.ph) * 0.12;
      const dx = f.x - ptr.x, dy = f.y - ptr.y, d = Math.hypot(dx, dy);
      if (d < 90 && d > 0.1) { f.x += (dx / d) * 1.6; f.y += (dy / d) * 1.2; f.vx = Math.sign(dx) * Math.abs(f.vx); }
      f.y = clamp(f.y, wy(f.x) + 22, low);
    }
    for (const b of bubbles) { b.y -= b.vy; b.x += Math.sin(time * 0.05 + b.ph) * 0.2; if (b.y < wy(b.x)) { b.y = H - sandH; b.x = rnd(0, W); } }
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i]; p.vy += 0.28; p.x += p.vx; p.y += p.vy; p.l -= 0.012;
      if (p.l <= 0 || (p.vy > 0 && p.y > wy(p.x))) { parts[i] = parts[parts.length - 1]; parts.pop(); }
    }

    if (crab.pause > 0) crab.pause--;
    else {
      crab.x += crab.dir * 0.45;
      if (crab.x < 40 || crab.x > W - 40) crab.dir *= -1;
      if (Math.random() < 0.004) crab.dir *= -1;
      if (Math.random() < 0.003) crab.pause = (60 + Math.random() * 100) | 0;
    }
    if (crab.hy > 0 || crab.hv > 0) { crab.hy = Math.max(0, crab.hy + crab.hv); crab.hv -= 0.55; if (crab.hy === 0) crab.hv = 0; }
  }

  /* ---------- drawing ---------- */
  function surfaceFill(style) {
    ctx.beginPath(); ctx.moveTo(0, H); ctx.lineTo(0, ys[0]);
    for (let i = 1; i < N; i++) ctx.lineTo(i * gap, ys[i]);
    ctx.lineTo(W, H); ctx.closePath(); ctx.fillStyle = style; ctx.fill();
  }

  function draw() {
    for (let i = 0; i < N; i++) ys[i] = wy(i * gap);
    let g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#090b13"); g.addColorStop(1, "#141b2e");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

    g = ctx.createLinearGradient(0, surf - 10, 0, H);
    g.addColorStop(0, "#17707a"); g.addColorStop(0.55, "#0c3f52"); g.addColorStop(1, "#061c29");
    surfaceFill(g);

    ctx.lineCap = "round";
    for (const w of weeds) {
      const base = H - sandH + 8, sw = Math.sin(time * 0.03 + w.ph) * w.h * 0.18;
      ctx.strokeStyle = w.c; ctx.lineWidth = w.w;
      ctx.beginPath(); ctx.moveTo(w.x, base);
      ctx.quadraticCurveTo(w.x + sw, base - w.h * 0.5, w.x + sw * 1.6, base - w.h); ctx.stroke();
    }

    const nf = Math.ceil(fish.length * q);
    for (let i = 0; i < nf; i++) {
      const f = fish[i], wag = Math.sin(f.ph * 1.6) * f.sz * 0.35, d = f.vx > 0 ? 1 : -1;
      ctx.save(); ctx.translate(f.x, f.y); ctx.scale(d, 1); ctx.fillStyle = f.c;
      ctx.beginPath(); ctx.ellipse(0, 0, f.sz, f.sz * 0.46, 0, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-f.sz * 0.8, 0); ctx.lineTo(-f.sz * 1.7, -f.sz * 0.55 + wag); ctx.lineTo(-f.sz * 1.7, f.sz * 0.55 + wag); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#06202c"; ctx.beginPath(); ctx.arc(f.sz * 0.5, -f.sz * 0.1, f.sz * 0.1, 0, TAU); ctx.fill();
      ctx.restore();
    }

    ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.lineWidth = 1;
    for (const b of bubbles) { ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, TAU); ctx.stroke(); }

    /* glass digits */
    ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.font = "900 " + S * 1.3 + "px " + FONT;
    for (const b of bodies) {
      ctx.save(); ctx.translate(b.x, b.y + S * 0.04); ctx.rotate(b.a);
      const gg = ctx.createLinearGradient(0, -S * 0.6, 0, S * 0.6);
      gg.addColorStop(0, "rgba(255,255,255,.96)"); gg.addColorStop(1, "rgba(165,225,245,.72)");
      ctx.shadowColor = "rgba(120,220,255,.45)"; ctx.shadowBlur = S * 0.18;
      ctx.fillStyle = gg; ctx.fillText(b.ch, 0, 0);
      ctx.shadowBlur = 0; ctx.lineWidth = Math.max(1.5, S * 0.025); ctx.strokeStyle = "rgba(255,255,255,.9)"; ctx.strokeText(b.ch, 0, 0);
      ctx.restore();
    }

    /* tint over everything below the surface */
    g = ctx.createLinearGradient(0, surf - 10, 0, H);
    g.addColorStop(0, "rgba(60,200,210,.30)"); g.addColorStop(1, "rgba(6,40,60,.55)");
    surfaceFill(g);
    ctx.strokeStyle = "rgba(200,255,250,.85)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, ys[0]); for (let i = 1; i < N; i++) ctx.lineTo(i * gap, ys[i]); ctx.stroke();

    /* sand */
    g = ctx.createLinearGradient(0, H - sandH, 0, H);
    g.addColorStop(0, "#cdb682"); g.addColorStop(1, "#7f6a42");
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, H);
    for (let x = 0; x <= W + 24; x += 24) ctx.lineTo(x, H - sandH + Math.sin(x * 0.03) * 4);
    ctx.lineTo(W, H); ctx.closePath(); ctx.fill();

    /* crab */
    const cs = clamp(S * 0.22, 14, 26) / 16;
    ctx.save(); ctx.translate(crab.x, H - sandH + 6 - crab.hy); ctx.scale(cs, cs);
    ctx.strokeStyle = "#c8402c"; ctx.lineWidth = 2.2;
    for (let k = 0; k < 3; k++) {
      const sw = crab.pause ? 0 : Math.sin(time * 0.25 + k) * 2;
      ctx.beginPath(); ctx.moveTo(-8, -2 + k * 2.5); ctx.lineTo(-18, 2 + k * 2.5 + sw); ctx.moveTo(8, -2 + k * 2.5); ctx.lineTo(18, 2 + k * 2.5 - sw); ctx.stroke();
    }
    ctx.fillStyle = "#e8553d"; ctx.beginPath(); ctx.ellipse(0, -4, 14, 9, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(-17, -14, 5, 0, TAU); ctx.arc(17, -14, 5, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-11, -9); ctx.lineTo(-16, -12); ctx.moveTo(11, -9); ctx.lineTo(16, -12); ctx.stroke();
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(-4, -13, 2.4, 0, TAU); ctx.arc(4, -13, 2.4, 0, TAU); ctx.fill();
    ctx.fillStyle = "#101010"; ctx.beginPath(); ctx.arc(-4, -13, 1.1, 0, TAU); ctx.arc(4, -13, 1.1, 0, TAU); ctx.fill();
    ctx.restore();

    for (const p of parts) { ctx.fillStyle = "rgba(255,255,255," + (p.l * 0.85).toFixed(2) + ")"; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, TAU); ctx.fill(); }
  }

  /* ---------- loop with automatic quality control ---------- */
  let last = 0, acc = 0, ema = 16, lastAdj = 0;
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(now - (last || now - 16), 50); last = now; acc += dt;
    let n = 0;
    while (acc >= 16.67 && n < 3) { update(); acc -= 16.67; n++; }
    if (n === 3) acc = 0;
    draw();
    ema = ema * 0.94 + dt * 0.06;
    if (ema > 27 && q > 0.45 && now - lastAdj > 1500) { q = Math.max(0.4, q - 0.3); lastAdj = now; ema = 16; size(); }
  }
  function start() { if (running || still) return; running = true; last = 0; raf = requestAnimationFrame(frame); }
  function stop() { running = false; cancelAnimationFrame(raf); }

  /* ---------- input ---------- */
  const pos = e => { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  canvas.addEventListener("pointerdown", e => {
    if (still) return;
    const p = pos(e); ptr.x = ptr.lx = p.x; ptr.y = ptr.ly = p.y; ptr.down = true;
    for (let i = bodies.length - 1; i >= 0; i--) {
      const b = bodies[i];
      if (Math.abs(p.x - b.x) < S * 0.42 && Math.abs(p.y - b.y) < S * 0.58) {
        b.grab = { dx: b.x - p.x, dy: b.y - p.y }; b.px = b.x; b.py = b.y; b.vx = b.vy = 0; ptr.grab = b;
        try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
        return;
      }
    }
    if (Math.abs(p.x - crab.x) < 28 && Math.abs(p.y - (H - sandH)) < 30) crab.hv = 7;
  });
  canvas.addEventListener("pointermove", e => {
    if (still) return;
    const p = pos(e), dx = p.x - ptr.lx, dy = p.y - ptr.ly;
    ptr.x = p.x; ptr.y = p.y; ptr.lx = p.x; ptr.ly = p.y;
    if (ptr.grab) {
      const b = ptr.grab;
      b.x = clamp(p.x + b.grab.dx, S * 0.3, W - S * 0.3); b.y = clamp(p.y + b.grab.dy, S * 0.3, H - sandH - S * 0.45);
    } else {
      const w = wy(p.x);
      if (p.y > w - 10 && p.y < w + S && (ptr.down || e.pointerType === "mouse")) {
        const sp = Math.hypot(dx, dy); if (sp > 1.5) splash(p.x, clamp(sp * 0.25, 0, 9) * (dy < 0 ? -1 : 1));
      }
    }
  });
  const release = e => {
    ptr.down = false;
    if (ptr.grab) { const b = ptr.grab; b.grab = null; b.vx = clamp(b.vx, -16, 16); b.vy = clamp(b.vy, -16, 16); ptr.grab = null; }
    if (e && e.pointerType !== "mouse") { ptr.x = ptr.y = -999; }
  };
  canvas.addEventListener("pointerup", release);
  canvas.addEventListener("pointercancel", release);
  canvas.addEventListener("pointerleave", e => { if (!ptr.grab) { ptr.x = ptr.y = -999; } });

  /* shake: Android listens straight away, iOS asks permission from a tap (enableMotion) */
  let lastShake = 0;
  const onMotion = e => {
    const a = e.accelerationIncludingGravity; if (!a) return;
    const m = Math.hypot(a.x || 0, a.y || 0, a.z || 0), now = performance.now();
    if (Math.abs(m - 9.8) > 14 && now - lastShake > 700) { lastShake = now; stir(); }
  };
  const needsPermission = typeof DeviceMotionEvent !== "undefined" && typeof DeviceMotionEvent.requestPermission === "function";
  if (!still && !needsPermission && "DeviceMotionEvent" in window) window.addEventListener("devicemotion", onMotion);
  async function enableMotion() {
    if (!needsPermission || still) return;
    try { if ((await DeviceMotionEvent.requestPermission()) === "granted") window.addEventListener("devicemotion", onMotion); } catch (_) {}
  }

  /* ---------- boot ---------- */
  function relayout() {
    size(); build();
    if (still) draw();
  }
  relayout();
  if ("ResizeObserver" in window) {
    let pend = 0;
    new ResizeObserver(() => { if (pend) return; pend = requestAnimationFrame(() => { pend = 0; relayout(); }); }).observe(canvas);
  } else window.addEventListener("resize", relayout);
  document.addEventListener("visibilitychange", () => (document.hidden ? stop() : start()));
  start();
  return { stir, enableMotion, still, relayout };
}

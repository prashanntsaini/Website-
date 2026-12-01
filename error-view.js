/* Gyaan Hub - "Something went wrong" view (all vector, no images).
   Used by error.html / 404.html and by any page that needs an inline failure state:

     import { renderError } from "./error-view.js?v=36";
     renderError(document.getElementById("feed"), {
       code: "NET",                       // short label shown in the chip (optional)
       title: "We lost the connection",   // optional
       text: "The feed could not be loaded.",   // optional
       onRetry: () => loadFeed(),         // adds a "Try again" button (optional)
       homeHref: "/",                     // adds a "Back to home" link (optional, set null to hide)
       compact: true                      // smaller version for use inside a card (optional)
     });

   Colours come from CSS variables (--ev-*) with built-in light and dark fallbacks, so it matches the site theme. */

const STYLE_ID = "ev-style";
const CSS = `
.ev{--ev-accent:var(--accent,#5a4bda);--ev-accent-d:var(--accent-d,#4a3cc4);--ev-yellow:var(--yellow,#ffc233);
  --ev-ink:#1b1f36;--ev-hole:#1b1f36;--ev-text:var(--text,#1b1f36);--ev-muted:var(--muted,#5d6584);--ev-card:var(--card,#fff);--ev-line:var(--border,#e2e5f1);
  display:flex;flex-direction:column;align-items:center;text-align:center;padding:28px 20px;max-width:440px;margin:0 auto;color:var(--ev-text)}
.ev svg{width:min(300px,78vw);height:auto;display:block;overflow:visible}
.ev.ev-compact svg{width:min(190px,60vw)}
.ev-chip{display:inline-flex;align-items:center;gap:8px;margin:0 0 18px;padding:5px 12px 5px 10px;border-radius:999px;border:1px dashed var(--ev-line);
  font:600 12px/1 system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:var(--ev-muted)}
.ev-chip i{width:8px;height:8px;border-radius:50%;background:var(--ev-yellow);box-shadow:0 0 0 3px rgba(255,194,51,.25)}
.ev h2{margin:20px 0 8px;font:800 26px/1.2 system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;color:#000}
[data-theme=dark] .ev h2.ev-main{color:#fff}
.ev.ev-compact h2{font-size:20px}
.ev p b{color:var(--ev-text)}
.ev p{margin:0 0 16px;font:400 15px/1.55 system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;color:var(--ev-muted);max-width:34ch}
.ev-actions{display:flex;flex-wrap:wrap;gap:10px;justify-content:center}
.ev-btn{appearance:none;border:1px solid var(--ev-line);background:var(--ev-card);color:var(--ev-text);cursor:pointer;text-decoration:none;
  padding:11px 20px;border-radius:12px;font:600 14px/1 system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;transition:transform .15s,box-shadow .15s,border-color .15s}
.ev-btn:hover{border-color:var(--ev-accent);transform:translateY(-1px)}
.ev-btn:focus-visible{outline:3px solid rgba(90,75,218,.45);outline-offset:2px}
.ev-btn.ev-primary{background:var(--ev-accent);border-color:var(--ev-accent);color:#fff;box-shadow:0 3px 0 var(--ev-accent-d)}
.ev-btn.ev-primary:hover{box-shadow:0 6px 14px rgba(90,75,218,.35)}
.ev-btn.ev-primary:active{transform:none;box-shadow:none}
/* artwork */
[data-theme=dark] .ev,html:not(.light)[data-theme=dark] .ev{--ev-hole:#9aa0c4}
.ev .ev-orbit{transform-origin:160px 120px;animation:ev-spin 40s linear infinite}
.ev .ev-plug{animation:ev-try 2.6s ease-in-out infinite}
.ev .ev-spark{transform-origin:150px 122px;animation:ev-flick 1.3s steps(1,end) infinite}
.ev .ev-badge{animation:ev-bob 3.2s ease-in-out infinite}
.ev .ev-twinkle{animation:ev-tw 2.2s ease-in-out infinite}
.ev .ev-twinkle.b{animation-delay:.9s}
@keyframes ev-spin{to{transform:rotate(360deg)}}
@keyframes ev-try{0%,100%{transform:translateX(0)}45%{transform:translateX(-14px)}55%{transform:translateX(-14px)}70%{transform:translateX(4px)}}
@keyframes ev-flick{0%{opacity:1;transform:scale(1)}30%{opacity:.15}45%{opacity:1;transform:scale(1.12)}70%{opacity:.4}100%{opacity:1}}
@keyframes ev-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}
@keyframes ev-tw{0%,100%{opacity:.25;transform:scale(.8)}50%{opacity:1;transform:scale(1.1)}}
@media (prefers-reduced-motion:reduce){.ev *{animation:none!important}}
`;

/* The artwork: a wall socket and a plug that keeps missing it, a spark in the gap, a warning badge. 320 x 240. */
export const ERROR_SVG = `
<svg viewBox="0 0 320 240" role="img" aria-label="A power plug that has come loose from its socket, with a spark in the gap">
  <ellipse cx="160" cy="120" rx="92" ry="92" fill="var(--ev-accent)" opacity=".08"/>
  <g class="ev-orbit"><circle cx="160" cy="120" r="108" fill="none" stroke="var(--ev-accent)" stroke-opacity=".4" stroke-width="3" stroke-linecap="round" stroke-dasharray="1 12"/></g>
  <ellipse cx="160" cy="216" rx="104" ry="9" fill="var(--ev-ink)" opacity=".1"/>

  <!-- socket -->
  <g>
    <rect x="48" y="84" width="72" height="72" rx="18" fill="var(--ev-card)" stroke="var(--ev-accent)" stroke-width="5"/>
    <rect x="60" y="96" width="48" height="48" rx="11" fill="var(--ev-accent)" opacity=".12"/>
    <rect x="96" y="106" width="14" height="8" rx="4" fill="var(--ev-hole)"/>
    <rect x="96" y="126" width="14" height="8" rx="4" fill="var(--ev-hole)"/>
    <circle cx="74" cy="120" r="5" fill="var(--ev-accent)"/>
  </g>

  <!-- plug + cable (wiggles toward the socket and misses) -->
  <g class="ev-plug">
    <path d="M232 120 C268 120 280 154 254 176 C230 196 262 214 300 206" fill="none" stroke="var(--ev-accent)" stroke-width="9" stroke-linecap="round"/>
    <rect x="176" y="106" width="22" height="8" rx="4" fill="var(--ev-hole)"/>
    <rect x="176" y="126" width="22" height="8" rx="4" fill="var(--ev-hole)"/>
    <rect x="194" y="92" width="42" height="56" rx="14" fill="var(--ev-accent)"/>
    <rect x="202" y="102" width="8" height="36" rx="4" fill="#fff" opacity=".28"/>
  </g>

  <!-- spark in the gap -->
  <g class="ev-spark"><path d="M154 94 L138 124 H150 L142 150 L168 114 H155 L163 94 Z" fill="var(--ev-yellow)" stroke="var(--ev-ink)" stroke-width="3" stroke-linejoin="round"/></g>
  <g class="ev-twinkle" style="transform-origin:122px 88px"><path d="M122 80 V96 M114 88 H130" stroke="var(--ev-yellow)" stroke-width="4" stroke-linecap="round"/></g>
  <g class="ev-twinkle b" style="transform-origin:180px 160px"><path d="M180 154 V166 M174 160 H186" stroke="var(--ev-yellow)" stroke-width="4" stroke-linecap="round"/></g>
  <circle cx="104" cy="176" r="3.5" fill="var(--ev-accent)" opacity=".5"/>
  <circle cx="214" cy="60" r="3" fill="var(--ev-accent)" opacity=".5"/>

  <!-- warning badge -->
  <g class="ev-badge">
    <path d="M262 36 L284 74 H240 Z" fill="var(--ev-yellow)" stroke="var(--ev-ink)" stroke-width="4" stroke-linejoin="round"/>
    <rect x="260" y="47" width="4" height="13" rx="2" fill="var(--ev-ink)"/>
    <circle cx="262" cy="66" r="2.6" fill="var(--ev-ink)"/>
  </g>
</svg>`;

function injectStyle() {
  if (document.getElementById(STYLE_ID)) return;
  const s = document.createElement("style");
  s.id = STYLE_ID; s.textContent = CSS;
  document.head.appendChild(s);
}

const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

export function renderError(el, opts = {}) {
  injectStyle();
  const { code = "", title = "We lost the connection", text = "This page could not be loaded right now. Your progress and saved cards are safe.",
          onRetry = null, homeHref = "/", compact = false } = opts;
  el.innerHTML = `<div class="ev${compact ? " ev-compact" : ""}" role="alert">${ERROR_SVG}
    <h2 class="ev-main">Something went wrong</h2>
    <p class="ev-sub"><b>${esc(title)}.</b> ${esc(text)}</p>
    ${code ? `<span class="ev-chip"><i></i>Error · ${esc(code)}</span>` : ""}
    <div class="ev-actions">${onRetry ? '<button class="ev-btn ev-primary" type="button" data-ev="retry">Try again</button>' : ""}${homeHref ? `<a class="ev-btn" href="${esc(homeHref)}">Back to home</a>` : ""}</div></div>`;
  const b = el.querySelector("[data-ev=retry]");
  if (b && onRetry) b.addEventListener("click", () => onRetry());
  return el;
}

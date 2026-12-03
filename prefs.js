// Gyaan Hub - user preferences (kept on this device instantly, synced to the account by layout.js)
const KEY = "gyaan_prefs";
export const DEFAULTS = {
  theme: "light",         // dark | light | system
  lang: "en",             // English only
  emailResults: true,     // e-mail me my test result
  newAlerts: true,        // show "NEW" badges + banner for new study material
  speed: 1,               // default playback speed
  quality: "auto",        // auto | 1080p | 720p | 480p | 360p | 240p | 144p
  autoplay: false,
  resume: true,           // resume videos / PDFs from last position
  showDownload: true,     // show the Download button in the viewer
  dataSaver: false,
  rapidSound: true,       // Rapid Fire sound effects
  pdfNight: false,        // night (inverted) mode in the PDF viewer
  showActive: true,       // show my "Active now" status (and see other people's)
  palette: "default",     // default | rose | orchid | mint | ocean | cocoa
  tabs: ["index.html", "dashboard.html", "reels.html", "messages.html", "profile.html"],
  tabStyle: "float",      // float (iPhone / Instagram) | dock
  tabLabels: false,       // Instagram shows icons only
  _ts: 0
};
export const TAB_CATALOG = {   // href: [icon, label, i18n key]
  "index.html": ["home", "Home", "nav.home"], "dashboard.html": ["library", "Library", "nav.dashboard"],
  "reels.html": ["film", "Reels", "nav.reels"], "messages.html": ["chat", "Messages", "nav.messages"],
  "profile.html": ["user", "Profile", "nav.profile"], "explore.html": ["search", "Explore"],
  "community.html": ["users", "Community"], "tests.html": ["target", "Tests"],
  "rapid.html": ["bolt", "Rapid Fire"], "mistakes.html": ["book", "Mistakes"], "settings.html": ["gear", "Settings"]
};
export const PALETTES = { default: ["Classic", "#5a4bda", "#9d93ff"], rose: ["Rose", "#A5143C", "#F8B3C4"], orchid: ["Orchid", "#7D4A78", "#F2E4F3"],
  mint: ["Mint", "#14A085", "#B5F5DB"], ocean: ["Ocean", "#1857D6", "#93C5FD"], cocoa: ["Cocoa", "#72422A", "#D6B89A"] };

export function getPrefs() {
  let p = {};
  try { p = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) {}
  return { ...DEFAULTS, ...p };
}

export function savePrefs(patch) {
  const p = { ...getPrefs(), ...patch, _ts: Date.now() };
  try { localStorage.setItem(KEY, JSON.stringify(p)); } catch (e) {}
  if (window.__applyPrefs) window.__applyPrefs(p);
  window.dispatchEvent(new CustomEvent("prefs-changed", { detail: p }));
  window.dispatchEvent(new CustomEvent("prefs-saved", { detail: p }));   // layout.js uploads this to the account
  return p;
}

// remote copy wins only if it is newer than the copy on this device
export function mergeRemote(remote) {
  if (!remote || typeof remote !== "object") return false;
  const local = getPrefs();
  if ((remote._ts || 0) <= (local._ts || 0)) return false;
  const p = { ...DEFAULTS, ...remote };
  try { localStorage.setItem(KEY, JSON.stringify(p)); } catch (e) {}
  if (window.__applyPrefs) window.__applyPrefs(p);
  window.dispatchEvent(new CustomEvent("prefs-changed", { detail: p }));
  return true;
}

export const saverOn = () => { const p = getPrefs(); return !!(p.dataSaver || (navigator.connection && navigator.connection.saveData)); };

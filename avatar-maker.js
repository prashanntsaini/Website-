/* Gyaan Hub - avatar maker (Snapchat style). The editor lives in avatar-full.js; this file turns an avatar into a small PNG
   and gives the ready-made avatars. openAvatarMaker({ cfg, gender, onSave(pngDataUrl, cfg) })  - the result is a small PNG, same as a profile photo.
   Avatars saved earlier stay as they are (they are plain pictures); opening the editor on an old one starts a new look. */
import { openStudio, fullSvg, randomCfg } from "./avatar-full.js";
const HEAD = [30, 20, 180, 180];
export const PRESET_COUNT = 30;
export const presetCfg = i => randomCfg(i % 2 ? "Female" : "Male", i * 7 + 11);
export const presetCfgs = () => Array.from({ length: PRESET_COUNT }, (_, i) => presetCfg(i));
export const avatarThumb = c => fullSvg(c, { view: HEAD, bg: true });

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
export const avatarPng = cfg => svgToPng(fullSvg(cfg, { view: HEAD, size: 256, bg: true }));
export function openAvatarMaker({ cfg, gender, onSave } = {}) {
  return openStudio({ cfg, gender, save: async (c, preview3D) => { const png = preview3D && preview3D.startsWith("data:image/png") ? preview3D : await avatarPng(c); await onSave(png, c); } });
}
export { fullSvg };

// Cloudflare Worker. Secrets: SERVICE_ACCOUNT (the whole JSON), API_KEY. Variable: SITE (https://your-domain)
const b64 = x => btoa(typeof x === "string" ? x : String.fromCharCode(...new Uint8Array(x))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
let cached;
async function accessToken(sa) {
  if (cached && cached.exp > Date.now()) return cached.t;
  const now = Math.floor(Date.now() / 1000);
  const body = b64(JSON.stringify({ alg: "RS256", typ: "JWT" })) + "." + b64(JSON.stringify({ iss: sa.client_email, scope: "https://www.googleapis.com/auth/datastore https://www.googleapis.com/auth/firebase.messaging", aud: sa.token_uri, iat: now, exp: now + 3600 }));
  const der = Uint8Array.from(atob(sa.private_key.replace(/-----[^-]+-----|\s/g, "")), c => c.charCodeAt(0));
  const key = await crypto.subtle.importKey("pkcs8", der, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(body));
  const r = await (await fetch(sa.token_uri, { method: "POST", body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: body + "." + b64(sig) }) })).json();
  cached = { t: r.access_token, exp: Date.now() + 3000000 };
  return cached.t;
}
export default {
  async fetch(req, env) {
    const cors = { "Access-Control-Allow-Origin": env.SITE, "Access-Control-Allow-Headers": "Content-Type" };
    const end = (s = 200) => new Response(null, { status: s, headers: cors });
    if (req.method !== "POST") return end(204);
    try {
      const { idToken, cid, mid } = await req.json();
      if (![cid, mid].every(x => /^[\w-]+$/.test(x))) return end(400);
      const who = await (await fetch("https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=" + env.API_KEY, { method: "POST", headers: { "Content-Type": "application/json", Referer: env.SITE + "/" }, body: JSON.stringify({ idToken }) })).json();
      const uid = who.users && who.users[0].localId;
      if (!uid) return end(401);
      const sa = JSON.parse(env.SERVICE_ACCOUNT), auth = { Authorization: "Bearer " + await accessToken(sa) };
      const db = `https://firestore.googleapis.com/v1/projects/${sa.project_id}/databases/(default)/documents/`;
      const get = async p => (await fetch(db + p, { headers: auth })).json();
      const msg = (await get(`chats/${cid}/messages/${mid}`)).fields;
      // only the real sender, only a fresh message
      if (!msg || msg.from.stringValue !== uid || Date.now() - Number(msg.ts.integerValue || msg.ts.doubleValue) > 120000) return end(403);
      const chat = (await get("chats/" + cid)).fields;
      const others = (chat.participants.arrayValue.values || []).map(v => v.stringValue).filter(x => x !== uid).slice(0, 20);
      for (const other of others) {
        for (const d of ((await get(`users/${other}/push?pageSize=2`)).documents || [])) {
          const r = await fetch(`https://fcm.googleapis.com/v1/projects/${sa.project_id}/messages:send`, { method: "POST", headers: { ...auth, "Content-Type": "application/json" }, body: JSON.stringify({ message: { token: d.fields.token.stringValue, data: { title: "Gyaan Hub", body: "आपके लिए नया message है", cid }, webpush: { headers: { Urgency: "high" } } } }) });
          if (r.status === 404) await fetch("https://firestore.googleapis.com/v1/" + d.name, { method: "DELETE", headers: auth });
        }
      }
      return end();
    } catch (e) { console.log(e.message); return end(500); }
  }
};

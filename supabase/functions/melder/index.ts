// Stuurt een leeg seintje naar de telefoons waarvoor het tijd is. De telefoon maakt zelf de tekst.
// Alleen de klok in de database kent het geheim; daarom staat verify_jwt uit.
const URL_ = Deno.env.get("SUPABASE_URL")!;
const KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const SITE = "https://9b5vrm57nb-rgb.github.io/Zwangerschap/";
const EC = { name: "ECDSA", namedCurve: "P-256" };

const b64 = (b: Uint8Array) => btoa(String.fromCharCode(...b)).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
const text = (o: unknown) => b64(new TextEncoder().encode(JSON.stringify(o)));

async function rpc(name: string, body: unknown) {
  const r = await fetch(`${URL_}/rest/v1/rpc/${name}`, {
    method: "POST",
    headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!r.ok) throw new Error(`${name}: ${r.status}`);
  const t = await r.text();
  return t ? JSON.parse(t) : null;
}

async function keys(p_geheim: string) {
  const have = await rpc("melder_sleutel", { p_geheim, p_publiek: null, p_prive: null });
  if (!have || have.prive) return have;
  const pair = await crypto.subtle.generateKey(EC, true, ["sign", "verify"]) as CryptoKeyPair;
  return rpc("melder_sleutel", {
    p_geheim,
    p_publiek: b64(new Uint8Array(await crypto.subtle.exportKey("raw", pair.publicKey))),
    p_prive: await crypto.subtle.exportKey("jwk", pair.privateKey),
  });
}

async function send(adres: string, publiek: string, key: CryptoKey) {
  const head = `${text({ typ: "JWT", alg: "ES256" })}.${text({ aud: new URL(adres).origin, exp: Math.floor(Date.now() / 1000) + 43200, sub: SITE })}`;
  const sig = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, new TextEncoder().encode(head));
  for (let i = 0; i < 3; i++) {
    if (i) await new Promise((r) => setTimeout(r, 2000 * i));
    try {
      const r = await fetch(adres, {
        method: "POST", redirect: "error", signal: AbortSignal.timeout(8000),
        headers: { Authorization: `vapid t=${head}.${b64(new Uint8Array(sig))}, k=${publiek}`, TTL: "43200", Urgency: "high", "Content-Length": "0" },
      });
      await r.body?.cancel();
      if (r.status < 500 && r.status !== 429) return r.status;
    } catch { /* nog eens proberen */ }
  }
  return 0;
}

Deno.serve(async (req) => {
  const p_geheim = req.headers.get("x-melder") ?? "";
  if (req.method !== "POST" || !/^[0-9a-f]{64}$/.test(p_geheim)) return new Response("Nee", { status: 403 });
  const k = await keys(p_geheim);
  if (!k) return new Response("Nee", { status: 403 });
  const key = await crypto.subtle.importKey("jwk", k.prive, EC, false, ["sign"]);
  const list: string[] = await rpc("melder_pak", { p_geheim }) ?? [];
  const codes = await Promise.all(list.map(async (adres) => {
    const code = await send(adres, k.publiek, key);
    if (code === 404 || code === 410) await rpc("melder_weg", { p_geheim, p_adres: adres });
    return code;
  }));
  return Response.json({ codes });
});

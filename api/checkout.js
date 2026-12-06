// alvvoayad.com/shop checkout -> Thawani Pay hosted page (docs: thawani-technologies.stoplight.io, Create Session).
// The price comes from PRODUCTS below, never from the browser. Customer details go to Thawani as metadata (their requirement).
// Keys: THAWANI_SECRET_KEY / THAWANI_PUBLISHABLE_KEY / THAWANI_BASE in Vercel env. Without them it runs on Thawani's PUBLIC UAT test keys (sandbox, no real money).
const UAT = { base: "https://uatcheckout.thawani.om", secret: "rRQ26GcsZzoEhbrP2HZvLYDbn9C9et", pub: "HGvTMLDssJghr9tlN9gr4DVYt0qyBy" };
export const PRODUCTS = {   // 1 OMR = 1000 baisa · page = where the buyer returns (thanks + cancel)
  "chimera-kit": { name: "Chimera Kit", baisa: 30000, page: "/shop" },                 // 30.000 OMR
  "animation-guide": { name: "Animated Explainer Guide", baisa: 9900, page: "/store" }, // 9.900 OMR, PLACEHOLDER price (his word pending)
};
const clean = (v, max) => String(v ?? "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, max);
export const env = () => ({ base: process.env.THAWANI_BASE || UAT.base, secret: process.env.THAWANI_SECRET_KEY || UAT.secret, pub: process.env.THAWANI_PUBLISHABLE_KEY || UAT.pub });

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });
  const b = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
  if (b.company) return res.status(200).json({ ok: true });   // bot trap
  const p = PRODUCTS[b.product]; if (!p) return res.status(400).json({ error: "unknown product" });
  const name = clean(b.name, 80), email = clean(b.email, 120).toLowerCase(), phone = clean(b.phone, 20);
  if (!name || !/^\S+@\S+\.\S+$/.test(email) || !/^\+?\d{8,15}$/.test(phone.replace(/[\s-]/g, ""))) return res.status(400).json({ error: "name, email and phone required" });
  if (!b.agree) return res.status(400).json({ error: "accept the terms and refund policy" });
  const ref = "AV" + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 6).toUpperCase();
  const host = `https://${req.headers["x-forwarded-host"] || req.headers.host || "alvvoayad.com"}`;
  const k = env();
  const r = await fetch(`${k.base}/api/v1/checkout/session`, { method: "POST", headers: { "thawani-api-key": k.secret, "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ client_reference_id: ref, mode: "payment", products: [{ name: p.name, quantity: 1, unit_amount: p.baisa }],
      success_url: `${host}${p.page}/thanks/?ref=${ref}`, cancel_url: `${host}${p.page}/?cancel=1`,
      metadata: { "Customer name": name, "Customer email": email, "Customer phone": phone, "order id": ref, product: b.product } }) });
  const j = await r.json().catch(() => ({}));
  if (!j.success || !j.data?.session_id) return res.status(502).json({ error: "payment page unavailable, try again", code: j.code });
  return res.status(200).json({ url: `${k.base}/pay/${j.data.session_id}?key=${k.pub}`, ref });
}

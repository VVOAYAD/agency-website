// alvvoayad.com/shop checkout -> Thawani Pay hosted page (docs: thawani-technologies.stoplight.io, Create Session).
// The price comes from PRODUCTS below, never from the browser. Customer details go to Thawani as metadata (their requirement).
// Keys: THAWANI_SECRET_KEY / THAWANI_PUBLISHABLE_KEY / THAWANI_BASE in Vercel env. Without them it runs on Thawani's PUBLIC UAT test keys (sandbox, no real money).
const UAT = { base: "https://uatcheckout.thawani.om", secret: "rRQ26GcsZzoEhbrP2HZvLYDbn9C9et", pub: "HGvTMLDssJghr9tlN9gr4DVYt0qyBy" };
// file = the name of the Vercel env var that holds that product's download link (https). api/order.js hands it out only after Thawani
// itself says the session is "paid". A product with a file field cannot be bought while that env var is empty (no money for nothing).
// A product without a file field (physical, made to order) needs none.
// page = where the buyer returns (thanks + cancel); default /shop.
// baisa 0 = not priced yet: live keys refuse; sandbox (previews) charges a 0.100 test amount so the flow can be walked.
export const PRODUCTS = {
  "chimera-kit": { name: "Chimera Kit", baisa: 30000, file: "KIT_URL" },                                       // 30.000 OMR (1 OMR = 1000 baisa)
  // 20.000 OMR = his figure (BRAIN ALVVONAIRE, 12-06). open: false = live checkout refuses (not sellable) until his GO; flipping it is the sell switch.
  // blob = the private file (Vercel Blob) served only through api/download.js with a signed, expiring link. Also PRICE_OMR in store/animation/index.html.
  "animation-guide": { name: "Animated Explainer Guide", baisa: 20000, open: false, blob: "products/animation-guide-v1.zip", filename: "make-any-animated-video.zip", filenameAr: "اصنع-أي-فيديو-متحرك.zip", page: "/store/animation" },
};
import { fileReady, saveOrder, secret } from "./_store.js";
const clean = (v, max) => String(v ?? "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, max);
export const env = () => ({ base: process.env.THAWANI_BASE || UAT.base, secret: process.env.THAWANI_SECRET_KEY || UAT.secret, pub: process.env.THAWANI_PUBLISHABLE_KEY || UAT.pub });
// Sandbox = test money. A test-card payment must never unlock a real file (previews run on these keys).
export const isSandbox = (k = env()) => k.base === UAT.base || k.secret === UAT.secret;
// The download link for a product, or null. Unknown product, no file field, empty or non-https value -> null (fail closed).
export const fileFor = (product, e = process.env) => {
  const p = Object.hasOwn(PRODUCTS, product ?? "") ? PRODUCTS[product] : null;
  const v = p?.file ? String(e[p.file] || "").trim() : "";
  return /^https:\/\/\S+$/.test(v) ? v : null;
};

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });
  const b = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
  if (b.company) return res.status(200).json({ ok: true });   // bot trap
  const p = Object.hasOwn(PRODUCTS, b.product ?? "") ? PRODUCTS[b.product] : null; if (!p) return res.status(400).json({ error: "unknown product" });
  const k = env();
  if (!p.baisa && !isSandbox(k)) return res.status(503).json({ error: "المنتج يتجهّز، راسلنا على الواتساب +968 7705 6051 / Not available yet, WhatsApp +968 7705 6051" });
  if (p.open === false && !isSandbox(k)) return res.status(503).json({ error: "المنتج يتجهّز، راسلنا على الواتساب +968 7705 6051 / Not available yet, WhatsApp +968 7705 6051" });
  if ((p.file || p.blob) && !isSandbox(k) && (!secret() || !(p.blob ? await fileReady(b.product) : fileFor(b.product)))) return res.status(503).json({ error: "المنتج يتجهّز، راسلنا على الواتساب +968 7705 6051 / Not available yet, WhatsApp +968 7705 6051" });
  const name = clean(b.name, 80), email = clean(b.email, 120).toLowerCase(), phone = clean(b.phone, 20);
  if (!name || !/^\S+@\S+\.\S+$/.test(email) || !/^\+?\d{8,15}$/.test(phone.replace(/[\s-]/g, ""))) return res.status(400).json({ error: "name, email and phone required" });
  if (!b.agree) return res.status(400).json({ error: "accept the terms and refund policy" });
  const ref = "AV" + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 6).toUpperCase();
  const host = `https://${req.headers["x-forwarded-host"] || req.headers.host || "alvvoayad.com"}`;
  const r = await fetch(`${k.base}/api/v1/checkout/session`, { method: "POST", headers: { "thawani-api-key": k.secret, "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ client_reference_id: ref, mode: "payment", products: [{ name: p.name, quantity: 1, unit_amount: p.baisa || 100 }],
      success_url: `${host}${p.page || "/shop"}/thanks/?ref=${ref}`, cancel_url: `${host}${p.page || "/shop"}/?cancel=1`,
      metadata: { "Customer name": name, "Customer email": email, "Customer phone": phone, "order id": ref, product: b.product } }) }).catch(() => null);
  const j = r ? await r.json().catch(() => ({})) : {};
  if (!j.success || !j.data?.session_id) return res.status(502).json({ error: "payment page unavailable, try again", code: j.code });
  // Keep the order so the cron sweep (api/orders.js) can deliver even if the buyer never reaches the thanks page.
  await saveOrder({ ref, product: b.product, name, email, phone, at: new Date().toISOString(), sandbox: isSandbox(k) }).catch(() => {});
  return res.status(200).json({ url: `${k.base}/pay/${j.data.session_id}?key=${k.pub}`, ref });
}

// alvvoayad.com/shop checkout -> Thawani Pay hosted page (docs: thawani-technologies.stoplight.io, Create Session).
// The price comes from PRODUCTS below, never from the browser. Customer details go to Thawani as metadata (their requirement).
// Keys: THAWANI_SECRET_KEY / THAWANI_PUBLISHABLE_KEY / THAWANI_BASE in Vercel env. Without them it runs on Thawani's PUBLIC UAT test keys (sandbox, no real money).
const UAT = { base: "https://uatcheckout.thawani.om", secret: "rRQ26GcsZzoEhbrP2HZvLYDbn9C9et", pub: "HGvTMLDssJghr9tlN9gr4DVYt0qyBy" };
// file = the Vercel env var that holds that product's download link, handed out by api/order.js only once Thawani says "paid".
// Clips Kit price = PROPOSAL, not live until his word (BRAIN: every new product/price = one line to him, live only on his go).
export const PRODUCTS = {
  "chimera-kit": { name: "Chimera Kit", baisa: 30000, file: "KIT_URL" },        // 30.000 OMR (1 OMR = 1000 baisa)
  "clips-kit": { name: "Clips Kit", baisa: 15000, file: "CLIPS_KIT_URL" },      // 15.000 OMR, proposal
  // physical, made to order: no file; the Arabic name + finish travel to Thawani as metadata. 27.000 OMR = PROPOSAL (research 2026-12-04)
  "name-necklace": { name: "Arabic Name Necklace (gold-plated stainless steel)", baisa: 27000, physical: true, finishes: ["gold", "silver"] },
};
// An Arabic name: Arabic letters (with harakat/shadda) and single spaces, 2-24 characters. Nothing else reaches the engraver.
export const arabicName = (v) => { const s = String(v ?? "").replace(/\s+/g, " ").trim(); return /^[ء-يً-ْٰ ]{2,24}$/.test(s) ? s : null; };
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
  const extra = {};
  if (p.physical) {
    const nm = arabicName(b.engrave), fin = p.finishes.includes(b.finish) ? b.finish : null;
    if (!nm) return res.status(400).json({ error: "اكتب الاسم بالحروف العربية / write the name in Arabic letters" });
    if (!fin) return res.status(400).json({ error: "choose gold or silver" });
    if (!b.spelling) return res.status(400).json({ error: "confirm the spelling" });
    Object.assign(extra, { "Necklace name": nm, "Finish": fin, "Spelling confirmed": "yes" });
  }
  const ref = "AV" + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 6).toUpperCase();
  const host = `https://${req.headers["x-forwarded-host"] || req.headers.host || "alvvoayad.com"}`;
  const k = env();
  const r = await fetch(`${k.base}/api/v1/checkout/session`, { method: "POST", headers: { "thawani-api-key": k.secret, "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ client_reference_id: ref, mode: "payment", products: [{ name: p.name, quantity: 1, unit_amount: p.baisa }],
      success_url: `${host}/shop/thanks/?ref=${ref}`, cancel_url: `${host}/shop/?cancel=1`,
      metadata: { "Customer name": name, "Customer email": email, "Customer phone": phone, "order id": ref, product: b.product, ...extra } }) });
  const j = await r.json().catch(() => ({}));
  if (!j.success || !j.data?.session_id) return res.status(502).json({ error: "payment page unavailable, try again", code: j.code });
  return res.status(200).json({ url: `${k.base}/pay/${j.data.session_id}?key=${k.pub}`, ref });
}

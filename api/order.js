// alvvoayad.com/shop/thanks -> is this order paid? Asks Thawani directly (Get session by client_reference_id); nothing is stored here.
// The file link (Vercel env) is handed out only after payment_status === "paid": KIT_URL = Chimera Kit, GUIDE_ANIM_URL = Animated Explainer Guide.
const FILES = { "chimera-kit": "KIT_URL", "animation-guide": "GUIDE_ANIM_URL" };
import { env } from "./checkout.js";
export default async function handler(req, res) {
  const ref = String(req.query.ref || "").replace(/[^A-Z0-9]/gi, "").slice(0, 40);
  if (!ref) return res.status(400).json({ error: "ref required" });
  const k = env();
  const r = await fetch(`${k.base}/api/v1/checkout/reference/${ref}`, { headers: { "thawani-api-key": k.secret, Accept: "application/json" } });
  const j = await r.json().catch(() => ({})); const d = j.data;
  if (!j.success || !d) return res.status(404).json({ error: "order not found" });
  const paid = d.payment_status === "paid";
  res.setHeader("Cache-Control", "no-store");
  return res.status(200).json({ paid, status: d.payment_status, product: d.products?.[0]?.name, invoice: d.invoice, name: d.metadata?.["Customer name"] ?? d.metadata?.customer_name,
    download: paid ? process.env[FILES[d.metadata?.product] || "KIT_URL"] || null : null });
}

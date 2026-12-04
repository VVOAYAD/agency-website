// alvvoayad.com/shop/thanks -> is this order paid? Asks Thawani directly (Get session by client_reference_id); nothing is stored here.
// Each product's file link (KIT_URL, CLIPS_KIT_URL … in Vercel env, see PRODUCTS) is handed out only after payment_status === "paid".
// An order made before the product key existed in metadata is a Chimera Kit order (the only product then).
import { env, PRODUCTS } from "./checkout.js";
export const fileFor = (product, e = process.env) => { const p = PRODUCTS[product] || PRODUCTS["chimera-kit"]; return p.file ? e[p.file] || null : null; };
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
    download: paid ? fileFor(d.metadata?.product) : null, physical: !!PRODUCTS[d.metadata?.product]?.physical,
    engrave: paid ? d.metadata?.["Necklace name"] ?? null : null });
}

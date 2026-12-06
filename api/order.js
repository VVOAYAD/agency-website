// alvvoayad.com/shop/thanks -> is this order paid? Asks Thawani directly (Get session by client_reference_id); nothing is stored here
// and nothing in the URL is trusted except the ref used to ask. The product comes from the session's metadata, which only our
// checkout writes. Its download link (PRODUCTS[product].file in api/checkout.js) is handed out only when Thawani says "paid",
// and never on the sandbox keys.
import { env, isSandbox, fileFor } from "./checkout.js";
export { fileFor };
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  const ref = String(req.query.ref || "").replace(/[^A-Z0-9]/gi, "").slice(0, 40);
  if (!ref) return res.status(400).json({ error: "ref required" });
  const k = env();
  const r = await fetch(`${k.base}/api/v1/checkout/reference/${ref}`, { headers: { "thawani-api-key": k.secret, Accept: "application/json" } }).catch(() => null);
  if (!r) return res.status(502).json({ error: "payment check unavailable, try again" });
  const j = await r.json().catch(() => ({})); const d = j.data;
  if (!j.success || !d || d.client_reference_id !== ref) return res.status(404).json({ error: "order not found" });
  const paid = d.payment_status === "paid", product = d.metadata?.product;
  return res.status(200).json({ paid, status: d.payment_status, product: d.products?.[0]?.name, invoice: d.invoice, name: d.metadata?.["Customer name"] ?? d.metadata?.customer_name,
    download: paid && !isSandbox(k) ? fileFor(product) : null, sandbox: isSandbox(k) || undefined });
}

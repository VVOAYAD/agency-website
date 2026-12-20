// alvvoayad.com/<store page>/thanks -> is this order paid? fulfil() asks Thawani directly (Get session by client_reference_id);
// nothing in the URL is trusted except the ref used to ask. On "paid" the buyer gets a signed download link that expires
// (api/download.js); the order is recorded in private Blob and emailed once if a mail sender is set (api/_store.js).
// Test keys (sandbox) only ever unlock a small test file, never a real product.
import { fulfil } from "./_store.js";
export { fileFor } from "./checkout.js";
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  const ref = String(req.query.ref || "").replace(/[^A-Z0-9]/gi, "").slice(0, 40);
  if (!ref) return res.status(400).json({ error: "ref required" });
  const o = await fulfil(ref, { host: req.headers["x-forwarded-host"] || req.headers.host, page: true });
  if (o.error === 502) return res.status(502).json({ error: "payment check unavailable, try again" });
  if (o.error) return res.status(404).json({ error: "order not found" });
  return res.status(200).json({ paid: o.paid, status: o.status, product: o.productName, invoice: o.invoice, name: o.name,
    download: o.download || null, emailed: o.emailed, sandbox: o.sandbox || undefined });
}

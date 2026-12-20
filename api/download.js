// alvvoayad.com/api/download?t=<signed token> -> the file. The token is minted only after Thawani said "paid" (api/_store.js)
// and expires after LINK_DAYS. The real file is a private Blob object streamed from here, so its address never leaves the
// server. A sandbox (test-card) token only ever gets a small test file.
import { head } from "@vercel/blob";
import { verify } from "./_store.js";
import { PRODUCTS } from "./checkout.js";

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store, private");
  res.setHeader("X-Robots-Tag", "noindex");
  const t = verify(String(req.query.t || ""));
  if (!t) return res.status(410).send("This download link is not valid or has expired. Open your order page again for a fresh link, or WhatsApp +968 7705 6051.");
  const p = PRODUCTS[t.product];
  if (t.sandbox) {
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="TEST-ORDER-${t.ref}.txt"`);
    return res.status(200).send(`TEST ORDER ${t.ref} (${t.product}) - Thawani sandbox payment. The real file is delivered only on live payments.\n`);
  }
  if (p.blob) {
    const token = process.env.BLOB_READ_WRITE_TOKEN;
    const h = await head(p.blob, { token }).catch(() => null);
    const r = h && await fetch(h.downloadUrl || h.url, { headers: { authorization: `Bearer ${token}` } }).catch(() => null);
    if (!r || !r.ok) return res.status(503).send("File temporarily unavailable, try again in a minute or WhatsApp +968 7705 6051.");
    res.setHeader("Content-Type", "application/zip");
    res.setHeader("Content-Disposition", `attachment; filename="${p.filename || "download.zip"}"; filename*=UTF-8''${encodeURIComponent(p.filenameAr || p.filename || "download.zip")}`);
    if (h.size) res.setHeader("Content-Length", String(h.size));
    return res.status(200).send(Buffer.from(await r.arrayBuffer()));
  }
  const url = p.file ? String(process.env[p.file] || "").trim() : "";
  if (!/^https:\/\/\S+$/.test(url)) return res.status(503).send("File temporarily unavailable, WhatsApp +968 7705 6051.");
  res.setHeader("Location", url); return res.status(302).end();
}

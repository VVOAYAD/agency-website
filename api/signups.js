// Private: who signed up (alvvoayad.com/book and the waitlist). Read by alvvoayad.com/signups/#<key> on his phone only.
// The key lives in Vercel env SIGNUPS_KEY (never in the repo). No key set, or a wrong key = nothing is read.
import { list } from "@vercel/blob";
import { timingSafeEqual, createHash } from "node:crypto";

const same = (a, b) => { const h = s => createHash("sha256").update(String(s)).digest(); return timingSafeEqual(h(a), h(b)); };

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Robots-Tag", "noindex");
  const key = process.env.SIGNUPS_KEY;
  if (!key || key.length < 24 || !same(req.headers["x-key"] || "", key)) return res.status(401).json({ error: "no" });
  const token = process.env.BLOB_READ_WRITE_TOKEN;
  let cursor, blobs = [];
  do { const r = await list({ prefix: "waitlist/", cursor, token }); blobs.push(...r.blobs); cursor = r.cursor; } while (cursor);
  const rows = (await Promise.all(blobs.map(async b => {
    const r = await fetch(b.downloadUrl || b.url, { headers: { authorization: `Bearer ${token}` } }).catch(() => null);
    return r && r.ok ? r.json().catch(() => null) : null;
  }))).filter(Boolean).sort((a, b) => String(b.at).localeCompare(String(a.at)));
  return res.status(200).json({ rows });
}

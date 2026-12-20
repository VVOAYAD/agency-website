// Sweep (Vercel cron every 15 min, vercel.json) + his alert feed. For every order of the last 2 days that Thawani hasn't yet
// confirmed, ask again: a newly paid one gets its record + email (fulfil), even if the buyer never reached the thanks page.
// Returns paid orders of the last 7 days (no email/phone) for the Chimera alert (~/.claude/chimera/whatsapp/store-orders.js).
// Auth: Vercel cron's "Bearer CRON_SECRET", or x-key = SIGNUPS_KEY. Only orders made with this deployment's keys are touched
// (a test-card order never reaches the live sweep and the reverse).
import { list } from "@vercel/blob";
import { timingSafeEqual, createHash } from "node:crypto";
import { fulfil, readOrder } from "./_store.js";
import { isSandbox } from "./checkout.js";

const same = (a, b) => { const h = (s) => createHash("sha256").update(String(s)).digest(); return timingSafeEqual(h(a), h(b)); };
const DAY = 864e5;

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  const cron = process.env.CRON_SECRET, key = process.env.SIGNUPS_KEY;
  const ok = (cron && cron.length >= 16 && same(req.headers.authorization || "", `Bearer ${cron}`)) || (key && key.length >= 24 && same(req.headers["x-key"] || "", key));
  if (!ok) return res.status(401).json({ error: "no" });
  const token = process.env.BLOB_READ_WRITE_TOKEN, sandbox = isSandbox(), now = Date.now();
  let cursor, blobs = [];
  do { const r = await list({ prefix: "orders/", cursor, token }); blobs.push(...r.blobs); cursor = r.cursor; } while (cursor);
  // Unpaid orders stop being asked after 2 days (Thawani sessions expire in 1); a paid one is rewritten at payment, so it stays 7.
  blobs = blobs.filter((b) => now - new Date(b.uploadedAt).getTime() < 7 * DAY);
  const host = req.headers["x-forwarded-host"] || req.headers.host;
  const paid = [];
  for (const b of blobs) {
    const ref = b.pathname.slice(7, -5);
    let o = await readOrder(ref);
    if (!o || !!o.sandbox !== sandbox) continue;
    if (!o.paidAt && now - new Date(o.at).getTime() < 2 * DAY) { const f = await fulfil(ref, { host }); if (f.paid) o = (await readOrder(ref)) || o; }
    // an unopened sale waits 10 min before it reaches his feed (the buyer may still be on the way to the thanks page)
    if (o.paidAt && (o.shownAt || o.emailedAt || now - new Date(o.paidAt).getTime() > 10 * 6e4)) paid.push({ ref: o.ref, product: o.product, amount: o.amount, name: o.name, paidAt: o.paidAt, emailed: !!o.emailedAt, shown: !!o.shownAt, sandbox: o.sandbox || undefined });
  }
  return res.status(200).json({ paid: paid.sort((a, b) => a.paidAt.localeCompare(b.paidAt)) });
}

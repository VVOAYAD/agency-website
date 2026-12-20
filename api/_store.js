// Store autopilot (2026-12-20): pay -> the file arrives with no human step.
// One idempotent fulfil(ref): asks Thawani itself whether the order is paid, then mints a signed, expiring download link,
// records the order, and emails the buyer once if a mail sender is set. Called by the thanks page (api/order.js) and by the
// Vercel cron sweep (api/orders.js), so a buyer who closes the tab before the thanks page still gets the email.
// Orders: private Blob objects orders/<ref>.json (own prefix: never on the signups page). Files starting "_" are not routes.
import { put, head } from "@vercel/blob";
import { createHmac, timingSafeEqual } from "node:crypto";
import { env, isSandbox, PRODUCTS } from "./checkout.js";

const DAY = 864e5;
export const LINK_DAYS = 7;
const tok = () => process.env.BLOB_READ_WRITE_TOKEN;
export const secret = () => { const s = process.env.DOWNLOAD_SECRET || ""; return s.length >= 32 ? s : null; };   // no secret = no links (fail closed)
const b64 = (s) => Buffer.from(s).toString("base64url");
const mac = (s, k) => createHmac("sha256", k).update(s).digest("base64url");

// t = base64url(JSON{r,p,s,e}) + "." + HMAC. r ref, p product, s 1 = sandbox (test file only), e expiry ms.
export function sign({ ref, product, sandbox }, now = Date.now()) {
  const k = secret(); if (!k) return null;
  const body = b64(JSON.stringify({ r: ref, p: product, s: sandbox ? 1 : 0, e: now + LINK_DAYS * DAY }));
  return `${body}.${mac(body, k)}`;
}
export function verify(t, now = Date.now()) {
  const k = secret(); if (!k || typeof t !== "string") return null;
  const [body, sig] = t.split("."); if (!body || !sig) return null;
  const want = Buffer.from(mac(body, k)), got = Buffer.from(sig);
  if (want.length !== got.length || !timingSafeEqual(want, got)) return null;
  let d; try { d = JSON.parse(Buffer.from(body, "base64url").toString()); } catch { return null; }
  if (!d || typeof d.e !== "number" || d.e < now || !Object.hasOwn(PRODUCTS, d.p ?? "")) return null;
  return { ref: String(d.r), product: d.p, sandbox: d.s === 1, exp: d.e };
}

// Is the product's file really there? Blob products: the private object exists. URL products: an https env value.
export async function fileReady(product) {
  const p = Object.hasOwn(PRODUCTS, product ?? "") ? PRODUCTS[product] : null;
  if (!p) return false;
  if (p.blob) { try { await head(p.blob, { token: tok() }); return true; } catch { return false; } }
  return p.file ? /^https:\/\/\S+$/.test(String(process.env[p.file] || "").trim()) : false;
}

const path = (ref) => `orders/${ref}.json`;
export async function readOrder(ref) {
  try {
    const h = await head(path(ref), { token: tok() });
    const r = await fetch(h.downloadUrl || h.url, { headers: { authorization: `Bearer ${tok()}` }, cache: "no-store" });
    return r.ok ? await r.json() : null;
  } catch { return null; }
}
export const saveOrder = (o) => put(path(o.ref), JSON.stringify(o), { access: "private", addRandomSuffix: false, allowOverwrite: true, contentType: "application/json", token: tok() });

// Email: OFF until a sender is chosen (his gate: a new vendor/account). Set MAIL_USER + MAIL_PASS (Gmail app password) to turn on.
export const mailOn = () => !!(process.env.MAIL_USER && process.env.MAIL_PASS);
export async function sendMail(o, link, deps = {}) {
  if (!mailOn()) return false;
  const nodemailer = deps.nodemailer || (await import("nodemailer")).default;
  const t = nodemailer.createTransport({ service: "gmail", auth: { user: process.env.MAIL_USER, pass: process.env.MAIL_PASS } });
  const name = PRODUCTS[o.product]?.name || "your file";
  await t.sendMail({ from: `"almoayad.ai" <${process.env.MAIL_USER}>`, to: o.email, subject: `ملفك جاهز / Your download — ${name}`,
    text: `هلا ${o.name}،\n\nشكراً على طلبك (${o.ref}). حمّل ملفك من هنا، الرابط يشتغل ${LINK_DAYS} أيام:\n${link}\n\n` +
      `Thanks for your order (${o.ref}). Download your file here (link works for ${LINK_DAYS} days):\n${link}\n\nalmoayad.ai` });
  return true;
}

const site = (host) => (isSandbox() ? `https://${host || "localhost"}` : (process.env.SITE_URL || "https://www.alvvoayad.com"));

// Ask Thawani; on "paid" -> link (+ record + email once). Never trusts anything but Thawani's own answer for this ref.
export async function fulfil(ref, { host, deps, page } = {}) {
  const k = env();
  const r = await fetch(`${k.base}/api/v1/checkout/reference/${ref}`, { headers: { "thawani-api-key": k.secret, Accept: "application/json" } }).catch(() => null);
  if (!r) return { error: 502 };
  const j = await r.json().catch(() => ({})), d = j.data;
  if (!j.success || !d || d.client_reference_id !== ref) return { error: 404 };
  const paid = d.payment_status === "paid", product = d.metadata?.product, sandbox = isSandbox(k);
  const out = { paid, status: d.payment_status, product, productName: d.products?.[0]?.name, invoice: d.invoice, amount: d.total_amount,
    name: d.metadata?.["Customer name"] ?? d.metadata?.customer_name, sandbox };
  if (!paid || !Object.hasOwn(PRODUCTS, product ?? "")) return out;
  if (!sandbox && !(await fileReady(product))) return out;   // live: no file, no link (never a link to nothing)
  const t = sign({ ref, product, sandbox }); if (!t) return out;
  out.download = `${site(host)}/api/download?t=${t}`;
  const now = new Date().toISOString();
  const o = (await readOrder(ref)) || { ref, product, name: out.name || "", email: String(d.metadata?.["Customer email"] || ""), phone: String(d.metadata?.["Customer phone"] || ""), at: d.created_at, sandbox };
  let dirty = false;
  if (page && !o.shownAt) { o.shownAt = now; dirty = true; }   // the buyer saw the link on the thanks page
  if (!o.paidAt) { o.paidAt = now; o.amount = d.total_amount; o.invoice = d.invoice; dirty = true; }
  if (!o.emailedAt && o.email && mailOn()) {
    o.emailedAt = now; await saveOrder(o).catch(() => {});   // mark first: two callers never both send
    const ok = await sendMail(o, out.download, deps).catch(() => false);
    if (!ok) { delete o.emailedAt; } dirty = true;
  }
  if (dirty) await saveOrder(o).catch(() => {});
  out.emailed = !!o.emailedAt;
  return out;
}

// Store autopilot: pay -> signed, expiring download link -> file; order kept; email once; sweep for buyers who never return.
// Run: npm test. Thawani fixtures are real UAT responses captured 2026-12-06 (GET /api/v1/checkout/reference/<ref>), only
// payment_status varied; the "paid" shape was confirmed on a real UAT test-card payment (ref AVMXBGFIE76ROK, re-read 2026-12-20).
// @vercel/blob and nodemailer are replaced by in-memory fakes; nothing leaves this machine.
import { test, beforeEach, mock } from "node:test";
import assert from "node:assert/strict";

const store = new Map();   // pathname -> { body, uploadedAt }
mock.module("@vercel/blob", { namedExports: {
  put: async (p, body) => { store.set(p, { body: typeof body === "string" ? body : Buffer.from(body), uploadedAt: new Date().toISOString() }); return { pathname: p }; },
  head: async (p) => { const b = store.get(p); if (!b) throw new Error("BlobNotFoundError"); return { pathname: p, url: `blob://${p}`, downloadUrl: `blob://${p}`, size: Buffer.byteLength(b.body) }; },
  list: async ({ prefix }) => ({ blobs: [...store.keys()].filter((k) => k.startsWith(prefix)).map((k) => ({ pathname: k, uploadedAt: store.get(k).uploadedAt })) }),
} });
const mails = []; let mailFails = false;
mock.module("nodemailer", { defaultExport: { createTransport: () => ({ sendMail: async (m) => { if (mailFails) throw new Error("smtp down"); mails.push(m); } }) } });

const { default: order } = await import("../api/order.js");
const { default: checkout, PRODUCTS, fileFor } = await import("../api/checkout.js");
const { default: download } = await import("../api/download.js");
const { default: orders } = await import("../api/orders.js");
const { sign, verify, LINK_DAYS } = await import("../api/_store.js");

const REF = "AVTESTMXBG3N06";
const session = (over = {}, meta = {}) => ({ success: true, code: 2000, description: "session retrieved successfully", data: {
  mode: "payment", session_id: "checkout_aeKIlo0fNyZAW7gCQB5QLVDnkIAHsz7aA6PJwpt1YALi8rMffh", client_reference_id: REF, customer_id: null,
  products: [{ name: "Animated Explainer Guide", unit_amount: 20000, quantity: 1 }], total_amount: 20000, currency: "OMR", payment_status: "unpaid",
  invoice: "20261206241700", metadata: { "Customer name": "Test", "Customer email": "buyer@example.com", "Customer phone": "+96890000000", "order id": REF, product: "animation-guide", ...meta },
  created_at: "2026-12-06T06:13:17.2759488", expire_at: "2026-12-07T06:13:17.272845", ...over } });
const NOT_FOUND = { success: false, code: 4003, description: "session not found" };
const KIT = "https://example.com/kit.zip?export=download&id=abc";
const ZIP = Buffer.from("PK\u0003\u0004 real guide bytes");
const SECRET = "s".repeat(40);
const LIVE = { THAWANI_BASE: "https://checkout.thawani.om", THAWANI_SECRET_KEY: "fake-live-secret", THAWANI_PUBLISHABLE_KEY: "fake-live-pub", DOWNLOAD_SECRET: SECRET };
const UATENV = { DOWNLOAD_SECRET: SECRET };

let calls, thawani;
globalThis.fetch = async (url, init) => {
  if (String(url).startsWith("blob://")) { const b = store.get(String(url).slice(7)); return { ok: !!b, status: b ? 200 : 404, json: async () => JSON.parse(b.body), arrayBuffer: async () => Buffer.from(b.body) }; }
  calls.push({ url, init }); return thawani(url, init);
};
const reply = (body, status = 200) => { thawani = async () => ({ status, json: async () => body }); };
const down = () => { thawani = async () => { throw new Error("ECONNRESET"); }; };
const run = async (h, req) => { const res = { code: 0, body: null, headers: {}, status(c) { this.code = c; return this; }, json(b) { this.body = b; return this; }, send(b) { this.body = b; return this; }, end() { return this; }, setHeader(k, v) { this.headers[k] = v; } }; await h({ headers: {}, query: {}, ...req }, res); return res; };
const ask = (ref = REF) => run(order, { query: { ref }, headers: { host: "alvvoayad.com" } });
const buy = (body) => run(checkout, { method: "POST", headers: { host: "alvvoayad.com" }, body: { product: "chimera-kit", name: "Test Buyer", email: "t@example.com", phone: "+96890000000", agree: true, ...body } });
const fetchFile = (link) => run(download, { query: { t: new URL(link).searchParams.get("t") } });
const KEYS = ["THAWANI_BASE", "THAWANI_SECRET_KEY", "THAWANI_PUBLISHABLE_KEY", "KIT_URL", "GUIDE_ANIM_URL", "DOWNLOAD_SECRET", "MAIL_USER", "MAIL_PASS", "CRON_SECRET", "SIGNUPS_KEY", "SITE_URL"];
const setEnv = (vars) => { for (const k of KEYS) delete process.env[k]; Object.assign(process.env, vars); };
const withFile = () => store.set(PRODUCTS["animation-guide"].blob, { body: ZIP, uploadedAt: new Date().toISOString() });
beforeEach(() => { calls = []; store.clear(); mails.length = 0; mailFails = false; setEnv({}); PRODUCTS["animation-guide"].open = false; });

// --- the thanks page: paid -> signed link -> the real file ---
test("paid on live keys -> signed link on the live site; the link streams the guide zip with its name", async () => {
  setEnv(LIVE); withFile(); reply(session({ payment_status: "paid" }));
  const r = await ask();
  assert.equal(r.code, 200); assert.equal(r.body.paid, true); assert.equal(r.headers["Cache-Control"], "no-store");
  assert.match(r.body.download, /^https:\/\/www\.alvvoayad\.com\/api\/download\?t=[\w-]+\.[\w-]+$/);
  assert.match(calls[0].url, /^https:\/\/checkout\.thawani\.om\/api\/v1\/checkout\/reference\/AVTESTMXBG3N06$/);
  const f = await fetchFile(r.body.download);
  assert.equal(f.code, 200); assert.deepEqual(Buffer.from(f.body), ZIP);
  assert.equal(f.headers["Content-Type"], "application/zip");
  assert.match(f.headers["Content-Disposition"], /filename="make-any-animated-video\.zip"; filename\*=UTF-8''%D8%A7%D8%B5%D9%86%D8%B9/);
  assert.equal(decodeURIComponent(f.headers["Content-Disposition"].split("''")[1]), "اصنع-أي-فيديو-متحرك.zip");
  assert.match(f.headers["Cache-Control"], /no-store/);
});
test("paid -> the order is recorded once (paidAt, amount) under orders/, never under waitlist/", async () => {
  setEnv(LIVE); withFile(); reply(session({ payment_status: "paid" }));
  await ask(); const first = JSON.parse(store.get(`orders/${REF}.json`).body);
  assert.equal(first.amount, 20000); assert.ok(first.paidAt); assert.equal(first.email, "buyer@example.com");
  await ask(); assert.equal(JSON.parse(store.get(`orders/${REF}.json`).body).paidAt, first.paidAt);
  assert.ok(![...store.keys()].some((k) => k.startsWith("waitlist/")));
});
for (const status of ["unpaid", "cancelled", "expired", "refunded", "PAID", ""]) {
  test(`payment_status "${status}" -> no link, nothing recorded as paid`, async () => {
    setEnv(LIVE); withFile(); reply(session({ payment_status: status }));
    const r = await ask(); assert.equal(r.body.paid, false); assert.equal(r.body.download, null); assert.equal(store.has(`orders/${REF}.json`), false);
  });
}
test("forged ref -> 404, no link", async () => {
  setEnv(LIVE); withFile(); reply(NOT_FOUND, 400);
  const r = await ask("AVFORGED123XYZ"); assert.equal(r.code, 404); assert.equal(r.body.download, undefined);
});
test("session that answers for a different ref -> 404", async () => {
  setEnv(LIVE); withFile(); reply(session({ payment_status: "paid", client_reference_id: "AVSOMEONEELSE" }));
  assert.equal((await ask()).code, 404);
});
test("ref is reduced to letters and digits before it reaches Thawani; empty -> 400", async () => {
  setEnv(LIVE); reply(NOT_FOUND, 400);
  await ask("AV1/../../x?y=1"); assert.match(calls[0].url, /\/reference\/AV1xy1$/);
  assert.equal((await ask("../")).code, 400);
});
test("paid but product unknown or missing -> no link", async () => {
  setEnv({ ...LIVE, KIT_URL: KIT }); withFile();
  for (const product of ["not-a-product", undefined, "__proto__", "toString", "constructor"]) {
    reply(session({ payment_status: "paid" }, { product })); assert.equal((await ask()).body.download, null, String(product));
  }
});
test("live, paid, but the file is not uploaded -> no link (never a link to nothing)", async () => {
  setEnv(LIVE); reply(session({ payment_status: "paid" })); assert.equal((await ask()).body.download, null);
});
test("no DOWNLOAD_SECRET (or a short one) -> no link at all", async () => {
  for (const s of [undefined, "short"]) {
    const e = { ...LIVE }; delete e.DOWNLOAD_SECRET; if (s) e.DOWNLOAD_SECRET = s; setEnv(e); withFile(); reply(session({ payment_status: "paid" }));
    assert.equal((await ask()).body.download, null, String(s));
  }
});
test("Thawani unreachable -> 502, no link", async () => {
  setEnv(LIVE); down(); const r = await ask(); assert.equal(r.code, 502); assert.equal(r.body.download, undefined);
});

// --- sandbox (test-card) payments only ever unlock a test file ---
test("paid on sandbox keys -> a link, but it serves a TEST text file, never the real zip (even when uploaded)", async () => {
  setEnv(UATENV); withFile(); reply(session({ payment_status: "paid" }));
  const r = await ask(); assert.equal(r.body.sandbox, true); assert.match(r.body.download, /^https:\/\/alvvoayad\.com\/api\/download\?t=/);
  assert.match(calls[0].url, /^https:\/\/uatcheckout\.thawani\.om\//);
  const f = await fetchFile(r.body.download);
  assert.equal(f.code, 200); assert.match(f.body, /^TEST ORDER AVTESTMXBG3N06/); assert.match(f.headers["Content-Disposition"], /TEST-ORDER-/);
  assert.notDeepEqual(Buffer.from(String(f.body)), ZIP);
});

// --- the link itself ---
test("tampered, expired, swapped-product or foreign-secret tokens -> 410, no file", async () => {
  setEnv(LIVE); withFile();
  const good = sign({ ref: REF, product: "animation-guide", sandbox: false });
  assert.ok(verify(good));
  const [body, sig] = good.split(".");
  const swapped = Buffer.from(JSON.stringify({ ...JSON.parse(Buffer.from(body, "base64url")), s: 0, p: "chimera-kit" })).toString("base64url") + "." + sig;
  const old = sign({ ref: REF, product: "animation-guide", sandbox: false }, Date.now() - (LINK_DAYS * 864e5 + 1000));
  process.env.DOWNLOAD_SECRET = "x".repeat(40); const foreign = sign({ ref: REF, product: "animation-guide" }); process.env.DOWNLOAD_SECRET = SECRET;
  for (const t of [swapped, old, foreign, body, `${body}.`, "", "a.b.c"]) {
    const f = await run(download, { query: { t } }); assert.equal(f.code, 410, t.slice(0, 20)); assert.match(String(f.body), /expired/);
  }
  const sandboxFlip = Buffer.from(JSON.stringify({ ...JSON.parse(Buffer.from(body, "base64url")), s: 1 })).toString("base64url") + "." + sig;
  assert.equal((await run(download, { query: { t: sandboxFlip } })).code, 410);
});
test("a URL product (Chimera Kit) -> paid link redirects to KIT_URL", async () => {
  setEnv({ ...LIVE, KIT_URL: KIT }); reply(session({ payment_status: "paid", products: [{ name: "Chimera Kit" }] }, { product: "chimera-kit" }));
  const r = await ask(); const f = await fetchFile(r.body.download); assert.equal(f.code, 302); assert.equal(f.headers.Location, KIT);
});

// --- email: off until a sender is set; once per order when on ---
test("mail off (no sender set) -> link still works, emailed false, nothing sent", async () => {
  setEnv(LIVE); withFile(); reply(session({ payment_status: "paid" }));
  const r = await ask(); assert.ok(r.body.download); assert.equal(r.body.emailed, false); assert.equal(mails.length, 0);
});
test("mail on -> the buyer gets the same link once, however many times the page or sweep asks", async () => {
  setEnv({ ...LIVE, MAIL_USER: "shop@example.com", MAIL_PASS: "app-pass" }); withFile(); reply(session({ payment_status: "paid" }));
  const r = await ask(); await ask(); await ask();
  assert.equal(mails.length, 1); assert.equal(mails[0].to, "buyer@example.com"); assert.ok(mails[0].text.includes(r.body.download));
  assert.equal(r.body.emailed, true);
});
test("mail fails -> not marked sent, the next ask sends it", async () => {
  setEnv({ ...LIVE, MAIL_USER: "shop@example.com", MAIL_PASS: "app-pass" }); withFile(); reply(session({ payment_status: "paid" }));
  mailFails = true; assert.equal((await ask()).body.emailed, false);
  mailFails = false; assert.equal((await ask()).body.emailed, true); assert.equal(mails.length, 1);
});

// --- checkout ---
test("animation-guide is priced at 20 OMR but closed: live checkout refuses before any Thawani session, even with the file", async () => {
  setEnv(LIVE); withFile(); reply({ success: true, data: { session_id: "x" } });
  assert.equal(PRODUCTS["animation-guide"].baisa, 20000); assert.equal(PRODUCTS["animation-guide"].open, false);
  const r = await buy({ product: "animation-guide" }); assert.equal(r.code, 503); assert.equal(calls.length, 0);
});
test("animation-guide open but file not uploaded -> live refuses", async () => {
  PRODUCTS["animation-guide"].open = true; setEnv(LIVE); reply({ success: true, data: { session_id: "x" } });
  assert.equal((await buy({ product: "animation-guide" })).code, 503); assert.equal(calls.length, 0);
});
test("animation-guide open + file -> session at 20.000 OMR, back to /store/animation, order kept for the sweep", async () => {
  PRODUCTS["animation-guide"].open = true; setEnv(LIVE); withFile(); reply({ success: true, code: 2004, data: { session_id: "checkout_g" } });
  const r = await buy({ product: "animation-guide", baisa: 1, unit_amount: 1 }); assert.equal(r.code, 200);
  const sent = JSON.parse(calls[0].init.body);
  assert.equal(sent.products[0].unit_amount, 20000); assert.equal(sent.metadata.product, "animation-guide");
  assert.equal(sent.success_url, `https://alvvoayad.com/store/animation/thanks/?ref=${sent.client_reference_id}`);
  const o = JSON.parse(store.get(`orders/${r.body.ref}.json`).body);
  assert.equal(o.email, "t@example.com"); assert.equal(o.product, "animation-guide"); assert.equal(o.sandbox, false); assert.equal(o.paidAt, undefined);
});
test("sandbox keys -> test session opens (previews stay testable), order marked sandbox", async () => {
  setEnv(UATENV); reply({ success: true, code: 2004, data: { session_id: "checkout_uat" } });
  const r = await buy({ product: "animation-guide" }); assert.equal(r.code, 200); assert.match(r.body.url, /^https:\/\/uatcheckout\.thawani\.om\/pay\/checkout_uat/);
  assert.equal(JSON.parse(store.get(`orders/${r.body.ref}.json`).body).sandbox, true);
});
test("chimera-kit: live + no KIT_URL refuses; with it -> session at the server price", async () => {
  setEnv(LIVE); reply({ success: true, code: 2004, data: { session_id: "checkout_abc" } });
  assert.equal((await buy()).code, 503); assert.equal(calls.length, 0);
  setEnv({ ...LIVE, KIT_URL: KIT }); const r = await buy({ baisa: 1 });
  assert.equal(r.code, 200); assert.equal(JSON.parse(calls[0].init.body).products[0].unit_amount, PRODUCTS["chimera-kit"].baisa);
});
test("unknown product -> 400; Thawani unreachable at checkout -> 502", async () => {
  setEnv({ ...LIVE, KIT_URL: KIT }); reply({});
  for (const product of ["not-a-product", "__proto__", undefined]) assert.equal((await buy({ product })).code, 400);
  assert.equal(calls.length, 0); down(); assert.equal((await buy()).code, 502);
});
test("fileFor reads only the product's own env var", () => {
  for (const [id, p] of Object.entries(PRODUCTS)) if (p.file) {
    assert.equal(fileFor(id, { [p.file]: KIT }), KIT); assert.equal(fileFor(id, { OTHER_URL: KIT }), null);
  }
});

// --- the sweep (cron) + his alert feed ---
const sweep = (headers) => run(orders, { headers: { host: "alvvoayad.com", ...headers } });
test("sweep: no or wrong key -> 401", async () => {
  setEnv({ ...LIVE, CRON_SECRET: "c".repeat(32), SIGNUPS_KEY: "k".repeat(32) });
  for (const h of [{}, { authorization: "Bearer nope" }, { "x-key": "nope" }]) assert.equal((await sweep(h)).code, 401);
});
test("sweep: a buyer who paid but never reached the thanks page is found, recorded and emailed; feed has no email/phone", async () => {
  setEnv({ ...LIVE, CRON_SECRET: "c".repeat(32), MAIL_USER: "shop@example.com", MAIL_PASS: "p" }); withFile();
  store.set(`orders/${REF}.json`, { body: JSON.stringify({ ref: REF, product: "animation-guide", name: "Test", email: "buyer@example.com", phone: "+96890000000", at: new Date().toISOString(), sandbox: false }), uploadedAt: new Date().toISOString() });
  reply(session({ payment_status: "paid" }));
  const r = await sweep({ authorization: `Bearer ${"c".repeat(32)}` });
  assert.equal(r.code, 200); assert.equal(r.body.paid.length, 1); assert.equal(r.body.paid[0].ref, REF); assert.equal(r.body.paid[0].emailed, true);
  assert.equal(mails.length, 1); assert.ok(!JSON.stringify(r.body).includes("buyer@example.com")); assert.ok(!JSON.stringify(r.body).includes("9000"));
  calls = []; await sweep({ authorization: `Bearer ${"c".repeat(32)}` }); assert.equal(calls.length, 0, "a paid order is not asked again"); assert.equal(mails.length, 1);
});
test("sweep: unpaid stays out of the feed; a test-card order is never touched by the live sweep", async () => {
  setEnv({ ...LIVE, SIGNUPS_KEY: "k".repeat(32) }); withFile();
  const at = new Date().toISOString();
  store.set("orders/AVUNPAID.json", { body: JSON.stringify({ ref: "AVUNPAID", product: "animation-guide", at, sandbox: false }), uploadedAt: at });
  store.set("orders/AVSANDBOX.json", { body: JSON.stringify({ ref: "AVSANDBOX", product: "animation-guide", at, sandbox: true, paidAt: at }), uploadedAt: at });
  reply(session({ payment_status: "unpaid", client_reference_id: "AVUNPAID" }));
  const r = await sweep({ "x-key": "k".repeat(32) });
  assert.deepEqual(r.body.paid, []); assert.equal(calls.length, 1); assert.match(calls[0].url, /AVUNPAID$/);
});

// --- added after review (2026-12-20) ---
test("live checkout refuses when the signing secret is missing, even open + file (no money without a working link)", async () => {
  PRODUCTS["animation-guide"].open = true; const e = { ...LIVE }; delete e.DOWNLOAD_SECRET; setEnv(e); withFile(); reply({ success: true, data: { session_id: "x" } });
  assert.equal((await buy({ product: "animation-guide" })).code, 503); assert.equal(calls.length, 0);
});
test("feed tells him whether the buyer saw the download page: sweep-only paid -> shown false; thanks page -> shown true", async () => {
  setEnv({ ...LIVE, SIGNUPS_KEY: "k".repeat(32) }); withFile();
  const at = new Date().toISOString();
  store.set(`orders/${REF}.json`, { body: JSON.stringify({ ref: REF, product: "animation-guide", name: "Test", email: "buyer@example.com", at, sandbox: false }), uploadedAt: at });
  reply(session({ payment_status: "paid" }));
  let r = await sweep({ "x-key": "k".repeat(32) }); assert.deepEqual(r.body.paid, [], "fresh, unopened: not yet");
  const o = JSON.parse(store.get(`orders/${REF}.json`).body); o.paidAt = new Date(Date.now() - 11 * 6e4).toISOString();
  store.set(`orders/${REF}.json`, { body: JSON.stringify(o), uploadedAt: at });
  r = await sweep({ "x-key": "k".repeat(32) }); assert.equal(r.body.paid[0].shown, false);
  await ask(); r = await sweep({ "x-key": "k".repeat(32) }); assert.equal(r.body.paid[0].shown, true);
});

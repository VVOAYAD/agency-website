// Store delivery: a download link only for a session Thawani itself reports as paid. Run: npm test (node --test, no deps).
// Fixtures are real Thawani UAT responses captured 2026-12-06 (GET /api/v1/checkout/reference/<ref>), only payment_status varied;
// the "paid" shape was confirmed on a real UAT test-card payment (ref AVMXBGFIE76ROK): same keys, payment_status "paid", metadata.product kept.
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import order from "../api/order.js";
import checkout, { PRODUCTS, fileFor } from "../api/checkout.js";

const REF = "AVTESTMXBG3N06";
const session = (over = {}, meta = {}) => ({ success: true, code: 2000, description: "session retrieved successfully", data: {
  mode: "payment", session_id: "checkout_aeKIlo0fNyZAW7gCQB5QLVDnkIAHsz7aA6PJwpt1YALi8rMffh", client_reference_id: REF, customer_id: null,
  products: [{ name: "Chimera Kit", unit_amount: 30000, quantity: 1 }], total_amount: 30000, currency: "OMR", payment_status: "unpaid",
  invoice: "20261206241700", metadata: { "Customer name": "Test", "order id": REF, product: "chimera-kit", ...meta },
  created_at: "2026-12-06T06:13:17.2759488", expire_at: "2026-12-07T06:13:17.272845", ...over } });
const NOT_FOUND = { success: false, code: 4003, description: "session not found" };   // real UAT answer for a forged ref (HTTP 400)
const KIT = "https://example.com/kit.zip?export=download&id=abc";
const LIVE = { THAWANI_BASE: "https://checkout.thawani.om", THAWANI_SECRET_KEY: "fake-live-secret", THAWANI_PUBLISHABLE_KEY: "fake-live-pub" };

let calls;
const reply = (body, status = 200) => { globalThis.fetch = async (url, init) => { calls.push({ url, init }); return { status, json: async () => body }; }; };
const down = () => { globalThis.fetch = async (url) => { calls.push({ url }); throw new Error("ECONNRESET"); }; };
const run = async (h, req) => { const res = { code: 0, body: null, headers: {}, status(c) { this.code = c; return this; }, json(b) { this.body = b; return this; }, setHeader(k, v) { this.headers[k] = v; } }; await h(req, res); return res; };
const ask = (ref = REF) => run(order, { query: { ref } });
const buy = (body) => run(checkout, { method: "POST", headers: { host: "alvvoayad.com" }, body: { product: "chimera-kit", name: "Test Buyer", email: "t@example.com", phone: "+96890000000", agree: true, ...body } });
const setEnv = (vars) => { for (const k of ["THAWANI_BASE", "THAWANI_SECRET_KEY", "THAWANI_PUBLISHABLE_KEY", "KIT_URL", "GUIDE_ANIM_URL"]) delete process.env[k]; Object.assign(process.env, vars); };
beforeEach(() => { calls = []; setEnv({}); });

// --- order: what the thanks page gets ---
test("paid on live keys -> the product's own link", async () => {
  setEnv({ ...LIVE, KIT_URL: KIT }); reply(session({ payment_status: "paid" }));
  const r = await ask();
  assert.equal(r.code, 200); assert.equal(r.body.paid, true); assert.equal(r.body.download, KIT);
  assert.match(calls[0].url, /^https:\/\/checkout\.thawani\.om\/api\/v1\/checkout\/reference\/AVTESTMXBG3N06$/);
  assert.equal(r.headers["Cache-Control"], "no-store");
});
for (const status of ["unpaid", "cancelled", "expired", "refunded", "PAID", ""]) {
  test(`payment_status "${status}" -> no link`, async () => {
    setEnv({ ...LIVE, KIT_URL: KIT }); reply(session({ payment_status: status }));
    const r = await ask(); assert.equal(r.body.paid, false); assert.equal(r.body.download, null);
  });
}
test("expired session (unpaid, expire_at in the past) -> no link", async () => {
  setEnv({ ...LIVE, KIT_URL: KIT }); reply(session({ payment_status: "unpaid", expire_at: "2026-12-01T00:00:00" }));
  assert.equal((await ask()).body.download, null);
});
test("forged ref -> 404, no link", async () => {
  setEnv({ ...LIVE, KIT_URL: KIT }); reply(NOT_FOUND, 400);
  const r = await ask("AVFORGED123XYZ"); assert.equal(r.code, 404); assert.equal(r.body.download, undefined);
});
test("session that answers for a different ref -> 404", async () => {
  setEnv({ ...LIVE, KIT_URL: KIT }); reply(session({ payment_status: "paid", client_reference_id: "AVSOMEONEELSE" }));
  assert.equal((await ask()).code, 404);
});
test("ref is reduced to letters and digits before it reaches Thawani; empty -> 400", async () => {
  setEnv({ ...LIVE, KIT_URL: KIT }); reply(NOT_FOUND, 400);
  await ask("AV1/../../x?y=1"); assert.match(calls[0].url, /\/reference\/AV1xy1$/);
  assert.equal((await ask("../")).code, 400);
});
test("paid but product unknown or missing -> no link (never falls back to the Chimera Kit)", async () => {
  setEnv({ ...LIVE, KIT_URL: KIT });
  for (const product of ["not-a-product", undefined, "__proto__", "toString", "constructor"]) {
    reply(session({ payment_status: "paid" }, { product })); assert.equal((await ask()).body.download, null, String(product));
  }
});
test("paid on the sandbox (UAT) keys -> no real file, even if KIT_URL is set", async () => {
  setEnv({ KIT_URL: KIT }); reply(session({ payment_status: "paid" }));
  const r = await ask(); assert.equal(r.body.paid, true); assert.equal(r.body.download, null); assert.equal(r.body.sandbox, true);
  assert.match(calls[0].url, /^https:\/\/uatcheckout\.thawani\.om\//);
});
test("paid but KIT_URL empty or not https -> no link", async () => {
  for (const v of [undefined, "", "  ", "http://example.com/kit.zip", "javascript:alert(1)", "https://a b"]) {
    setEnv({ ...LIVE, ...(v === undefined ? {} : { KIT_URL: v }) }); reply(session({ payment_status: "paid" }));
    assert.equal((await ask()).body.download, null, String(v));
  }
});
test("Thawani unreachable -> 502, no link", async () => {
  setEnv({ ...LIVE, KIT_URL: KIT }); down(); const r = await ask(); assert.equal(r.code, 502); assert.equal(r.body.download, undefined);
});

// --- checkout: no money for a file that is not there ---
test("live keys + file product with no link -> refuses before any Thawani session", async () => {
  setEnv(LIVE); reply({ success: true, data: { session_id: "x" } });
  const r = await buy(); assert.equal(r.code, 503); assert.equal(calls.length, 0);
});
test("live keys + link set -> session at the server price, product in metadata", async () => {
  setEnv({ ...LIVE, KIT_URL: KIT }); reply({ success: true, code: 2004, data: { session_id: "checkout_abc" } });
  const r = await buy({ baisa: 1, unit_amount: 1, price: 1 });
  assert.equal(r.code, 200); assert.equal(r.body.url, "https://checkout.thawani.om/pay/checkout_abc?key=fake-live-pub");
  const sent = JSON.parse(calls[0].init.body);
  assert.equal(sent.products[0].unit_amount, PRODUCTS["chimera-kit"].baisa); assert.equal(sent.metadata.product, "chimera-kit");
  assert.equal(sent.success_url, `https://alvvoayad.com/shop/thanks/?ref=${sent.client_reference_id}`);
});
test("sandbox keys + no link -> still opens a test session (previews stay testable)", async () => {
  reply({ success: true, code: 2004, data: { session_id: "checkout_uat" } });
  const r = await buy(); assert.equal(r.code, 200); assert.match(r.body.url, /^https:\/\/uatcheckout\.thawani\.om\/pay\/checkout_uat/);
});
test("unknown product -> 400", async () => {
  setEnv({ ...LIVE, KIT_URL: KIT }); reply({});
  for (const product of ["not-a-product", "__proto__", undefined]) assert.equal((await buy({ product })).code, 400);
  assert.equal(calls.length, 0);
});
test("Thawani unreachable at checkout -> 502", async () => {
  setEnv({ ...LIVE, KIT_URL: KIT }); down(); assert.equal((await buy()).code, 502);
});
test("every product with a file field names an env var, and fileFor reads only that one", () => {
  for (const [id, p] of Object.entries(PRODUCTS)) if (p.file) {
    assert.match(p.file, /^[A-Z][A-Z0-9_]*_URL$/, id);
    assert.equal(fileFor(id, { [p.file]: KIT }), KIT); assert.equal(fileFor(id, { OTHER_URL: KIT }), null);
  }
});

// --- second product: Animated Video System on the hidden /store page ---
const GUIDE = "https://example.com/guide.zip?export=download&id=g";
test("animation-guide: live keys, no GUIDE_ANIM_URL -> refuses before any Thawani session (KIT_URL does not count)", async () => {
  setEnv({ ...LIVE, KIT_URL: KIT }); reply({ success: true, data: { session_id: "x" } });
  const r = await buy({ product: "animation-guide" }); assert.equal(r.code, 503); assert.equal(calls.length, 0);
});
test("animation-guide: not priced (baisa 0) -> live refuses before any Thawani session, even with its file set", async () => {
  setEnv({ ...LIVE, GUIDE_ANIM_URL: GUIDE }); reply({ success: true, data: { session_id: "x" } });
  assert.equal(PRODUCTS["animation-guide"].baisa, 0);
  const r = await buy({ product: "animation-guide" }); assert.equal(r.code, 503); assert.equal(calls.length, 0);
});
test("animation-guide: priced + link set -> its own price, returns to /store/animation", async (t) => {
  PRODUCTS["animation-guide"].baisa = 12000; t.after(() => { PRODUCTS["animation-guide"].baisa = 0; });
  setEnv({ ...LIVE, GUIDE_ANIM_URL: GUIDE }); reply({ success: true, code: 2004, data: { session_id: "checkout_g" } });
  const r = await buy({ product: "animation-guide" }); assert.equal(r.code, 200);
  const sent = JSON.parse(calls[0].init.body);
  assert.equal(sent.products[0].unit_amount, PRODUCTS["animation-guide"].baisa); assert.equal(sent.metadata.product, "animation-guide");
  assert.equal(sent.success_url, `https://alvvoayad.com/store/animation/thanks/?ref=${sent.client_reference_id}`);
  assert.equal(sent.cancel_url, "https://alvvoayad.com/store/animation/?cancel=1");
});
test("animation-guide paid -> its own file, never the Chimera Kit's", async () => {
  setEnv({ ...LIVE, KIT_URL: KIT, GUIDE_ANIM_URL: GUIDE }); reply(session({ payment_status: "paid" }, { product: "animation-guide" }));
  assert.equal((await ask()).body.download, GUIDE);
});

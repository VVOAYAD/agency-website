// /api/bill: amount only from BILLS, unknown bill refused, paid bill refused, paid check trusts only Thawani's answer.
import { test } from "node:test";
import assert from "node:assert/strict";
import handler, { BILLS } from "../api/bill.js";

const run = async (method, { query = {}, body } = {}) => {
  let code = 200, out;
  const res = { setHeader() {}, status(c) { code = c; return this; }, json(o) { out = o; return this; } };
  await handler({ method, query, body, headers: { host: "alvvoayad.com" } }, res);
  return { code, out };
};
const mock = (fn) => { const calls = []; globalThis.fetch = async (url, init) => { calls.push({ url, init }); return { json: async () => fn(url, init) }; }; return calls; };

test("GET shows the bill with the server amount", async () => {
  const { code, out } = await run("GET", { query: { no: "alv-inv-2026-004" } });
  assert.equal(code, 200); assert.equal(out.amount, "120.000"); assert.equal(out.paid, null); assert.equal(out.agreement, "ALV-AGR-2026-002");
});
test("unknown bill = 404, no Thawani call", async () => {
  const calls = mock(() => ({}));
  assert.equal((await run("GET", { query: { no: "ALV-INV-2026-999" } })).code, 404);
  assert.equal((await run("POST", { body: { no: "ALV-INV-2026-999" } })).code, 404);
  assert.equal(calls.length, 0);
});
test("POST charges the BILLS amount, never the browser's", async () => {
  BILLS["ALV-INV-TEST-1"] = { client: "اختبار", title: "اختبار", en: "Test", baisa: 120000, paid: null };
  try {
    const calls = mock(() => ({ success: true, data: { session_id: "S1" } }));
    const { code, out } = await run("POST", { body: { no: "ALV-INV-TEST-1", amount: 1, baisa: 1 } });
    assert.equal(code, 200); assert.match(out.url, /pay[/]S1/);
    const sent = JSON.parse(calls[0].init.body);
    assert.equal(sent.products[0].unit_amount, 120000); assert.equal(sent.metadata.bill, "ALV-INV-TEST-1");
    assert.ok(sent.products[0].name.length <= 40);
    assert.match(sent.success_url, /^https:[/][/]alvvoayad.com[/]bill[/][?]no=ALV-INV-TEST-1&ref=/);
  } finally { delete BILLS["ALV-INV-TEST-1"]; }
});
test("a bill tied to an agreement refuses payment until the terms are accepted (no Thawani call)", async () => {
  const calls = mock(() => ({ success: true, data: { session_id: "S1" } }));
  BILLS["ALV-INV-TEST-2"] = { client: "اختبار", title: "اختبار", en: "Test", baisa: 1000, paid: null, agreement: "ALV-AGR-TEST-9" };
  let r; try { r = await run("POST", { body: { no: "ALV-INV-TEST-2" } }); } finally { delete BILLS["ALV-INV-TEST-2"]; }
  const { code, out } = r;
  assert.equal(code, 409); assert.equal(out.agree, true);
  assert.ok(!calls.some((c) => String(c.url).includes("checkout/session")));
});
test("a paid bill refuses a second payment", async () => {
  const calls = mock(() => ({}));
  BILLS["ALV-INV-2026-004"].paid = "2026-12-12";
  try { assert.equal((await run("POST", { body: { no: "ALV-INV-2026-004" } })).code, 409); } finally { BILLS["ALV-INV-2026-004"].paid = null; }
  assert.equal(calls.length, 0);
});
test("paid check: only a Thawani session for a known bill counts", async () => {
  mock(() => ({ success: true, data: { client_reference_id: "R1", payment_status: "paid", metadata: { bill: "ALV-INV-2026-004" } } }));
  assert.equal((await run("GET", { query: { ref: "R1" } })).out.paid, true);
  mock(() => ({ success: true, data: { client_reference_id: "R1", payment_status: "paid", metadata: { product: "chimera-kit" } } }));
  assert.equal((await run("GET", { query: { ref: "R1" } })).code, 404);
  mock(() => ({ success: true, data: { client_reference_id: "OTHER", payment_status: "paid", metadata: { bill: "ALV-INV-2026-004" } } }));
  assert.equal((await run("GET", { query: { ref: "R1" } })).code, 404);
});

test("every bill's lines add up to what is charged, and carry the invoice items the law asks for", () => {
  for (const [no, b] of Object.entries(BILLS)) {
    if (!b.lines) continue;
    assert.equal(b.lines.reduce((a, l) => a + l.baisa, 0), b.baisa, no);
    for (const k of ["date", "words", "delivery", "warranty"]) assert.ok(b[k], `${no} ${k}`);
  }
});

test("a bank-transfer bill never opens a card session", async () => {
  const calls = mock(() => ({ success: true, data: { session_id: "S1" } }));
  const { code, out } = await run("POST", { body: { no: "ALV-INV-2026-004" } });
  assert.equal(code, 409); assert.equal(out.transfer, true); assert.equal(calls.length, 0);
  assert.equal((await run("GET", { query: { no: "ALV-INV-2026-004" } })).out.method, "transfer");
});

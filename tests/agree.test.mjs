// /agree: no agreement text in the repo, link secret required before the store is touched, strict headers, no inline code.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import handler, { agreeKey, agreeNo, CONSENTS } from "../api/agree.js";

const run = async (method, { query = {}, body } = {}) => {
  let code = 200, out;
  const res = { setHeader() {}, status(c) { code = c; return this; }, json(o) { out = o; return this; } };
  let touched = 0; const f = globalThis.fetch; globalThis.fetch = async () => { touched++; throw new Error("store touched"); };
  try { await handler({ method, query, body, headers: {} }, res); } finally { globalThis.fetch = f; }
  return { code, out, touched };
};

test("no secret or a short one = 404 without touching the store", async () => {
  for (const query of [{ no: "ALV-AGR-2026-002" }, { no: "ALV-AGR-2026-002", t: "abc" }, { t: "x".repeat(40) }]) {
    const r = await run("GET", { query });
    assert.equal(r.code, 404); assert.equal(r.touched, 0);
  }
  assert.equal((await run("POST", { body: { no: "ALV-AGR-2026-002" } })).touched, 0);
});
test("link parts are cleaned", () => {
  assert.equal(agreeNo("alv-agr-2026-002<script>"), "ALV-AGR-2026-002SCRIPT");
  assert.equal(agreeKey("../../etc/passwd" + "a".repeat(40)), "");
  assert.equal(agreeKey("A".repeat(32)), "A".repeat(32));
});
test("two separate consents, the abroad one names clause 9.2", () => {
  assert.ok(CONSENTS.agree && CONSENTS.abroad && CONSENTS.abroad.includes("9.2"));
});
test("page: external script and style only, headers strict", () => {
  const html = fs.readFileSync("agree/index.html", "utf8");
  assert.ok(!/<script>[^<]/.test(html) && !/<style/.test(html) && !/style="/.test(html));
  assert.ok(!/style="/.test(fs.readFileSync("agree/agree.js", "utf8")));
  const h = JSON.parse(fs.readFileSync("vercel.json", "utf8")).headers.find((x) => x.source.startsWith("/agree"));
  const csp = h.headers.find((x) => x.key === "Content-Security-Policy").value;
  assert.match(csp, /script-src 'self'/); assert.match(csp, /frame-ancestors 'none'/);
  assert.ok(h.headers.some((x) => x.key === "X-Robots-Tag"));
});
test("no agreement text or signatures in the repo", () => {
  const files = fs.readdirSync(".", { recursive: true }).filter((f) => !String(f).startsWith("node_modules") && !String(f).startsWith(".git"));
  assert.ok(!files.some((f) => /terms\.json$|signed\.json$|ALV-AGR-.*\.json$/.test(String(f))));
});

test("signer fields: Arabic-keypad digits and spaced +968 numbers accepted, one-word name refused", async () => {
  const { validate } = await import("../api/agree.js");
  const base = { agree: true, abroad: true, sig: "" };
  const ok = validate({ ...base, name: "محمد الفارسي", id: "١٢٣٤٥٦٧٨", phone: "+968 9912 3456" });
  assert.equal(ok.errors.id, undefined); assert.equal(ok.errors.phone, undefined); assert.equal(ok.errors.name, undefined);
  assert.equal(ok.id, "12345678"); assert.equal(ok.phone, "+96899123456");
  assert.equal(validate({ ...base, name: "محمد الفارسي", id: "۱۲۳۴۵", phone: "٩٩١٢٣٤٥٦" }).phone, "99123456");
  assert.ok(validate({ ...base, name: "محمد", id: "12345678", phone: "99123456" }).errors.name);
  assert.ok(validate({ ...base, name: "محمد الفارسي", id: "12345678", phone: "99123456" }).errors.sig);
});

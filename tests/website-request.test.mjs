// /book#website: "a website for you" requests live beside the /book signups and must never mix with them.
import { test, mock } from "node:test";
import assert from "node:assert/strict";
const saved = [];
mock.module("@vercel/blob", { namedExports: { put: async (path, body) => { saved.push({ path, entry: JSON.parse(body) }); } } });
const { default: handler } = await import("../api/waitlist.js");
const send = async (body) => {
  const out = {}; const res = { status(c) { out.code = c; return this; }, json(b) { out.body = b; return this; } };
  const before = saved.length; await handler({ method: "POST", headers: {}, body }, res);
  return { code: out.code, entry: saved.length > before ? saved.at(-1).entry : null };
};
const ask = { interest: "website", name: "سالم", contact: "+966 50 000 0000", business: "عيادة أسنان", want: "الزبون يحجز بنفسه" };

test("a website request by WhatsApp is saved with its own label", async () => {
  const r = await send(ask);
  assert.equal(r.code, 200); assert.equal(r.entry.interest, "website");
  assert.equal(r.entry.whatsapp, ask.contact); assert.equal(r.entry.email, "");
  assert.equal(r.entry.business, ask.business); assert.equal(r.entry.want, ask.want);
});
test("a website request by email lands in email, not WhatsApp", async () => {
  const r = await send({ ...ask, contact: "Salem@Example.com" });
  assert.equal(r.entry.email, "salem@example.com"); assert.equal(r.entry.whatsapp, "");
});
test("an incomplete or unreachable request is refused and not saved", async () => {
  for (const bad of [{ name: "" }, { contact: "123" }, { contact: "call me" }, { business: "" }, { want: " " }]) {
    const r = await send({ ...ask, ...bad }); assert.equal(r.code, 400, JSON.stringify(bad)); assert.equal(r.entry, null);
  }
});
test("the book signup is unchanged and carries no website fields", async () => {
  const r = await send({ interest: "book", name: "نور", email: "n@example.com", whatsapp: "", business: "x", want: "y" });
  assert.equal(r.code, 200); assert.equal(r.entry.interest, "book");
  assert.ok(!("business" in r.entry) && !("want" in r.entry));
  assert.equal((await send({ interest: "book", name: "نور", email: "bad" })).code, 400);
});
test("bots that fill the hidden field are dropped", async () => {
  const r = await send({ ...ask, company: "x" }); assert.equal(r.code, 200); assert.equal(r.entry, null);
});

test("the website price line stays off until he gives the number", async () => {
  const { readFileSync } = await import("node:fs");
  assert.match(readFileSync(new URL("../book/book.js", import.meta.url), "utf8"), /const WEBSITE_PRICE = "";/);
  assert.match(readFileSync(new URL("../book/index.html", import.meta.url), "utf8"), /id="web-price" hidden><\/p>/);
});

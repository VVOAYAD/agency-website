// What the store promises must match what the buyer gets (checked against the guide, 2026-12-15).
import { test } from "node:test"; import assert from "node:assert/strict"; import { readFileSync } from "node:fs";
const read = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8");
test("the animation guide says a paid Claude plan is needed, and never promises no subscription", () => {
  for (const p of ["store/index.html", "store/animation/index.html"]) {
    assert.match(read(p), /Claude Pro/, p); assert.match(read(p), /20 دولار/, p);
    assert.doesNotMatch(read(p), /بدون أي اشتراك|no subscription/i, p);
  }
});
test("the paused Chimera Kit shows no price and no way to pay", () => {
  assert.doesNotMatch(read("shop/index.html"), /30\.000|<form|api\/checkout|اشترِ/);
});
test("the refund page makes no free-setup promise, and keeps what MD 499/2023 Art 9 asks for", () => {
  const r = read("refund/index.html");
  assert.doesNotMatch(r, /نساعدك ببلاش|help for free/); assert.match(r, /L4016801/); assert.match(r, /mailto:/);
});
test("the guide page lists all 17 steps, its proof pictures exist, and it borrows no like/sales counts", () => {
  const p = read("store/animation/index.html");
  assert.deepEqual([...p.matchAll(/<li><i>(\d+)<\/i>/g)].map((m) => +m[1]), Array.from({ length: 17 }, (_, i) => i + 1));
  const imgs = [...p.matchAll(/src="\/(store\/animation\/[^"]+\.webp)"/g)].map((m) => m[1]);
  assert.equal(imgs.length, 6);
  for (const i of imgs) assert.ok(readFileSync(new URL("../" + i, import.meta.url)).length > 1000, i);
  assert.doesNotMatch(p, /37[.,]7|\d+\s?K likes|إعجاب/i);   // the ×11 reel was not made with this guide
});

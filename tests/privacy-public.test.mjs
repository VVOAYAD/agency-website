// His rule 2026-12-12: public pages carry the ALVVO brand, never his personal details
// (his name, CR number, home town, personal handle). Contact stays: business email + WhatsApp link.
import { test } from "node:test"; import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs"; import { join } from "node:path";
const ROOT = new URL("../", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
const SKIP = new Set(["node_modules", ".git", ".next", ".vercel", ".claude", "tests", "tools", "guide", "design", "vendor"]);
const pages = [];
(function walk(d) { for (const n of readdirSync(d)) { const p = join(d, n); if (SKIP.has(n)) continue;
  if (statSync(p).isDirectory()) walk(p); else if (/\.(html|js)$/.test(n)) pages.push(p); } })(ROOT);
const PERSONAL = /riyami|الريامي|المؤيد|1649750|5552086|\bbarka\b|بركاء|ش\.ش\.و|\bVVOAYAD\b|\bvvoayad@gmail/i;
test("no public page or API shows his personal details", () => {
  const hits = pages.filter((p) => !/asma/i.test(p) && PERSONAL.test(readFileSync(p, "utf8").replace(/Asma Al Riyami|asmaalriyami/gi, "")));
  assert.deepEqual(hits.map((p) => p.slice(ROOT.length)), []);
});

// MD 499/2023 Art 9: the store publishes, through a link, its e-commerce licence number, contact,
// return policy, complaints procedure and terms. The licence is business data, not personal.
test("policy pages carry the e-commerce licence, contact and a complaints procedure", () => {
  const read = (p) => readFileSync(join(ROOT, p), "utf8");
  for (const p of ["refund/index.html", "terms/index.html", "privacy/index.html"]) assert.match(read(p), /L4016801/, p);
  const refund = read("refund/index.html");
  assert.match(refund, /الشكاوى/); assert.match(refund, /Complaints/);
  assert.match(refund, /mailto:/); assert.match(refund, /قانون حماية المستهلك/);
});

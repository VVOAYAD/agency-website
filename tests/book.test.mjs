// /book — the «احسبها في ثواني» student funnel (@almoayad.ai bio link; his ask 2026-12-12).
// Static page from Muse, served as-is. These checks are the gate before every push of book/.
// Skipped until book/index.html exists. Run: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const ROOT = new URL("../", import.meta.url);
const PAGE = new URL("book/index.html", ROOT);
const SITE = "https://www.alvvoayad.com";   // apex 307s to www, so every absolute URL uses www
const has = existsSync(PAGE);
const html = has ? readFileSync(PAGE, "utf8") : "";
const head = html.split(/<\/head>/i)[0] || "";
const meta = (attr, key) => (head.match(new RegExp(`<meta[^>]+${attr}=["']${key}["'][^>]*>`, "i")) || [""])[0].match(/content=["']([^"']*)["']/i)?.[1];
const hrefs = [...html.matchAll(/\s(?:href|src)=["']([^"']+)["']/gi)].map((m) => m[1]);
const o = { skip: has ? false : "book/index.html not delivered yet" };

test("Arabic RTL document", o, () => {
  assert.match(html, /<html[^>]*\blang=["']ar["']/i);
  assert.match(html, /<html[^>]*\bdir=["']rtl["']/i);
  assert.match(head, /<meta[^>]+charset=["']?utf-8/i);
});

test("mobile viewport", o, () => {
  assert.match(head, /<meta[^>]+name=["']viewport["'][^>]+width=device-width/i);
});

test("title + description, indexable", o, () => {
  const title = head.match(/<title>([^<]+)<\/title>/i)?.[1]?.trim();
  assert.ok(title && /[؀-ۿ]/.test(title), "Arabic <title>");
  assert.ok(meta("name", "description")?.length > 20, "meta description");
  assert.doesNotMatch(head, /noindex/i, "bio-link page must be indexable");
});

test("Open Graph + Twitter card, absolute www URLs, image on disk", o, () => {
  for (const k of ["og:title", "og:description", "og:image", "og:url", "og:type", "og:locale"]) assert.ok(meta("property", k), k);
  assert.equal(meta("property", "og:url"), `${SITE}/book`);
  assert.equal(meta("property", "og:locale"), "ar_AR");
  const img = meta("property", "og:image");
  assert.ok(img.startsWith(`${SITE}/`), "og:image absolute on www");
  assert.ok(existsSync(new URL(img.slice(SITE.length + 1), ROOT)), `og:image file exists: ${img}`);
  assert.equal(meta("name", "twitter:card"), "summary_large_image");
  assert.match(head, /<link[^>]+rel=["']canonical["'][^>]+href=["']https:\/\/www\.alvvoayad\.com\/book["']/i);
});

test("free PDF: absolute link, real PDF on disk", o, () => {
  assert.ok(hrefs.includes("/book/sample-7-tricks.pdf"), "links /book/sample-7-tricks.pdf");
  const pdf = new URL("book/sample-7-tricks.pdf", ROOT);
  assert.ok(existsSync(pdf), "book/sample-7-tricks.pdf present");
  assert.equal(readFileSync(pdf).subarray(0, 5).toString(), "%PDF-");
});

test("no relative links (served at /book with no trailing slash, they would resolve to the site root)", o, () => {
  const bad = hrefs.filter((u) => !/^(\/|https?:|#|mailto:|tel:|data:|whatsapp:)/i.test(u));
  assert.deepEqual(bad, []);
});

test("no WhatsApp number on /book (his call 2026-12-12: don't expose his number on the student funnel)", o, () => {
  assert.doesNotMatch(html, /wa\.me|api\.whatsapp\.com|\+?968\s?\d{4}/i);
});

// No tracking on /book: his order 2026-12-12 "Make sure u dont add anything that will cost me money". Vercel Web Analytics bills per event,
// so it was enabled then disabled the same day. Bring it back only on his word.
test("no trackers (nothing billed per visit)", o, () => {
  assert.doesNotMatch(html, /_vercel\/insights|@vercel\/analytics|window\.va\b|googletagmanager|gtag\(|fbq\(|plausible|posthog|clarity\.ms/i);
});

test("nothing invented: no price, testimonials or download counts", o, () => {
  const body = html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, "");
  assert.doesNotMatch(body, /(ر\.ع|ريال|OMR|\bUSD\b|\$\s?\d|\d+\s?\$)/i, "price");
  assert.doesNotMatch(body, /(testimonial|آراء العملاء|قالوا عن)/i, "testimonials");
  assert.doesNotMatch(body, /\d[\d,.]*\+?\s*(تحميل|طالب حمّل|download)/i, "download count");
});

test("the page states the file's real count (his 12-24: «So like I'm not lying»)", async () => {
  const { T } = await import(new URL("tools/book-pdf/tricks.mjs", ROOT));
  const page = readFileSync(new URL("book/index.html", ROOT), "utf8");
  const said = [...page.matchAll(/(\d+)(?:<\/span>)? حيل حسابية/g)].map((x) => +x[1]);
  assert.ok(said.length >= 3, "the count is stated");
  assert.ok(said.every((n) => n === T.length), `page says ${said.join(",")}, the file has ${T.length}`);
});

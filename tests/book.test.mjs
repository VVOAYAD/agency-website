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

test("every WhatsApp CTA opens a prefilled Arabic message about the 7 tricks + waitlist", o, () => {
  const wa = hrefs.filter((u) => /wa\.me|api\.whatsapp\.com/i.test(u));
  assert.ok(wa.length > 0, "at least one WhatsApp CTA");
  for (const u of wa) {
    const text = new URL(u.replace(/&amp;/g, "&")).searchParams.get("text");
    assert.ok(text && /[؀-ۿ]/.test(text), `prefilled Arabic text: ${u}`);
    assert.match(text, /7|٧|سبع/, "asks for the 7 tricks");
  }
});

// Vercel Web Analytics (enabled on agency-website 2026-12-12, included in Pro; his yes 12-12). Page views are automatic once the script loads;
// the two clicks are custom events: window.va('event', { name }) — the call @vercel/analytics track() makes.
test("analytics: Vercel script + whatsapp_click and pdf_download events", o, () => {
  assert.match(html, /<script[^>]+src=["']\/_vercel\/insights\/script\.js["']/i, "insights script");
  assert.match(html, /window\.va\s*=\s*window\.va\s*\|\|/, "va queue stub before the script loads");
  assert.match(html, /['"]whatsapp_click['"]/, "whatsapp_click event");
  assert.match(html, /['"]pdf_download['"]/, "pdf_download event");
  assert.doesNotMatch(html, /googletagmanager|gtag\(|fbq\(|plausible|posthog|clarity\.ms/i, "no other trackers");
});

test("nothing invented: no price, testimonials or download counts", o, () => {
  const body = html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, "");
  assert.doesNotMatch(body, /(ر\.ع|ريال|OMR|\bUSD\b|\$\s?\d|\d+\s?\$)/i, "price");
  assert.doesNotMatch(body, /(testimonial|آراء العملاء|قالوا عن)/i, "testimonials");
  assert.doesNotMatch(body, /\d[\d,.]*\+?\s*(تحميل|طالب حمّل|download)/i, "download count");
});

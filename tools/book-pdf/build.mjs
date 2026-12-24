// «احسبها في ثواني» free PDF, v2 (his ask 2026-12-17: "explain it as if ur holding their hand … organize it with colors like titles clear - examples , and exercises").
// Phone-size pages (380 × 756 px, whole points so no hairline shows), one small step at a time. Colour code: blue = steps, orange = the new number / the answer, yellow = careful, green = exercises.
// Run: node tools/book-pdf/build.mjs [out.pdf] → writes sample.html + book/sample-7-tricks.pdf. Every sum on every page is recomputed; a wrong one stops the build.
import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import { execFileSync } from "node:child_process"; import { fileURLToPath } from "node:url";
import { T, m, o, pct, stack } from "./tricks.mjs"; import { gift, EX } from "./gift.mjs";
const DIR = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(DIR, "..", "..");
const CHROME = process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe";

const P = []; const page = (html, cls = "", id = "") => P.push({ html: html.replace(/<\/span>\.(?=\s*(<\/p>|<br>|$))/g, "</span>").replace(/<\/span>\. /g, "</span>، "), cls, id });
const step = (n, [t, v, note]) => `<li><span class="sn">${n}</span><div><p class="st">${t}</p><div class="sv${v.includes("<svg") ? " hv" : ""}">${v}</div>${note ? `<p class="nt">${note}</p>` : ""}</div></li>`;
const answer = (q, a, u = "") => `<div class="ansbar${q.includes("من") || q.includes("خصم") ? "" : " l"}"><span>${q}</span><span>=</span><b>${m(`${a}${u}`)}</b></div>`;
const exq = (q) => q.includes("من") ? pct(...q.split("% من ")) : /% \+ /.test(q) ? `<span class="sk">${q.split(" + ").map((x) => m(x)).join(" وفوقه ")}</span>` : m(q);
const NUMW = { 7: "السبع", 8: "الثماني", 9: "التسع", 10: "العشر" }, N = T.length, ALL = `الحيل ${NUMW[N] || N}`;   // every count follows the tricks list
const L = ["أ", "ب", "ج", "د"], FIRST = 5, solPage = (i) => FIRST + T.length * 3 + Math.floor(i / 2);
const MAN = `<path d="M43 44 V30 Q60 24 77 30 V44"/><path d="M43 37 Q60 32 77 37" stroke-opacity=".55"/><path d="M49 31 v6 M55 29 v7 M61 28 v7 M67 29 v7 M73 31 v6" stroke-opacity=".55"/><path d="M43 44 Q43 72 60 72 Q77 72 77 44"/><circle cx="53" cy="56" r="1.6" fill="#F4C29E"/><circle cx="67" cy="56" r="1.6" fill="#F4C29E"/><path d="M55 64 Q60 67 65 64"/><path d="M55 72 V79 M65 72 V79"/><path d="M55 79 Q42 81 36 88 Q30 160 31 236 H89 Q90 160 84 88 Q78 81 65 79"/><path d="M55 79 L60 87 L65 79"/><path d="M60 87 V118"/><path d="M44 98 Q42 136 44 170 M76 98 Q78 136 76 170" stroke-opacity=".55"/><path d="M37 172 Q40 179 44 170 M83 172 Q80 179 76 170"/><path d="M42 236 v5 h13 M78 236 v5 h-13"/>`;

page(`<p class="tag">ملف مجاني من ${m("@almoayad.ai")}</p><h1>احسبها<br><em>في ثواني</em></h1><p class="sub"><b class="o">${m(N)}</b> حيل حسابية، خطوة خطوة<em class="plus">وهدية: جداول ${m(5)} إلى ${m(9)} على أصابعك</em></p>
<svg class="hero" viewBox="0 0 300 256"><text x="205" y="96" class="t1">35 × 35</text><text x="205" y="158" class="t2">1225</text><g class="fig" transform="translate(6 6)">${MAN}</g><path class="gr" d="M0 250 H300"/></svg>
<p class="from">شرح بالخطوات، أمثلة محلولة،<br>وتمارين مع حلولها</p>`, "cover");

page(`<h2>كيف تستخدم الملف</h2><p class="lead">خذ حيلة وحدة في اليوم. كل حيلة ثلاث صفحات:</p>
<ol class="how"><li><span class="sn">1</span><div><b>تعلّمها</b><p>مثال سهل، خطوة ورا خطوة.</p></div></li><li><span class="sn">2</span><div><b>مثال ثاني</b><p>الحالة اللي ممكن توقفك، وكيف تحلّها.</p></div></li><li><span class="sn">3</span><div><b>تمرّن</b><p>تمرين نحلّه مع بعض، وبعده دورك. الحلول بالخطوات آخر الملف.</p></div></li></ol>
<h3>كل لون له معنى</h3><ul class="key"><li><i class="kb"></i><b class="bt">الأزرق</b><span>خطوات وشرح وروابط</span></li><li><i class="ko"></i><b class="o">البرتقالي</b><span>الرقم الجديد، والجواب</span></li><li><i class="ky"></i><b class="yt">الأصفر</b><span>غلطة انتبه لها</span></li><li><i class="kg"></i><b class="gt">الأخضر</b><span>تمارين تحلّها أنت</span></li></ul>`, "intro");

page(`<h2>ثلاثة أشياء تعرفها أول</h2>
<div class="card"><h4>الآحاد والعشرات</h4><div class="dig"><span>4<em>عشرات</em></span><span>7<em>آحاد</em></span></div><p>في العدد ${m(47)}، الرقم اللي على اليمين آحاد، واللي على اليسار عشرات.</p></div>
<div class="card"><h4>علامة ${m("%")}</h4><div class="mid">${pct(20, 50)}</div><p>نقراها «عشرين بالمية من خمسين». معناها: من كل ${m(100)} ناخذ ${m(20)}.</p></div>
<div class="card"><h4>النص والربع</h4><div class="mid">${m("50%")} يعني النص<br>${m("25%")} يعني الربع</div><p>الربع هو نص النص. مثلًا ربع الـ${m(16)}: نصها ${m(8)}، ونص الـ${m(8)} هو ${m(4)}. يعني الربع ${m(4)}.</p></div>`, "basics");

page(`<h2>${ALL}</h2><p class="lead">اضغط على أي حيلة توصلها.</p><ol class="toc">${T.map((t, i) => `<li><a href="#t${i + 1}"><span class="sn or">${i + 1}</span><span class="tn"><b>${t.name}</b><em>${t.use}</em></span><span class="pg">${FIRST + i * 3}</span></a></li>`).join("")}
<li><a href="#s1"><span class="sn gr2">✓</span><span class="tn"><b>الحلول بالخطوات</b></span><span class="pg">${solPage(0)}</span></a></li><li><a href="#zip"><span class="sn gr2">★</span><span class="tn"><b>${ALL} في صفحة وحدة</b></span><span class="pg">${solPage(6) + 1}</span></a></li><li><a href="#gift"><span class="sn or star">★</span><span class="tn"><b>هدية: الجداول على أصابعك</b></span><span class="pg">${solPage(6) + 2}</span></a></li></ol>`, "tocp", "toc");

T.forEach((t, i) => {
  const n = i + 1, head = (sub) => `<header class="hd"><span class="num">${n}</span><div><h2>${t.name}</h2><p>${sub}</p></div></header>`;
  const why = (w) => w ? `<p class="why"><b>ليش تضبط؟</b> ${w}</p>` : "";
  page(`${head(t.use)}<p class="lbl b">خطوة خطوة</p><div class="qbar">${t.q}</div><ol class="steps">${t.steps.map((x, k) => step(k + 1, x)).join("")}</ol>${answer(t.q, t.ans, t.unit)}${why(t.why)}`, t.hand ? "trick hand" : "trick", `t${n}`);
  page(`${head("مثال ثاني")}<p class="lbl b">${t.t2}</p><div class="qbar">${t.q2}</div><ol class="steps">${t.steps2.map((x, k) => step(k + 1, x)).join("")}</ol>${answer(t.q2, t.ans2, t.unit)}<div class="warn"><b>انتبه</b><p>${t.warn}</p></div>${why(t.why2)}`, t.hand ? "trick hand" : "trick");
  page(`${head("تمارين")}<p class="lbl g">نحلّها مع بعض</p><div class="gd"><div class="gq">${t.guide.q}</div>${t.guide.lines.map(([a, b]) => `<p><span>${a}</span><span class="gv">${b}</span></p>`).join("")}</div>
<p class="lbl g">دورك</p><div class="ex">${t.ex.map(([q], k) => `<div><i>${L[k]}</i>${exq(q)}<span class="wr"></span></div>`).join("")}</div>
<p class="lbl g">من يومك</p><div class="day">${t.day[0]}<span class="wr"></span></div><a class="go" href="#s${n}">شيّك حلولك في صفحة ${m(solPage(i))}</a>`, "trick exr");
});

const SP = Math.ceil(T.length / 2);
for (let k = 0; k < T.length; k += 2) page(`<h2>الحلول <em class="pgs">${m(k / 2 + 1)} من ${m(SP)}</em></h2>${T.slice(k, k + 2).map((t, j) => {
  const i = k + j, rows = [["سوا", t.guide.q, t.guide.sol[0], t.guide.sol[1]], ...t.ex.map(([q, a, w], z) => [L[z], exq(q), w, a]), ["يومك", exq(t.day[1]), t.day[3], t.day[2]]];
  return `<section class="sol" id="s${i + 1}"><h4><span class="num sm">${i + 1}</span><span>${t.name}</span><a href="#t${i + 1}">ارجع للشرح</a></h4><table>${rows.map(([l, q, w, a]) => `<tr><td>${l}</td><td>${q}</td><td>${w}</td><td>${m(`${a}${t.unit || ""}`)}</td></tr>`).join("")}</table></section>`;
}).join("")}`, "sols");

page(`<h2>${ALL} في صفحة وحدة</h2><p class="lead">صوّر الشاشة، وخلّها في جوالك.</p><ol class="zip">${T.map((t, i) => `<li><span class="sn or">${i + 1}</span><div><b>${t.name}</b><p>${t.zip[0]}</p><p class="ze">${t.zip[1]}</p></div></li>`).join("")}</ol>`, "zipp", "zip");

gift.forEach(([h, c, id]) => page(h, c, id || ""));

page(`<h2>هذي ${m(o(N))} من ${m(50)}</h2><p>الكتاب الكامل نجهّزه الحين:<br>«احسبها في ثواني، ${m(50)} حيلة حسابية»<br>سجّلت من الرابط تحت؟ يوصلك الخبر أول.</p><p>حيل جديدة على إنستقرام:</p><p class="link">${m("@almoayad.ai")}</p><p class="link sm2"><a href="https://www.alvvoayad.com/book">${m("www.alvvoayad.com/book")}</a></p>`, "end");

// ---------- every sum is recomputed ----------
const plain = (h) => h.replace(/<s>.*?<\/s>/g, "~").replace(/<[^>]+>/g, "").replace(/\s+/g, " "), bad = []; let checked = 0;
const OP = { "×": (a, b) => a * b, "+": (a, b) => a + b, "−": (a, b) => a - b, "÷": (a, b) => a / b };
const calc = (q) => { let r = q.match(/^([\d.]+)% من ([\d.]+)$/); if (r) return +r[1] * r[2] / 100; r = q.match(/^(?:خصم )?([\d.]+)% (?:\+|وفوقه) ([\d.]+)%$/); if (r) return +r[1] + +r[2] - r[1] * r[2] / 100; r = q.match(/^([\d.]+) ([×+−÷]) ([\d.]+)$/); return OP[r[2]](+r[1], +r[3]); };
const eq = (q, a, w) => { checked++; if (!(Math.abs(calc(q) - a) < 1e-9)) bad.push(`${w}: ${q} = ${a}`); };
P.forEach((p, i) => { for (const r of plain(p.html.replace(/<\/?(?!b\b|s\b)[a-z][^>]*>/g, " | ")).matchAll(/([\d.]+) ([×+−÷]) ([\d.]+) = ([\d.]*\d)/g)) eq(`${r[1]} ${r[2]} ${r[3]}`, +r[4], `page ${i + 1}`); });
T.forEach((t, i) => { eq(plain(t.q), t.ans, `trick ${i + 1}`); eq(plain(t.q2), t.ans2, `trick ${i + 1} second`); eq(plain(t.guide.q), t.guide.sol[1], `trick ${i + 1} together`); [...t.ex, t.day.slice(1)].forEach(([q, a]) => eq(q, a, `trick ${i + 1} exercise`)); });
EX.forEach(([q, a]) => eq(q, a, "gift")); eq("7 × 6", 42, "gift");
if (bad.length) { console.error("WRONG SUMS\n" + bad.join("\n")); process.exit(1); }

const html = `<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>احسبها في ثواني — ${N} حيل حسابية خطوة خطوة</title>
<link href="https://fonts.googleapis.com/css2?family=Tajawal:wght@400;500;700;800;900&display=swap" rel="stylesheet"><style>${fs.readFileSync(path.join(DIR, "sample.css"), "utf8")}</style></head><body>
${P.map((p, i) => `<section class="page ${p.cls}"${p.id ? ` id="${p.id}"` : ""}>${p.html}${i && i < P.length - 1 ? `<footer><span>احسبها في ثواني</span><a href="#toc">الفهرس</a><span>${i + 1}</span></footer>` : ""}</section>`).join("\n")}
<script>document.fonts.ready.then(() => { const over = []; document.querySelectorAll(".page").forEach((p, i) => { const f = p.querySelector("footer"), lim = (f || p).getBoundingClientRect().top + (f ? 0 : p.offsetHeight) - 6, r = p.getBoundingClientRect();
  let low = 0; p.querySelectorAll("*").forEach((e) => { if (e.closest("footer")) return; const b = e.getBoundingClientRect(); low = Math.max(low, b.bottom); if (b.left < r.left - 1 || b.right > r.right + 1) over.push("page " + (i + 1) + " sideways"); });
  if (low > lim) over.push("page " + (i + 1) + " by " + Math.round(low - lim) + "px"); }); document.body.dataset.over = over.join(", ") || "none"; });</script></body></html>`;
fs.writeFileSync(path.join(DIR, "sample.html"), html);
const run = (a, o) => execFileSync(CHROME, ["--headless=new", `--user-data-dir=${path.join(prof, "p")}`, "--no-first-run", "--disable-gpu", "--virtual-time-budget=15000", ...a, "file:///" + path.join(DIR, "sample.html").replace(/\\/g, "/")], { timeout: 90000, maxBuffer: 1e8, ...o });
const out = path.resolve(process.argv[2] || path.join(ROOT, "book", "sample-7-tricks.pdf"));
const prof = fs.mkdtempSync(path.join(os.tmpdir(), "book-pdf-")), tmp = path.join(prof, "out.pdf");   // own profile: an open Chrome swallows the job otherwise
const over = (run(["--dump-dom"], { stdio: ["ignore", "pipe", "ignore"] }).toString().match(/data-over="([^"]*)"/) || [])[1];
if (over !== "none") { console.error("RUNS OFF THE PAGE: " + (over || "check did not run")); if (!process.env.DRAFT) process.exit(1); }
run(["--no-pdf-header-footer", `--print-to-pdf=${tmp}`], { stdio: "ignore" });
fs.copyFileSync(tmp, out); try { fs.rmSync(prof, { recursive: true, force: true }); } catch {}
// the /book page states the same counts as the file, always (his 12-24: «I want them to be in alignment with the book in my bio. So like I'm not lying»)
const PAGE = path.join(ROOT, "book", "index.html"), W = Object.values(NUMW).join("|");
fs.writeFileSync(PAGE, fs.readFileSync(PAGE, "utf8").replace(/\d+ حيل حسابية/g, `${N} حيل حسابية`).replace(new RegExp(`الحيل (${W})`, "g"), ALL).replace(/(<span class="n">)\d+(<\/span> حيل)/g, `$1${N}$2`).replace(/<span>\d+ صفحة<\/span>/g, `<span>${P.length} صفحة</span>`));
console.log(`${P.length} pages · ${checked} sums checked · solutions from page ${solPage(0)} · ${Math.round(fs.statSync(out).size / 1024)} KB`);

// The gift at the end of the free PDF (his "maybe we can do more", 2026-12-21): the tables the 3.5 M finger reel's comments asked for. 5 = pairs; 6–9 = two fists. Sums are recomputed by build.mjs.
import { m, o } from "./tricks.mjs";
// two open hands; st[n] = "te" ten (orange) · "fi" five (blue) · "fo" folded · "" up; lb = [[x, y, text, cls]]
const F = [[12, 66], [33, 44], [54, 36], [75, 46], [101, 84]], W = 18;
const X = (n) => (n <= 5 ? F[n - 1][0] : 320 - F[10 - n][0] - W) + W / 2, Y = (n) => (n <= 5 ? F[n - 1][1] : F[10 - n][1]);
const hands = (st, lb = []) => {
  const one = (n) => { const th = n === 5 || n === 6, cx = X(n), base = th ? 146 : 124, fo = (st[n] || "").includes("fo"), top = fo ? base - (th ? 24 : 26) : Y(n);
    return `<g${th ? ` transform="rotate(${n === 6 ? -30 : 30} ${cx} ${base})"` : ""}><rect class="fg ${st[n] || ""}" x="${cx - W / 2}" y="${top}" width="${W}" height="${base - top + 8}" rx="9"/></g>`; };
  const palm = (t) => `<path class="pm" transform="${t}" d="M10 120 Q52 112 95 120 L112 140 Q104 156 92 164 L86 176 H28 L22 164 Q10 148 10 120 Z"/>`;
  const all = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(one).join("");
  return `<svg class="hands" viewBox="0 8 320 172">${["ou", "in"].map((c) => `<g class="${c}">${palm("")}${palm("translate(320 0) scale(-1 1)")}${all}</g>`).join("")}${lb.map(([x, y, t, c = ""]) => `<text class="fn ${c}" x="${x}" y="${y}">${t}</text>`).join("")}</svg>`;
};
const up = (n) => Object.fromEntries([...Array(10)].map((_, i) => [i + 1, i < n ? "" : "fo"]));
const top = (n, t, c) => (n === 5 || n === 6 ? [n === 5 ? 141 : 179, 84, t, c] : [X(n), Y(n) - 7, t, c]);
// ×5: n fingers up, paired from the left; every pair is 10, the one left over is 5
const arc = (a, b) => [(X(a) + X(b)) / 2, Math.min(Y(a), Y(b)) - 9, 10, "te"];
const five = (n) => { const st = up(n), lb = []; for (let k = 1; k + 1 <= n; k += 2) { st[k] = st[k + 1] = k % 4 === 1 ? "te" : "te b"; lb.push(k === 5 ? [160, 70, 10, "te"] : arc(k, k + 1)); } if (n % 2) { st[n] = "fi"; lb.push(top(n, 5, "fi")); } return hands(st, lb); };
// 6–9: left raises 4,3,2,1 (index first), right raises 7,8,9,10
const L = [4, 3, 2, 1], R = [7, 8, 9, 10];
const six = (a, b, tens) => { const st = {}, lb = []; for (let n = 1; n <= 10; n++) st[n] = "fo"; const ups = [...L.slice(0, a - 5).reverse(), ...R.slice(0, b - 5)];
  ups.forEach((n, k) => { st[n] = tens ? "te" : ""; lb.push(top(n, tens ? (k + 1) * 10 : n <= 5 ? 10 - n : n - 1, tens ? "te" : "")); });
  if (tens) { for (let n = 1; n <= 10; n++) if (st[n] === "fo") st[n] = "fo fi"; lb.push([53, 154, 10 - a, "fi big"], [267, 154, 10 - b, "fi big"]); } return hands(st, lb); };

const head = (h, sub) => `<header class="hd"><span class="num star">★</span><div><h2>${h}</h2><p>${sub}</p></div></header>`;
const step = (n, [t, v, note]) => `<li><span class="sn">${n}</span><div><p class="st">${t}</p>${v ? `<div class="sv${v.includes("<svg") ? " hv" : ""}">${v}</div>` : ""}${note ? `<p class="nt">${note}</p>` : ""}</div></li>`;
const ans = (q, a) => `<div class="ansbar l"><span>${m(q)}</span><span>=</span><b>${m(a)}</b></div>`;
const steps = (a) => `<ol class="steps">${a.map((x, k) => step(k + 1, x)).join("")}</ol>`;
export const EX = [["5 × 6", 30], ["5 × 9", 45], ["8 × 8", 64], ["8 × 9", 72], ["6 × 8", 48], ["6 × 6", 36]];

export const gift = [
  [`${head(`جدول ${m(5)} على أصابعك`, `من ${m("5 × 1")} إلى ${m("5 × 10")}`)}<p class="lbl b">خطوة خطوة</p><div class="qbar">${m("5 × 7")}</div>${steps([
    [`ارفع ${m(7)} أصابع`, hands(up(7))],
    [`كل إصبعين بـ${m(10)}، والباقي لحاله بـ${m(5)}`, five(7), `عشرة، عشرين، ثلاثين، وخمسة: ${m(`30 + 5 = 35`)}`]])}${ans("5 × 7", 35)}<p class="why"><b>لو العدد زوجي؟</b> ما يبقى ولا إصبع: ${m("5 × 8 = 40")}</p>`, "trick hand", "gift"],
  [`${head(`من ${m(6)} إلى ${m(9)} على أصابعك`, "أول شي: كيف ترفع الرقم")}<p class="lbl b">كل يد رقم</p>${steps([
    [`سكّر يدينك. كل يد الحين ${m(5)}`, six(5, 5, false)],
    [`كل إصبع ترفعه يزيد واحد. هذي ${m(6)} وهذي ${m(7)}`, six(6, 7, false)],
    [`وهذي ${m(8)} وهذي ${m(9)}`, six(8, 9, false)]])}<p class="nt">ابدأ بالسبابة، والإبهام يبقى مسكّر.</p>`, "trick hand", "gift2"],
  [`${head(`من ${m(6)} إلى ${m(9)} على أصابعك`, `${m("6 × 6")}، ${m("7 × 8")}، ${m("8 × 9")} وأخواتها`)}<p class="lbl b">خطوة خطوة</p><div class="qbar">${m("7 × 8")}</div>${steps([
    [`يدك اليسار ${m(7)}، واليمين ${m(8)}. كل إصبع مرفوع بـ${m(10)}`, six(7, 8, true)],
    ["عدّ النازل في كل يد، مع الإبهام، واضربهم", m(`3 × 2 = ${o(6)}`)],
    ["اجمعه مع العشرات", m(`50 + 6 = ${o(56)}`)]])}${ans("7 × 8", 56)}`, "trick hand"],
  [`${head(`من ${m(6)} إلى ${m(9)} على أصابعك`, "مثال ثاني")}<p class="lbl b">لو ناتج النازل ${m(10)} أو أكثر</p><div class="qbar">${m("6 × 7")}</div>${steps([
    [`يدك اليسار ${m(6)}، واليمين ${m(7)}`, six(6, 7, true)],
    ["اضرب النازل في النازل", m(`4 × 3 = ${o(12)}`)],
    ["اجمعه مع العشرات", m(`30 + 12 = ${o(42)}`)]])}${ans("6 × 7", 42)}<div class="warn"><b>انتبه</b><p>الإبهام ينعدّ مع النازل. وهذي الحركة من ${m(6)} وفوق بس. لـ${m("4 × 5")} خذ <a href="#gift">جدول ${m(5)}</a>.</p></div>`, "trick hand"],
  [`${head("تمارين الأصابع", "حلّها على يدينك، بدون ورقة")}<p class="lbl g">دورك</p><div class="ex">${EX.map(([q], k) => `<div><i>${["أ", "ب", "ج", "د", "هـ", "و"][k]}</i>${m(q)}<span class="wr"></span></div>`).join("")}</div>
<p class="lbl g">من يومك</p><div class="day">${m(7)} علب، في كل علبة ${m(6)} حبات. كم حبة؟<span class="wr"></span></div><a class="go" href="#table">شيّك حلولك في جدول الضرب</a>`, "trick exr"],
  [`<h2>جدول الضرب كامل</h2><p class="lead">كل لون يقول لك أي حركة تستخدم.</p><table class="tt"><tr><th>×</th>${[...Array(10)].map((_, i) => `<th>${i + 1}</th>`).join("")}</tr>${[...Array(10)].map((_, r) => `<tr><th>${r + 1}</th>${[...Array(10)].map((_, c) => { const a = r + 1, b = c + 1, k = a === 9 || b === 9 ? "n9" : a === 5 || b === 5 ? "n5" : a >= 6 && b >= 6 && a <= 9 && b <= 9 ? "n6" : ""; return `<td class="${k}">${a * b}</td>`; }).join("")}</tr>`).join("")}</table>
<ul class="key"><li><i class="ko"></i><b class="o">البرتقالي</b><span>جدول ${m(9)}، <a href="#t6">نزّل إصبع واحد</a></span></li><li><i class="kb"></i><b class="bt">الأزرق</b><span>جدول ${m(5)}، <a href="#gift">كل إصبعين بـ${m(10)}</a></span></li><li><i class="kg"></i><b class="gt">الأخضر</b><span>من ${m(6)} إلى ${m(8)}، <a href="#gift2">المرفوع والنازل</a></span></li></ul><p class="nt">كيف تقراه: خذ رقم من الصف الأول ورقم من العمود الأول، والناتج وين يلتقون.</p>`, "tab", "table"],
];

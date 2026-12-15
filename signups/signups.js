// Reads the key from the link's #part (never sent in the URL to the server), asks /api/signups, shows the list.
const key = decodeURIComponent(location.hash.slice(1));
if (key) { try { localStorage.setItem("sk", key); } catch {} history.replaceState(null, "", location.pathname); }
const K = key || (() => { try { return localStorage.getItem("sk") || ""; } catch { return ""; } })();
const $ = id => document.getElementById(id), list = $("list");
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const when = iso => new Date(iso).toLocaleString("ar-OM", { timeZone: "Asia/Muscat", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const LABEL = { book: "الكتاب", website: "موقع", cohort: "Build", starter: "Build", circle: "Build", "done-for-you": "Build" };
let rows = [], filter = "book";
function draw() {
  const shown = filter === "all" ? rows : rows.filter(r => r.interest === filter);
  const day = 864e5, now = Date.now(), muscatDay = d => new Date(d).toLocaleDateString("en-CA", { timeZone: "Asia/Muscat" });
  $("today").textContent = shown.filter(r => muscatDay(r.at) === muscatDay(now)).length;
  $("week").textContent = shown.filter(r => now - Date.parse(r.at) < 7 * day).length;
  $("all").textContent = shown.length;
  list.innerHTML = shown.length ? shown.map(r => {
    const wa = String(r.whatsapp || "").replace(/[^\d]/g, "");
    return `<div class="row"><div class="n">${esc(r.name)}</div><div class="m">${r.email ? `<a href="mailto:${esc(r.email)}">${esc(r.email)}</a>` : ""}${r.email && wa ? " · " : ""}${wa ? `<a href="https://wa.me/${wa}">${esc(r.whatsapp)}</a>` : ""}</div>${r.business ? `<div class="m"><bdi>${esc(r.business)}</bdi><br><bdi>${esc(r.want)}</bdi></div>` : ""}<div class="t">${esc(when(r.at))} · ${esc(r.country || "")} · ${esc(LABEL[r.interest] || r.interest)}</div></div>`;
  }).join("") : '<p class="msg">ما فيه أحد للحين.</p>';
}
document.querySelectorAll(".tabs button").forEach(b => b.onclick = () => { filter = b.dataset.f; document.querySelectorAll(".tabs button").forEach(x => x.classList.toggle("on", x === b)); draw(); });
(async () => {
  if (!K) { list.innerHTML = '<p class="msg">افتح الصفحة من الرابط الخاص.</p>'; return; }
  const r = await fetch("/api/signups", { headers: { "x-key": K }, cache: "no-store" }).catch(() => null);
  if (!r || !r.ok) { list.innerHTML = '<p class="msg">' + (r && r.status === 401 ? "الرابط غلط." : "ما قدرت أجيب القائمة، حاول بعد شوي.") + "</p>"; return; }
  rows = (await r.json()).rows || []; draw();
})();

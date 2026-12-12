// alvvoayad.com/agree — read an ALVVO agreement, sign it with a finger, keep the signed copy. Server side: api/agree.js.
(() => {
  const q = new URLSearchParams(location.search);
  const no = (q.get("no") || "").toUpperCase().replace(/[^A-Z0-9-]/g, "");
  const t = (q.get("t") || "").replace(/[^A-Za-z0-9_-]/g, "");
  const app = document.getElementById("app");
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const when = (iso) => new Date(iso).toLocaleString("ar-OM-u-nu-latn", { timeZone: "Asia/Muscat", dateStyle: "long", timeStyle: "short" });
  const ltr = (s) => `<bdi dir="ltr">${esc(s)}</bdi>`;
  let state = null;
  const refEl = document.getElementById("ref");
  if (no && refEl) refEl.innerHTML = ltr(no);

  const fail = (title, msg) => { app.innerHTML = `<h1>${esc(title)}</h1><div class="card"><p>${msg}</p></div>`; };

  // The agreement text comes from ALVVO's private store (trusted HTML). Anything the signer typed is escaped.
  const parties = (terms, s) => terms.parties.map((p) => `<p>${p
    .replace("{{name}}", s ? `<b>${esc(s.name)}</b>` : "<b>(اسمك كما تكتبه أدناه)</b>")
    .replace("{{id}}", s ? ltr(s.id) : "(رقم بطاقتك)")
    .replace("{{phone}}", s ? ltr(s.phone) : "(رقم هاتفك)")}</p>`).join("");
  const docHtml = (terms, s) =>
    `<h3>الأطراف</h3><p>أُبرمت هذه الاتفاقية بين كلٍّ من:</p>${parties(terms, s)}` +
    `<h3>تمهيد</h3>${terms.background.map((x) => `<p>${x}</p>`).join("")}` +
    terms.clauses.map((c) => `<h3>${c.t}</h3>` + c.s.map(([n, x]) => `<p><span class="n">${ltr(n)}</span>${x}</p>`).join("")).join("");
  const keyHtml = (terms) => `<dl>${terms.key.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join("")}</dl>`;

  async function load() {
    if (!no || !t) return fail("الرابط ناقص", 'افتح الرابط كما وصلك كاملًا، أو راسلنا على <a href="https://wa.me/96877056051">واتساب</a>.');
    const r = await fetch(`/api/agree?no=${encodeURIComponent(no)}&t=${encodeURIComponent(t)}`).catch(() => null);
    const j = r ? await r.json().catch(() => ({})) : {};
    if (!r || !r.ok) return fail("ما وجدنا الاتفاقية", esc(j.error || "تعذّر الاتصال. تأكد من الإنترنت وأعد المحاولة."));
    if (j.signed) return signedView(j.signed);
    state = j;
    form(j);
  }

  function form(j) {
    const T = j.terms;
    const n = T.clauses.length;
    app.innerHTML = `
      <h1>${esc(T.title)}</h1><p class="sub">بين ALVVO و${esc(T.client)}</p>
      <div class="card"><h2>أهم البنود</h2>${keyHtml(T)}</div>
      <details class="full"><summary>النص الكامل للاتفاقية (${n} بندًا)</summary><div class="doc">${docHtml(T)}</div></details>
      <form class="card noprint" id="f" novalidate>
        <h2>${T.click ? "الموافقة" : "التوقيع"}</h2>
        <label class="f"><span>الاسم الكامل</span><input type="text" name="name" autocomplete="name" maxlength="80" required></label>
        <label class="f"><span>رقم البطاقة الشخصية أو السجل التجاري</span><input type="text" name="id" class="ltr" inputmode="numeric" autocomplete="off" maxlength="20" required></label>
        ${T.click ? "" : `<label class="f"><span>رقم الهاتف</span><input type="tel" name="phone" class="ltr" autocomplete="tel" maxlength="20" placeholder="9xxxxxxx" required></label>
        <span class="muted">وقّع بإصبعك داخل المربع</span>
        <div class="pad-wrap"><canvas class="pad" id="pad" aria-label="مربع التوقيع"></canvas><div class="pad-line"></div><div class="pad-hint" id="hint">وقّع هنا</div></div>
        <div class="row"><button type="button" class="link" id="clear">مسح التوقيع</button><span class="err" data-for="sig"></span></div>`}
        <label class="check"><input type="checkbox" name="agree"><span>${esc(j.consents.agree)}</span></label><div class="err" data-for="agree"></div>
        <label class="check"><input type="checkbox" name="abroad"><span>${esc(j.consents.abroad)}</span></label><div class="err" data-for="abroad"></div>
        <button class="btn" id="go">${T.click ? "أوافق على الاتفاقية" : "وقّع الاتفاقية"}</button><div class="err" id="e"></div>
        <div class="notice"><p>${esc(j.notice)}</p><p>${T.controller_note || ""}</p></div>
      </form>`;
    const pad = T.click ? { signed: () => true, png: () => undefined } : padOn(document.getElementById("pad"), document.getElementById("hint"));
    if (!T.click) document.getElementById("clear").onclick = pad.clear;
    const f = document.getElementById("f"), go = document.getElementById("go");
    const errs = (o) => f.querySelectorAll("[data-for]").forEach((el) => (el.textContent = o[el.dataset.for] || ""));
    const clearOne = (k) => { const el = f.querySelector(`[data-for="${k}"]`); if (el) el.textContent = ""; };
    f.addEventListener("change", (e) => clearOne(e.target.name));
    if (!T.click) document.getElementById("pad").addEventListener("pointerup", () => clearOne("sig"));
    f.onsubmit = async (ev) => {
      ev.preventDefault();
      const el = (k) => f.elements.namedItem(k);
      const v = { name: el("name").value, id: el("id").value, phone: el("phone") ? el("phone").value : undefined, agree: el("agree").checked, abroad: el("abroad").checked };
      const local = {};
      if (!pad.signed()) local.sig = "وقّع بإصبعك داخل المربع.";
      if (!v.agree) local.agree = "ضع علامة الموافقة على الاتفاقية.";
      if (!v.abroad) local.abroad = "الموافقة على مكان حفظ البيانات لازمة لتشغيل النظام.";
      errs(local); document.getElementById("e").textContent = "";
      if (Object.keys(local).length) return;
      go.disabled = true; go.textContent = "نحفظ التوقيع…";
      const r = await fetch("/api/agree", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ no, t, hash: state.hash, sig: pad.png(), ...v }) }).catch(() => null);
      const j2 = r ? await r.json().catch(() => ({})) : {};
      if (j2.signed) return signedView(j2.signed, true);
      go.disabled = false; go.textContent = T.click ? "أوافق على الاتفاقية" : "وقّع الاتفاقية";
      if (j2.errors) errs(j2.errors);
      document.getElementById("e").textContent = j2.error || "تعذّر الاتصال. تأكد من الإنترنت وأعد المحاولة.";
      if (j2.reload) setTimeout(() => location.reload(), 2500);
    };
  }

  function signedView(s, fresh) {
    const T = s.terms, I = T.issuer || {};
    app.innerHTML = `
      <div class="card"><div class="ok"><i>✓</i><div><h2 class="m0">${fresh ? (s.sig ? "تم التوقيع، شكرًا لك" : "تمت الموافقة، شكرًا لك") : (s.sig ? "هذه الاتفاقية موقّعة" : "تمت الموافقة على هذه الاتفاقية")}</h2>
        <p class="muted m0">${esc(s.signer.name)} · ${esc(when(s.signed_at))}</p></div></div>
        <div class="noprint">
          <button class="btn ghost" id="print">احفظ نسختك (PDF)</button>
          ${T.next ? `<a class="btn" href="${esc(T.next)}">التالي: الفاتورة الأولى</a>` : ""}
        </div></div>
      <h1>${esc(T.title)}</h1><p class="sub">الرقم المرجعي ${ltr(s.no)}</p>
      <div class="card"><h2>أهم البنود</h2>${keyHtml(T)}</div>
      <div class="doc flat">${docHtml(T, s.signer)}</div>
      <div class="card"><h2>التوقيعات</h2><div class="sigs">
        <div><div class="who">عن ALVVO</div><div class="muted">${esc(I.legal || "")}${I.cr ? ` · سجل تجاري ${ltr(I.cr)}` : ""}</div>
          ${T.sig ? `<img class="s" src="${T.sig}" alt="">` : ""}${T.stamp ? `<img class="st" src="${T.stamp}" alt="">` : ""}
          <div class="muted">أُصدرت ${T.issued_at ? esc(when(T.issued_at)) : ""}</div></div>
        <div class="client"><div class="who">العميل</div><div class="muted">${esc(s.signer.name)}</div>
          ${s.sig ? `<img class="s" src="${s.sig}" alt="">` : `<p class="m0">وافق إلكترونيًا بالضغط على «أوافق»</p>`}<div class="muted">${s.sig ? "وُقّعت" : "في"} ${esc(when(s.signed_at))}</div></div>
      </div>
      <div class="notice"><p>موافقات العميل: «${esc(s.consents.agree.text)}» · «${esc(s.consents.abroad.text)}»</p>
        <p>سجل ${s.sig ? "التوقيع" : "الموافقة"}: ${esc(when(s.signed_at))} (توقيت مسقط) · عنوان الإنترنت ${ltr(s.ip || "—")} · بصمة النص ${ltr(s.terms_sha256.slice(0, 16))}</p></div></div>`;
    const p = document.getElementById("print"); if (p) p.onclick = () => window.print();
    window.scrollTo(0, 0);
  }

  // Finger / mouse signature on a canvas. Dark ink on the bone pad; exported as a transparent PNG so it prints on white.
  function padOn(c, hint) {
    const ctx = c.getContext("2d");
    let pts = 0, drawing = false, last = null;
    const size = () => {
      const r = c.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 2);
      const keep = pts ? c.toDataURL() : null;
      c.width = Math.round(r.width * d); c.height = Math.round(r.height * d);
      ctx.setTransform(d, 0, 0, d, 0, 0);
      ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.strokeStyle = "#14161c"; ctx.lineWidth = 2.4;
      if (keep) { const im = new Image(); im.onload = () => ctx.drawImage(im, 0, 0, r.width, r.height); im.src = keep; }
    };
    size(); window.addEventListener("resize", size);
    const at = (e) => { const r = c.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    c.addEventListener("pointerdown", (e) => { e.preventDefault(); try { c.setPointerCapture(e.pointerId); } catch {} drawing = true; last = at(e); hint.style.display = "none";
      ctx.beginPath(); ctx.arc(last.x, last.y, 1.1, 0, Math.PI * 2); ctx.fillStyle = "#14161c"; ctx.fill(); pts++; });
    c.addEventListener("pointermove", (e) => { if (!drawing) return; e.preventDefault();
      const list = (e.getCoalescedEvents && e.getCoalescedEvents()) || [];
      for (const ev of list.length ? list : [e]) { const p = at(ev);
        ctx.beginPath(); ctx.moveTo(last.x, last.y); ctx.lineTo(p.x, p.y); ctx.stroke(); last = p; pts++; } });
    const end = () => { drawing = false; };
    c.addEventListener("pointerup", end); c.addEventListener("pointercancel", end); c.addEventListener("pointerleave", end);
    return {
      clear: () => { ctx.clearRect(0, 0, c.width, c.height); pts = 0; hint.style.display = ""; },
      signed: () => pts >= 12,
      png: () => c.toDataURL("image/png"),
    };
  }

  window.AlvvoAgree = { docHtml, keyHtml, esc, ltr, when };
  if (document.getElementById("app")) load();
})();

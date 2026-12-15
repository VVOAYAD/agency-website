// /book signup: saves name + email (+ optional WhatsApp) privately through /api/waitlist
// (interest "book"), then shows the free PDF. No trackers, nothing else is sent anywhere.
(() => {
  const form = document.getElementById("signup");
  const done = document.getElementById("done");
  const err = form.querySelector(".err");
  const btn = form.querySelector("button");
  const show = () => { form.hidden = true; done.hidden = false; };
  try { if (localStorage.getItem("book-signed") === "1") show(); } catch {}

  const fail = (msg) => { err.textContent = msg; err.hidden = false; btn.disabled = false; };

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    err.hidden = true;
    const data = Object.fromEntries(new FormData(form));
    if (!data.name.trim()) return fail("اكتب اسمك.");
    if (!/^\S+@\S+\.\S+$/.test(data.email.trim())) return fail("البريد الإلكتروني ما يبدو صحيح.");
    btn.disabled = true;
    try {
      const r = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, interest: "book" }),
      });
      if (!r.ok) throw new Error(String(r.status));
      try { localStorage.setItem("book-signed", "1"); } catch {}
      show();
      done.querySelector("a").focus();
    } catch {
      fail("ما قدرنا نسجّلك الحين. جرّب مرة ثانية بعد شوي.");
    }
  });
})();

// The two doors. #website opens the request form, anything else is the free tricks as before,
// so old links keep working, the back button works, and a reel can link straight to /book#website.
(() => {
  // One price line above the request form. Empty = nothing shows. HIS WORD ONLY (asked 2026-12-15).
  const WEBSITE_PRICE = "";
  const price = document.getElementById("web-price");
  price.textContent = WEBSITE_PRICE; price.hidden = !WEBSITE_PRICE;

  const web = document.getElementById("website"), tricks = document.getElementById("tricks");
  const view = (moved) => {
    const on = location.hash === "#website";
    web.hidden = !on; tricks.hidden = on;
    for (const a of document.querySelectorAll(".pick-card")) {
      if ((a.dataset.view === "website") === on) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
    }
    if (moved || on) document.querySelector(on ? "#website" : location.hash === "#get" ? "#get" : "#tricks").scrollIntoView();
  };
  addEventListener("hashchange", () => view(true));
  view(false);

  const form = document.getElementById("request"), sent = document.getElementById("sent");
  const err = form.querySelector(".err"), btn = form.querySelector("button");
  const fail = (msg, field) => { err.textContent = msg; err.hidden = false; btn.disabled = false; if (field) form.elements[field].focus(); };
  const digits = (v) => v.replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/[۰-۹]/g, (d) => "۰۱۲۳۴۵۶۷۸۹".indexOf(d));

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    err.hidden = true;
    const d = Object.fromEntries([...new FormData(form)].map(([k, v]) => [k, v.trim()]));
    d.contact = digits(d.contact);
    if (!d.name) return fail("اكتب اسمك.", "name");
    if (!/^\S+@\S+\.\S+$/.test(d.contact) && !/^\+?\d{8,15}$/.test(d.contact.replace(/[\s().-]/g, ""))) return fail("اكتب رقم واتساب أو إيميل صحيح.", "contact");
    if (!d.business) return fail("اكتب وش مشروعك.", "business");
    if (!d.want) return fail("اكتب وش تبي من الموقع.", "want");
    btn.disabled = true;
    try {
      const r = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...d, interest: "website" }),
      });
      if (!r.ok) throw new Error(String(r.status));
      document.getElementById("sent-to").textContent = d.contact;
      form.hidden = true; sent.hidden = false; sent.focus();
      form.reset(); btn.disabled = false;
    } catch {
      fail("ما قدرنا نرسل طلبك الحين. جرّب مرة ثانية بعد شوي.");
    }
  });
  document.getElementById("again").addEventListener("click", () => { sent.hidden = true; form.hidden = false; form.elements.name.focus(); });
})();

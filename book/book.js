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
      fail("ما قدرنا نسجّلك الحين. جرّب مرة ثانية، أو اطلبها على واتساب تحت.");
    }
  });
})();

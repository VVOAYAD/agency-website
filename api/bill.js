// alvvoayad.com/bill/?no=ALV-INV-2026-004 -> an ALVVO client bill, paid by card through Thawani (same keys + rail as /shop).
// Amounts live ONLY in BILLS below, never from the browser. Each "pay" makes a fresh Thawani session, so one printed link keeps
// working for as long as the bill is open (Thawani's own payment links expire within 3 days).
// Paid check: asks Thawani by the session ref (nothing stored here). Once a bill is paid, set paid: "YYYY-MM-DD" so the link shows
// it as paid and refuses a second payment. Bills = ALVVO's own services only (websites, custom systems, bots), per the merchant scope.
import { env, isSandbox } from "./checkout.js";
import { accepted } from "./agree.js";

// What an Omani invoice must show (Consumer Protection Exec. Reg. 77/2017 Art 12, per the CPA checklist in papers/_research.md §5):
// issue date, itemised price, taxes, delivery time, warranty/maintenance period. Legal name, CR, address, signature and stamp come
// from the private agreement record (never in this public repo) and show when the bill is opened with its secret link.
const ALFARSI_LINES = {
  date: "2026-12-12", date_ar: "12 ديسمبر 2026",
  lines: [{ t: "إنشاء نظام إدارة الحجوزات وتسليمه", d: "رسوم لمرة واحدة، وفق الاتفاقية رقم ALV-AGR-2026-002، وتشمل الاستضافة والنسخ الاحتياطي والصيانة والدعم.", baisa: 120000 }],
  words: "مائة وعشرون ريالًا عُمانيًا فقط لا غير.",
  delivery: "النظام جاهز ويعمل على alfarsi-booking-system.vercel.app، ويُسلَّم حساب مسؤول النظام عند الموافقة.",
  warranty: "إصلاح الأعطال والصيانة والدعم مشمولة طوال مدة الاتفاقية (سنة تتجدد سنويًا).",
};

export const BILLS = {
  // Alfarsi booking system: build 120.000 one time, no monthly fee (his call 12-12). The terms are accepted on this same page
  // (agreement ALV-AGR-2026-002, opened with its secret link ?t=), and the card payment is refused until they are.
  // His try of the one-link flow (12-12, link in ~/.claude/secrets/alfarsi-agreement.env): remove with ALV-AGR-TEST-0013 after he tries it.
  "ALV-INV-TEST-0001": { client: "اختبار", title: "اختبار الرابط الواحد", en: "Link test", baisa: 120000, paid: null, agreement: "ALV-AGR-TEST-0013", ...ALFARSI_LINES },
  "ALV-INV-TEST-0003": { client: "اختبار", title: "اختبار التحويل", en: "Transfer test", baisa: 120000, paid: null, agreement: "ALV-AGR-TEST-0015", method: "transfer", ...ALFARSI_LINES }, // removed after the run
  "ALV-INV-2026-004": { client: "الفارسي", title: "نظام إدارة الحجوزات: رسوم الإنشاء (مرة واحدة)", en: "Alfarsi booking system", baisa: 120000, paid: null, agreement: "ALV-AGR-2026-002", method: "transfer", ...ALFARSI_LINES }, // bank transfer, his call 12-12 (friend; details in the WhatsApp message)
};

export const billNo = (s) => String(s ?? "").toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, 30);
const bill = (no) => (Object.hasOwn(BILLS, no) ? BILLS[no] : null);

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  const k = env();
  if (req.method === "GET") {
    const ref = String(req.query.ref || "").replace(/[^A-Z0-9]/gi, "").slice(0, 40);
    if (ref) {
      const r = await fetch(`${k.base}/api/v1/checkout/reference/${ref}`, { headers: { "thawani-api-key": k.secret, Accept: "application/json" } }).catch(() => null);
      if (!r) return res.status(502).json({ error: "payment check unavailable, try again" });
      const j = await r.json().catch(() => ({})); const d = j.data;
      if (!j.success || !d || d.client_reference_id !== ref || !bill(d.metadata?.bill)) return res.status(404).json({ error: "payment not found" });
      return res.status(200).json({ paid: d.payment_status === "paid", status: d.payment_status, no: d.metadata.bill, invoice: d.invoice, sandbox: isSandbox(k) || undefined });
    }
    const no = billNo(req.query.no), b = bill(no);
    if (!b) return res.status(404).json({ error: "bill not found" });
    const agreed = b.agreement ? await accepted(b.agreement).catch(() => false) : undefined;
    return res.status(200).json({ no, client: b.client, title: b.title, amount: (b.baisa / 1000).toFixed(3), paid: b.paid || null,
      date: b.date, date_ar: b.date_ar, lines: (b.lines || []).map((l) => ({ t: l.t, d: l.d, amount: (l.baisa / 1000).toFixed(3) })),
      words: b.words, delivery: b.delivery, warranty: b.warranty,
      agreement: b.agreement || undefined, agreed, method: b.method || "card", sandbox: isSandbox(k) || undefined });
  }
  if (req.method !== "POST") return res.status(405).json({ error: "GET or POST only" });
  const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
  const no = billNo(body.no), b = bill(no);
  if (!b) return res.status(404).json({ error: "bill not found" });
  if (b.paid) return res.status(409).json({ error: "هذه الفاتورة مدفوعة / This bill is already paid" });
  if (!(b.baisa > 0)) return res.status(503).json({ error: "bill not priced" });
  if (b.method === "transfer") return res.status(409).json({ error: "هذه الفاتورة تُدفع بالتحويل البنكي.", transfer: true });
  if (b.agreement && !(await accepted(b.agreement).catch(() => false))) return res.status(409).json({ error: "وافق على الاتفاقية أولًا، ثم ادفع.", agree: true });
  const ref = no.replace(/-/g, "") + "X" + Date.now().toString(36).toUpperCase();
  const host = `https://${req.headers["x-forwarded-host"] || req.headers.host || "alvvoayad.com"}`;
  const key = /^[A-Za-z0-9_-]{32,64}$/.test(String(body.t || "")) ? `&t=${body.t}` : ""; // keeps the full invoice view after Thawani
  const r = await fetch(`${k.base}/api/v1/checkout/session`, { method: "POST", headers: { "thawani-api-key": k.secret, "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ client_reference_id: ref, mode: "payment", products: [{ name: `${b.en} ${no}`.slice(0, 40), quantity: 1, unit_amount: b.baisa }],
      success_url: `${host}/bill/?no=${no}&ref=${ref}${key}`, cancel_url: `${host}/bill/?no=${no}&cancel=1${key}`,
      metadata: { "Customer name": b.en, bill: no, "order id": ref } }) }).catch(() => null);
  const j = r ? await r.json().catch(() => ({})) : {};
  if (!j.success || !j.data?.session_id) return res.status(502).json({ error: "payment page unavailable, try again", code: j.code });
  return res.status(200).json({ url: `${k.base}/pay/${j.data.session_id}?key=${k.pub}`, ref });
}

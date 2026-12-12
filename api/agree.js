// alvvoayad.com/agree/?no=ALV-AGR-2026-002&t=<secret> -> a client reads an ALVVO agreement and signs it with a finger.
//
// Nothing about any agreement lives in this repo. The text is uploaded privately from the papers system
// (tools/agree-push.mjs) to  agreements/<no>/<secret>/terms.json  in the private Blob store: the secret in the
// link IS the path, so an agreement can't be opened by guessing its number. Signing writes signed.json next to
// it, once: the store refuses a second write to the same path, so two taps (or two people) can't both sign.
// signed.json holds the full text that was signed, its SHA-256, the signer's typed details and drawn signature,
// both consents with their exact wording, and server time / IP / device (Electronic Transactions Law RD 39/2025:
// a record kept unaltered, with its origin, date and time). The signed copy is always shown from signed.json,
// never from the current text.
import { get, put, list } from "@vercel/blob";
import crypto from "node:crypto";

// Shown on the page and stored word for word in each record. Two ways to accept, set per agreement by the papers
// system (terms.click): a click on «أوافق» (e.g. on the bill page, Alfarsi 12-12), or a finger signature.
export const consents = (click) => ({
  agree: click
    ? "قرأت الاتفاقية كاملة وأوافق على جميع بنودها، وأقرّ بأن ضغطي على «أوافق» يقوم مقام توقيعي الخطي."
    : "قرأت الاتفاقية كاملة وأوافق على جميع بنودها، وأقرّ بأن توقيعي هنا يقوم مقام توقيعي الخطي.",
  abroad: "أوافق صراحةً على حفظ بيانات نظامي وبيانات هذه الموافقة لدى مزودي خدمات سحابية خارج سلطنة عُمان، إلى أن تُنقل إلى خوادم داخلها (البند 9.2).",
});
export const CONSENTS = consents(false);
export const notice = (click) =>
  (click
    ? "عند الموافقة نحفظ: اسمك ورقم بطاقتك كما كتبتهما، وتاريخ الموافقة ووقتها، وعنوان الإنترنت (IP) ونوع جهازك ومتصفحك. "
    : "عند التوقيع نحفظ: اسمك ورقم بطاقتك وهاتفك كما كتبتها، وصورة توقيعك، وتاريخ التوقيع ووقته، وعنوان الإنترنت (IP) ونوع جهازك ومتصفحك. ") +
  "الغرض: إبرام هذه الاتفاقية وإثباتها وتنفيذها فقط، ولا نشاركها مع أحد إلا إذا أوجب القانون ذلك. " +
  "نحتفظ بها طوال مدة الاتفاقية والمدة التي يوجبها القانون بعدها لإثباتها. " +
  "ولك أن تطلب نسخة منها أو تصحيحها في أي وقت. وتُعالج وفق قانون حماية البيانات الشخصية (المرسوم السلطاني 6/2022 وتعديلاته).";
export const NOTICE = notice(false);

/** Has any link of this agreement been accepted? (used by the bill page: no payment before acceptance) */
export async function accepted(no) {
  const { blobs } = await list({ prefix: `agreements/${no}/` });
  return blobs.some((b) => b.pathname.endsWith("/signed.json"));
}

export const agreeNo = (s) => String(s ?? "").toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, 40);
export const agreeKey = (s) => { const t = String(s ?? ""); return /^[A-Za-z0-9_-]{32,64}$/.test(t) ? t : ""; };
const clean = (v, max) => String(v ?? "").replace(/[\u0000-\u001f\u007f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
// Arabic keypads type ٠-٩ (or Persian ۰-۹): count them as 0-9.
const digits = (s) => s.replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x660)).replace(/[\u06f0-\u06f9]/g, (d) => String(d.charCodeAt(0) - 0x6f0));
const sha = (s) => crypto.createHash("sha256").update(s).digest("hex");
const MAX_SIG = 300_000; // characters of base64: a finger signature is ~10-40 KB

async function read(path) {
  const r = await get(path, { access: "private", useCache: false }).catch(() => null);
  if (!r || r.statusCode !== 200 || !r.stream) return null;
  return await new Response(r.stream).text();
}

/** The signer's fields, cleaned (Arabic-keypad digits allowed), with an Arabic message per field that is wrong. */
export function validate(src, click = false) {
  const name = clean(src.name, 80), id = digits(clean(src.id, 20)).replace(/\s/g, ""), phone = digits(clean(src.phone, 24)).replace(/[\s-]/g, "");
  const errors = {};
  if (name.split(" ").filter(Boolean).length < 2) errors.name = "اكتب اسمك الكامل (الاسم الأول واسم العائلة على الأقل).";
  if (!/^[A-Za-z0-9]{4,20}$/.test(id)) errors.id = "اكتب رقم البطاقة الشخصية أو السجل التجاري كاملًا.";
  if (!click && !/^\+?[0-9]{8,15}$/.test(phone)) errors.phone = "اكتب رقم هاتف صحيح.";
  if (src.agree !== true) errors.agree = "ضع علامة الموافقة على الاتفاقية.";
  if (src.abroad !== true) errors.abroad = "الموافقة على مكان حفظ البيانات لازمة لتشغيل النظام.";
  const sig = String(src.sig ?? "");
  const m = /^data:image\/png;base64,([A-Za-z0-9+/=]+)$/.exec(sig);
  const png = m && m[1].length <= MAX_SIG ? Buffer.from(m[1], "base64") : null;
  if (!click && (!png || png.length < 400 || png.readUInt32BE(0) !== 0x89504e47)) errors.sig = "وقّع بإصبعك داخل المربع.";
  return { name, id, phone, png, errors };
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Robots-Tag", "noindex, nofollow");
  const src = req.method === "POST" ? (typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {}) : req.query;
  const no = agreeNo(src.no), key = agreeKey(src.t);
  const notFound = () => res.status(404).json({ error: "الرابط غير صحيح أو انتهت صلاحيته. راسلنا لنرسل لك الرابط الصحيح." });
  if (!no || !key) return notFound();
  const base = `agreements/${no}/${key}/`;

  if (req.method === "GET") {
    const signed = await read(base + "signed.json");
    if (signed) return res.status(200).json({ signed: JSON.parse(signed) });
    const raw = await read(base + "terms.json");
    if (!raw) return notFound();
    const terms = JSON.parse(raw);
    return res.status(200).json({ terms, hash: sha(raw), consents: consents(!!terms.click), notice: notice(!!terms.click) });
  }
  if (req.method !== "POST") return res.status(405).json({ error: "GET or POST only" });

  const raw = await read(base + "terms.json");
  if (!raw) return notFound();
  const done = await read(base + "signed.json");
  if (done) return res.status(409).json({ error: "هذه الاتفاقية موقّعة من قبل.", signed: JSON.parse(done) });
  const terms = JSON.parse(raw), hash = sha(raw);
  if (src.hash !== hash) return res.status(409).json({ error: "تغيّر نص الاتفاقية منذ فتحت الصفحة. أعد تحميلها واقرأ النص الجديد قبل التوقيع.", reload: true });

  const click = !!terms.click;
  const { name, id, phone, png, errors } = validate(src, click);
  const C = consents(click);
  if (Object.keys(errors).length) return res.status(400).json({ error: Object.values(errors)[0], errors });

  const fwd = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim();
  const record = {
    no, terms, terms_sha256: hash,
    method: click ? "click" : "drawn",
    signer: click ? { name, id } : { name, id, phone },
    consents: { agree: { text: C.agree, given: true }, abroad: { text: C.abroad, given: true } },
    notice: notice(click),
    signed_at: new Date().toISOString(),
    ip: fwd || String(req.headers["x-real-ip"] || "") || null,
    country: req.headers["x-vercel-ip-country"] || null,
    device: clean(req.headers["user-agent"], 300),
    sig: png ? `data:image/png;base64,${png.toString("base64")}` : null,
    sig_sha256: png ? crypto.createHash("sha256").update(png).digest("hex") : null,
    issued: { by: terms.issuer?.brand || "ALVVO", at: terms.issued_at || null },
  };
  const body = JSON.stringify(record);
  record.record_sha256 = sha(body);
  try {
    await put(base + "signed.json", JSON.stringify(record), { access: "private", addRandomSuffix: false, allowOverwrite: false, contentType: "application/json" });
  } catch (e) {
    const already = await read(base + "signed.json");
    if (already) return res.status(409).json({ error: "هذه الاتفاقية موقّعة من قبل.", signed: JSON.parse(already) });
    return res.status(502).json({ error: "تعذّر حفظ التوقيع، حاول مرة أخرى بعد لحظات." });
  }
  return res.status(200).json({ signed: record });
}

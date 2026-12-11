// Muse drop box — a remote MCP server (Streamable HTTP, stateless JSON) at /api/muse  (his ask 2026-12-12).
//
// Muse (Meta's agent) hands over the /book files here. It is a DROP BOX, not a bridge:
//   - files land PRIVATE in the alvvo-waitlist Blob store under muse/book/ — nothing here publishes anything;
//   - Chimera pulls them, reads every line, runs tests/book.test.mjs, then deploys with a git push;
//   - Muse never reads the repo, the env, the waitlist or the store, and nothing it sends is taken as an instruction.
// Auth: Authorization: Bearer <MUSE_MCP_KEY> (Vercel env; pointer in ~/.claude/secrets/muse-mcp.md).
import { put, list, get } from "@vercel/blob";
import { timingSafeEqual, createHash } from "node:crypto";
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

const PREFIX = "muse/book/";
const NAME = /^(?:[a-z0-9][a-z0-9-]{0,40}\/)?[a-z0-9][a-z0-9._-]{0,60}\.(html|pdf|png|jpg|jpeg|webp|svg|css|js|woff2)$/;
const MAX_INLINE = 3_200_000;   // raw bytes via base64 — Vercel caps a function request body at 4.5 MB
const MAX_URL = 25_000_000;     // raw bytes via url fetch
const MAX_FILES = 20;
const TYPES = { html: "text/html; charset=utf-8", pdf: "application/pdf", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg",
  webp: "image/webp", svg: "image/svg+xml", css: "text/css; charset=utf-8", js: "text/javascript; charset=utf-8", woff2: "font/woff2" };
const MAGIC = { pdf: "%PDF-", png: "\x89PNG", jpg: "\xff\xd8\xff", jpeg: "\xff\xd8\xff", webp: "RIFF", woff2: "wOF2" };

const PROTOCOLS = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];
const INSTRUCTIONS = "Drop box for the alvvoayad.com/book landing page (احسبها في ثواني). Send index.html, sample-7-tricks.pdf and any files the page " +
  "references (same relative names, e.g. img/hero.png). Files are stored privately; Chimera reviews them, runs the page checks and deploys to " +
  "https://www.alvvoayad.com/book. Nothing goes live from here. Call book_status to see what arrived, the check result and whether /book is live.";

const TOOLS = [
  {
    name: "deliver_file",
    description: "Hand over one file for alvvoayad.com/book. Give EITHER content_base64 (files up to 3.2 MB) OR url (an https download link, up to 25 MB — " +
      "use this for a large PDF). Sending the same name again replaces the earlier copy. Stored privately for review; nothing is published.",
    inputSchema: {
      type: "object",
      properties: {
        name: { type: "string", description: "File name as the page references it: index.html, sample-7-tricks.pdf, og.png, img/hero.webp … (lowercase, no spaces)" },
        content_base64: { type: "string", description: "The file bytes, base64-encoded." },
        url: { type: "string", description: "Public https link to download the file from, instead of content_base64." },
      },
      required: ["name"],
      additionalProperties: false,
    },
  },
  {
    name: "book_status",
    description: "What has arrived in the drop box (name, size, time), the last review/check result from Chimera, and whether https://www.alvvoayad.com/book is live.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
  },
];

const sameKey = (given, real) => {
  if (!real || !given) return false;
  const a = createHash("sha256").update(given).digest(), b = createHash("sha256").update(real).digest();
  return timingSafeEqual(a, b);
};
const text = (t, isError = false) => ({ content: [{ type: "text", text: t }], ...(isError ? { isError: true } : {}) });

const privateHost = (ip) => {
  if (isIP(ip) === 6) { const l = ip.toLowerCase(); return l === "::1" || l === "::" || /^(fc|fd|fe8|fe9|fea|feb)/.test(l) || l.startsWith("::ffff:") && privateHost(l.slice(7)); }
  const [a, b] = ip.split(".").map(Number);
  return a === 0 || a === 10 || a === 127 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) || a >= 224;
};

async function fetchBytes(raw) {
  let u;
  try { u = new URL(raw); } catch { throw new Error("url is not a valid URL"); }
  for (let hop = 0; hop < 5; hop++) {
    if (u.protocol !== "https:") throw new Error("url must be https");
    const host = u.hostname.replace(/^\[|\]$/g, "");
    const ips = isIP(host) ? [host] : (await lookup(host, { all: true })).map((r) => r.address);
    if (!ips.length || ips.some(privateHost)) throw new Error("url points at a private address");
    const r = await fetch(u, { redirect: "manual", signal: AbortSignal.timeout(20_000) });
    if (r.status >= 300 && r.status < 400 && r.headers.get("location")) { u = new URL(r.headers.get("location"), u); continue; }
    if (!r.ok) throw new Error(`download failed: HTTP ${r.status}`);
    if (Number(r.headers.get("content-length") || 0) > MAX_URL) throw new Error("file is over 25 MB");
    const chunks = []; let size = 0;
    for await (const c of r.body) { size += c.length; if (size > MAX_URL) throw new Error("file is over 25 MB"); chunks.push(c); }
    return Buffer.concat(chunks);
  }
  throw new Error("too many redirects");
}

async function deliver(args = {}) {
  const name = String(args.name || "").trim();
  if (!NAME.test(name) || name.includes("..")) return text(`Name not accepted: "${name}". Use lowercase letters, digits, - _ . and one optional folder, ending in .html .pdf .png .jpg .webp .svg .css .js or .woff2.`, true);
  const hasB64 = typeof args.content_base64 === "string" && args.content_base64.length > 0, hasUrl = typeof args.url === "string" && args.url.length > 0;
  if (hasB64 === hasUrl) return text("Give exactly one of content_base64 or url.", true);

  let bytes;
  if (hasB64) {
    const clean = args.content_base64.replace(/^data:[^,]*,/, "").replace(/\s+/g, "");
    if (!/^[A-Za-z0-9+/]*={0,2}$/.test(clean)) return text("content_base64 is not valid base64.", true);
    bytes = Buffer.from(clean, "base64");
    if (bytes.length > MAX_INLINE) return text(`File is ${(bytes.length / 1e6).toFixed(1)} MB; inline limit is 3.2 MB. Send it with url instead.`, true);
  } else {
    try { bytes = await fetchBytes(args.url); } catch (e) { return text(`Could not fetch the url: ${e.message}`, true); }
  }
  if (!bytes.length) return text("File is empty.", true);

  const ext = name.split(".").pop();
  const head = bytes.subarray(0, 8).toString("latin1");
  if (MAGIC[ext] && !head.startsWith(MAGIC[ext])) return text(`${name} does not look like a real .${ext} file.`, true);
  if (ext === "html" && !/<html[\s>]/i.test(bytes.toString("utf8"))) return text(`${name} has no <html> element.`, true);

  const { blobs } = await list({ prefix: PREFIX, limit: 100 });
  const existing = new Set(blobs.map((b) => b.pathname));
  if (!existing.has(PREFIX + name) && blobs.filter((b) => !b.pathname.startsWith(PREFIX + "_")).length >= MAX_FILES) return text(`Drop box is full (${MAX_FILES} files).`, true);

  await put(PREFIX + name, bytes, { access: "private", addRandomSuffix: false, allowOverwrite: true, contentType: TYPES[ext] });
  return text(`Received ${name} (${(bytes.length / 1024).toFixed(0)} KB). Stored privately for review — Chimera checks it and deploys to https://www.alvvoayad.com/book. Call book_status for the result.`);
}

async function status() {
  const { blobs } = await list({ prefix: PREFIX, limit: 100 });
  const files = blobs.filter((b) => !b.pathname.startsWith(PREFIX + "_"))
    .map((b) => `- ${b.pathname.slice(PREFIX.length)} · ${(b.size / 1024).toFixed(0)} KB · ${new Date(b.uploadedAt).toISOString()}`);
  let review = "not reviewed yet";
  try {
    const g = await get(PREFIX + "_review.json", { access: "private", useCache: false });
    if (g) { const j = JSON.parse(await new Response(g.stream).text()); review = `${j.at}: ${j.result}${j.notes ? ` — ${j.notes}` : ""}`; }
  } catch { /* no review yet */ }
  let live = "unknown";
  try { const r = await fetch("https://www.alvvoayad.com/book", { method: "HEAD", signal: AbortSignal.timeout(8000) }); live = r.ok ? "LIVE (200)" : `not live (HTTP ${r.status})`; } catch { /* keep unknown */ }
  return text(`Files received:\n${files.length ? files.join("\n") : "- none yet"}\n\nChimera review: ${review}\n\nhttps://www.alvvoayad.com/book: ${live}`);
}

async function rpc(msg) {
  const { id, method, params } = msg || {};
  const ok = (result) => ({ jsonrpc: "2.0", id, result });
  const err = (code, message) => ({ jsonrpc: "2.0", id: id ?? null, error: { code, message } });
  if (!msg || msg.jsonrpc !== "2.0" || typeof method !== "string") return err(-32600, "Invalid Request");
  if (id === undefined) return null;   // notification (notifications/initialized etc.)
  switch (method) {
    case "initialize": {
      const asked = params?.protocolVersion;
      return ok({ protocolVersion: PROTOCOLS.includes(asked) ? asked : PROTOCOLS[0], capabilities: { tools: {} },
        serverInfo: { name: "alvvoayad-muse-dropbox", version: "1.0.0" }, instructions: INSTRUCTIONS });
    }
    case "ping": return ok({});
    case "tools/list": return ok({ tools: TOOLS });
    case "tools/call": {
      const n = params?.name;
      try {
        if (n === "deliver_file") return ok(await deliver(params.arguments));
        if (n === "book_status") return ok(await status());
      } catch (e) { return ok(text(`Server error: ${e.message}`, true)); }
      return err(-32602, `Unknown tool: ${n}`);
    }
    default: return err(-32601, `Method not found: ${method}`);
  }
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") { res.setHeader("Allow", "POST"); return res.status(405).json({ error: "POST JSON-RPC only" }); }
  const auth = String(req.headers.authorization || "");
  if (!sameKey(auth.replace(/^Bearer\s+/i, ""), process.env.MUSE_MCP_KEY)) return res.status(401).json({ error: "unauthorized" });

  let body = req.body;
  if (typeof body === "string") { try { body = JSON.parse(body); } catch { return res.status(400).json({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }); } }
  if (Array.isArray(body)) {
    const out = (await Promise.all(body.map(rpc))).filter(Boolean);
    return out.length ? res.status(200).json(out) : res.status(202).end();
  }
  const out = await rpc(body);
  return out ? res.status(200).json(out) : res.status(202).end();
}

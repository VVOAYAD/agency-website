// Agreements by link (alvvoayad.com/agree). Run from this repo; reads the Blob key from ~/.claude/secrets/agency-blob.env.
//   node tools/agree.mjs push <terms.json> [--as <NO>]  upload a new agreement text, print its private link
//   node tools/agree.mjs update <terms.json> <link>       new text behind a link already sent (refused once accepted)
//   node tools/agree.mjs status <NO>                     who signed what, when (or still waiting)
//   node tools/agree.mjs delete <NO>                     remove an agreement and its signature (TEST numbers only)
// terms.json comes from the papers system:  python build_system_agreement.py clients/<client>.json --web
// The link's secret is part of the storage path, so each push makes a new link; an old link keeps showing the old text.
import { put, list, del, get } from "@vercel/blob";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";

const env = fs.readFileSync(os.homedir() + "/.claude/secrets/agency-blob.env", "utf8");
process.env.BLOB_READ_WRITE_TOKEN = env.match(/BLOB_READ_WRITE_TOKEN="?([^"\n]+)/)[1];
const [cmd, arg, ...rest] = process.argv.slice(2);
const SITE = "https://www.alvvoayad.com";

if (cmd === "push") {
  const raw = fs.readFileSync(arg, "utf8");
  const terms = JSON.parse(raw);
  const as = rest.indexOf("--as") >= 0 ? rest[rest.indexOf("--as") + 1] : null;
  if (as) { terms.no = as; }
  const no = String(terms.no).toUpperCase();
  if (!/^ALV-AGR-[A-Z0-9-]{4,30}$/.test(no)) throw new Error("bad agreement number " + no);
  const key = crypto.randomBytes(24).toString("base64url");
  await put(`agreements/${no}/${key}/terms.json`, JSON.stringify(terms), { access: "private", addRandomSuffix: false, allowOverwrite: false, contentType: "application/json" });
  console.log(`${SITE}/agree/?no=${no}&t=${key}`);
} else if (cmd === "update") {
  const u = new URL(rest[0]);
  const bill = u.searchParams.get("no"), key = u.searchParams.get("t");
  const terms = JSON.parse(fs.readFileSync(arg, "utf8"));
  // a bill link carries the bill number; the agreement number is inside the text
  const no = String(u.pathname.startsWith("/agree") ? bill : (rest[1] || terms.no)).toUpperCase();
  terms.no = no;
  const { blobs } = await list({ prefix: `agreements/${no}/${key}/` });
  if (!blobs.some((b) => b.pathname.endsWith("/terms.json"))) throw new Error("no such link");
  if (blobs.some((b) => b.pathname.endsWith("/signed.json"))) throw new Error("already accepted: the text can't change");
  await put(`agreements/${no}/${key}/terms.json`, JSON.stringify(terms), { access: "private", addRandomSuffix: false, allowOverwrite: true, contentType: "application/json" });
  console.log("updated", no, "…" + key.slice(-4));
} else if (cmd === "status") {
  const no = String(arg).toUpperCase();
  const { blobs } = await list({ prefix: `agreements/${no}/` });
  const links = [...new Set(blobs.map((b) => b.pathname.split("/")[2]))];
  if (!links.length) console.log("no agreement", no);
  for (const k of links) {
    const s = blobs.find((b) => b.pathname === `agreements/${no}/${k}/signed.json`);
    if (!s) { console.log(`${no} …${k.slice(-4)}: waiting for signature (sent ${blobs.find((b) => b.pathname.endsWith(k + "/terms.json"))?.uploadedAt.toISOString()})`); continue; }
    const r = await get(s.pathname, { access: "private", useCache: false });
    const j = JSON.parse(await new Response(r.stream).text());
    console.log(`${no} …${k.slice(-4)}: SIGNED ${j.signed_at} by ${j.signer.name} (ID ${j.signer.id}, ${j.signer.phone}) from ${j.country || "?"} · text ${j.terms_sha256.slice(0, 12)}`);
  }
} else if (cmd === "delete") {
  const no = String(arg).toUpperCase();
  if (!/TEST/.test(no)) throw new Error("delete is for TEST agreement numbers only");
  const { blobs } = await list({ prefix: `agreements/${no}/` });
  if (blobs.length) await del(blobs.map((b) => b.url));
  console.log("deleted", blobs.length, "files under", no);
} else {
  console.log("usage: push <terms.json> [--as NO] | status <NO> | delete <TEST-NO>");
}

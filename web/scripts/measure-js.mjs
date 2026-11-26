// Ukur JS client per rute dari output `next build` (Turbopack tidak mencetak kolom First Load JS).
// Pakai: node scripts/measure-js.mjs  (jalankan setelah build)
// Angka = rootMainFiles + chunk client component rute (dari client-reference-manifest), gzip.
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { gzipSync } from "node:zlib";

const NEXT = path.resolve(import.meta.dirname, "../.next");
const APP = path.join(NEXT, "server/app");
if (!existsSync(APP)) {
  console.error("Jalankan `npm run build` dulu.");
  process.exit(1);
}

const sizeCache = new Map();
function size(rel) {
  if (!sizeCache.has(rel)) {
    const buf = readFileSync(path.join(NEXT, rel));
    sizeCache.set(rel, { raw: buf.length, gz: gzipSync(buf).length });
  }
  return sizeCache.get(rel);
}

function findPages(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) findPages(full, out);
    else if (name === "page_client-reference-manifest.js") out.push(dir);
  }
  return out;
}

const rows = [];
for (const dir of findPages(APP)) {
  const route = "/" + path.relative(APP, dir).replace(/\(.*?\)\/?/g, "").replace(/\\/g, "/");
  const manifest = path.join(dir, "page/build-manifest.json");
  const roots = existsSync(manifest) ? JSON.parse(readFileSync(manifest, "utf8")).rootMainFiles : [];
  const refs = readFileSync(path.join(dir, "page_client-reference-manifest.js"), "utf8");
  const chunks = new Set([...refs.matchAll(/static\/chunks\/[\w.-]+\.js/g)].map((m) => m[0]));
  const files = new Set([...roots, ...chunks]);
  let raw = 0;
  let gz = 0;
  for (const f of files) {
    const s = size(f);
    raw += s.raw;
    gz += s.gz;
  }
  rows.push({ route: route.replace(/\/$/, "") || "/", files: files.size, raw, gz });
}

rows.sort((a, b) => a.route.localeCompare(b.route));
const kb = (n) => (n / 1024).toFixed(1).padStart(7);
console.log("route".padEnd(28), "files", "   raw KB", "  gzip KB");
for (const r of rows) console.log(r.route.padEnd(28), String(r.files).padStart(5), kb(r.raw), "  ", kb(r.gz));

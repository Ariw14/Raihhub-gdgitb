// Gate G6: verifikasi kontras token Light/Dark di app/globals.css (WCAG 2.2 AA).
// Pakai: node scripts/check-contrast.mjs   → exit 1 bila ada pasangan gagal atau blok dark tidak sinkron.
import { readFileSync } from "node:fs";
import path from "node:path";

const css = readFileSync(path.resolve(import.meta.dirname, "../app/globals.css"), "utf8");

function block(selector) {
  const start = css.indexOf(selector);
  if (start < 0) throw new Error(`Selector tidak ditemukan: ${selector}`);
  const open = css.indexOf("{", start);
  const body = css.slice(open + 1, css.indexOf("}", open));
  return Object.fromEntries([...body.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})\s*;/gi)].map((m) => [m[1], m[2].toLowerCase()]));
}

const light = block(":root {");
const dark = block(':root[data-theme="dark"] {');
const systemDark = block(':root:not([data-theme="light"]) {');

const lum = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => {
  const [x, y] = [lum(a), lum(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};

const TEXT = 4.5;
const UI = 3;
const backgrounds = ["page", "surface-raised", "surface"];
const checks = [];
for (const bg of backgrounds) {
  for (const fg of ["ink", "muted", "accent", "status-ok", "status-warn", "status-err"]) checks.push([fg, bg, TEXT]);
  checks.push(["focus", bg, UI]);
}
checks.push(
  ["ink", "accent-soft", TEXT],
  ["muted", "accent-soft", TEXT],
  ["accent", "accent-soft", TEXT],
  ["status-warn", "accent-soft", TEXT],
  ["status-ok", "status-ok-soft", TEXT],
  ["status-warn", "status-warn-soft", TEXT],
  ["status-err", "status-err-soft", TEXT],
  ["on-accent", "accent", TEXT],
  ["on-accent", "accent-hover", TEXT],
  ["line-strong", "page", UI],
  ["line-strong", "surface-raised", UI],
  ["accent", "track", UI],
  ["brand", "page", TEXT],
  ["brand", "surface-raised", TEXT],
  ["cat-magang", "cat-magang-soft", TEXT],
  ["cat-beasiswa", "cat-beasiswa-soft", TEXT],
  ["cat-lomba", "cat-lomba-soft", TEXT],
  // Dot kategori/status selalu berdampingan dengan label teks (WCAG 1.4.1 terpenuhi oleh teks),
  // jadi warna brief murni boleh di bawah 3:1; tetap dijaga agar terlihat.
  ["cat-magang-dot", "surface-raised", UI],
  ["cat-beasiswa-dot", "surface-raised", UI],
  ["cat-lomba-dot", "surface-raised", 2.8],
  ["dot-ok", "surface-raised", 2.5],
  ["dot-warn", "surface-raised", 2.1],
);

// Step elevasi minimum agar hover/track/panel terlihat tanpa garis.
const STEPS = [
  ["surface", "page", 1.04],
  ["track", "page", 1.25],
];

let failed = 0;
for (const [name, theme] of [["light", light], ["dark", dark]]) {
  console.log(`\n${name}`);
  for (const [fg, bg, min] of [...checks, ...STEPS]) {
    if (!theme[fg] || !theme[bg]) {
      console.log(`  ✗ token hilang: ${fg} / ${bg}`);
      failed++;
      continue;
    }
    const r = ratio(theme[fg], theme[bg]);
    const ok = r >= min;
    if (!ok) failed++;
    console.log(`  ${ok ? "✓" : "✗"} ${`${fg} / ${bg}`.padEnd(34)} ${r.toFixed(2).padStart(6)}  (min ${min})`);
  }
}

const drift = Object.keys({ ...dark, ...systemDark }).filter((k) => dark[k] !== systemDark[k]);
if (drift.length) {
  failed++;
  console.log(`\n✗ blok dark [data-theme] vs prefers-color-scheme tidak sinkron: ${drift.join(", ")}`);
} else {
  console.log("\n✓ blok dark [data-theme] = prefers-color-scheme");
}

console.log(failed ? `\n${failed} gagal` : "\nSemua lulus");
process.exit(failed ? 1 : 0);

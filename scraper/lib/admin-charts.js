// Grafik SVG yang dirender di server (tanpa library, tanpa JS di browser).
// Warna lewat kelas CSS (admin.css) sehingga otomatis mengikuti mode terang/gelap.

import { esc } from "./admin-ui.js";

const fmt = (n) => Number(n || 0).toLocaleString("id-ID");

/** Batas atas sumbu Y yang "rapi" (1, 2, 5 × 10^n). */
export function niceMax(value) {
  if (!(value > 0)) return 4;
  const pow = 10 ** Math.floor(Math.log10(value));
  const step = [1, 2, 2.5, 5, 10].find((m) => m * pow >= value) * pow;
  return Math.max(step, 4);
}

export function legend(items) {
  return `<div class="legend">${items.map(([cls, label]) => `<span><i class="${cls}"></i>${esc(label)}</span>`).join("")}</div>`;
}

/**
 * Grafik garis + area. series: [{ name, cls: "s1"|"s2"|"s3", values: number[] }], labels: string[].
 */
export function lineChart({ labels, series, height = 220, title }) {
  const W = 640;
  const H = height;
  const pad = { t: 12, r: 12, b: 26, l: 36 };
  const n = labels.length;
  if (!n) return `<p class="empty">Belum ada data</p>`;
  const max = niceMax(Math.max(0, ...series.flatMap((s) => s.values)));
  const x = (i) => pad.l + (n === 1 ? (W - pad.l - pad.r) / 2 : (i * (W - pad.l - pad.r)) / (n - 1));
  const y = (v) => pad.t + (H - pad.t - pad.b) * (1 - v / max);

  const grid = [0, 0.25, 0.5, 0.75, 1]
    .map((f) => {
      const yy = y(max * f).toFixed(1);
      return `<line class="grid-line" x1="${pad.l}" x2="${W - pad.r}" y1="${yy}" y2="${yy}"/>
        <text x="${pad.l - 8}" y="${yy}" text-anchor="end" dominant-baseline="middle">${fmt(Math.round(max * f))}</text>`;
    })
    .join("");
  const every = Math.ceil(n / 7);
  const xLabels = labels
    .map((l, i) => (i % every === 0 || i === n - 1 ? `<text x="${x(i).toFixed(1)}" y="${H - 6}" text-anchor="middle">${esc(l)}</text>` : ""))
    .join("");

  const paths = series
    .map(({ name, cls, values }) => {
      const pts = values.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`);
      const area = `M${pts[0]} L${pts.join(" L")} L${x(n - 1).toFixed(1)},${y(0)} L${x(0).toFixed(1)},${y(0)} Z`;
      const dots = values
        .map((v, i) => `<circle class="dot ${cls}" cx="${x(i).toFixed(1)}" cy="${y(v).toFixed(1)}" r="3"><title>${esc(labels[i])} · ${esc(name)}: ${fmt(v)}</title></circle>`)
        .join("");
      return `<path class="area ${cls}" d="${area}"/><path class="line ${cls}" d="M${pts.join(" L")}"/>${dots}`;
    })
    .join("");

  const summary = series.map((s) => `${s.name} total ${fmt(s.values.reduce((a, b) => a + b, 0))}`).join(", ");
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(`${title || "Grafik"}: ${summary}`)}">${grid}${xLabels}${paths}</svg>
    ${legend(series.map((s) => [s.cls, s.name]))}`;
}

/** Kolom vertikal. rows: [{ label, value, cls?, title? }]. */
export function columnChart({ rows, height = 200, title }) {
  const W = 640;
  const H = height;
  const pad = { t: 12, r: 8, b: 26, l: 36 };
  if (!rows.length) return `<p class="empty">Belum ada data</p>`;
  const max = niceMax(Math.max(0, ...rows.map((r) => r.value)));
  const slot = (W - pad.l - pad.r) / rows.length;
  const bw = Math.min(44, slot * 0.6);
  const y = (v) => pad.t + (H - pad.t - pad.b) * (1 - v / max);
  const grid = [0, 0.5, 1]
    .map((f) => {
      const yy = y(max * f).toFixed(1);
      return `<line class="grid-line" x1="${pad.l}" x2="${W - pad.r}" y1="${yy}" y2="${yy}"/>
        <text x="${pad.l - 8}" y="${yy}" text-anchor="end" dominant-baseline="middle">${fmt(Math.round(max * f))}</text>`;
    })
    .join("");
  const bars = rows
    .map((r, i) => {
      const cx = pad.l + slot * i + slot / 2;
      const top = y(r.value);
      const h = Math.max(r.value > 0 ? 2 : 0, y(0) - top);
      return `<rect class="${r.cls || "bar"}" x="${(cx - bw / 2).toFixed(1)}" y="${(y(0) - h).toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" rx="4">
          <title>${esc(r.title || `${r.label}: ${fmt(r.value)}`)}</title></rect>
        <text x="${cx.toFixed(1)}" y="${H - 6}" text-anchor="middle">${esc(r.label)}</text>`;
    })
    .join("");
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(title || "Grafik kolom")}">${grid}${bars}</svg>`;
}

/** Donat. parts: [{ label, value, cls }]. */
export function donutChart({ parts, center, caption, title }) {
  const total = parts.reduce((s, p) => s + (p.value || 0), 0);
  const R = 54;
  const C = 2 * Math.PI * R;
  let offset = 0;
  const segs = total
    ? parts
        .filter((p) => p.value > 0)
        .map((p) => {
          const len = (p.value / total) * C;
          const seg = `<circle class="donut-seg ${p.cls}" cx="80" cy="80" r="${R}" stroke-width="18"
            stroke-dasharray="${len.toFixed(2)} ${(C - len).toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}"
            transform="rotate(-90 80 80)"><title>${esc(p.label)}: ${fmt(p.value)}</title></circle>`;
          offset += len;
          return seg;
        })
        .join("")
    : "";
  return `<div style="display:flex;align-items:center;gap:1.25rem;flex-wrap:wrap">
    <svg class="chart" viewBox="0 0 160 160" style="max-width:150px" role="img"
      aria-label="${esc(`${title || "Komposisi"}: ${parts.map((p) => `${p.label} ${fmt(p.value)}`).join(", ")}`)}">
      <circle class="donut-track" cx="80" cy="80" r="${R}" stroke-width="18"/>${segs}
      <text class="center-value" x="80" y="80" text-anchor="middle" dominant-baseline="middle">${esc(center)}</text>
      <text x="80" y="102" text-anchor="middle">${esc(caption || "")}</text>
    </svg>
    <div class="legend" style="flex-direction:column;align-items:flex-start;margin:0">
      ${parts.map((p) => `<span><i class="${p.cls}"></i>${esc(p.label)} · <strong class="tabular">${fmt(p.value)}</strong></span>`).join("")}
    </div></div>`;
}

/** Bar horizontal HTML (label panjang tetap terbaca). rows: [{ label, value }]. */
export function hbarList(rows, { empty = "Belum ada data" } = {}) {
  if (!rows?.length) return `<p class="empty">${esc(empty)}</p>`;
  const max = Math.max(1, ...rows.map((r) => r.value));
  return `<div class="hbars">${rows
    .map(
      (r) => `<div class="hbar"><span class="hbar-label" title="${esc(r.label)}">${esc(r.label)}</span>
        <span class="hbar-track"><span class="hbar-fill" style="transform:scaleX(${(r.value / max).toFixed(3)})"></span></span>
        <span class="num">${fmt(r.value)}</span></div>`,
    )
    .join("")}</div>`;
}

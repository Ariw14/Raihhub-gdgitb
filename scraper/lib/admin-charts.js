import { esc } from "./admin-ui.js";

const fmt = (n) => Number(n || 0).toLocaleString("id-ID");

export function niceMax(value) {
  if (!(value > 0)) return 4;
  const pow = 10 ** Math.floor(Math.log10(value));
  const step = [1, 2, 2.5, 5, 10].find((m) => m * pow >= value) * pow;
  return Math.max(step, 4);
}

export function legend(items) {
  return `<div class="legend">${items
    .map(([cls, label]) => `<span><i class="${esc(cls)}"></i>${esc(label)}</span>`)
    .join("")}</div>`;
}

export function lineChart({ labels, series, height = 220, title }) {
  const W = 640;
  const H = height;
  const pad = { t: 14, r: 12, b: 26, l: 38 };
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

  const every = Math.max(1, Math.ceil(n / 7));
  const xLabels = labels
    .map((l, i) => (i % every === 0 || i === n - 1 ? `<text x="${x(i).toFixed(1)}" y="${H - 6}" text-anchor="middle">${esc(l)}</text>` : ""))
    .join("");

  const paths = series
    .map(({ name, cls, values }, sIdx) => {
      const pts = values.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`);
      const area =
        sIdx === 0
          ? `<path class="area ${esc(cls)}" d="M${pts[0]} L${pts.join(" L")} L${x(n - 1).toFixed(1)},${y(0)} L${x(0).toFixed(1)},${y(0)} Z"/>`
          : "";
      const points = values
        .map((v, i) => {
          const cx = x(i).toFixed(1);
          const cy = y(v).toFixed(1);
          return `<circle class="chart-hit" cx="${cx}" cy="${cy}" r="10" tabindex="0" aria-label="${esc(`${labels[i]} · ${name}: ${fmt(v)}`)}" data-tip-label="${esc(labels[i])}" data-tip-series="${esc(name)}" data-tip-value="${esc(fmt(v))}" data-tip-tone="${esc(cls)}"/>
            <circle class="chart-point ${esc(cls)}" cx="${cx}" cy="${cy}" r="4"/>`;
        })
        .join("");
      return `${area}<path class="line ${esc(cls)}" d="M${pts.join(" L")}"/>${points}`;
    })
    .join("");

  const summary = series.map((s) => `${s.name} total ${fmt(s.values.reduce((a, b) => a + b, 0))}`).join(", ");
  const legendHtml = `<div class="legend">${series
    .map((s) => {
      const total = s.values.reduce((a, b) => a + b, 0);
      return `<span><i class="${esc(s.cls)}"></i>${esc(s.name)} <strong class="tabular">${fmt(total)}</strong></span>`;
    })
    .join("")}</div>`;

  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(`${title || "Grafik"}: ${summary}`)}">${grid}${xLabels}${paths}</svg>${legendHtml}`;
}

export function columnChart({ rows, height = 200, title }) {
  const W = 640;
  const H = height;
  const pad = { t: 12, r: 8, b: 26, l: 38 };
  if (!rows.length) return `<p class="empty">Belum ada data</p>`;

  const max = niceMax(Math.max(0, ...rows.map((r) => r.value)));
  const slot = (W - pad.l - pad.r) / rows.length;
  const bw = Math.min(44, Math.max(8, slot * 0.58));
  const y = (v) => pad.t + (H - pad.t - pad.b) * (1 - v / max);

  const grid = [0, 0.5, 1]
    .map((f) => {
      const yy = y(max * f).toFixed(1);
      return `<line class="grid-line" x1="${pad.l}" x2="${W - pad.r}" y1="${yy}" y2="${yy}"/>
        <text x="${pad.l - 8}" y="${yy}" text-anchor="end" dominant-baseline="middle">${fmt(Math.round(max * f))}</text>`;
    })
    .join("");

  const every = rows.length > 10 ? Math.ceil(rows.length / 7) : 1;
  const bars = rows
    .map((r, i) => {
      const cx = pad.l + slot * i + slot / 2;
      const top = y(r.value);
      const h = Math.max(r.value > 0 ? 2 : 0, y(0) - top);
      const cls = esc(r.cls || "bar");
      const showLabel = i % every === 0 || i === rows.length - 1;
      const tipDetail = r.title ? ` data-tip-detail="${esc(r.title)}"` : "";
      return `<rect class="${cls}" x="${(cx - bw / 2).toFixed(1)}" y="${(y(0) - h).toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" rx="4" tabindex="0" aria-label="${esc(r.title || `${r.label}: ${fmt(r.value)}`)}" data-tip-label="${esc(r.label)}" data-tip-value="${esc(fmt(r.value))}"${tipDetail}/>
        ${showLabel ? `<text x="${cx.toFixed(1)}" y="${H - 6}" text-anchor="middle">${esc(r.label)}</text>` : ""}`;
    })
    .join("");

  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(title || "Grafik kolom")}">${grid}${bars}</svg>`;
}

export function donutChart({ parts, center, caption, title }) {
  const total = parts.reduce((s, p) => s + (p.value || 0), 0);
  const R = 58;
  const C = 2 * Math.PI * R;
  let offset = 0;

  const segs = total
    ? parts
        .filter((p) => p.value > 0)
        .map((p) => {
          const len = (p.value / total) * C;
          const seg = `<circle class="donut-seg ${esc(p.cls)}" cx="80" cy="80" r="${R}" stroke-width="11"
            stroke-dasharray="${len.toFixed(2)} ${(C - len).toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}"
            transform="rotate(-90 80 80)"><title>${esc(p.label)}: ${fmt(p.value)}</title></circle>`;
          offset += len;
          return seg;
        })
        .join("")
    : "";

  const legendRows = parts
    .map((p) => {
      const share = total ? `${Math.round(((p.value || 0) / total) * 100)}%` : "0%";
      return `<div class="donut-legend-row">
        <span class="donut-legend-name"><i class="${esc(p.cls)}"></i>${esc(p.label)}</span>
        <span class="donut-legend-val tabular">${fmt(p.value)} <span class="small muted">${share}</span></span>
      </div>`;
    })
    .join("");

  return `<div class="donut-layout">
    <svg class="chart donut-svg" viewBox="0 0 160 160" role="img"
      aria-label="${esc(`${title || "Komposisi"}: ${parts.map((p) => `${p.label} ${fmt(p.value)}`).join(", ")}`)}">
      <circle class="donut-track" cx="80" cy="80" r="${R}" stroke-width="11"/>${segs}
      <text class="center-value" x="80" y="77" text-anchor="middle" dominant-baseline="middle">${esc(center)}</text>
      <text x="80" y="99" text-anchor="middle">${esc(caption || "")}</text>
    </svg>
    <div class="donut-legend">${legendRows}</div>
  </div>`;
}

export function hbarList(rows, { empty = "Belum ada data", showShare = false } = {}) {
  if (!rows?.length) return `<p class="empty">${esc(empty)}</p>`;
  const max = Math.max(1, ...rows.map((r) => r.value));
  const total = rows.reduce((sum, r) => sum + (r.value || 0), 0);

  return `<div class="rank-list">${rows
    .map((r, idx) => {
      const rank = String(idx + 1).padStart(2, "0");
      const share = showShare && total > 0 ? ` <span class="small muted">${Math.round((r.value / total) * 100)}%</span>` : "";
      return `<div class="rank-row">
        <div class="rank-meta">
          <span class="rank-title"><span class="rank-idx">${rank}</span><span class="rank-name" title="${esc(r.label)}">${esc(r.label)}</span></span>
          <span class="rank-val tabular">${fmt(r.value)}${share}</span>
        </div>
        <div class="rank-track"><span class="rank-fill" style="transform:scaleX(${(r.value / max).toFixed(3)})"></span></div>
      </div>`;
    })
    .join("")}</div>`;
}

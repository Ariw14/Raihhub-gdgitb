const ESCAPES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const ASSET_VER = String(Math.floor(Date.now() / 1000));

export function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (c) => ESCAPES[c]);
}

export function initials(name) {
  const parts = String(name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!parts.length) return "A";
  const first = parts[0][0] || "";
  const second = parts.length > 1 ? parts[parts.length - 1][0] : "";
  return (first + second).toUpperCase().slice(0, 2);
}

const ICON_PATHS = {
  dashboard:
    '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
  users:
    '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  opportunities:
    '<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>',
  scraper: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  analytics: '<path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-3 3"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2m-7.07-2.93 1.41-1.41m11.32-11.32 1.41-1.41M2 12h2m16 0h2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41"/>',
  moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
  external: '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  close: '<path d="M18 6 6 18M6 6l12 12"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  bolt: '<path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/>',
  chevron: '<path d="m9 18 6-6-6-6"/>',
};

export const icon = (name) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON_PATHS[name] || ""}</svg>`;

const LOGO = `<svg viewBox="0 0 256 256" width="24" height="24" aria-hidden="true">
  <path class="mark-stairs" d="M44.82 203L107 203L107 139L171 139L171 75L226.67 75A112 112 0 0 1 44.82 203Z"/>
  <path class="mark-summit" d="M29.33 181L85 181L85 117L149 117L149 53L211.18 53A112 112 0 0 0 29.33 181Z"/></svg>`;

const NAV_GROUPS = [
  {
    label: "Ikhtisar",
    items: [
      ["/admin", "Dashboard", "dashboard"],
      ["/admin/analytics", "Pengunjung", "analytics"],
    ],
  },
  {
    label: "Manajemen",
    items: [
      ["/admin/users", "Pengguna", "users"],
      ["/admin/opportunities", "Peluang", "opportunities"],
    ],
  },
  {
    label: "Otomasi",
    items: [["/admin/scraper", "Scraper & cron", "scraper"]],
  },
];

const MOBILE_NAV = [
  ["/admin", "Ikhtisar", "dashboard"],
  ["/admin/users", "Pengguna", "users"],
  ["/admin/opportunities", "Peluang", "opportunities"],
  ["/admin/scraper", "Scraper", "scraper"],
  ["/admin/analytics", "Analitik", "analytics"],
];

function themeButton(extraClass = "") {
  return `<button type="button" class="btn btn-quiet btn-icon ${esc(extraClass)}" data-action="theme" aria-label="Ganti mode terang atau gelap">
    <span class="theme-action-dark">${icon("moon")}</span>
    <span class="theme-action-light">${icon("sun")}</span>
  </button>`;
}

function brandLockup() {
  return `<a class="brand" href="/admin">${LOGO}<span>Raih<span class="brand-accent">Hub</span></span><span class="brand-tag">Admin</span></a>`;
}

function head(title) {
  return `<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="robots" content="noindex">
  <title>${esc(title)} · RaihHub Admin</title>
  <link rel="icon" href="/admin/assets/icon.svg?v=${ASSET_VER}" type="image/svg+xml">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Host+Grotesk:wght@500;600;700&family=Onest:wght@400;500;600;700&display=swap">
  <script src="/admin/assets/theme.js?v=${ASSET_VER}"></script>
  <link rel="stylesheet" href="/admin/assets/admin.css?v=${ASSET_VER}">
</head>`;
}

export function layout(title, page, content, adminName = "Admin", opts = {}) {
  const { scraperRunning = false, mainUrl = "/" } = opts;
  const groupsHtml = NAV_GROUPS.map(
    (g) => `<div class="nav-group">
      <div class="nav-group-label">${esc(g.label)}</div>
      ${g.items
        .map(
          ([href, label, id]) =>
            `<a class="nav-link" href="${href}" ${page === id ? 'aria-current="page"' : ""}>${icon(id)}<span>${esc(label)}</span></a>`,
        )
        .join("")}
    </div>`,
  ).join("");

  const mobileHtml = MOBILE_NAV.map(
    ([href, label, id]) =>
      `<a href="${href}" ${page === id ? 'aria-current="page"' : ""}>${icon(id)}<span>${esc(label)}</span></a>`,
  ).join("");

  return `${head(title)}
<body>
<div class="shell" id="app-shell" data-nav-open="false">
  <aside class="sidebar" id="admin-sidebar" aria-label="Menu admin">
    <div class="sidebar-head">
      ${brandLockup()}
      <button type="button" class="btn btn-quiet btn-icon sidebar-close" data-action="nav-close" aria-label="Tutup menu">${icon("close")}</button>
    </div>
    <nav class="sidebar-nav">${groupsHtml}</nav>
    <div class="sidebar-foot">
      <a class="nav-link" href="${esc(mainUrl)}" target="_blank" rel="noopener noreferrer">${icon("external")}<span>Web RaihHub</span></a>
      <div class="user-badge">
        <span class="avatar" aria-hidden="true">${esc(initials(adminName))}</span>
        <div class="user-meta">
          <div class="user-name" title="${esc(adminName)}">${esc(adminName)}</div>
          <div class="user-role">Administrator</div>
        </div>
      </div>
      <a class="nav-link" href="/admin/signout">${icon("logout")}<span>Keluar</span></a>
    </div>
  </aside>
  <div class="nav-backdrop" data-action="nav-close" aria-hidden="true"></div>
  <div class="workspace">
    <header class="topbar">
      <div class="topbar-left">
        <button type="button" class="btn btn-quiet btn-icon nav-toggle" data-action="nav-toggle" aria-expanded="false" aria-controls="admin-sidebar" aria-label="Buka menu">${icon("menu")}</button>
        <div class="breadcrumb">
          <a href="/admin">Console</a>
          <span aria-hidden="true">/</span>
          <strong>${esc(title)}</strong>
        </div>
      </div>
      <div class="topbar-right">
        <a class="status-pill" href="/admin/scraper" data-state="${scraperRunning ? "running" : "idle"}">
          <span class="status-dot" aria-hidden="true"></span>
          <span class="status-pill-text">${scraperRunning ? "Scraper aktif berjalan" : "Scraper siap"}</span>
        </a>
        ${themeButton()}
      </div>
    </header>
    <main id="main" class="content">${content}</main>
  </div>
</div>
<nav class="mobile-nav" aria-label="Navigasi mobile">${mobileHtml}</nav>
<div id="chart-tip" hidden></div>
<div id="toast" role="status" aria-live="polite" hidden></div>
<script src="/admin/assets/admin.js?v=${ASSET_VER}" defer></script>
</body>
</html>`;
}

export function pageHead(title, subtitle = "", actions = "", eyebrow = "") {
  return `<div class="page-head">
    <div class="page-head-copy">
      ${eyebrow ? `<div class="page-eyebrow">${esc(eyebrow)}</div>` : ""}
      <h1>${esc(title)}</h1>
      ${subtitle ? `<p>${esc(subtitle)}</p>` : ""}
    </div>
    ${actions ? `<div class="page-actions">${actions}</div>` : ""}
  </div>`;
}

export function loginLayout(error = null, mainUrl = "/") {
  return `${head("Masuk")}
<body>
<div class="login-shell">
  <aside class="login-brand-panel">
    ${brandLockup()}
    <div class="login-hero">
      <h2>Kendali penuh kurasi peluang RaihHub.</h2>
      <p>Pantau kesehatan onboarding mahasiswa, kelola katalog peluang, dan atur jadwal scraper otomatis dalam satu konsol.</p>
      <ul class="login-points">
        <li>${icon("check")}<span>Metrik adopsi pengguna, drop-off profil, dan analitik pengunjung harian.</span></li>
        <li>${icon("check")}<span>Moderasi daftar magang, beasiswa, dan kompetisi berstatus AI embedding.</span></li>
        <li>${icon("check")}<span>Eksekusi scraper langsung dan sinkronisasi jadwal Supabase Cron.</span></li>
      </ul>
    </div>
    <div class="login-foot">Akses terbatas untuk administrator terverifikasi RaihHub.</div>
  </aside>
  <main class="login-form-panel">
    ${themeButton("login-theme-btn")}
    <section class="card login-card">
      <h1>Masuk ke Console</h1>
      <p class="login-sub">Gunakan SSO RaihHub atau kredensial admin.</p>
      ${error ? `<div class="alert alert-err" role="alert" style="margin-top:1rem">${esc(error)}</div>` : ""}
      <a class="btn btn-primary login-full-btn" href="${esc(mainUrl)}/login">Masuk lewat RaihHub (email atau Google)</a>
      <div class="divider">atau langsung di sini</div>
      <form method="POST" action="/admin/login">
        <label>Email admin<input class="input" type="email" name="email" autocomplete="username" required></label>
        <label>Kata sandi<input class="input" type="password" name="password" autocomplete="current-password" required></label>
        <button class="btn btn-secondary" type="submit">Masuk dengan kata sandi</button>
      </form>
      <p class="small muted login-back">Bukan admin? <a href="${esc(mainUrl)}">Kembali ke RaihHub</a></p>
    </section>
  </main>
</div>
<div id="toast" role="status" aria-live="polite" hidden></div>
<script src="/admin/assets/admin.js?v=${ASSET_VER}" defer></script>
</body>
</html>`;
}

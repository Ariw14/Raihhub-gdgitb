// Kerangka HTML panel admin. Gaya di /admin/assets/admin.css (token sama dengan web RaihHub),
// interaksi di /admin/assets/admin.js; tidak ada inline script sehingga CSP bisa ketat.

const ESCAPES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
/** Escape untuk teks & nilai atribut HTML. Wajib untuk semua data dari database. */
export function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (c) => ESCAPES[c]);
}

const ICON_PATHS = {
  dashboard: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  opportunities: '<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>',
  scraper: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  analytics: '<path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-3 3"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2m-7.07-2.93 1.41-1.41m11.32-11.32 1.41-1.41M2 12h2m16 0h2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
};
export const icon = (name) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON_PATHS[name]}</svg>`;

const LOGO = `<svg viewBox="0 0 32 32" width="26" height="26" aria-hidden="true">
  <rect class="mark-bar" x="3" y="18" width="7" height="11" rx="2"/><rect class="mark-bar" x="12.5" y="12" width="7" height="17" rx="2"/>
  <path class="mark-arrow" d="M22 29a2 2 0 0 1-2-2V9.8L25.5 3 31 9.8V27a2 2 0 0 1-2 2Z"/></svg>`;

const NAV = [
  ["/admin", "Dashboard", "dashboard"],
  ["/admin/users", "Pengguna", "users"],
  ["/admin/opportunities", "Peluang", "opportunities"],
  ["/admin/scraper", "Scraper & cron", "scraper"],
  ["/admin/analytics", "Pengunjung", "analytics"],
];

function head(title) {
  return `<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="robots" content="noindex">
  <title>${esc(title)} · RaihHub Admin</title>
  <link rel="icon" href="/admin/assets/icon.svg" type="image/svg+xml">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Host+Grotesk:wght@500;600;700&family=Onest:wght@400;500;600;700&display=swap">
  <script src="/admin/assets/theme.js"></script>
  <link rel="stylesheet" href="/admin/assets/admin.css">
</head>`;
}

/** Halaman panel. `page` = id menu aktif. */
export function layout(title, page, content, adminName = "Admin") {
  const nav = NAV.map(
    ([href, label, id]) =>
      `<a class="nav-link" href="${href}" ${page === id ? 'aria-current="page"' : ""} title="${esc(label)}">${icon(id)}<span>${esc(label)}</span></a>`,
  ).join("");
  return `${head(title)}
<body>
<div class="shell">
  <nav class="sidebar" aria-label="Menu admin">
    <a class="brand" href="/admin">${LOGO}<span>Raih<span style="color:var(--accent)">Hub</span></span><small>Admin</small></a>
    ${nav}
    <div class="sidebar-foot">
      <div class="who" title="${esc(adminName)}">${esc(adminName)}</div>
      <button class="nav-link btn-quiet" style="border:0;background:none;font:inherit;cursor:pointer" data-action="theme" aria-label="Ganti mode terang/gelap">${icon("sun")}<span>Mode terang/gelap</span></button>
      <a class="nav-link" href="/admin/signout">${icon("logout")}<span>Keluar</span></a>
    </div>
  </nav>
  <main id="main">${content}</main>
</div>
<div id="toast" role="status" aria-live="polite" hidden></div>
<script src="/admin/assets/admin.js" defer></script>
</body>
</html>`;
}

export function pageHead(title, subtitle = "", actions = "") {
  return `<div class="page-head"><div><h1>${esc(title)}</h1>${subtitle ? `<p>${esc(subtitle)}</p>` : ""}</div>${actions}</div>`;
}

/** Halaman masuk panel: utama lewat web RaihHub (SSO), cadangan email + kata sandi. */
export function loginLayout(error = null, mainUrl = "/") {
  return `${head("Masuk")}
<body>
<main class="login">
  <div class="card login-card">
    ${LOGO}
    <h1>Panel admin RaihHub</h1>
    <p class="muted small">Scraper, jadwal cron, data pengguna, dan pengunjung web.</p>
    ${error ? `<div class="alert alert-err" role="alert" style="margin-top:1rem">${esc(error)}</div>` : ""}
    <a class="btn btn-primary" style="width:100%;margin-top:1.25rem" href="${esc(mainUrl)}/login">Masuk lewat RaihHub (email atau Google)</a>
    <div class="divider">atau langsung di sini</div>
    <form method="POST" action="/admin/login">
      <label>Email admin<input class="input" type="email" name="email" autocomplete="username" required></label>
      <label>Kata sandi<input class="input" type="password" name="password" autocomplete="current-password" required></label>
      <button class="btn btn-secondary" type="submit">Masuk</button>
    </form>
    <p class="small muted" style="margin-top:1.25rem">Bukan admin? <a href="${esc(mainUrl)}">Kembali ke RaihHub</a></p>
  </div>
  <button class="btn btn-quiet btn-icon" style="position:fixed;top:1rem;right:1rem" data-action="theme" aria-label="Ganti mode terang/gelap">${icon("sun")}</button>
</main>
<div id="toast" role="status" aria-live="polite" hidden></div>
<script src="/admin/assets/admin.js" defer></script>
</body>
</html>`;
}

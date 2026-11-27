// Admin HTML renderer – menghasilkan halaman admin sebagai string HTML
// Dipakai oleh semua route admin di server.js

const ESCAPES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
/** Escape untuk teks & nilai atribut HTML. Wajib untuk semua data dari database. */
export function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (c) => ESCAPES[c]);
}

export const CSS = `
  :root { --bg:#0f172a; --surface:#1e293b; --border:#334155; --accent:#6366f1;
          --accent2:#22d3ee; --text:#e2e8f0; --muted:#94a3b8; --ok:#22c55e;
          --warn:#f59e0b; --danger:#ef4444; }
  *,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
  body{font-family:system-ui,sans-serif;background:var(--bg);color:var(--text);min-height:100vh}
  a{color:var(--accent2);text-decoration:none} a:hover{text-decoration:underline}
  .shell{display:flex;min-height:100vh}
  nav{width:220px;background:var(--surface);border-right:1px solid var(--border);padding:1.5rem 1rem;display:flex;flex-direction:column;gap:.5rem;flex-shrink:0}
  nav .logo{font-weight:700;font-size:1.1rem;color:var(--accent);margin-bottom:1rem;padding-bottom:1rem;border-bottom:1px solid var(--border)}
  nav a{display:flex;align-items:center;gap:.5rem;padding:.6rem .75rem;border-radius:.5rem;color:var(--muted);font-size:.875rem;transition:.15s}
  nav a:hover,nav a.active{background:var(--border);color:var(--text);text-decoration:none}
  nav .signout{margin-top:auto;color:var(--danger) !important}
  main{flex:1;padding:2rem;overflow-x:auto}
  h1{font-size:1.5rem;font-weight:700;margin-bottom:1.5rem}
  h2{font-size:1.1rem;font-weight:600;margin-bottom:.75rem}
  .grid{display:grid;gap:1rem}
  .grid-2{grid-template-columns:repeat(2,1fr)}
  .grid-3{grid-template-columns:repeat(3,1fr)}
  .grid-4{grid-template-columns:repeat(4,1fr)}
  @media(max-width:800px){.grid-4,.grid-3,.grid-2{grid-template-columns:1fr}}
  .card{background:var(--surface);border:1px solid var(--border);border-radius:.75rem;padding:1.25rem}
  .stat-val{font-size:2rem;font-weight:700;color:var(--accent2)}
  .stat-lbl{font-size:.8rem;color:var(--muted);margin-top:.25rem}
  .badge{display:inline-block;padding:.15rem .5rem;border-radius:9999px;font-size:.7rem;font-weight:600}
  .badge-ok{background:#14532d;color:var(--ok)} .badge-warn{background:#78350f;color:var(--warn)}
  .badge-danger{background:#7f1d1d;color:var(--danger)} .badge-muted{background:var(--border);color:var(--muted)}
  table{width:100%;border-collapse:collapse;font-size:.85rem}
  th,td{text-align:left;padding:.6rem .75rem;border-bottom:1px solid var(--border)}
  th{color:var(--muted);font-weight:600;font-size:.75rem;text-transform:uppercase;letter-spacing:.05em}
  tr:last-child td{border-bottom:none} tr:hover td{background:rgba(255,255,255,.03)}
  .btn{display:inline-flex;align-items:center;gap:.4rem;padding:.5rem 1rem;border-radius:.5rem;border:none;cursor:pointer;font-size:.875rem;font-weight:600;transition:.15s}
  .btn-primary{background:var(--accent);color:#fff} .btn-primary:hover{opacity:.85}
  .btn-secondary{background:var(--border);color:var(--text)} .btn-secondary:hover{opacity:.8}
  .btn-danger{background:var(--danger);color:#fff} .btn-danger:hover{opacity:.85}
  .btn:disabled{opacity:.5;cursor:not-allowed}
  .input{background:var(--bg);border:1px solid var(--border);color:var(--text);padding:.5rem .75rem;border-radius:.5rem;font-size:.875rem;width:100%}
  .input:focus{outline:none;border-color:var(--accent)}
  .alert{padding:.75rem 1rem;border-radius:.5rem;margin-bottom:1rem;font-size:.875rem}
  .alert-ok{background:#14532d;color:var(--ok)} .alert-danger{background:#7f1d1d;color:var(--danger)}
  .alert-warn{background:#78350f;color:var(--warn)}
  .sep{border:none;border-top:1px solid var(--border);margin:1.5rem 0}
  .text-muted{color:var(--muted)} .text-ok{color:var(--ok)} .text-danger{color:var(--danger)}
  .text-warn{color:var(--warn)} .text-accent{color:var(--accent2)}
  .radio-group{display:flex;gap:.5rem;flex-wrap:wrap}
  .radio-group label{cursor:pointer;padding:.4rem .9rem;border-radius:9999px;border:1px solid var(--border);font-size:.8rem;transition:.15s}
  .radio-group input[type=radio]{display:none}
  .radio-group input[type=radio]:checked+label{background:var(--accent);border-color:var(--accent);color:#fff}
  .num{text-align:right;font-variant-numeric:tabular-nums} .small{font-size:.75rem}
  .toolbar{display:flex;gap:.5rem;align-items:center;flex-wrap:wrap;margin-bottom:1rem}
  .pager{display:flex;gap:.75rem;align-items:center;margin-top:1rem}
  .btn-sm{font-size:.75rem;padding:.25rem .5rem}
  .btn[aria-current]{background:var(--accent);color:#fff}
  .kv th{width:40%;text-transform:none;letter-spacing:0;font-size:.8rem}
  .kv-row{display:flex;justify-content:space-between;gap:1rem;padding:.35rem 0}
  .list{padding-left:1.1rem;display:grid;gap:.25rem;font-size:.85rem}
  .bar{height:.5rem;border-radius:9999px;background:var(--border);overflow:hidden}
  .bar span{display:block;height:100%;background:var(--accent2);transform-origin:left}
  :focus-visible{outline:2px solid var(--accent2);outline-offset:2px}
  #toast{position:fixed;bottom:1.5rem;right:1.5rem;background:var(--surface);border:1px solid var(--border);padding:.75rem 1.25rem;border-radius:.75rem;font-size:.875rem;display:none;z-index:999}
`;

export function layout(title, page, content, adminName = "Admin") {
  const nav = [
    { href: "/admin", label: "📊 Dashboard", id: "dashboard" },
    { href: "/admin/users", label: "👥 Pengguna", id: "users" },
    { href: "/admin/opportunities", label: "📋 Peluang", id: "opportunities" },
    { href: "/admin/scraper", label: "⚙️ Kontrol Scraper", id: "scraper" },
    { href: "/admin/analytics", label: "📈 Analitik Web", id: "analytics" },
  ];

  const navLinks = nav
    .map(
      (n) =>
        `<a href="${n.href}" class="${page === n.id ? "active" : ""}">${n.label}</a>`,
    )
    .join("");

  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${esc(title)} · RaihHub Admin</title>
  <style>${CSS}</style>
</head>
<body>
<div class="shell">
  <nav>
    <div class="logo">🛡️ RaihHub Admin</div>
    ${navLinks}
    <div style="font-size:.75rem;color:var(--muted);padding:.5rem .75rem">${esc(adminName)}</div>
    <a href="/admin/signout" class="btn signout">🚪 Keluar</a>
  </nav>
  <main>
    ${content}
  </main>
</div>
<div id="toast"></div>
<script>
function toast(msg, type='ok'){
  const el=document.getElementById('toast');
  el.textContent=msg;el.style.display='block';
  el.style.borderColor=type==='ok'?'#22c55e':type==='warn'?'#f59e0b':'#ef4444';
  setTimeout(()=>{el.style.display='none'},3500);
}
async function api(url,opts={}){
  try{
    const r=await fetch(url,{headers:{'Content-Type':'application/json'},...opts});
    const j=await r.json().catch(()=>({}));
    return{ok:r.ok,data:j};
  }catch{return{ok:false,data:{error:'Jaringan error'}};}
}
</script>
</body>
</html>`;
}

export function loginLayout(error = null, mainUrl = "/") {
  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>Login Admin · RaihHub Scraper Control</title>
  <style>
    ${CSS}
    body { display: flex; align-items: center; justify-content: center; min-height: 100vh; padding: 1.5rem; }
    .login-box { width: 100%; max-width: 400px; background: var(--surface); border: 1px solid var(--border); border-radius: 1rem; padding: 2rem; box-shadow: 0 10px 25px -5px rgba(0,0,0,0.5); }
    .login-logo { font-size: 1.5rem; font-weight: 700; color: var(--accent2); margin-bottom: 0.5rem; display: flex; align-items: center; gap: 0.5rem; }
    .form-group { margin-bottom: 1.25rem; }
    .form-group label { display: block; font-size: 0.85rem; color: var(--muted); margin-bottom: 0.4rem; }
  </style>
</head>
<body>
  <div class="login-box">
    <div class="login-logo">🛡️ RaihHub Admin</div>
    <p style="font-size:0.875rem; color:var(--muted); margin-bottom:1.5rem">Pusat Kendali Scraper & Analitik Web</p>
    
    ${error ? `<div class="alert alert-danger" role="alert" style="margin-bottom:1.25rem">${esc(error)}</div>` : ""}

    <form method="POST" action="/admin/login">
      <div class="form-group">
        <label for="email">Email Admin</label>
        <input class="input" type="email" id="email" name="email" placeholder="admin@raihhub.com" required autofocus>
      </div>
      <div class="form-group">
        <label for="password">Kata Sandi</label>
        <input class="input" type="password" id="password" name="password" placeholder="••••••••" required>
      </div>
      <button class="btn btn-primary" type="submit" style="width:100%; justify-content:center; padding:0.65rem">
        🔐 Masuk ke Admin Panel
      </button>
    </form>

    <div style="margin-top:1.5rem; text-align:center; font-size:0.8rem; color:var(--muted); border-top:1px solid var(--border); padding-top:1rem">
      Bukan admin? <a href="${esc(mainUrl)}">Kembali ke Web RaihHub</a> · <a href="${esc(mainUrl)}/login">Masuk lewat web utama</a>
    </div>
  </div>
</body>
</html>`;
}

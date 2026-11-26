// Admin router – semua route /admin/* terpusat di sini
// Mount di server.js: app.use('/admin', adminRouter)

import express, { Router } from "express";
import cookieParser from "cookie-parser";
import { sb } from "./supabase.js";
import { requireAdminUser, requireAdminApi } from "./admin-auth.js";
import { layout, loginLayout } from "./admin-ui.js";

const router = Router();
router.use(express.urlencoded({ extended: false }));
router.use(cookieParser());

const MAIN_WEB_URL = process.env.MAIN_WEB_URL || "https://raihhub-gdgitb.vercel.app";

// ─── Callback SSO dari Web Utama ──────────────────────────────────────────────
router.get("/auth/callback", async (req, res) => {
  const token = req.query.token;
  if (!token || typeof token !== "string") {
    return res.redirect(`${MAIN_WEB_URL}/login`);
  }

  const { data: authData, error: authError } = await sb.auth.getUser(token);
  if (authError || !authData?.user) {
    return res.redirect(`${MAIN_WEB_URL}/login`);
  }

  const { data: profile, error: profileError } = await sb
    .from("profiles")
    .select("role")
    .eq("id", authData.user.id)
    .maybeSingle();

  if (profileError || profile?.role !== "admin") {
    return res.redirect(`${MAIN_WEB_URL}/home`);
  }

  res.cookie("sb-access-token", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production" || process.env.VERCEL === "1",
    sameSite: "lax",
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: "/",
  });

  res.redirect("/admin");
});

// ─── Login Admin ──────────────────────────────────────────────────────────────
router.get("/login", async (req, res) => {
  const token = req.cookies?.["sb-access-token"];
  if (token) {
    const { data: authData } = await sb.auth.getUser(token).catch(() => ({}));
    if (authData?.user) {
      const { data: profile } = await sb.from("profiles").select("role").eq("id", authData.user.id).maybeSingle();
      if (profile?.role === "admin") return res.redirect("/admin");
    }
  }
  res.send(loginLayout());
});

router.post("/login", async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).send(loginLayout("Email dan kata sandi wajib diisi."));
  }

  const { data, error } = await sb.auth.signInWithPassword({
    email: String(email).trim().toLowerCase(),
    password: String(password),
  });

  if (error || !data?.session) {
    return res.status(401).send(loginLayout("Email atau kata sandi salah."));
  }

  const { data: profile } = await sb
    .from("profiles")
    .select("role")
    .eq("id", data.user.id)
    .maybeSingle();

  if (profile?.role !== "admin") {
    return res.status(403).send(loginLayout("Akun kamu berhasil masuk, tetapi tidak memiliki izin Administrator."));
  }

  res.cookie("sb-access-token", data.session.access_token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production" || process.env.VERCEL === "1",
    sameSite: "lax",
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: "/",
  });

  res.redirect("/admin");
});

// ─── Signout ──────────────────────────────────────────────────────────────────
router.get("/signout", (req, res) => {
  res.clearCookie("sb-access-token", { path: "/" });
  res.redirect(`${MAIN_WEB_URL}/login`);
});

// ─── Dashboard Utama ──────────────────────────────────────────────────────────
router.get("/", requireAdminUser, async (req, res) => {
  const { data: stats } = await sb.rpc("admin_dashboard_stats");
  const s = stats || {};

  const content = `
    <h1>📊 Dashboard</h1>
    <div class="grid grid-4" style="margin-bottom:1.5rem">
      <div class="card"><div class="stat-val">${s.total_users ?? "—"}</div><div class="stat-lbl">Total Pengguna</div></div>
      <div class="card"><div class="stat-val">${s.onboarded_users ?? "—"}</div><div class="stat-lbl">Profil Lengkap</div></div>
      <div class="card"><div class="stat-val">${s.active_7d ?? "—"}</div><div class="stat-lbl">Aktif 7 Hari</div></div>
      <div class="card"><div class="stat-val">${s.active_opportunities ?? "—"}</div><div class="stat-lbl">Peluang Aktif</div></div>
    </div>
    <div class="grid grid-3" style="margin-bottom:1.5rem">
      <div class="card"><div class="stat-val">${s.closing_soon ?? "—"}</div><div class="stat-lbl">Tutup ≤ 7 Hari</div></div>
      <div class="card"><div class="stat-val">${s.with_embedding ?? "—"}</div><div class="stat-lbl">Profil Punya Embedding AI</div></div>
      <div class="card"><div class="stat-val">${s.today_views ?? "—"}</div><div class="stat-lbl">Kunjungan Hari Ini</div></div>
    </div>

    <div class="grid grid-2">
      <div class="card">
        <h2>Peluang per Kategori</h2>
        <table>
          <thead><tr><th>Kategori</th><th>Jumlah Aktif</th></tr></thead>
          <tbody>
            ${Object.entries(s.by_category || {})
              .map(([cat, cnt]) => `<tr><td>${cat}</td><td>${cnt}</td></tr>`)
              .join("") || "<tr><td colspan='2' class='text-muted'>Tidak ada data</td></tr>"}
          </tbody>
        </table>
      </div>
      <div class="card">
        <h2>10 Siklus Scraper Terakhir</h2>
        <table>
          <thead><tr><th>Waktu</th><th>Extracted</th><th>Errors</th><th>Status</th></tr></thead>
          <tbody>
            ${(s.last_scrape_runs || [])
              .map(
                (r) => `<tr>
                  <td class="text-muted" style="font-size:.75rem">${new Date(r.started_at).toLocaleString("id-ID")}</td>
                  <td>${r.extracted}</td>
                  <td>${r.errors > 0 ? `<span class="text-danger">${r.errors}</span>` : "0"}</td>
                  <td><span class="badge badge-${r.status === "completed" ? "ok" : r.status === "partial" ? "warn" : "danger"}">${r.status}</span></td>
                </tr>`,
              )
              .join("") || "<tr><td colspan='4' class='text-muted'>Belum pernah jalan</td></tr>"}
          </tbody>
        </table>
      </div>
    </div>
  `;
  res.send(layout("Dashboard", "dashboard", content, req.adminUser.full_name));
});

// ─── Pengguna ─────────────────────────────────────────────────────────────────
router.get("/users", requireAdminUser, async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = 50;
  const offset = (page - 1) * limit;
  const q = req.query.q?.trim() || "";

  let query = sb
    .from("profiles")
    .select("id,full_name,university,major,level,semester,role,onboarded_at,updated_at,embedding", { count: "exact" })
    .order("updated_at", { ascending: false })
    .range(offset, offset + limit - 1);

  if (q) query = query.or(`full_name.ilike.%${q}%,university.ilike.%${q}%,major.ilike.%${q}%`);

  const { data: users, count } = await query;
  const totalPages = Math.ceil((count || 0) / limit);

  const rows = (users || [])
    .map(
      (u) => `<tr>
      <td>${u.full_name || "<span class='text-muted'>—</span>"}</td>
      <td class="text-muted">${u.university || "—"}</td>
      <td class="text-muted">${u.major || "—"}</td>
      <td>${u.level || "—"} / ${u.semester || "—"}</td>
      <td><span class="badge ${u.onboarded_at ? "badge-ok" : "badge-muted"}">${u.onboarded_at ? "✓ Onboarded" : "Draft"}</span></td>
      <td><span class="badge ${u.embedding ? "badge-ok" : "badge-muted"}">${u.embedding ? "✓ AI" : "Belum"}</span></td>
      <td><span class="badge ${u.role === "admin" ? "badge-warn" : "badge-muted"}">${u.role}</span></td>
      <td style="font-size:.75rem" class="text-muted">${new Date(u.updated_at).toLocaleDateString("id-ID")}</td>
      <td>
        <button class="btn btn-secondary" style="font-size:.75rem;padding:.25rem .5rem"
          onclick="toggleRole('${u.id}','${u.role}')">
          ${u.role === "admin" ? "Cabut Admin" : "Jadikan Admin"}
        </button>
      </td>
    </tr>`,
    )
    .join("");

  const pager = Array.from({ length: totalPages }, (_, i) => i + 1)
    .map(
      (p) =>
        `<a href="?page=${p}${q ? "&q=" + encodeURIComponent(q) : ""}" class="btn btn-secondary" style="${p === page ? "opacity:.5;pointer-events:none" : ""}">${p}</a>`,
    )
    .join(" ");

  const content = `
    <h1>👥 Pengguna <span class="text-muted" style="font-size:1rem">(${count || 0} total)</span></h1>
    <div style="display:flex;gap:.75rem;margin-bottom:1rem">
      <input class="input" placeholder="Cari nama, kampus, jurusan..." value="${q}"
        style="max-width:320px" id="searchInput"
        onkeydown="if(event.key==='Enter')location.href='?q='+encodeURIComponent(this.value)">
      <button class="btn btn-secondary" onclick="location.href='?q='+document.getElementById('searchInput').value">Cari</button>
      ${q ? `<a href="/admin/users" class="btn btn-secondary">Reset</a>` : ""}
    </div>
    <div class="card" style="overflow-x:auto">
      <table>
        <thead><tr><th>Nama</th><th>Kampus</th><th>Jurusan</th><th>Jenjang/Sem</th><th>Status</th><th>AI</th><th>Role</th><th>Aktif</th><th>Aksi</th></tr></thead>
        <tbody>${rows || "<tr><td colspan='9' class='text-muted'>Tidak ada pengguna</td></tr>"}</tbody>
      </table>
    </div>
    ${totalPages > 1 ? `<div style="display:flex;gap:.5rem;margin-top:1rem">${pager}</div>` : ""}
    <script>
    async function toggleRole(userId, currentRole) {
      const newRole = currentRole === 'admin' ? 'user' : 'admin';
      if (!confirm('Ubah role menjadi ' + newRole + '?')) return;
      const r = await api('/admin/api/users/' + userId + '/role', {
        method: 'POST', body: JSON.stringify({ role: newRole })
      });
      if (r.ok) { toast('Role diperbarui ✓'); setTimeout(() => location.reload(), 1000); }
      else toast(r.data.error || 'Gagal', 'danger');
    }
    </script>
  `;
  res.send(layout("Pengguna", "users", content, req.adminUser.full_name));
});

// ─── Peluang ──────────────────────────────────────────────────────────────────
router.get("/opportunities", requireAdminUser, async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = 50;
  const offset = (page - 1) * limit;
  const cat = req.query.category || "";
  const status = req.query.status || "active";

  let query = sb
    .from("opportunities")
    .select("id,category,title,organizer,deadline,status,embedding,scraped_at,source_url", { count: "exact" })
    .order("updated_at", { ascending: false })
    .range(offset, offset + limit - 1);

  if (cat) query = query.eq("category", cat);
  if (status !== "all") query = query.eq("status", status);

  const { data: opps, count } = await query;
  const totalPages = Math.ceil((count || 0) / limit);

  const catBtns = ["", "magang", "beasiswa", "lomba"].map(
    (c) =>
      `<a href="?category=${c}&status=${status}" class="btn btn-secondary" style="${c === cat ? "opacity:.5;pointer-events:none" : ""}">${c || "Semua"}</a>`,
  );

  const rows = (opps || [])
    .map(
      (o) => `<tr>
      <td><span class="badge badge-muted">${o.category}</span></td>
      <td><a href="${o.source_url}" target="_blank">${o.title || "—"}</a></td>
      <td class="text-muted">${o.organizer || "—"}</td>
      <td class="text-muted">${o.deadline || "—"}</td>
      <td><span class="badge badge-${o.status === "active" ? "ok" : "muted"}">${o.status}</span></td>
      <td><span class="badge ${o.embedding ? "badge-ok" : "badge-muted"}">${o.embedding ? "✓ AI" : "—"}</span></td>
      <td>
        <button class="btn btn-danger" style="font-size:.75rem;padding:.25rem .5rem"
          onclick="hideOpp('${o.id}')">Sembunyikan</button>
      </td>
    </tr>`,
    )
    .join("");

  const content = `
    <h1>📋 Peluang <span class="text-muted" style="font-size:1rem">(${count || 0})</span></h1>
    <div style="display:flex;gap:.5rem;margin-bottom:1rem;flex-wrap:wrap">
      ${catBtns.join("")}
      <a href="?category=${cat}&status=${status === "active" ? "all" : "active"}" class="btn btn-secondary">
        ${status === "active" ? "Tampilkan Semua Status" : "Hanya Aktif"}
      </a>
    </div>
    <div class="card" style="overflow-x:auto">
      <table>
        <thead><tr><th>Kategori</th><th>Judul</th><th>Penyelenggara</th><th>Deadline</th><th>Status</th><th>AI</th><th>Aksi</th></tr></thead>
        <tbody>${rows || "<tr><td colspan='7' class='text-muted'>Tidak ada peluang</td></tr>"}</tbody>
      </table>
    </div>
    ${totalPages > 1 ? `<div style="display:flex;gap:.5rem;margin-top:1rem">${Array.from({ length: totalPages }, (_, i) => `<a href="?page=${i + 1}&category=${cat}&status=${status}" class="btn btn-secondary">${i + 1}</a>`).join("")}</div>` : ""}
    <script>
    async function hideOpp(id) {
      if (!confirm('Sembunyikan peluang ini?')) return;
      const r = await api('/admin/api/opportunities/' + id + '/hide', { method: 'POST' });
      if (r.ok) { toast('Peluang disembunyikan ✓'); setTimeout(() => location.reload(), 1000); }
      else toast(r.data.error || 'Gagal', 'danger');
    }
    </script>
  `;
  res.send(layout("Peluang", "opportunities", content, req.adminUser.full_name));
});

// ─── Kontrol Scraper ──────────────────────────────────────────────────────────
router.get("/scraper", requireAdminUser, async (req, res) => {
  const { data: settings } = await sb
    .from("scraper_settings")
    .select("*")
    .eq("id", 1)
    .maybeSingle();

  const { data: runs } = await sb
    .from("scrape_runs")
    .select("started_at,finished_at,extracted,pages,errors,removed,status,note")
    .order("started_at", { ascending: false })
    .limit(20);

  const intervalHours = settings?.interval_hours || 12;
  const cronEnabled = settings?.cron_enabled ?? true;
  const lastRun = settings?.last_run_at
    ? new Date(settings.last_run_at).toLocaleString("id-ID")
    : "Belum pernah";
  const nextRun = settings?.next_run_at
    ? new Date(settings.next_run_at).toLocaleString("id-ID")
    : "—";

  const intervalOptions = [3, 6, 12, 18, 24]
    .map(
      (h) =>
        `<input type="radio" name="interval" id="i${h}" value="${h}" ${h === intervalHours ? "checked" : ""}>
         <label for="i${h}">${h} Jam</label>`,
    )
    .join("");

  const runRows = (runs || [])
    .map(
      (r) => `<tr>
      <td style="font-size:.75rem" class="text-muted">${new Date(r.started_at).toLocaleString("id-ID")}</td>
      <td style="font-size:.75rem" class="text-muted">${r.finished_at ? new Date(r.finished_at).toLocaleString("id-ID") : "—"}</td>
      <td>${r.extracted}</td><td>${r.pages}</td>
      <td>${r.errors > 0 ? `<span class="text-danger">${r.errors}</span>` : "0"}</td>
      <td>${r.removed}</td>
      <td><span class="badge badge-${r.status === "completed" ? "ok" : r.status === "partial" ? "warn" : "danger"}">${r.status}</span></td>
      <td class="text-muted" style="font-size:.75rem">${r.note || ""}</td>
    </tr>`,
    )
    .join("");

  const content = `
    <h1>⚙️ Kontrol Scraper</h1>
    <div class="grid grid-2" style="margin-bottom:1.5rem">
      <div class="card">
        <h2>Status Saat Ini</h2>
        <div style="display:grid;gap:.5rem;margin-bottom:1rem">
          <div style="display:flex;justify-content:space-between">
            <span class="text-muted">Status Cron</span>
            <span id="cronStatusBadge" class="badge badge-${cronEnabled ? "ok" : "muted"}">${cronEnabled ? "Aktif" : "Nonaktif"}</span>
          </div>
          <div style="display:flex;justify-content:space-between">
            <span class="text-muted">Interval</span><span>${intervalHours} Jam</span>
          </div>
          <div style="display:flex;justify-content:space-between">
            <span class="text-muted">Terakhir Jalan</span><span>${lastRun}</span>
          </div>
          <div style="display:flex;justify-content:space-between">
            <span class="text-muted">Jadwal Berikutnya</span><span>${nextRun}</span>
          </div>
        </div>
        <button id="scrapeNowBtn" class="btn btn-primary" style="width:100%" onclick="scrapeNow()">
          ⚡ Jalankan Scraper Sekarang
        </button>
        <div id="scrapeProgress" style="display:none;margin-top:.75rem">
          <div class="alert alert-warn">⏳ Scraper sedang berjalan... Proses ini bisa memakan waktu beberapa menit.</div>
        </div>
        <div id="scrapeResult" style="margin-top:.75rem"></div>
      </div>
      <div class="card">
        <h2>Pengaturan Jadwal Otomatis</h2>
        <div style="margin-bottom:1rem">
          <label style="font-size:.8rem;color:var(--muted);display:block;margin-bottom:.5rem">Interval Scraping:</label>
          <div class="radio-group">${intervalOptions}</div>
        </div>
        <div style="display:flex;align-items:center;gap:.75rem;margin-bottom:1rem">
          <label style="font-size:.8rem;color:var(--muted)">Cron Aktif:</label>
          <input type="checkbox" id="cronEnabledCheck" ${cronEnabled ? "checked" : ""} style="width:16px;height:16px">
        </div>
        <button class="btn btn-primary" onclick="saveCronSettings()">💾 Simpan Pengaturan</button>
      </div>
    </div>

    <div class="card">
      <h2>Riwayat 20 Siklus Terakhir</h2>
      <div style="overflow-x:auto">
        <table>
          <thead><tr><th>Mulai</th><th>Selesai</th><th>Extracted</th><th>Pages</th><th>Errors</th><th>Removed</th><th>Status</th><th>Catatan</th></tr></thead>
          <tbody>${runRows || "<tr><td colspan='8' class='text-muted'>Belum ada riwayat</td></tr>"}</tbody>
        </table>
      </div>
    </div>

    <script>
    async function scrapeNow() {
      const btn = document.getElementById('scrapeNowBtn');
      const prog = document.getElementById('scrapeProgress');
      const result = document.getElementById('scrapeResult');
      btn.disabled = true; prog.style.display = 'block'; result.innerHTML = '';
      const r = await api('/admin/api/scraper/run', { method: 'POST' });
      prog.style.display = 'none'; btn.disabled = false;
      if (r.ok) {
        const d = r.data;
        result.innerHTML = '<div class="alert alert-ok">✅ Selesai! Extracted: ' + (d.stats?.extracted||0) + ' peluang, ' + (d.stats?.pages||0) + ' halaman, errors: ' + (d.stats?.errors||0) + '</div>';
        setTimeout(() => location.reload(), 2000);
      } else {
        result.innerHTML = '<div class="alert alert-danger">❌ ' + (r.data.error||'Gagal menjalankan scraper') + '</div>';
      }
    }
    async function saveCronSettings() {
      const interval = document.querySelector('input[name=interval]:checked')?.value;
      const enabled = document.getElementById('cronEnabledCheck').checked;
      if (!interval) return toast('Pilih interval terlebih dahulu', 'warn');
      const r = await api('/admin/api/scraper/settings', {
        method: 'POST', body: JSON.stringify({ interval_hours: parseInt(interval), cron_enabled: enabled })
      });
      if (r.ok) { toast('Pengaturan disimpan ✓'); setTimeout(() => location.reload(), 1000); }
      else toast(r.data.error || 'Gagal', 'danger');
    }
    </script>
  `;
  res.send(layout("Kontrol Scraper", "scraper", content, req.adminUser.full_name));
});

// ─── Analitik Web ──────────────────────────────────────────────────────────────
router.get("/analytics", requireAdminUser, async (req, res) => {
  const days = Math.min(30, Math.max(7, parseInt(req.query.days) || 7));

  const { data: dailyData } = await sb
    .from("daily_analytics")
    .select("date,path,views,unique_sessions")
    .gte("date", new Date(Date.now() - days * 86400000).toISOString().slice(0, 10))
    .order("date", { ascending: false })
    .limit(500);

  // Agregasi per hari
  const byDate = {};
  const byPath = {};
  for (const row of dailyData || []) {
    byDate[row.date] = (byDate[row.date] || 0) + row.views;
    byPath[row.path] = (byPath[row.path] || 0) + row.views;
  }

  const dailyRows = Object.entries(byDate)
    .sort((a, b) => b[0].localeCompare(a[0]))
    .map(
      ([date, views]) =>
        `<tr><td>${new Date(date).toLocaleDateString("id-ID", { weekday: "short", year: "numeric", month: "short", day: "numeric" })}</td><td>${views}</td></tr>`,
    )
    .join("");

  const pathRows = Object.entries(byPath)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 20)
    .map(([path, views]) => `<tr><td>${path}</td><td>${views}</td></tr>`)
    .join("");

  const totalViews = Object.values(byDate).reduce((s, v) => s + v, 0);
  const avgDaily = byDate && Object.keys(byDate).length > 0
    ? Math.round(totalViews / Object.keys(byDate).length)
    : 0;

  const content = `
    <h1>📈 Analitik Web Utama (Raihhub)</h1>
    <div style="display:flex;gap:.5rem;margin-bottom:1.5rem">
      ${[7, 14, 30].map(d => `<a href="?days=${d}" class="btn btn-secondary" style="${d === days ? "opacity:.5;pointer-events:none" : ""}">${d} Hari</a>`).join("")}
    </div>
    <div class="grid grid-3" style="margin-bottom:1.5rem">
      <div class="card"><div class="stat-val">${totalViews.toLocaleString()}</div><div class="stat-lbl">Total Kunjungan (${days} hari)</div></div>
      <div class="card"><div class="stat-val">${avgDaily.toLocaleString()}</div><div class="stat-lbl">Rata-rata per Hari</div></div>
      <div class="card"><div class="stat-val">${Object.keys(byPath).length}</div><div class="stat-lbl">Halaman Berbeda Dikunjungi</div></div>
    </div>
    <div class="grid grid-2">
      <div class="card">
        <h2>Kunjungan Harian</h2>
        <div style="overflow-x:auto">
          <table>
            <thead><tr><th>Tanggal</th><th>Views</th></tr></thead>
            <tbody>${dailyRows || "<tr><td colspan='2' class='text-muted'>Belum ada data</td></tr>"}</tbody>
          </table>
        </div>
      </div>
      <div class="card">
        <h2>Halaman Terpopuler</h2>
        <div style="overflow-x:auto">
          <table>
            <thead><tr><th>Halaman</th><th>Views</th></tr></thead>
            <tbody>${pathRows || "<tr><td colspan='2' class='text-muted'>Belum ada data</td></tr>"}</tbody>
          </table>
        </div>
      </div>
    </div>
    <hr class="sep">
    <p class="text-muted" style="font-size:.8rem">
      💡 Data dikumpulkan via tabel <code>daily_analytics</code> di Supabase menggunakan teknik agregasi harian (upsert counter). 
      Setiap kunjungan tidak disimpan sebagai baris baru – hanya counter yang bertambah – sehingga database tetap hemat storage.
    </p>
  `;
  res.send(layout("Analitik Web", "analytics", content, req.adminUser.full_name));
});

// ─── API Endpoints (JSON) ─────────────────────────────────────────────────────

// POST /admin/api/users/:id/role
router.post("/api/users/:id/role", requireAdminApi, async (req, res) => {
  const { role } = req.body;
  if (!["user", "admin"].includes(role)) {
    return res.status(400).json({ error: "Role tidak valid" });
  }
  // Jangan cabut dirinya sendiri jika itu admin terakhir
  const { error } = await sb.from("profiles").update({ role }).eq("id", req.params.id);
  if (error) return res.status(500).json({ error: error.message });
  res.json({ ok: true });
});

// POST /admin/api/opportunities/:id/hide
router.post("/api/opportunities/:id/hide", requireAdminApi, async (req, res) => {
  const { error } = await sb
    .from("opportunities")
    .update({ status: "expired" })
    .eq("id", req.params.id);
  if (error) return res.status(500).json({ error: error.message });
  res.json({ ok: true });
});

// POST /admin/api/scraper/settings
router.post("/api/scraper/settings", requireAdminApi, async (req, res) => {
  const { interval_hours, cron_enabled } = req.body;
  if (![3, 6, 12, 18, 24].includes(interval_hours)) {
    return res.status(400).json({ error: "interval_hours tidak valid" });
  }

  // Hitung next_run_at berdasarkan interval baru
  const nextRun = new Date(Date.now() + interval_hours * 3600000).toISOString();
  const { error } = await sb.from("scraper_settings").upsert({
    id: 1,
    interval_hours,
    cron_enabled: Boolean(cron_enabled),
    next_run_at: nextRun,
    updated_at: new Date().toISOString(),
    updated_by: req.adminUser.id,
  });
  if (error) return res.status(500).json({ error: error.message });
  res.json({ ok: true, next_run_at: nextRun });
});

// POST /admin/api/scraper/run → proxy ke endpoint /run yang sudah ada
router.post("/api/scraper/run", requireAdminApi, async (req, res) => {
  // Forward request ke endpoint /run yang sudah ada di server.js dengan secret header
  const scraperUrl = process.env.SCRAPER_SELF_URL || "http://127.0.0.1:" + (process.env.PORT || 5001);
  try {
    const r = await fetch(`${scraperUrl}/run`, {
      method: "POST",
      headers: { "x-scraper-secret": process.env.SCRAPER_ADMIN_SECRET || "" },
      signal: AbortSignal.timeout(100_000),
    });
    const json = await r.json().catch(() => ({}));
    // Perbarui last_run_at di settings
    await sb.from("scraper_settings").update({ last_run_at: new Date().toISOString() }).eq("id", 1);
    res.status(r.status).json(json);
  } catch (e) {
    res.status(500).json({ error: e?.message || "Scraper tidak merespons" });
  }
});

export default router;

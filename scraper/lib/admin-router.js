// Panel admin di domain scraper: /admin/*
// Semua nilai dari database (nama user, judul hasil scrape, path) di-escape sebelum masuk HTML.

import crypto from "node:crypto";
import express, { Router } from "express";
import cookieParser from "cookie-parser";
import { sb } from "./supabase.js";
import {
  MAIN_WEB_URL,
  clearSessionCookie,
  isUuid,
  requireAdminApi,
  requireAdminUser,
  setSessionCookie,
} from "./admin-auth.js";
import { esc, layout, loginLayout } from "./admin-ui.js";
import { ALLOWED_INTERVALS, rescheduleFrom } from "./schedule.js";

const BAN_FOREVER = "876000h"; // ±100 tahun; "none" untuk mengaktifkan lagi
const PAGE_SIZE = 50;

const fmtDateTime = (v) => (v ? new Date(v).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" }) : "—");
const fmtDate = (v) => (v ? new Date(v).toLocaleDateString("id-ID", { timeZone: "Asia/Jakarta" }) : "—");
const num = (v) => (typeof v === "number" ? v.toLocaleString("id-ID") : "—");
const safeHref = (url) => {
  try {
    const u = new URL(url);
    return u.protocol === "http:" || u.protocol === "https:" ? u.href : null;
  } catch {
    return null;
  }
};
const isBanned = (authUser) => Boolean(authUser?.banned_until && new Date(authUser.banned_until) > new Date());
const statusBadge = (s) => `badge-${s === "completed" ? "ok" : s === "partial" ? "warn" : "danger"}`;
// Karakter yang bermakna di filter PostgREST `.or()` dibuang agar input tidak bisa menyusup filter.
const sanitizeSearch = (q) => String(q || "").replace(/[,()*%\\:."']/g, " ").trim().slice(0, 60);

/** Peta id → user auth (email, last_sign_in_at, banned_until). Cukup untuk skala ribuan user. */
async function authUsersById() {
  const map = new Map();
  try {
    for (let page = 1; page <= 10; page++) {
      const { data, error } = await sb.auth.admin.listUsers({ page, perPage: 1000 });
      if (error || !data?.users?.length) break;
      for (const u of data.users) map.set(u.id, u);
      if (data.users.length < 1000) break;
    }
  } catch (e) {
    console.error("[Admin] listUsers gagal:", e?.message);
  }
  return map;
}

function rankTable(title, rows) {
  const body = (rows || [])
    .map((r) => `<tr><td>${esc(r.name)}</td><td class="num">${num(r.users)}</td></tr>`)
    .join("");
  return `<div class="card"><h2>${esc(title)}</h2><table>
    <thead><tr><th>Nama</th><th class="num">Pengguna</th></tr></thead>
    <tbody>${body || "<tr><td colspan='2' class='text-muted'>Belum ada data</td></tr>"}</tbody></table></div>`;
}

const stat = (value, label) => `<div class="card"><div class="stat-val">${num(value)}</div><div class="stat-lbl">${esc(label)}</div></div>`;

/**
 * @param {{ runScrapeNow: () => Promise<{status:number, body:object}>, isRunning: () => boolean }} deps
 */
export function createAdminRouter({ runScrapeNow, isRunning }) {
  const router = Router();
  router.use(express.urlencoded({ extended: false, limit: "8kb" }));
  router.use(express.json({ limit: "8kb" }));
  router.use(cookieParser());
  router.use((req, res, next) => {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("Referrer-Policy", "no-referrer");
    next();
  });

  // CSRF: POST ke /admin/api hanya dari halaman admin sendiri.
  router.use("/api", (req, res, next) => {
    if (req.method !== "POST") return next();
    const origin = req.get("origin");
    try {
      if (origin && new URL(origin).host !== req.get("host")) return res.status(403).json({ error: "Origin ditolak" });
    } catch {
      return res.status(403).json({ error: "Origin ditolak" });
    }
    next();
  });

  // ─── SSO dari web utama: tukar kode sekali pakai → sesi admin ──────────────
  router.get("/auth/callback", async (req, res) => {
    const code = typeof req.query.code === "string" ? req.query.code : "";
    if (!/^[A-Za-z0-9_-]{32,64}$/.test(code)) return res.redirect(`${MAIN_WEB_URL}/login`);

    const codeHash = crypto.createHash("sha256").update(code).digest("hex");
    // delete … returning = sekali pakai, atomik.
    const { data: rows } = await sb
      .from("admin_sso_codes")
      .delete()
      .eq("code_hash", codeHash)
      .gt("expires_at", new Date().toISOString())
      .select("user_id");
    const userId = rows?.[0]?.user_id;
    if (!userId) return res.redirect(`${MAIN_WEB_URL}/login`);

    const { data: profile } = await sb.from("profiles").select("role").eq("id", userId).maybeSingle();
    if (profile?.role !== "admin") return res.redirect(`${MAIN_WEB_URL}/home`);
    if (!setSessionCookie(res, userId)) return res.status(503).send("ADMIN_SESSION_SECRET belum diisi.");
    res.redirect("/admin");
  });

  // ─── Login langsung di domain scraper (cadangan bila SSO tidak dipakai) ─────
  router.get("/login", (req, res) =>
    res.send(
      loginLayout(
        req.query.sso === "gagal" ? "Pindah otomatis dari web utama gagal. Masuk ulang di sini dengan akun admin." : null,
        MAIN_WEB_URL,
      ),
    ),
  );

  router.post("/login", async (req, res) => {
    const { email, password } = req.body || {};
    if (!email || !password) return res.status(400).send(loginLayout("Email dan kata sandi wajib diisi.", MAIN_WEB_URL));

    const { data, error } = await sb.auth.signInWithPassword({
      email: String(email).trim().toLowerCase().slice(0, 254),
      password: String(password).slice(0, 128),
    });
    if (error || !data?.user) return res.status(401).send(loginLayout("Email atau kata sandi salah.", MAIN_WEB_URL));

    const { data: profile } = await sb.from("profiles").select("role").eq("id", data.user.id).maybeSingle();
    if (profile?.role !== "admin") return res.redirect(`${MAIN_WEB_URL}/home`);
    if (!setSessionCookie(res, data.user.id)) return res.status(503).send("ADMIN_SESSION_SECRET belum diisi.");
    res.redirect("/admin");
  });

  router.get("/signout", (req, res) => {
    clearSessionCookie(res);
    res.redirect(`${MAIN_WEB_URL}/login`);
  });

  // ─── Dashboard ──────────────────────────────────────────────────────────────
  router.get("/", requireAdminUser, async (req, res) => {
    const { data: s, error } = await sb.rpc("admin_dashboard_stats");
    const st = s || {};
    const runs = (st.last_scrape_runs || [])
      .map(
        (r) => `<tr>
          <td class="text-muted small">${esc(fmtDateTime(r.started_at))}</td>
          <td class="num">${num(r.extracted)}</td>
          <td class="num">${r.errors > 0 ? `<span class="text-danger">${num(r.errors)}</span>` : "0"}</td>
          <td><span class="badge ${statusBadge(r.status)}">${esc(r.status)}</span></td></tr>`,
      )
      .join("");
    const categories = Object.entries(st.by_category || {})
      .map(([cat, cnt]) => `<tr><td>${esc(cat)}</td><td class="num">${num(cnt)}</td></tr>`)
      .join("");

    const content = `
      <h1>Dashboard</h1>
      ${error ? `<div class="alert alert-danger">Statistik gagal dimuat: ${esc(error.message)}. Sudah jalankan migrasi 011?</div>` : ""}
      <h2>Pengguna</h2>
      <div class="grid grid-3" style="margin-bottom:1rem">
        ${stat(st.total_users, "Total akun")}
        ${stat(st.onboarded_users, "Profil lengkap (onboarded)")}
        ${stat(st.dropoff_users, "Drop-off (daftar, profil belum lengkap)")}
        ${stat(st.active_7d, "Login 7 hari terakhir")}
        ${stat(st.signups_7d, "Daftar 7 hari terakhir")}
        ${stat(st.banned_users, "Akun dinonaktifkan")}
      </div>
      <div class="grid grid-2" style="margin-bottom:1.5rem">
        ${rankTable("Kampus teratas", st.top_universities)}
        ${rankTable("Jurusan teratas", st.top_majors)}
      </div>
      <h2>Peluang & web</h2>
      <div class="grid grid-4" style="margin-bottom:1.5rem">
        ${stat(st.active_opportunities, "Peluang aktif")}
        ${stat(st.closing_soon, "Tutup ≤ 7 hari")}
        ${stat(st.today_views, "Kunjungan hari ini")}
        ${stat(st.today_sessions, "Sesi unik hari ini")}
      </div>
      <div class="grid grid-2">
        <div class="card"><h2>Peluang aktif per kategori</h2><table>
          <thead><tr><th>Kategori</th><th class="num">Jumlah</th></tr></thead>
          <tbody>${categories || "<tr><td colspan='2' class='text-muted'>Tidak ada data</td></tr>"}</tbody></table></div>
        <div class="card"><h2>10 siklus scraper terakhir</h2><table>
          <thead><tr><th>Mulai</th><th class="num">Diekstrak</th><th class="num">Error</th><th>Status</th></tr></thead>
          <tbody>${runs || "<tr><td colspan='4' class='text-muted'>Belum pernah jalan</td></tr>"}</tbody></table></div>
      </div>`;
    res.send(layout("Dashboard", "dashboard", content, req.adminUser.full_name));
  });

  // ─── Daftar pengguna ────────────────────────────────────────────────────────
  router.get("/users", requireAdminUser, async (req, res) => {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const q = sanitizeSearch(req.query.q);
    const offset = (page - 1) * PAGE_SIZE;

    let query = sb
      .from("profiles")
      .select("id,full_name,university,major,level,semester,role,onboarded_at,created_at", { count: "exact" })
      .order("created_at", { ascending: false })
      .range(offset, offset + PAGE_SIZE - 1);
    if (q) query = query.or(`full_name.ilike.*${q}*,university.ilike.*${q}*,major.ilike.*${q}*`);

    const [{ data: users, count, error }, authMap] = await Promise.all([query, authUsersById()]);
    const totalPages = Math.max(1, Math.ceil((count || 0) / PAGE_SIZE));

    const rows = (users || [])
      .map((u) => {
        const au = authMap.get(u.id);
        const banned = isBanned(au);
        return `<tr>
          <td><a href="/admin/users/${u.id}">${esc(u.full_name || "—")}</a><div class="text-muted small">${esc(au?.email || "")}</div></td>
          <td class="text-muted">${esc(u.university || "—")}</td>
          <td class="text-muted">${esc(u.major || "—")}</td>
          <td>${esc(u.level || "—")} / ${esc(u.semester ?? "—")}</td>
          <td class="small text-muted">${esc(fmtDate(u.created_at))}</td>
          <td class="small text-muted">${esc(fmtDate(au?.last_sign_in_at))}</td>
          <td>
            <span class="badge ${u.onboarded_at ? "badge-ok" : "badge-muted"}">${u.onboarded_at ? "Onboarded" : "Drop-off"}</span>
            ${banned ? `<span class="badge badge-danger">Nonaktif</span>` : ""}
            ${u.role === "admin" ? `<span class="badge badge-warn">admin</span>` : ""}
          </td></tr>`;
      })
      .join("");

    const qs = (p) => `?page=${p}${q ? `&q=${encodeURIComponent(q)}` : ""}`;
    const pager =
      totalPages > 1
        ? `<div class="pager">${page > 1 ? `<a class="btn btn-secondary" href="${qs(page - 1)}">← Sebelumnya</a>` : ""}
           <span class="text-muted small">Halaman ${page} dari ${totalPages}</span>
           ${page < totalPages ? `<a class="btn btn-secondary" href="${qs(page + 1)}">Berikutnya →</a>` : ""}</div>`
        : "";

    const content = `
      <h1>Pengguna <span class="text-muted" style="font-size:1rem">(${num(count || 0)})</span></h1>
      ${error ? `<div class="alert alert-danger">${esc(error.message)}</div>` : ""}
      <form method="GET" class="toolbar">
        <input class="input" name="q" placeholder="Cari nama, kampus, jurusan…" value="${esc(q)}" style="max-width:320px">
        <button class="btn btn-secondary" type="submit">Cari</button>
        ${q ? `<a href="/admin/users" class="btn btn-secondary">Reset</a>` : ""}
      </form>
      <div class="card" style="overflow-x:auto"><table>
        <thead><tr><th>Nama</th><th>Kampus</th><th>Jurusan</th><th>Jenjang / Sem</th><th>Bergabung</th><th>Login terakhir</th><th>Status</th></tr></thead>
        <tbody>${rows || "<tr><td colspan='7' class='text-muted'>Tidak ada pengguna</td></tr>"}</tbody>
      </table></div>
      ${pager}`;
    res.send(layout("Pengguna", "users", content, req.adminUser.full_name));
  });

  // ─── Detail pengguna ────────────────────────────────────────────────────────
  router.get("/users/:id", requireAdminUser, async (req, res) => {
    const id = req.params.id;
    if (!isUuid(id)) return res.status(404).send(layout("Tidak ditemukan", "users", "<h1>Pengguna tidak ditemukan</h1>", req.adminUser.full_name));

    const [{ data: p }, authRes, bookmarks] = await Promise.all([
      sb
        .from("profiles")
        .select(
          "id,full_name,university,faculty,major,level,semester,entry_year,interests,goals,preferred_categories,skills,cv_skills,experiences,pref_locations,cv_path,onboarded_at,created_at,updated_at,role",
        )
        .eq("id", id)
        .maybeSingle(),
      sb.auth.admin.getUserById(id).catch(() => ({ data: null })),
      sb.from("bookmarks").select("opportunity_id", { count: "exact", head: true }).eq("user_id", id),
    ]);
    if (!p) return res.status(404).send(layout("Tidak ditemukan", "users", "<h1>Pengguna tidak ditemukan</h1>", req.adminUser.full_name));

    const au = authRes?.data?.user;
    const banned = isBanned(au);
    const self = id === req.adminUser.id;
    const list = (arr) => (arr?.length ? arr.map((v) => esc(typeof v === "string" ? v : v?.name)).join(", ") : "—");
    const row = (label, value) => `<tr><th>${esc(label)}</th><td>${value}</td></tr>`;
    const experiences = (p.experiences || [])
      .map((e) => `<li>${esc(e.title)} <span class="text-muted small">· ${esc(e.kind)}</span></li>`)
      .join("");

    const content = `
      <p><a href="/admin/users">← Pengguna</a></p>
      <h1>${esc(p.full_name || "Tanpa nama")}
        ${banned ? `<span class="badge badge-danger">Nonaktif</span>` : `<span class="badge badge-ok">Aktif</span>`}
        ${p.role === "admin" ? `<span class="badge badge-warn">admin</span>` : ""}</h1>
      <div class="grid grid-2">
        <div class="card"><h2>Akun</h2><table class="kv">
          ${row("Email", esc(au?.email || "—"))}
          ${row("Bergabung", esc(fmtDateTime(p.created_at)))}
          ${row("Login terakhir", esc(fmtDateTime(au?.last_sign_in_at)))}
          ${row("Onboarding", p.onboarded_at ? esc(fmtDateTime(p.onboarded_at)) : "Belum (drop-off)")}
          ${row("Profil diubah", esc(fmtDateTime(p.updated_at)))}
          ${row("Peluang disimpan", num(bookmarks?.count ?? 0))}
          ${row("CV", p.cv_path ? "Ada (isi tidak ditampilkan)" : "Belum")}
          ${banned ? row("Nonaktif sampai", esc(fmtDateTime(au.banned_until))) : ""}
        </table>
        <div class="toolbar" style="margin-top:1rem">
          ${
            self
              ? `<span class="text-muted small">Ini akunmu sendiri: status dan role tidak bisa diubah dari sini.</span>`
              : `<button class="btn ${banned ? "btn-primary" : "btn-danger"}" data-action="status" data-active="${banned}">
                   ${banned ? "Aktifkan akun" : "Nonaktifkan akun"}</button>
                 <button class="btn btn-secondary" data-action="role" data-role="${p.role === "admin" ? "user" : "admin"}">
                   ${p.role === "admin" ? "Cabut admin" : "Jadikan admin"}</button>`
          }
        </div></div>
        <div class="card"><h2>Akademik & minat</h2><table class="kv">
          ${row("Kampus", esc(p.university || "—"))}
          ${row("Fakultas", esc(p.faculty || "—"))}
          ${row("Jurusan", esc(p.major || "—"))}
          ${row("Jenjang / semester", `${esc(p.level || "—")} / ${esc(p.semester ?? "—")}`)}
          ${row("Tahun masuk", esc(p.entry_year ?? "—"))}
          ${row("Bidang minat", list(p.interests))}
          ${row("Kategori", list(p.preferred_categories))}
          ${row("Tujuan", list(p.goals))}
          ${row("Keahlian", list(p.skills))}
          ${row("Keahlian dari CV", list(p.cv_skills))}
          ${row("Lokasi", list(p.pref_locations))}
        </table>
        ${experiences ? `<h2 style="margin-top:1rem">Pengalaman</h2><ul class="list">${experiences}</ul>` : ""}
        </div>
      </div>
      <script>
      const USER_ID = ${JSON.stringify(id)};
      document.querySelectorAll('[data-action]').forEach((btn) => btn.addEventListener('click', async () => {
        if (btn.dataset.action === 'status') {
          const activate = btn.dataset.active === 'true';
          if (!confirm(activate ? 'Aktifkan lagi akun ini?' : 'Nonaktifkan akun ini? User tidak bisa login sampai diaktifkan lagi.')) return;
          const r = await api('/admin/api/users/' + USER_ID + '/status', { method: 'POST', body: JSON.stringify({ active: activate }) });
          r.ok ? (toast('Status diperbarui'), setTimeout(() => location.reload(), 800)) : toast(r.data.error || 'Gagal', 'danger');
        } else {
          const role = btn.dataset.role;
          if (!confirm('Ubah role menjadi ' + role + '?')) return;
          const r = await api('/admin/api/users/' + USER_ID + '/role', { method: 'POST', body: JSON.stringify({ role }) });
          r.ok ? (toast('Role diperbarui'), setTimeout(() => location.reload(), 800)) : toast(r.data.error || 'Gagal', 'danger');
        }
      }));
      </script>`;
    res.send(layout(p.full_name || "Pengguna", "users", content, req.adminUser.full_name));
  });

  // ─── Peluang ────────────────────────────────────────────────────────────────
  router.get("/opportunities", requireAdminUser, async (req, res) => {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const cat = ["magang", "beasiswa", "lomba"].includes(req.query.category) ? req.query.category : "";
    const status = req.query.status === "all" ? "all" : "active";
    const offset = (page - 1) * PAGE_SIZE;

    let query = sb
      .from("opportunities")
      .select("id,category,title,organizer,deadline,status,embedding,source_url", { count: "exact" })
      .order("updated_at", { ascending: false })
      .range(offset, offset + PAGE_SIZE - 1);
    if (cat) query = query.eq("category", cat);
    if (status !== "all") query = query.eq("status", status);

    const { data: opps, count } = await query;
    const totalPages = Math.max(1, Math.ceil((count || 0) / PAGE_SIZE));
    const qs = (o) => `?${new URLSearchParams({ category: cat, status, page: String(page), ...o })}`;

    const rows = (opps || [])
      .map((o) => {
        const href = safeHref(o.source_url);
        const title = esc(o.title || "—");
        return `<tr>
          <td><span class="badge badge-muted">${esc(o.category)}</span></td>
          <td>${href ? `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer">${title}</a>` : title}</td>
          <td class="text-muted">${esc(o.organizer || "—")}</td>
          <td class="text-muted">${esc(o.deadline || "—")}</td>
          <td><span class="badge badge-${o.status === "active" ? "ok" : "muted"}">${esc(o.status)}</span></td>
          <td><span class="badge ${o.embedding ? "badge-ok" : "badge-muted"}">${o.embedding ? "AI" : "—"}</span></td>
          <td>${o.status === "active" ? `<button class="btn btn-danger btn-sm" data-hide="${o.id}">Sembunyikan</button>` : ""}</td></tr>`;
      })
      .join("");

    const content = `
      <h1>Peluang <span class="text-muted" style="font-size:1rem">(${num(count || 0)})</span></h1>
      <div class="toolbar">
        ${["", "magang", "beasiswa", "lomba"]
          .map((c) => `<a href="${qs({ category: c, page: "1" })}" class="btn btn-secondary" ${c === cat ? 'aria-current="page"' : ""}>${c || "Semua"}</a>`)
          .join("")}
        <a href="${qs({ status: status === "active" ? "all" : "active", page: "1" })}" class="btn btn-secondary">
          ${status === "active" ? "Tampilkan semua status" : "Hanya aktif"}</a>
      </div>
      <div class="card" style="overflow-x:auto"><table>
        <thead><tr><th>Kategori</th><th>Judul</th><th>Penyelenggara</th><th>Tenggat</th><th>Status</th><th>AI</th><th>Aksi</th></tr></thead>
        <tbody>${rows || "<tr><td colspan='7' class='text-muted'>Tidak ada peluang</td></tr>"}</tbody>
      </table></div>
      ${
        totalPages > 1
          ? `<div class="pager">${page > 1 ? `<a class="btn btn-secondary" href="${qs({ page: String(page - 1) })}">← Sebelumnya</a>` : ""}
             <span class="text-muted small">Halaman ${page} dari ${totalPages}</span>
             ${page < totalPages ? `<a class="btn btn-secondary" href="${qs({ page: String(page + 1) })}">Berikutnya →</a>` : ""}</div>`
          : ""
      }
      <script>
      document.querySelectorAll('[data-hide]').forEach((btn) => btn.addEventListener('click', async () => {
        if (!confirm('Sembunyikan peluang ini dari web utama?')) return;
        const r = await api('/admin/api/opportunities/' + btn.dataset.hide + '/hide', { method: 'POST' });
        r.ok ? (toast('Peluang disembunyikan'), setTimeout(() => location.reload(), 800)) : toast(r.data.error || 'Gagal', 'danger');
      }));
      </script>`;
    res.send(layout("Peluang", "opportunities", content, req.adminUser.full_name));
  });

  // ─── Kontrol scraper ────────────────────────────────────────────────────────
  router.get("/scraper", requireAdminUser, async (req, res) => {
    const [{ data: settings, error: settingsError }, { data: runs }] = await Promise.all([
      sb.from("scraper_settings").select("*").eq("id", 1).maybeSingle(),
      sb
        .from("scrape_runs")
        .select("started_at,finished_at,extracted,pages,errors,removed,status,note")
        .order("started_at", { ascending: false })
        .limit(20),
    ]);

    const intervalHours = settings?.interval_hours || 12;
    const cronEnabled = settings?.cron_enabled ?? true;
    const running = isRunning();
    const intervalOptions = ALLOWED_INTERVALS.map(
      (h) => `<input type="radio" name="interval" id="i${h}" value="${h}" ${h === intervalHours ? "checked" : ""}><label for="i${h}">${h} jam</label>`,
    ).join("");
    const runRows = (runs || [])
      .map(
        (r) => `<tr>
          <td class="small text-muted">${esc(fmtDateTime(r.started_at))}</td>
          <td class="small text-muted">${esc(fmtDateTime(r.finished_at))}</td>
          <td class="num">${num(r.extracted)}</td><td class="num">${num(r.pages)}</td>
          <td class="num">${r.errors > 0 ? `<span class="text-danger">${num(r.errors)}</span>` : "0"}</td>
          <td class="num">${num(r.removed ?? 0)}</td>
          <td><span class="badge ${statusBadge(r.status || (r.errors > 0 ? "partial" : "completed"))}">${esc(r.status || "—")}</span></td>
          <td class="small text-muted">${esc(r.note || "")}</td></tr>`,
      )
      .join("");
    const kv = (label, value) => `<div class="kv-row"><span class="text-muted">${esc(label)}</span><span>${value}</span></div>`;

    const content = `
      <h1>Kontrol scraper</h1>
      ${settingsError ? `<div class="alert alert-danger">Tabel scraper_settings belum ada. Jalankan migrasi 010 & 011.</div>` : ""}
      <div class="grid grid-2" style="margin-bottom:1.5rem">
        <div class="card"><h2>Status</h2>
          ${kv("Scraper", running ? `<span class="badge badge-warn">Sedang berjalan</span>` : `<span class="badge badge-muted">Diam</span>`)}
          ${kv("Jadwal otomatis", cronEnabled ? `<span class="badge badge-ok">Aktif</span>` : `<span class="badge badge-muted">Nonaktif</span>`)}
          ${kv("Interval", `${intervalHours} jam`)}
          ${kv("Terakhir jalan", esc(fmtDateTime(settings?.last_run_at)))}
          ${kv("Jadwal berikutnya", cronEnabled ? esc(fmtDateTime(settings?.next_run_at)) || "Tick berikutnya" : "—")}
          <button id="scrapeNowBtn" class="btn btn-primary" style="width:100%;margin-top:1rem" ${running ? "disabled" : ""}>Scrap sekarang</button>
          <div id="scrapeResult" style="margin-top:.75rem"></div>
        </div>
        <div class="card"><h2>Jadwal otomatis</h2>
          <p class="text-muted small" style="margin-bottom:.75rem">Pengecek jadwal jalan tiap 15 menit, jadi scrape dimulai paling lambat 15 menit setelah jatuh tempo.</p>
          <div class="radio-group" style="margin-bottom:1rem">${intervalOptions}</div>
          <label class="toolbar"><input type="checkbox" id="cronEnabledCheck" ${cronEnabled ? "checked" : ""}> Jadwal otomatis aktif</label>
          <button id="saveCronBtn" class="btn btn-primary">Simpan pengaturan</button>
        </div>
      </div>
      <div class="card"><h2>Riwayat 20 siklus terakhir</h2><div style="overflow-x:auto"><table>
        <thead><tr><th>Mulai</th><th>Selesai</th><th class="num">Diekstrak</th><th class="num">Halaman</th><th class="num">Error</th><th class="num">Dihapus</th><th>Status</th><th>Catatan</th></tr></thead>
        <tbody>${runRows || "<tr><td colspan='8' class='text-muted'>Belum ada riwayat</td></tr>"}</tbody>
      </table></div></div>
      <script>
      document.getElementById('scrapeNowBtn').addEventListener('click', async (e) => {
        const btn = e.currentTarget, out = document.getElementById('scrapeResult');
        btn.disabled = true; btn.textContent = 'Menjalankan…';
        out.innerHTML = '<div class="alert alert-warn">Scraper berjalan. Proses ini bisa beberapa menit.</div>';
        const r = await api('/admin/api/scraper/run', { method: 'POST' });
        const msg = document.createElement('div');
        msg.className = 'alert ' + (r.ok ? 'alert-ok' : 'alert-danger');
        msg.textContent = r.ok
          ? (r.data.message || ('Selesai: ' + (r.data.stats?.extracted || 0) + ' peluang, ' + (r.data.stats?.errors || 0) + ' error.'))
          : (r.data.error || 'Gagal menjalankan scraper');
        out.replaceChildren(msg);
        setTimeout(() => location.reload(), 2500);
      });
      document.getElementById('saveCronBtn').addEventListener('click', async () => {
        const interval = document.querySelector('input[name=interval]:checked')?.value;
        if (!interval) return toast('Pilih interval terlebih dahulu', 'warn');
        const r = await api('/admin/api/scraper/settings', {
          method: 'POST',
          body: JSON.stringify({ interval_hours: Number(interval), cron_enabled: document.getElementById('cronEnabledCheck').checked }),
        });
        r.ok ? (toast('Pengaturan disimpan'), setTimeout(() => location.reload(), 800)) : toast(r.data.error || 'Gagal', 'danger');
      });
      </script>`;
    res.send(layout("Kontrol scraper", "scraper", content, req.adminUser.full_name));
  });

  // ─── Analitik pengunjung web utama ──────────────────────────────────────────
  router.get("/analytics", requireAdminUser, async (req, res) => {
    const days = [7, 14, 30].includes(Number(req.query.days)) ? Number(req.query.days) : 7;
    const since = new Date(Date.now() - (days - 1) * 86_400_000).toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });

    const { data: rowsData, error } = await sb
      .from("daily_analytics")
      .select("date,path,views,unique_sessions")
      .gte("date", since)
      .order("date", { ascending: false })
      .limit(5000);

    const byDate = new Map();
    const byPath = new Map();
    for (const r of rowsData || []) {
      const d = byDate.get(r.date) || { views: 0, sessions: 0 };
      d.views += r.views;
      d.sessions += r.unique_sessions || 0;
      byDate.set(r.date, d);
      const p = byPath.get(r.path) || { views: 0, sessions: 0 };
      p.views += r.views;
      p.sessions += r.unique_sessions || 0;
      byPath.set(r.path, p);
    }
    const totalViews = [...byDate.values()].reduce((s, d) => s + d.views, 0);
    const maxDay = Math.max(1, ...[...byDate.values()].map((d) => d.views));

    const dailyRows = [...byDate.entries()]
      .sort((a, b) => b[0].localeCompare(a[0]))
      .map(
        ([date, d]) => `<tr>
          <td>${esc(new Date(`${date}T00:00:00+07:00`).toLocaleDateString("id-ID", { weekday: "short", day: "numeric", month: "short", timeZone: "Asia/Jakarta" }))}</td>
          <td style="width:45%"><div class="bar"><span style="transform:scaleX(${(d.views / maxDay).toFixed(3)})"></span></div></td>
          <td class="num">${num(d.views)}</td><td class="num">${num(d.sessions)}</td></tr>`,
      )
      .join("");
    const pathRows = [...byPath.entries()]
      .sort((a, b) => b[1].views - a[1].views)
      .slice(0, 20)
      .map(([path, p]) => `<tr><td><code>${esc(path)}</code></td><td class="num">${num(p.views)}</td><td class="num">${num(p.sessions)}</td></tr>`)
      .join("");

    const content = `
      <h1>Pengunjung web utama</h1>
      ${error ? `<div class="alert alert-danger">${esc(error.message)}</div>` : ""}
      <div class="toolbar">
        ${[7, 14, 30].map((d) => `<a href="?days=${d}" class="btn btn-secondary" ${d === days ? 'aria-current="page"' : ""}>${d} hari</a>`).join("")}
      </div>
      <div class="grid grid-3" style="margin-bottom:1.5rem">
        ${stat(totalViews, `Tampilan halaman (${days} hari)`)}
        ${stat(byDate.size ? Math.round(totalViews / byDate.size) : 0, "Rata-rata per hari")}
        ${stat(byPath.size, "Halaman berbeda")}
      </div>
      <div class="grid grid-2">
        <div class="card"><h2>Per hari</h2><table>
          <thead><tr><th>Tanggal</th><th></th><th class="num">Tampilan</th><th class="num">Sesi unik</th></tr></thead>
          <tbody>${dailyRows || "<tr><td colspan='4' class='text-muted'>Belum ada data</td></tr>"}</tbody></table></div>
        <div class="card"><h2>Halaman terpopuler</h2><table>
          <thead><tr><th>Halaman</th><th class="num">Tampilan</th><th class="num">Sesi unik</th></tr></thead>
          <tbody>${pathRows || "<tr><td colspan='3' class='text-muted'>Belum ada data</td></tr>"}</tbody></table></div>
      </div>
      <p class="text-muted small" style="margin-top:1.5rem">
        Agregat harian tanpa data pribadi: sesi unik dihitung dari hash ID sesi browser per halaman per hari.
        Halaman detail digabung sebagai <code>/opportunities/:id</code>.</p>`;
    res.send(layout("Pengunjung", "analytics", content, req.adminUser.full_name));
  });

  // ─── API JSON ───────────────────────────────────────────────────────────────
  router.post("/api/users/:id/role", requireAdminApi, async (req, res) => {
    const { id } = req.params;
    const role = req.body?.role;
    if (!isUuid(id)) return res.status(400).json({ error: "ID tidak valid" });
    if (!["user", "admin"].includes(role)) return res.status(400).json({ error: "Role tidak valid" });
    if (id === req.adminUser.id) return res.status(400).json({ error: "Tidak bisa mengubah role akun sendiri" });
    const { error } = await sb.from("profiles").update({ role }).eq("id", id);
    if (error) return res.status(500).json({ error: error.message });
    res.json({ ok: true });
  });

  router.post("/api/users/:id/status", requireAdminApi, async (req, res) => {
    const { id } = req.params;
    if (!isUuid(id)) return res.status(400).json({ error: "ID tidak valid" });
    if (typeof req.body?.active !== "boolean") return res.status(400).json({ error: "active harus boolean" });
    if (id === req.adminUser.id) return res.status(400).json({ error: "Tidak bisa menonaktifkan akun sendiri" });
    const { error } = await sb.auth.admin.updateUserById(id, { ban_duration: req.body.active ? "none" : BAN_FOREVER });
    if (error) return res.status(500).json({ error: error.message });
    res.json({ ok: true });
  });

  router.post("/api/opportunities/:id/hide", requireAdminApi, async (req, res) => {
    if (!isUuid(req.params.id)) return res.status(400).json({ error: "ID tidak valid" });
    const { error } = await sb.from("opportunities").update({ status: "expired" }).eq("id", req.params.id);
    if (error) return res.status(500).json({ error: error.message });
    res.json({ ok: true });
  });

  router.post("/api/scraper/settings", requireAdminApi, async (req, res) => {
    const interval = Number(req.body?.interval_hours);
    if (!ALLOWED_INTERVALS.includes(interval)) return res.status(400).json({ error: "interval_hours tidak valid" });
    const enabled = Boolean(req.body?.cron_enabled);

    const { data: current } = await sb.from("scraper_settings").select("last_run_at").eq("id", 1).maybeSingle();
    const next = enabled ? rescheduleFrom(current?.last_run_at, interval).toISOString() : null;
    const { error } = await sb.from("scraper_settings").upsert({
      id: 1,
      interval_hours: interval,
      cron_enabled: enabled,
      next_run_at: next,
      updated_at: new Date().toISOString(),
      updated_by: req.adminUser.id,
    });
    if (error) return res.status(500).json({ error: error.message });
    res.json({ ok: true, next_run_at: next });
  });

  router.post("/api/scraper/run", requireAdminApi, async (req, res) => {
    try {
      const { status, body } = await runScrapeNow();
      res.status(status).json(body);
    } catch (e) {
      res.status(500).json({ error: e?.message || "Scraper gagal dijalankan" });
    }
  });

  return router;
}

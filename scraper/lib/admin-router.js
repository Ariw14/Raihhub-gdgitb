import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import express, { Router } from "express";
import cookieParser from "cookie-parser";
import { createAuthClient, sb } from "./supabase.js";
import {
  MAIN_WEB_URL,
  SESSION_COOKIE,
  clearSessionCookie,
  isBannedUser,
  isUuid,
  readSessionValue,
  requireAdminApi,
  requireAdminUser,
  setSessionCookie,
} from "./admin-auth.js";
import { esc, icon, initials, layout, loginLayout, pageHead } from "./admin-ui.js";
import { columnChart, donutChart, hbarList, legend, lineChart } from "./admin-charts.js";
import { ALLOWED_INTERVALS, rescheduleFrom } from "./schedule.js";

const BAN_FOREVER = "876000h";
const PAGE_SIZE = 50;
const ASSET_DIR = fileURLToPath(new URL("../admin/", import.meta.url));
const PUBLIC_ASSETS = new Set(["/admin.css", "/admin.js", "/theme.js", "/icon.svg"]);
const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src https://fonts.gstatic.com",
  "img-src 'self' data:",
  "connect-src 'self'",
  "frame-ancestors 'none'",
  "base-uri 'none'",
  "form-action 'self'",
].join("; ");

const TZ = "Asia/Jakarta";
const fmtDateTime = (v) => (v ? new Date(v).toLocaleString("id-ID", { timeZone: TZ, dateStyle: "medium", timeStyle: "short" }) : "—");
const fmtDate = (v) => (v ? new Date(v).toLocaleDateString("id-ID", { timeZone: TZ }) : "—");
const shortDay = (iso) => new Date(`${iso}T00:00:00+07:00`).toLocaleDateString("id-ID", { day: "numeric", month: "short", timeZone: TZ });
const num = (v) => (typeof v === "number" ? v.toLocaleString("id-ID") : "—");
const pct = (part, total) => (total > 0 ? Math.round(((part || 0) / total) * 100) : 0);
const safeHref = (url) => {
  try {
    const u = new URL(url);
    return u.protocol === "http:" || u.protocol === "https:" ? u.href : null;
  } catch {
    return null;
  }
};
const isBanned = (authUser) => Boolean(authUser?.banned_until && new Date(authUser.banned_until) > new Date());
const runBadge = (s) =>
  `<span class="badge badge-${s === "completed" || s === "succeeded" ? "ok" : s === "partial" || s === "running" ? "warn" : "err"}">${esc(s || "—")}</span>`;
const sanitizeSearch = (q) => String(q || "").replace(/[,()*%\\:."']/g, " ").trim().slice(0, 60);
const CATEGORY_LABEL = { magang: "Magang", beasiswa: "Beasiswa", lomba: "Kompetisi" };
const CATEGORY_BADGE = { magang: "badge-magang", beasiswa: "badge-beasiswa", lomba: "badge-lomba" };
const INTERVAL_NOTE = {
  3: "Supabase Cron: 0 */3 * * * (tiap 3 jam)",
  6: "Supabase Cron: 0 */6 * * * (01, 07, 13, 19 WIB)",
  12: "Supabase Cron: 0 5,17 * * * (00.00 & 12.00 WIB)",
  18: "Supabase Cron: 0 * * * * (cek tiap jam, jalan tiap 18 jam)",
  24: "Supabase Cron: 0 17 * * * (00.00 WIB)",
};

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

const kpiCard = (label, value, note = "", tone = "") =>
  `<div class="kpi-card"><div class="kpi-label">${esc(label)}</div><div class="kpi-value">${num(value)}</div>${
    note ? `<div class="kpi-note"${tone ? ` data-tone="${esc(tone)}"` : ""}>${esc(note)}</div>` : ""
  }</div>`;

const card = (title, body, sub = "", headerAction = "") =>
  `<section class="card"><div class="card-head"><div><h2>${esc(title)}</h2>${sub ? `<p>${esc(sub)}</p>` : ""}</div>${headerAction}</div>${body}</section>`;

const categoryBadge = (cat) =>
  `<span class="badge ${CATEGORY_BADGE[cat] || "badge-accent"}">${esc(CATEGORY_LABEL[cat] || cat || "—")}</span>`;

const tagList = (arr) => {
  const items = (arr || []).map((v) => (typeof v === "string" ? v : v?.name)).filter(Boolean);
  if (!items.length) return `<span class="muted">—</span>`;
  return `<div class="tag-list">${items.map((v) => `<span class="tag">${esc(v)}</span>`).join("")}</div>`;
};

const userAvatar = (name, large = false) =>
  `<span class="avatar${large ? " avatar-lg" : ""}" aria-hidden="true">${esc(initials(name))}</span>`;

async function dailySeries(days) {
  const { data, error } = await sb.rpc("admin_daily_series", { p_days: days });
  if (!error && Array.isArray(data)) return data;
  const since = new Date(Date.now() - (days - 1) * 86_400_000).toLocaleDateString("en-CA", { timeZone: TZ });
  const { data: rows } = await sb.from("daily_analytics").select("date,views,unique_sessions").gte("date", since).limit(5000);
  const byDay = new Map();
  for (const r of rows || []) {
    const d = byDay.get(r.date) || { views: 0, sessions: 0 };
    d.views += r.views;
    d.sessions += r.unique_sessions || 0;
    byDay.set(r.date, d);
  }
  return Array.from({ length: days }, (_, i) => {
    const day = new Date(Date.now() - (days - 1 - i) * 86_400_000).toLocaleDateString("en-CA", { timeZone: TZ });
    return { day, views: byDay.get(day)?.views || 0, sessions: byDay.get(day)?.sessions || 0, active: 0, signups: 0 };
  });
}

export function createAdminRouter({ runScrapeNow, isRunning }) {
  const router = Router();
  const renderPage = (req, res, title, page, content) =>
    res.send(layout(title, page, content, req.adminUser.full_name, { scraperRunning: isRunning(), mainUrl: MAIN_WEB_URL }));
  const notFound = (req, res) =>
    res
      .status(404)
      .send(
        layout("Tidak ditemukan", "users", pageHead("Pengguna tidak ditemukan", "Data akun tidak tersedia atau ID tidak valid."), req.adminUser.full_name, {
          scraperRunning: isRunning(),
          mainUrl: MAIN_WEB_URL,
        }),
      );

  router.use((req, res, next) => {
    res.setHeader("Content-Security-Policy", CSP);
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("Referrer-Policy", "no-referrer");
    if (process.env.VERCEL === "1" || process.env.NODE_ENV === "production") {
      res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
    }
    next();
  });
  router.use(
    "/assets",
    (req, res, next) => {
      if (!PUBLIC_ASSETS.has(req.path)) return res.sendStatus(404);
      next();
    },
    express.static(ASSET_DIR, { maxAge: "1h", index: false }),
  );
  router.use((req, res, next) => {
    res.setHeader("Cache-Control", "private, no-store");
    next();
  });
  router.use(express.urlencoded({ extended: false, limit: "8kb" }));
  router.use(express.json({ limit: "8kb" }));
  router.use(cookieParser());

  router.use("/api", (req, res, next) => {
    if (req.method !== "POST") return next();
    const origin = req.get("origin");
    if (origin) {
      try {
        if (new URL(origin).host !== req.get("host")) return res.status(403).json({ error: "Origin ditolak" });
      } catch {
        return res.status(403).json({ error: "Origin ditolak" });
      }
    } else if (readSessionValue(req.cookies?.[SESSION_COOKIE])) {
      return res.status(403).json({ error: "Origin diperlukan" });
    }
    const fetchSite = req.get("sec-fetch-site");
    if (fetchSite && !["same-origin", "none"].includes(fetchSite)) {
      return res.status(403).json({ error: "Permintaan lintas situs ditolak" });
    }
    next();
  });

  router.get("/auth/callback", async (req, res) => {
    const code = typeof req.query.code === "string" ? req.query.code : "";
    if (!/^[A-Za-z0-9_-]{32,64}$/.test(code)) return res.redirect(`${MAIN_WEB_URL}/login`);

    const codeHash = crypto.createHash("sha256").update(code).digest("hex");
    const { data: rows } = await sb
      .from("admin_sso_codes")
      .delete()
      .eq("code_hash", codeHash)
      .gt("expires_at", new Date().toISOString())
      .select("user_id");
    const userId = rows?.[0]?.user_id;
    if (!userId) return res.redirect("/admin/login?sso=gagal");

    const [{ data: profile }, authRes] = await Promise.all([
      sb.from("profiles").select("role").eq("id", userId).maybeSingle(),
      sb.auth.admin.getUserById(userId).catch(() => ({ data: null })),
    ]);
    if (profile?.role !== "admin" || isBannedUser(authRes?.data?.user)) {
      return res.redirect(`${MAIN_WEB_URL}/home`);
    }
    if (!setSessionCookie(res, userId)) return res.status(503).send("ADMIN_SESSION_SECRET belum diisi.");
    res.redirect("/admin?sso=1");
  });

  router.get("/login", (req, res) =>
    res.send(
      loginLayout(
        req.query.sso === "gagal"
          ? "Pindah otomatis dari web utama gagal (kode kedaluwarsa atau cookie panel diblokir browser). Masuk di sini dengan akun admin."
          : null,
        MAIN_WEB_URL,
      ),
    ),
  );

  router.post("/login", async (req, res) => {
    const { email, password } = req.body || {};
    if (!email || !password) return res.status(400).send(loginLayout("Email dan kata sandi wajib diisi.", MAIN_WEB_URL));

    const authSb = createAuthClient();
    if (!authSb) return res.status(503).send(loginLayout("Konfigurasi autentikasi scraper belum lengkap.", MAIN_WEB_URL));

    const { data, error } = await authSb.auth.signInWithPassword({
      email: String(email).trim().toLowerCase().slice(0, 254),
      password: String(password).slice(0, 128),
    });
    if (error || !data?.user) return res.status(401).send(loginLayout("Email atau kata sandi salah.", MAIN_WEB_URL));

    const [{ data: profile }, authRes] = await Promise.all([
      sb.from("profiles").select("role").eq("id", data.user.id).maybeSingle(),
      sb.auth.admin.getUserById(data.user.id).catch(() => ({ data: null })),
    ]);
    if (profile?.role !== "admin") return res.redirect(`${MAIN_WEB_URL}/home`);
    if (isBannedUser(authRes?.data?.user)) {
      return res.status(403).send(loginLayout("Akun admin ini sedang dinonaktifkan.", MAIN_WEB_URL));
    }
    if (!setSessionCookie(res, data.user.id)) return res.status(503).send("ADMIN_SESSION_SECRET belum diisi.");
    res.redirect("/admin");
  });

  router.get("/signout", (req, res) => {
    clearSessionCookie(res);
    res.redirect(`${MAIN_WEB_URL}/auth/signout`);
  });

  router.get("/", requireAdminUser, async (req, res) => {
    const [{ data: s, error }, series, { data: cron }] = await Promise.all([
      sb.rpc("admin_dashboard_stats"),
      dailySeries(14),
      sb.rpc("scraper_admin_cron_status"),
    ]);
    const st = s || {};
    const labels = series.map((d) => shortDay(d.day));
    const runs = [...(st.last_scrape_runs || [])].reverse();
    const cats = Object.entries(st.by_category || {});
    const running = isRunning();
    const onboardRate = pct(st.onboarded_users, st.total_users);
    const dropoffRate = pct(st.dropoff_users, st.total_users);
    const activeRate = pct(st.active_7d, st.total_users);
    const cronBadge = cron?.job
      ? `<code>${esc(cron.job.schedule)}</code> <span class="badge ${cron.job.active ? "badge-ok" : ""}">${cron.job.active ? "Aktif" : "Nonaktif"}</span>`
      : `<span class="badge badge-warn">Belum terhubung</span>`;

    const content = `
      ${pageHead(
        "Dashboard",
        `Ringkasan metrik RaihHub · Diperbarui ${fmtDateTime(new Date())} WIB`,
        `<button class="btn btn-primary" data-action="scrape-now" ${running ? "disabled" : ""}>${icon("bolt")}<span>${running ? "Menjalankan…" : "Scrap sekarang"}</span></button>`,
        "Ikhtisar Operasional",
      )}
      ${error ? `<div class="alert alert-err">Statistik gagal dimuat: ${esc(error.message)}. Sudah jalankan migrasi 011?</div>` : ""}

      <div class="ops-strip">
        <div class="ops-group">
          <div class="ops-item"><span class="muted">Supabase Cron:</span>${cronBadge}</div>
          <div class="ops-item"><span class="muted">Tutup ≤ 7 hari:</span><strong>${num(st.closing_soon ?? 0)} peluang</strong></div>
        </div>
        <div class="ops-group">
          <a class="small" href="/admin/opportunities">Kelola peluang →</a>
          <a class="small" href="/admin/scraper">Atur jadwal scraper →</a>
        </div>
      </div>

      <div class="kpi-grid">
        ${kpiCard("Total akun", st.total_users, `+${num(st.signups_7d ?? 0)} dalam 7 hari`, (st.signups_7d ?? 0) > 0 ? "ok" : "")}
        ${kpiCard("Profil lengkap", st.onboarded_users, `${onboardRate}% dari total akun`)}
        ${kpiCard("Drop-off", st.dropoff_users, `${dropoffRate}% belum selesai`, (st.dropoff_users ?? 0) > 0 ? "warn" : "")}
        ${kpiCard("Login 7 hari", st.active_7d, `${activeRate}% aktif mingguan`)}
        ${kpiCard("Peluang aktif", st.active_opportunities, `${num(st.closing_soon ?? 0)} tutup ≤ 7 hari`)}
        ${kpiCard("Kunjungan hari ini", st.today_views, `${num(st.today_sessions ?? 0)} sesi unik`)}
      </div>

      <div class="section-head">
        <h2 class="section-title">Tren 14 hari terakhir</h2>
        <span class="section-sub">Trafik web utama & konversi onboarding</span>
      </div>
      <div class="grid grid-trend">
        ${card(
          "Pengunjung & user aktif",
          lineChart({
            title: "Pengunjung 14 hari",
            labels,
            series: [
              { name: "Tampilan halaman", cls: "s1", values: series.map((d) => d.views) },
              { name: "Sesi unik", cls: "s2", values: series.map((d) => d.sessions) },
              { name: "User aktif", cls: "s3", values: series.map((d) => d.active) },
            ],
          }),
          "Web utama RaihHub",
          `<a class="card-action" href="/admin/analytics">Analitik lengkap →</a>`,
        )}
        ${card(
          "Onboarding & pendaftar baru",
          donutChart({
            title: "Status onboarding",
            center: st.total_users ? `${onboardRate}%` : "–",
            caption: "lengkap",
            parts: [
              { label: "Profil lengkap", value: st.onboarded_users || 0, cls: "s3" },
              { label: "Drop-off", value: st.dropoff_users || 0, cls: "warn" },
            ],
          }) +
            `<hr class="card-divider">${columnChart({
              title: "Pendaftar per hari",
              height: 132,
              rows: series.slice(-7).map((d) => ({ label: shortDay(d.day), value: d.signups })),
            })}`,
          "7 hari pendaftar terakhir",
        )}
      </div>

      <div class="section-head">
        <h2 class="section-title">Distribusi pengguna</h2>
        <a class="small" href="/admin/users">Lihat semua pengguna →</a>
      </div>
      <div class="grid grid-2">
        ${card("Kampus teratas", hbarList((st.top_universities || []).map((r) => ({ label: r.name, value: r.users })), { showShare: true }))}
        ${card("Jurusan teratas", hbarList((st.top_majors || []).map((r) => ({ label: r.name, value: r.users })), { showShare: true }))}
      </div>

      <div class="section-head">
        <h2 class="section-title">Katalog peluang & kesehatan scraper</h2>
        <span class="section-sub">Komposisi kategori & hasil 10 siklus terakhir</span>
      </div>
      <div class="grid grid-2">
        ${card(
          "Peluang aktif per kategori",
          columnChart({
            title: "Peluang aktif per kategori",
            rows: cats.map(([cat, cnt]) => ({ label: CATEGORY_LABEL[cat] || cat, value: cnt, cls: CATEGORY_LABEL[cat] ? cat : "bar" })),
          }) + legend(cats.map(([cat, cnt]) => [cat, `${CATEGORY_LABEL[cat] || cat} ${num(cnt)}`])),
          "",
          `<a class="card-action" href="/admin/opportunities">Kelola peluang →</a>`,
        )}
        ${card(
          "10 siklus scraper terakhir",
          columnChart({
            title: "Peluang diekstrak per siklus",
            rows: runs.map((r) => ({
              label: shortDay(new Date(r.started_at).toLocaleDateString("en-CA", { timeZone: TZ })),
              value: r.extracted || 0,
              cls: r.status === "failed" ? "bar-err" : "bar",
              title: `${fmtDateTime(r.started_at)} · ${r.extracted} diekstrak · ${r.errors} error · ${r.status}`,
            })),
          }),
          "",
          `<a class="card-action" href="/admin/scraper">Detail scraper →</a>`,
        )}
      </div>`;
    renderPage(req, res, "Dashboard", "dashboard", content);
  });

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
        return `<tr>
          <td>
            <div class="user-cell">
              ${userAvatar(u.full_name || au?.email)}
              <div>
                <a class="user-cell-name" href="/admin/users/${u.id}">${esc(u.full_name || "Tanpa nama")}</a>
                <div class="small muted">${esc(au?.email || "—")}</div>
              </div>
            </div>
          </td>
          <td>${esc(u.university || "—")}</td>
          <td>${esc(u.major || "—")}</td>
          <td class="num">${esc(u.level || "—")} · ${esc(u.semester ?? "—")}</td>
          <td class="small muted tabular">${esc(fmtDate(u.created_at))}</td>
          <td class="small muted tabular">${esc(fmtDate(au?.last_sign_in_at))}</td>
          <td>
            <span class="badge ${u.onboarded_at ? "badge-ok" : "badge-warn"}">${u.onboarded_at ? "Lengkap" : "Drop-off"}</span>
            ${isBanned(au) ? `<span class="badge badge-err">Nonaktif</span>` : ""}
            ${u.role === "admin" ? `<span class="badge badge-accent">Admin</span>` : ""}
          </td></tr>`;
      })
      .join("");

    const qs = (p) => `?page=${p}${q ? `&q=${encodeURIComponent(q)}` : ""}`;
    const content = `
      ${pageHead("Pengguna", `${num(count || 0)} akun terdaftar di RaihHub`, "", "Manajemen Akun")}
      ${error ? `<div class="alert alert-err">${esc(error.message)}</div>` : ""}
      <div class="filter-bar">
        <form method="GET" class="toolbar" role="search" style="flex:1">
          <div class="search-wrap">
            ${icon("search")}
            <input class="input" type="search" name="q" placeholder="Cari nama, kampus, atau jurusan…" value="${esc(q)}" aria-label="Cari pengguna">
          </div>
          <button class="btn btn-secondary" type="submit">Cari</button>
          ${q ? `<a href="/admin/users" class="btn btn-quiet">Reset</a>` : ""}
        </form>
        <span class="small muted tabular">Menampilkan ${users?.length ? `${offset + 1}–${offset + users.length}` : "0"} dari ${num(count || 0)}</span>
      </div>
      <section class="card"><div class="table-wrap"><table>
        <thead><tr><th>Pengguna</th><th>Kampus</th><th>Jurusan</th><th class="num">Jenjang · Sem</th><th>Bergabung</th><th>Login terakhir</th><th>Status</th></tr></thead>
        <tbody>${rows || "<tr><td colspan='7' class='empty'>Tidak ada pengguna yang cocok</td></tr>"}</tbody>
      </table></div></section>
      ${
        totalPages > 1
          ? `<nav class="pager" aria-label="Halaman">
               <span class="small muted tabular">Halaman ${page} dari ${totalPages}</span>
               <div class="pager-controls">
                 ${page > 1 ? `<a class="btn btn-secondary btn-sm" href="${qs(page - 1)}">← Sebelumnya</a>` : ""}
                 ${page < totalPages ? `<a class="btn btn-secondary btn-sm" href="${qs(page + 1)}">Berikutnya →</a>` : ""}
               </div>
             </nav>`
          : ""
      }`;
    renderPage(req, res, "Pengguna", "users", content);
  });

  router.get("/users/:id", requireAdminUser, async (req, res) => {
    const id = req.params.id;
    if (!isUuid(id)) return notFound(req, res);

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
    if (!p) return notFound(req, res);

    const au = authRes?.data?.user;
    const banned = isBanned(au);
    const self = id === req.adminUser.id;
    const provider = au?.app_metadata?.provider === "google" ? "Google" : "Email";
    const row = (label, value) => `<tr><th>${esc(label)}</th><td>${value}</td></tr>`;
    const prefCats = (p.preferred_categories || []).length
      ? `<div class="tag-list">${p.preferred_categories.map((c) => categoryBadge(c)).join("")}</div>`
      : `<span class="muted">—</span>`;
    const experiences = (p.experiences || [])
      .map((e) => `<li class="exp-item"><span>${esc(e.title)}</span><span class="small muted">${esc(e.kind)}</span></li>`)
      .join("");
    const actions = self
      ? `<span class="small muted">Akunmu sendiri: status dan role tidak bisa diubah dari sini.</span>`
      : `<div class="toolbar">
           <button class="btn ${banned ? "btn-primary" : "btn-danger"}" data-action="user-status" data-id="${id}" data-active="${banned}">
             ${banned ? "Aktifkan akun" : "Nonaktifkan akun"}</button>
           <button class="btn btn-secondary" data-action="user-role" data-id="${id}" data-role="${p.role === "admin" ? "user" : "admin"}">
             ${p.role === "admin" ? "Cabut admin" : "Jadikan admin"}</button></div>`;

    const content = `
      <p style="margin-bottom:.85rem"><a class="small" href="/admin/users">← Kembali ke daftar pengguna</a></p>
      <section class="detail-head">
        <div class="detail-identity">
          ${userAvatar(p.full_name || au?.email, true)}
          <div>
            <h1>${esc(p.full_name || "Tanpa nama")}</h1>
            <div class="detail-meta">
              <span class="small muted">${esc(au?.email || "—")} · masuk lewat ${provider}</span>
              ${banned ? `<span class="badge badge-err">Nonaktif sampai ${esc(fmtDate(au.banned_until))}</span>` : `<span class="badge badge-ok">Aktif</span>`}
              <span class="badge ${p.onboarded_at ? "badge-ok" : "badge-warn"}">${p.onboarded_at ? "Profil lengkap" : "Drop-off"}</span>
              ${p.role === "admin" ? `<span class="badge badge-accent">Admin</span>` : ""}
            </div>
          </div>
        </div>
        ${actions}
      </section>
      <div class="grid grid-2">
        ${card(
          "Informasi akun",
          `<table class="kv">
            ${row("Bergabung", esc(fmtDateTime(p.created_at)))}
            ${row("Login terakhir", esc(fmtDateTime(au?.last_sign_in_at)))}
            ${row("Onboarding", p.onboarded_at ? esc(fmtDateTime(p.onboarded_at)) : "Belum selesai (drop-off)")}
            ${row("Profil diubah", esc(fmtDateTime(p.updated_at)))}
            ${row("Peluang disimpan", `<span class="tabular">${num(bookmarks?.count ?? 0)}</span>`)}
            ${row("Berkas CV", p.cv_path ? `<span class="badge badge-ok">Tersedia</span>` : `<span class="muted">Belum unggah</span>`)}
          </table>`,
        )}
        ${card(
          "Akademik & preferensi",
          `<table class="kv">
            ${row("Kampus", esc(p.university || "—"))}
            ${row("Fakultas", esc(p.faculty || "—"))}
            ${row("Jurusan", esc(p.major || "—"))}
            ${row("Jenjang · semester", `<span class="tabular">${esc(p.level || "—")} · ${esc(p.semester ?? "—")}</span>`)}
            ${row("Tahun masuk", `<span class="tabular">${esc(p.entry_year ?? "—")}</span>`)}
            ${row("Kategori pilihan", prefCats)}
            ${row("Bidang minat", tagList(p.interests))}
            ${row("Tujuan", tagList(p.goals))}
            ${row("Keahlian", tagList(p.skills))}
            ${row("Keahlian dari CV", tagList(p.cv_skills))}
            ${row("Preferensi lokasi", tagList(p.pref_locations))}
          </table>
          ${experiences ? `<hr class="card-divider"><h2 style="margin-bottom:.5rem">Pengalaman</h2><ul class="exp-list">${experiences}</ul>` : ""}`,
        )}
      </div>`;
    renderPage(req, res, p.full_name || "Detail Pengguna", "users", content);
  });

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
          <td>${categoryBadge(o.category)}</td>
          <td>${href ? `<a class="ext-link" href="${esc(href)}" target="_blank" rel="noopener noreferrer"><span>${title}</span>${icon("external")}</a>` : title}</td>
          <td class="muted">${esc(o.organizer || "—")}</td>
          <td class="tabular muted">${esc(o.deadline || "—")}</td>
          <td><span class="badge badge-${o.status === "active" ? "ok" : "warn"}">${esc(o.status === "active" ? "Aktif" : o.status)}</span></td>
          <td>${o.embedding ? `<span class="badge badge-ok">Siap</span>` : `<span class="badge">—</span>`}</td>
          <td class="num">${o.status === "active" ? `<button class="btn btn-danger btn-sm" data-action="hide-opp" data-id="${o.id}">Sembunyikan</button>` : ""}</td></tr>`;
      })
      .join("");

    const content = `
      ${pageHead("Peluang", `${num(count || 0)} peluang ${status === "active" ? "aktif" : "di semua status"}`, "", "Katalog Kurasi")}
      <div class="filter-bar">
        <nav class="segmented" aria-label="Filter kategori">
          ${["", "magang", "beasiswa", "lomba"]
            .map((c) => `<a href="${qs({ category: c, page: "1" })}" ${c === cat ? 'aria-current="page"' : ""}>${c ? CATEGORY_LABEL[c] : "Semua"}</a>`)
            .join("")}
        </nav>
        <div class="toolbar">
          <a href="${qs({ status: status === "active" ? "all" : "active", page: "1" })}" class="btn btn-secondary btn-sm">
            ${status === "active" ? "Tampilkan semua status" : "Hanya status aktif"}
          </a>
        </div>
      </div>
      <section class="card"><div class="table-wrap"><table>
        <thead><tr><th>Kategori</th><th>Judul peluang</th><th>Penyelenggara</th><th>Tenggat</th><th>Status</th><th>AI Index</th><th></th></tr></thead>
        <tbody>${rows || "<tr><td colspan='7' class='empty'>Tidak ada peluang pada filter ini</td></tr>"}</tbody>
      </table></div></section>
      ${
        totalPages > 1
          ? `<nav class="pager" aria-label="Halaman">
               <span class="small muted tabular">Halaman ${page} dari ${totalPages}</span>
               <div class="pager-controls">
                 ${page > 1 ? `<a class="btn btn-secondary btn-sm" href="${qs({ page: String(page - 1) })}">← Sebelumnya</a>` : ""}
                 ${page < totalPages ? `<a class="btn btn-secondary btn-sm" href="${qs({ page: String(page + 1) })}">Berikutnya →</a>` : ""}
               </div>
             </nav>`
          : ""
      }`;
    renderPage(req, res, "Peluang", "opportunities", content);
  });

  router.get("/scraper", requireAdminUser, async (req, res) => {
    const [{ data: settings, error: settingsError }, { data: runs }, { data: cron }] = await Promise.all([
      sb.from("scraper_settings").select("*").eq("id", 1).maybeSingle(),
      sb
        .from("scrape_runs")
        .select("started_at,finished_at,extracted,pages,errors,removed,status,note")
        .order("started_at", { ascending: false })
        .limit(20),
      sb.rpc("scraper_admin_cron_status"),
    ]);

    const intervalHours = settings?.interval_hours || 12;
    const enabled = settings?.cron_enabled ?? true;
    const running = isRunning();
    const job = cron?.job;
    const inSync = job && job.active === enabled;
    const kv = (label, value) => `<div class="kv-row"><span class="muted">${esc(label)}</span><span>${value}</span></div>`;

    const cronRuns = (cron?.runs || [])
      .map((r) => `<tr><td class="small muted tabular">${esc(fmtDateTime(r.start_time))}</td><td>${runBadge(r.status)}</td><td class="small muted">${esc(r.message || "")}</td></tr>`)
      .join("");
    const runRows = (runs || [])
      .map(
        (r) => `<tr>
          <td class="small muted tabular">${esc(fmtDateTime(r.started_at))}</td>
          <td class="num">${num(r.extracted)}</td><td class="num">${num(r.pages)}</td>
          <td class="num">${r.errors > 0 ? `<span style="color:var(--err);font-weight:600">${num(r.errors)}</span>` : "0"}</td>
          <td class="num">${num(r.removed ?? 0)}</td>
          <td>${runBadge(r.status || (r.errors > 0 ? "partial" : "completed"))}</td>
          <td class="small muted">${esc(r.note || "—")}</td></tr>`,
      )
      .join("");

    const content = `
      ${pageHead(
        "Scraper & cron",
        "Interval di sini menyetel job Supabase Cron raihhub-scraper secara langsung.",
        `<button class="btn btn-primary" data-action="scrape-now" ${running ? "disabled" : ""}>${icon("bolt")}<span>${running ? "Sedang berjalan…" : "Scrap sekarang"}</span></button>`,
        "Otomasi Pipeline",
      )}
      ${settingsError ? `<div class="alert alert-err">Tabel scraper_settings belum ada. Jalankan migrasi 010 & 011.</div>` : ""}
      ${cron === null || cron === undefined ? `<div class="alert alert-warn">Status Supabase Cron belum terbaca. Jalankan migrasi 012.</div>` : ""}
      ${cron && cron.installed && !job ? `<div class="alert alert-warn">Job <code>raihhub-scraper</code> belum dipasang. Jalankan scraper/ops/schedule-supabase.sql.</div>` : ""}

      <div class="grid grid-2">
        ${card(
          "Jadwal otomatis",
          `<form>
            <fieldset style="border:0"><legend class="small muted" style="margin-bottom:.6rem">Scrape setiap</legend>
              <div class="chips">${ALLOWED_INTERVALS.map(
                (h) =>
                  `<input type="radio" name="interval" id="i${h}" value="${h}" data-cron-note="${esc(INTERVAL_NOTE[h])}" ${
                    h === intervalHours ? "checked" : ""
                  }><label for="i${h}">${h} jam</label>`,
              ).join("")}</div>
            </fieldset>
            <p class="small muted" id="cron-interval-note" style="margin:.8rem 0 1rem">${esc(INTERVAL_NOTE[intervalHours])}</p>
            <label class="switch"><input type="checkbox" name="enabled" ${enabled ? "checked" : ""}> Jadwal otomatis aktif</label>
            <div style="margin-top:1.25rem"><button class="btn btn-primary" data-action="save-schedule">Simpan & sinkronkan</button></div>
          </form>`,
        )}
        ${card(
          "Status & sinkronisasi",
          `${kv("Scraper", running ? `<span class="badge badge-warn">Berjalan</span>` : `<span class="badge badge-ok">Siap</span>`)}
           ${kv("Pengaturan panel", `<span class="tabular">${intervalHours} jam</span> · ${enabled ? "aktif" : "nonaktif"}`)}
           ${kv("Supabase Cron", job ? `<code>${esc(job.schedule)}</code> ${job.active ? `<span class="badge badge-ok">Aktif</span>` : `<span class="badge">Nonaktif</span>`}` : `<span class="badge badge-warn">Tidak terhubung</span>`)}
           ${kv("Status sinkron", job ? (inSync ? `<span class="badge badge-ok">Sinkron</span>` : `<span class="badge badge-warn">Perlu simpan ulang</span>`) : "—")}
           ${kv("Terakhir jalan", `<span class="tabular">${esc(fmtDateTime(settings?.last_run_at))}</span>`)}
           ${kv("Jadwal berikutnya", `<span class="tabular">${enabled ? esc(fmtDateTime(settings?.next_run_at)) : "—"}</span>`)}`,
        )}
      </div>

      <div class="section-head">
        <h2 class="section-title">Riwayat eksekusi</h2>
        <span class="section-sub">20 siklus scraper & antrean pg_cron terbaru</span>
      </div>
      <div class="grid grid-2">
        ${card(
          "Hasil 20 siklus terakhir",
          columnChart({
            title: "Peluang diekstrak per siklus",
            rows: [...(runs || [])].reverse().map((r) => ({
              label: shortDay(new Date(r.started_at).toLocaleDateString("en-CA", { timeZone: TZ })),
              value: r.extracted || 0,
              cls: r.status === "failed" ? "bar-err" : "bar",
              title: `${fmtDateTime(r.started_at)} · ${r.extracted} diekstrak · ${r.errors} error`,
            })),
          }),
        )}
        ${card(
          "Pemanggilan Supabase Cron",
          cronRuns
            ? `<div class="table-wrap"><table><thead><tr><th>Waktu</th><th>Status</th><th>Pesan</th></tr></thead><tbody>${cronRuns}</tbody></table></div>`
            : `<p class="empty">Belum ada catatan job_run_details</p>`,
          "Sukses berarti permintaan HTTP masuk antrean",
        )}
      </div>
      <section class="card" style="margin-top:1rem"><div class="card-head"><h2>Detail siklus scraper</h2></div><div class="table-wrap"><table>
        <thead><tr><th>Mulai</th><th class="num">Diekstrak</th><th class="num">Halaman</th><th class="num">Error</th><th class="num">Dihapus</th><th>Status</th><th>Catatan</th></tr></thead>
        <tbody>${runRows || "<tr><td colspan='7' class='empty'>Belum ada riwayat siklus</td></tr>"}</tbody>
      </table></div></section>`;
    renderPage(req, res, "Scraper & cron", "scraper", content);
  });

  router.get("/analytics", requireAdminUser, async (req, res) => {
    const days = [7, 14, 30].includes(Number(req.query.days)) ? Number(req.query.days) : 14;
    const since = new Date(Date.now() - (days - 1) * 86_400_000).toLocaleDateString("en-CA", { timeZone: TZ });
    const [series, { data: rows, error }] = await Promise.all([
      dailySeries(days),
      sb.from("daily_analytics").select("path,views,unique_sessions").gte("date", since).limit(5000),
    ]);

    const byPath = new Map();
    for (const r of rows || []) {
      const p = byPath.get(r.path) || { views: 0, sessions: 0 };
      p.views += r.views;
      p.sessions += r.unique_sessions || 0;
      byPath.set(r.path, p);
    }
    const totalViews = series.reduce((s, d) => s + d.views, 0);
    const totalSessions = series.reduce((s, d) => s + d.sessions, 0);
    const top = [...byPath.entries()].sort((a, b) => b[1].views - a[1].views).slice(0, 12);

    const content = `
      ${pageHead(
        "Pengunjung",
        "Agregat harian web utama RaihHub tanpa pelacakan data pribadi.",
        `<nav class="segmented" aria-label="Rentang waktu">${[7, 14, 30]
          .map((d) => `<a href="?days=${d}" ${d === days ? 'aria-current="page"' : ""}>${d} hari</a>`)
          .join("")}</nav>`,
        "Analitik Web",
      )}
      ${error ? `<div class="alert alert-err">${esc(error.message)}</div>` : ""}
      <div class="kpi-grid kpi-grid-4">
        ${kpiCard(`Tampilan (${days} hari)`, totalViews)}
        ${kpiCard("Sesi unik", totalSessions)}
        ${kpiCard("Rata-rata per hari", Math.round(totalViews / days))}
        ${kpiCard("Halaman berbeda", byPath.size)}
      </div>
      ${card(
        "Tren harian",
        lineChart({
          title: `Pengunjung ${days} hari`,
          labels: series.map((d) => shortDay(d.day)),
          height: 260,
          series: [
            { name: "Tampilan halaman", cls: "s1", values: series.map((d) => d.views) },
            { name: "Sesi unik", cls: "s2", values: series.map((d) => d.sessions) },
            { name: "User aktif", cls: "s3", values: series.map((d) => d.active) },
          ],
        }),
      )}
      <div class="grid grid-2" style="margin-top:1rem">
        ${card("Halaman terpopuler", hbarList(top.map(([path, p]) => ({ label: path, value: p.views })), { showShare: true }))}
        ${card(
          "Detail halaman",
          `<div class="table-wrap"><table><thead><tr><th>Halaman</th><th class="num">Tampilan</th><th class="num">Sesi unik</th></tr></thead><tbody>${
            top.map(([path, p]) => `<tr><td><code>${esc(path)}</code></td><td class="num">${num(p.views)}</td><td class="num">${num(p.sessions)}</td></tr>`).join("") ||
            "<tr><td colspan='3' class='empty'>Belum ada data</td></tr>"
          }</tbody></table></div>`,
          "Detail peluang digabung sebagai /opportunities/:id",
        )}
      </div>`;
    renderPage(req, res, "Pengunjung", "analytics", content);
  });

  router.post("/api/users/:id/role", requireAdminApi, async (req, res) => {
    const { id } = req.params;
    const role = req.body?.role;
    if (!isUuid(id)) return res.status(400).json({ error: "ID tidak valid" });
    if (!["user", "admin"].includes(role)) return res.status(400).json({ error: "Role tidak valid" });
    if (id === req.adminUser.id) return res.status(400).json({ error: "Tidak bisa mengubah role akun sendiri" });
    const { error } = await sb.from("profiles").update({ role }).eq("id", id);
    if (error) {
      console.error("[Admin] Update role gagal:", error.message);
      return res.status(500).json({ error: "Gagal mengubah role pengguna" });
    }
    res.json({ ok: true });
  });

  router.post("/api/users/:id/status", requireAdminApi, async (req, res) => {
    const { id } = req.params;
    if (!isUuid(id)) return res.status(400).json({ error: "ID tidak valid" });
    if (typeof req.body?.active !== "boolean") return res.status(400).json({ error: "active harus boolean" });
    if (id === req.adminUser.id) return res.status(400).json({ error: "Tidak bisa menonaktifkan akun sendiri" });
    const { error } = await sb.auth.admin.updateUserById(id, { ban_duration: req.body.active ? "none" : BAN_FOREVER });
    if (error) {
      console.error("[Admin] Update status gagal:", error.message);
      return res.status(500).json({ error: "Gagal mengubah status pengguna" });
    }
    res.json({ ok: true });
  });

  router.post("/api/opportunities/:id/hide", requireAdminApi, async (req, res) => {
    if (!isUuid(req.params.id)) return res.status(400).json({ error: "ID tidak valid" });
    const { error } = await sb.from("opportunities").update({ status: "expired" }).eq("id", req.params.id);
    if (error) {
      console.error("[Admin] Hide opportunity gagal:", error.message);
      return res.status(500).json({ error: "Gagal menyembunyikan peluang" });
    }
    res.json({ ok: true });
  });

  router.post("/api/scraper/settings", requireAdminApi, async (req, res) => {
    const interval = Number(req.body?.interval_hours);
    if (!ALLOWED_INTERVALS.includes(interval)) return res.status(400).json({ error: "interval_hours tidak valid" });
    const enabled = Boolean(req.body?.cron_enabled);

    const { data, error } = await sb.rpc("scraper_admin_apply_schedule", {
      p_hours: interval,
      p_enabled: enabled,
      p_user: req.adminUser.id,
    });
    if (!error) return res.json({ ok: true, ...data });
    if (error.code !== "PGRST202") {
      console.error("[Admin] Apply schedule gagal:", error.message);
      return res.status(500).json({ error: "Gagal menyimpan jadwal scraper" });
    }

    const { data: current } = await sb.from("scraper_settings").select("last_run_at").eq("id", 1).maybeSingle();
    const next = enabled ? rescheduleFrom(current?.last_run_at, interval).toISOString() : null;
    const { error: upsertError } = await sb.from("scraper_settings").upsert({
      id: 1,
      interval_hours: interval,
      cron_enabled: enabled,
      next_run_at: next,
      updated_at: new Date().toISOString(),
      updated_by: req.adminUser.id,
    });
    if (upsertError) {
      console.error("[Admin] Upsert scraper_settings gagal:", upsertError.message);
      return res.status(500).json({ error: "Gagal menyimpan jadwal scraper" });
    }
    res.json({ ok: true, synced: false, next_run_at: next });
  });

  router.post("/api/scraper/run", requireAdminApi, async (req, res) => {
    try {
      const { status, body } = await runScrapeNow();
      res.status(status).json(body);
    } catch (e) {
      console.error("[Admin] Run scraper gagal:", e?.message);
      res.status(500).json({ error: "Scraper gagal dijalankan" });
    }
  });

  return router;
}

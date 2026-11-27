// Panel admin di domain scraper: /admin/*
// Semua nilai dari database (nama user, judul hasil scrape, path) di-escape sebelum masuk HTML.
// Tidak ada inline script: interaksi lewat /admin/assets/admin.js + data-action (CSP ketat).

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
import { esc, layout, loginLayout, pageHead } from "./admin-ui.js";
import { columnChart, donutChart, hbarList, legend, lineChart } from "./admin-charts.js";
import { ALLOWED_INTERVALS, rescheduleFrom } from "./schedule.js";

const BAN_FOREVER = "876000h"; // ±100 tahun; "none" untuk mengaktifkan lagi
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
const safeHref = (url) => {
  try {
    const u = new URL(url);
    return u.protocol === "http:" || u.protocol === "https:" ? u.href : null;
  } catch {
    return null;
  }
};
const isBanned = (authUser) => Boolean(authUser?.banned_until && new Date(authUser.banned_until) > new Date());
const runBadge = (s) => `<span class="badge badge-${s === "completed" || s === "succeeded" ? "ok" : s === "partial" || s === "running" ? "warn" : "err"}">${esc(s || "—")}</span>`;
// Karakter yang bermakna di filter PostgREST `.or()` dibuang agar input tidak bisa menyusup filter.
const sanitizeSearch = (q) => String(q || "").replace(/[,()*%\\:."']/g, " ").trim().slice(0, 60);
const CATEGORY_LABEL = { magang: "Magang", beasiswa: "Beasiswa", lomba: "Kompetisi" };
const INTERVAL_NOTE = {
  3: "Supabase Cron: 0 */3 * * * (tiap 3 jam)",
  6: "Supabase Cron: 0 */6 * * * (01, 07, 13, 19 WIB)",
  12: "Supabase Cron: 0 5,17 * * * (00.00 & 12.00 WIB)",
  18: "Supabase Cron: 0 * * * * (cek tiap jam, jalan tiap 18 jam)",
  24: "Supabase Cron: 0 17 * * * (00.00 WIB)",
};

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

const kpi = (label, value, note = "") =>
  `<div class="card"><div class="kpi-label">${esc(label)}</div><div class="kpi-value">${num(value)}</div>${note ? `<div class="kpi-note">${esc(note)}</div>` : ""}</div>`;
const card = (title, body, sub = "") =>
  `<section class="card"><div class="card-head"><h2>${esc(title)}</h2>${sub ? `<p>${esc(sub)}</p>` : ""}</div>${body}</section>`;
const notFound = (req, res) =>
  res.status(404).send(layout("Tidak ditemukan", "users", pageHead("Pengguna tidak ditemukan"), req.adminUser.full_name));

/** Deret harian untuk grafik. Fallback ke daily_analytics bila migrasi 012 belum jalan. */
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

/**
 * @param {{ runScrapeNow: () => Promise<{status:number, body:object}>, isRunning: () => boolean }} deps
 */
export function createAdminRouter({ runScrapeNow, isRunning }) {
  const router = Router();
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

  // CSRF: POST ke /admin/api hanya dari halaman admin sendiri.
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
    // Gagal di sini → halaman login panel (bukan /login web, yang akan mengirim admin balik ke sini: loop).
    if (!userId) return res.redirect("/admin/login?sso=gagal");

    const [{ data: profile }, authRes] = await Promise.all([
      sb.from("profiles").select("role").eq("id", userId).maybeSingle(),
      sb.auth.admin.getUserById(userId).catch(() => ({ data: null })),
    ]);
    if (profile?.role !== "admin" || isBannedUser(authRes?.data?.user)) {
      return res.redirect(`${MAIN_WEB_URL}/home`);
    }
    if (!setSessionCookie(res, userId)) return res.status(503).send("ADMIN_SESSION_SECRET belum diisi.");
    // Penanda: bila /admin tetap tidak melihat cookie (diblokir browser), requireAdminUser berhenti di /admin/login.
    res.redirect("/admin?sso=1");
  });

  // ─── Login langsung di domain scraper (cadangan bila SSO tidak dipakai) ─────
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
    // Hapus juga sesi web utama; tanpa ini /login langsung mengembalikan admin ke panel.
    res.redirect(`${MAIN_WEB_URL}/auth/signout`);
  });

  // ─── Dashboard ──────────────────────────────────────────────────────────────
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

    const content = `
      ${pageHead("Dashboard", `Ringkasan RaihHub · ${fmtDateTime(new Date())} WIB`)}
      ${error ? `<div class="alert alert-err">Statistik gagal dimuat: ${esc(error.message)}. Sudah jalankan migrasi 011?</div>` : ""}

      <div class="grid kpis">
        ${kpi("Total akun", st.total_users, `+${num(st.signups_7d ?? 0)} dalam 7 hari`)}
        ${kpi("Profil lengkap", st.onboarded_users)}
        ${kpi("Drop-off", st.dropoff_users, "Daftar, profil belum lengkap")}
        ${kpi("Login 7 hari", st.active_7d)}
        ${kpi("Peluang aktif", st.active_opportunities, `${num(st.closing_soon ?? 0)} tutup ≤ 7 hari`)}
        ${kpi("Kunjungan hari ini", st.today_views, `${num(st.today_sessions ?? 0)} sesi unik`)}
      </div>

      <h2 class="section-title">Tren 14 hari</h2>
      <div class="grid cols-3-1">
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
        )}
        ${card(
          "Onboarding",
          donutChart({
            title: "Status onboarding",
            center: st.total_users ? `${Math.round(((st.onboarded_users || 0) / st.total_users) * 100)}%` : "–",
            caption: "lengkap",
            parts: [
              { label: "Profil lengkap", value: st.onboarded_users || 0, cls: "s3" },
              { label: "Drop-off", value: st.dropoff_users || 0, cls: "warn" },
            ],
          }) +
            `<div style="margin-top:1.25rem">${columnChart({
              title: "Pendaftar per hari",
              height: 140,
              rows: series.slice(-7).map((d) => ({ label: shortDay(d.day), value: d.signups })),
            })}<p class="small muted">Pendaftar baru, 7 hari terakhir</p></div>`,
        )}
      </div>

      <h2 class="section-title">Pengguna</h2>
      <div class="grid cols-2">
        ${card("Kampus teratas", hbarList((st.top_universities || []).map((r) => ({ label: r.name, value: r.users }))))}
        ${card("Jurusan teratas", hbarList((st.top_majors || []).map((r) => ({ label: r.name, value: r.users }))))}
      </div>

      <h2 class="section-title">Peluang & scraper</h2>
      <div class="grid cols-2">
        ${card(
          "Peluang aktif per kategori",
          columnChart({
            title: "Peluang aktif per kategori",
            rows: cats.map(([cat, cnt]) => ({ label: CATEGORY_LABEL[cat] || cat, value: cnt, cls: CATEGORY_LABEL[cat] ? cat : "bar" })),
          }) + legend(cats.map(([cat, cnt]) => [cat, `${CATEGORY_LABEL[cat] || cat} ${num(cnt)}`])),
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
          }) +
            `<p class="small muted" style="margin-top:.5rem">Supabase Cron: ${
              cron?.job ? `<code>${esc(cron.job.schedule)}</code> ${cron.job.active ? "aktif" : "nonaktif"}` : "job belum terhubung"
            } · <a href="/admin/scraper">Atur jadwal →</a></p>`,
        )}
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
        return `<tr>
          <td><a href="/admin/users/${u.id}"><strong>${esc(u.full_name || "—")}</strong></a><div class="small muted">${esc(au?.email || "")}</div></td>
          <td>${esc(u.university || "—")}</td>
          <td>${esc(u.major || "—")}</td>
          <td class="tabular">${esc(u.level || "—")} · ${esc(u.semester ?? "—")}</td>
          <td class="small muted">${esc(fmtDate(u.created_at))}</td>
          <td class="small muted">${esc(fmtDate(au?.last_sign_in_at))}</td>
          <td>
            <span class="badge ${u.onboarded_at ? "badge-ok" : "badge-warn"}">${u.onboarded_at ? "Lengkap" : "Drop-off"}</span>
            ${isBanned(au) ? `<span class="badge badge-err">Nonaktif</span>` : ""}
            ${u.role === "admin" ? `<span class="badge badge-accent">admin</span>` : ""}
          </td></tr>`;
      })
      .join("");

    const qs = (p) => `?page=${p}${q ? `&q=${encodeURIComponent(q)}` : ""}`;
    const content = `
      ${pageHead("Pengguna", `${num(count || 0)} akun terdaftar`)}
      ${error ? `<div class="alert alert-err">${esc(error.message)}</div>` : ""}
      <form method="GET" class="toolbar" role="search">
        <input class="input" type="search" name="q" placeholder="Cari nama, kampus, jurusan…" value="${esc(q)}" aria-label="Cari pengguna">
        <button class="btn btn-secondary" type="submit">Cari</button>
        ${q ? `<a href="/admin/users" class="btn btn-quiet">Reset</a>` : ""}
      </form>
      <section class="card"><div class="table-wrap"><table>
        <thead><tr><th>Nama</th><th>Kampus</th><th>Jurusan</th><th>Jenjang · Sem</th><th>Bergabung</th><th>Login terakhir</th><th>Status</th></tr></thead>
        <tbody>${rows || "<tr><td colspan='7' class='empty'>Tidak ada pengguna</td></tr>"}</tbody>
      </table></div></section>
      ${
        totalPages > 1
          ? `<nav class="pager" aria-label="Halaman">${page > 1 ? `<a class="btn btn-secondary btn-sm" href="${qs(page - 1)}">← Sebelumnya</a>` : ""}
             <span class="small muted">Halaman ${page} dari ${totalPages}</span>
             ${page < totalPages ? `<a class="btn btn-secondary btn-sm" href="${qs(page + 1)}">Berikutnya →</a>` : ""}</nav>`
          : ""
      }`;
    res.send(layout("Pengguna", "users", content, req.adminUser.full_name));
  });

  // ─── Detail pengguna ────────────────────────────────────────────────────────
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
    const list = (arr) => (arr?.length ? arr.map((v) => esc(typeof v === "string" ? v : v?.name)).join(", ") : "—");
    const row = (label, value) => `<tr><th>${esc(label)}</th><td>${value}</td></tr>`;
    const experiences = (p.experiences || [])
      .map((e) => `<li>${esc(e.title)} <span class="small muted">· ${esc(e.kind)}</span></li>`)
      .join("");
    const actions = self
      ? `<span class="small muted">Akunmu sendiri: status dan role tidak bisa diubah dari sini.</span>`
      : `<div class="toolbar" style="margin:0">
           <button class="btn ${banned ? "btn-primary" : "btn-danger"}" data-action="user-status" data-id="${id}" data-active="${banned}">
             ${banned ? "Aktifkan akun" : "Nonaktifkan akun"}</button>
           <button class="btn btn-secondary" data-action="user-role" data-id="${id}" data-role="${p.role === "admin" ? "user" : "admin"}">
             ${p.role === "admin" ? "Cabut admin" : "Jadikan admin"}</button></div>`;

    const content = `
      <p style="margin-bottom:.75rem"><a href="/admin/users">← Pengguna</a></p>
      ${pageHead(p.full_name || "Tanpa nama", `${au?.email || ""} · masuk dengan ${provider}`, actions)}
      <div class="toolbar">
        ${banned ? `<span class="badge badge-err">Nonaktif sampai ${esc(fmtDate(au.banned_until))}</span>` : `<span class="badge badge-ok">Aktif</span>`}
        <span class="badge ${p.onboarded_at ? "badge-ok" : "badge-warn"}">${p.onboarded_at ? "Profil lengkap" : "Drop-off"}</span>
        ${p.role === "admin" ? `<span class="badge badge-accent">admin</span>` : ""}
      </div>
      <div class="grid cols-2">
        ${card(
          "Akun",
          `<table class="kv">
            ${row("Bergabung", esc(fmtDateTime(p.created_at)))}
            ${row("Login terakhir", esc(fmtDateTime(au?.last_sign_in_at)))}
            ${row("Onboarding", p.onboarded_at ? esc(fmtDateTime(p.onboarded_at)) : "Belum (drop-off)")}
            ${row("Profil diubah", esc(fmtDateTime(p.updated_at)))}
            ${row("Peluang disimpan", num(bookmarks?.count ?? 0))}
            ${row("CV", p.cv_path ? "Ada (isi tidak ditampilkan)" : "Belum")}
          </table>`,
        )}
        ${card(
          "Akademik & minat",
          `<table class="kv">
            ${row("Kampus", esc(p.university || "—"))}
            ${row("Fakultas", esc(p.faculty || "—"))}
            ${row("Jurusan", esc(p.major || "—"))}
            ${row("Jenjang · semester", `${esc(p.level || "—")} · ${esc(p.semester ?? "—")}`)}
            ${row("Tahun masuk", esc(p.entry_year ?? "—"))}
            ${row("Bidang minat", list(p.interests))}
            ${row("Kategori", list(p.preferred_categories))}
            ${row("Tujuan", list(p.goals))}
            ${row("Keahlian", list(p.skills))}
            ${row("Keahlian dari CV", list(p.cv_skills))}
            ${row("Lokasi", list(p.pref_locations))}
          </table>
          ${experiences ? `<h2 style="margin:1rem 0 .5rem">Pengalaman</h2><ul class="list">${experiences}</ul>` : ""}`,
        )}
      </div>`;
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
          <td><span class="badge badge-accent">${esc(CATEGORY_LABEL[o.category] || o.category)}</span></td>
          <td>${href ? `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer">${title}</a>` : title}</td>
          <td class="muted">${esc(o.organizer || "—")}</td>
          <td class="tabular muted">${esc(o.deadline || "—")}</td>
          <td><span class="badge badge-${o.status === "active" ? "ok" : "warn"}">${esc(o.status)}</span></td>
          <td>${o.embedding ? `<span class="badge badge-ok">AI</span>` : `<span class="badge">—</span>`}</td>
          <td>${o.status === "active" ? `<button class="btn btn-danger btn-sm" data-action="hide-opp" data-id="${o.id}">Sembunyikan</button>` : ""}</td></tr>`;
      })
      .join("");

    const content = `
      ${pageHead("Peluang", `${num(count || 0)} peluang ${status === "active" ? "aktif" : "di semua status"}`)}
      <div class="toolbar">
        ${["", "magang", "beasiswa", "lomba"]
          .map((c) => `<a href="${qs({ category: c, page: "1" })}" class="btn btn-secondary btn-sm" ${c === cat ? 'aria-current="page"' : ""}>${c ? CATEGORY_LABEL[c] : "Semua"}</a>`)
          .join("")}
        <a href="${qs({ status: status === "active" ? "all" : "active", page: "1" })}" class="btn btn-quiet btn-sm">
          ${status === "active" ? "Tampilkan semua status" : "Hanya aktif"}</a>
      </div>
      <section class="card"><div class="table-wrap"><table>
        <thead><tr><th>Kategori</th><th>Judul</th><th>Penyelenggara</th><th>Tenggat</th><th>Status</th><th>AI</th><th></th></tr></thead>
        <tbody>${rows || "<tr><td colspan='7' class='empty'>Tidak ada peluang</td></tr>"}</tbody>
      </table></div></section>
      ${
        totalPages > 1
          ? `<nav class="pager" aria-label="Halaman">${page > 1 ? `<a class="btn btn-secondary btn-sm" href="${qs({ page: String(page - 1) })}">← Sebelumnya</a>` : ""}
             <span class="small muted">Halaman ${page} dari ${totalPages}</span>
             ${page < totalPages ? `<a class="btn btn-secondary btn-sm" href="${qs({ page: String(page + 1) })}">Berikutnya →</a>` : ""}</nav>`
          : ""
      }`;
    res.send(layout("Peluang", "opportunities", content, req.adminUser.full_name));
  });

  // ─── Scraper & cron ─────────────────────────────────────────────────────────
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
      .map((r) => `<tr><td class="small muted">${esc(fmtDateTime(r.start_time))}</td><td>${runBadge(r.status)}</td><td class="small muted">${esc(r.message || "")}</td></tr>`)
      .join("");
    const runRows = (runs || [])
      .map(
        (r) => `<tr>
          <td class="small muted">${esc(fmtDateTime(r.started_at))}</td>
          <td class="num">${num(r.extracted)}</td><td class="num">${num(r.pages)}</td>
          <td class="num">${r.errors > 0 ? `<span style="color:var(--err)">${num(r.errors)}</span>` : "0"}</td>
          <td class="num">${num(r.removed ?? 0)}</td>
          <td>${runBadge(r.status || (r.errors > 0 ? "partial" : "completed"))}</td>
          <td class="small muted">${esc(r.note || "")}</td></tr>`,
      )
      .join("");

    const content = `
      ${pageHead(
        "Scraper & cron",
        "Interval di sini menyetel job Supabase Cron raihhub-scraper secara langsung.",
        `<button class="btn btn-primary" data-action="scrape-now" ${running ? "disabled" : ""}>${running ? "Sedang berjalan…" : "Scrap sekarang"}</button>`,
      )}
      ${settingsError ? `<div class="alert alert-err">Tabel scraper_settings belum ada. Jalankan migrasi 010 & 011.</div>` : ""}
      ${cron === null || cron === undefined ? `<div class="alert alert-warn">Status Supabase Cron belum terbaca. Jalankan migrasi 012.</div>` : ""}
      ${cron && cron.installed && !job ? `<div class="alert alert-warn">Job <code>raihhub-scraper</code> belum dipasang. Jalankan scraper/ops/schedule-supabase.sql.</div>` : ""}

      <div class="grid cols-2">
        ${card(
          "Jadwal otomatis",
          `<form>
            <fieldset style="border:0"><legend class="small muted" style="margin-bottom:.6rem">Scrape setiap</legend>
              <div class="chips">${ALLOWED_INTERVALS.map(
                (h) => `<input type="radio" name="interval" id="i${h}" value="${h}" ${h === intervalHours ? "checked" : ""}><label for="i${h}">${h} jam</label>`,
              ).join("")}</div>
            </fieldset>
            <p class="small muted" style="margin:.75rem 0 1rem">${esc(INTERVAL_NOTE[intervalHours])}</p>
            <label class="switch"><input type="checkbox" name="enabled" ${enabled ? "checked" : ""}> Jadwal otomatis aktif</label>
            <div style="margin-top:1.25rem"><button class="btn btn-primary" data-action="save-schedule">Simpan & sinkronkan</button></div>
          </form>`,
        )}
        ${card(
          "Status",
          `${kv("Scraper", running ? `<span class="badge badge-warn">Berjalan</span>` : `<span class="badge">Diam</span>`)}
           ${kv("Panel", `${intervalHours} jam · ${enabled ? "aktif" : "nonaktif"}`)}
           ${kv("Supabase Cron", job ? `<code>${esc(job.schedule)}</code> ${job.active ? `<span class="badge badge-ok">aktif</span>` : `<span class="badge">nonaktif</span>`}` : `<span class="badge badge-warn">tidak terhubung</span>`)}
           ${kv("Sinkron", job ? (inSync ? `<span class="badge badge-ok">Ya</span>` : `<span class="badge badge-warn">Tidak, simpan ulang</span>`) : "—")}
           ${kv("Terakhir jalan", esc(fmtDateTime(settings?.last_run_at)))}
           ${kv("Berikutnya", enabled ? esc(fmtDateTime(settings?.next_run_at)) : "—")}`,
        )}
      </div>

      <h2 class="section-title">Riwayat</h2>
      <div class="grid cols-2">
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
          "Sukses = permintaan HTTP masuk antrean",
        )}
      </div>
      <section class="card" style="margin-top:1rem"><div class="card-head"><h2>Detail siklus</h2></div><div class="table-wrap"><table>
        <thead><tr><th>Mulai</th><th class="num">Diekstrak</th><th class="num">Halaman</th><th class="num">Error</th><th class="num">Dihapus</th><th>Status</th><th>Catatan</th></tr></thead>
        <tbody>${runRows || "<tr><td colspan='7' class='empty'>Belum ada riwayat</td></tr>"}</tbody>
      </table></div></section>`;
    res.send(layout("Scraper & cron", "scraper", content, req.adminUser.full_name));
  });

  // ─── Analitik pengunjung web utama ──────────────────────────────────────────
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
        "Web utama RaihHub. Agregat harian tanpa data pribadi.",
        `<div class="toolbar" style="margin:0">${[7, 14, 30]
          .map((d) => `<a href="?days=${d}" class="btn btn-secondary btn-sm" ${d === days ? 'aria-current="page"' : ""}>${d} hari</a>`)
          .join("")}</div>`,
      )}
      ${error ? `<div class="alert alert-err">${esc(error.message)}</div>` : ""}
      <div class="grid kpis">
        ${kpi(`Tampilan (${days} hari)`, totalViews)}
        ${kpi("Sesi unik", totalSessions)}
        ${kpi("Rata-rata per hari", Math.round(totalViews / days))}
        ${kpi("Halaman berbeda", byPath.size)}
      </div>
      <div style="margin-top:1rem">${card(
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
      )}</div>
      <div class="grid cols-2" style="margin-top:1rem">
        ${card("Halaman terpopuler", hbarList(top.map(([path, p]) => ({ label: path, value: p.views }))))}
        ${card(
          "Detail halaman",
          `<div class="table-wrap"><table><thead><tr><th>Halaman</th><th class="num">Tampilan</th><th class="num">Sesi</th></tr></thead><tbody>${
            top.map(([path, p]) => `<tr><td><code>${esc(path)}</code></td><td class="num">${num(p.views)}</td><td class="num">${num(p.sessions)}</td></tr>`).join("") ||
            "<tr><td colspan='3' class='empty'>Belum ada data</td></tr>"
          }</tbody></table></div>`,
          "Detail peluang digabung sebagai /opportunities/:id",
        )}
      </div>`;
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

    // Utama: satu transaksi di DB yang mengubah scraper_settings + job Supabase Cron (migrasi 012).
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

    // Cadangan sebelum migrasi 012: hanya tabel (dipakai tick lokal/eksternal).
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

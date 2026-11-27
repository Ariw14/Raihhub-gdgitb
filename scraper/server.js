import "./lib/env.js";
import { registerAdmin } from "./admin/routes.js";
import crypto from "crypto";
import { setTimeout as sleep } from "node:timers/promises";
import express from "express";
import axios from "axios";
import cron from "node-cron";
import { sb } from "./lib/supabase.js";
import { MODELS as MODEL, lastModelUsed } from "./lib/gemini.js";
import { embeddingsEnabled } from "./lib/embed.js";
import { NEWS_TITLE_RE } from "./lib/extract.js";
import { BUILTIN_SOURCES, learnedSources, recordSource, interleave } from "./lib/sources.js";
import { recentFromSitemap, clearSitemapCache } from "./lib/sitemap.js";
import { safeAxiosGet } from "./lib/net.js";
import { bareHost, buildDiscoveryQueries } from "./lib/opportunity-utils.js";
import {
  CvValidationError,
  isUserCvPath,
  processPage,
  expireOld,
  logRun,
  newStats,
  processCv,
  refreshProfileEmbedding,
} from "./lib/pipeline.js";
import * as cheerio from "cheerio";
import robotsParser from "robots-parser";
import fs from "fs";
import ora from "ora";
import path from "path";
import { fileURLToPath, pathToFileURL } from "url";
import { createAdminRouter } from "./lib/admin-router.js";
import { claimScheduledRun, markManualRun } from "./lib/schedule.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 5001;
const IS_VERCEL = process.env.VERCEL === "1";
const VERCEL_CRAWL_BUDGET_MS = 85_000;

// ---------- Konfigurasi (bisa diubah lewat environment variable) ----------
// Batas total halaman relevan per siklus (semua sumber) & per sumber bawaan
const MAX_RESULTS = Number(process.env.MAX_RESULTS) || 300;
const PAGES_PER_DOMAIN = Number(process.env.PAGES_PER_DOMAIN) || 12;
const DELAY_MS = Number(process.env.DELAY_MS) || 1500;
// Interval scrape diatur dari panel admin (scraper_settings). Node-cron lokal hanya "tick"
// tiap 15 menit untuk mengecek apakah jadwal sudah jatuh tempo.
const CRON_TICK = process.env.CRON_TICK || "*/15 * * * *";
const AI_ENABLED = process.env.AI_EXTRACT !== "off";
const UA =
  process.env.BOT_UA ||
  "CampusInfoBot/1.0 (riset info lomba, beasiswa, magang mahasiswa)";

const PATTERNS = {
  lomba: /lomba|kompetisi|competition|hackathon|olimpiade|call for paper/i,
  beasiswa: /beasiswa|scholarship/i,
  magang: /magang|internship|\bintern\b|kampus merdeka/i,
};

// Filter spam (judi online dsb. sering menyusup di hasil pencarian)
const SPAM =
  /gacor|togel|judi|casino|poker|maxwin|slot88|slot online|slot deposit|deposit \d|situs slot|bandar/i;

// Situs yang tidak bisa / tidak boleh di-crawl
const BLOCKED_HOSTS =
  /(instagram|facebook|tiktok|youtube|twitter|x)\.com$|linkedin\.com$|pinterest\.com$|shopee|tokopedia|wikipedia\.org$/i;
const SKIP_EXT =
  /\.(jpg|jpeg|png|gif|webp|svg|pdf|zip|rar|mp4|mp3|css|js|xml|ico|docx?|xlsx?|pptx?)$/i;

// Sumber bawaan + yang dipelajari otomatis: lihat lib/sources.js
// Halaman hasil pencarian biasanya sudah halaman detail → cukup sedikit halaman per domain
const PAGES_PER_DISCOVERED = Number(process.env.PAGES_PER_DISCOVERED) || 3;

// ---------- Helper ----------
function normalize(url) {
  try {
    const u = new URL(url);
    u.hash = "";
    return u.href;
  } catch {
    return null;
  }
}

function classify(text) {
  for (const [cat, re] of Object.entries(PATTERNS)) {
    if (re.test(text)) return cat;
  }
  return null;
}

const robotsCache = new Map();
async function allowedByRobots(url, signal) {
  const { origin } = new URL(url);
  if (!robotsCache.has(origin)) {
    try {
      const r = await safeAxiosGet(`${origin}/robots.txt`, {
        timeout: 7000,
        signal,
        responseType: "text",
        maxContentLength: 512_000,
        headers: { "User-Agent": UA },
      });
      robotsCache.set(origin, robotsParser(`${origin}/robots.txt`, r.data));
    } catch {
      robotsCache.set(origin, null);
    }
  }
  const robots = robotsCache.get(origin);
  return !robots || robots.isAllowed(url, UA) !== false;
}

async function fetchHtml(url, signal) {
  try {
    const res = await safeAxiosGet(url, {
      timeout: 10000,
      signal,
      maxContentLength: 3_000_000,
      headers: { "User-Agent": UA, Accept: "text/html,application/xhtml+xml" },
    });
    if (!(res.headers["content-type"] || "").includes("text/html")) return null;
    return res.data;
  } catch {
    return null;
  }
}

// ---------- Discovery: cari URL sendiri lewat search API ----------
async function searchSerper(q, signal) {
  const { data } = await axios.post(
    "https://google.serper.dev/search",
    { q, gl: "id", hl: "id", num: 10 },
    {
      headers: {
        "X-API-KEY": process.env.SERPER_API_KEY,
        "Content-Type": "application/json",
      },
      timeout: 10000,
      signal,
    },
  );
  return (data.organic || []).map((r) => r.link);
}

async function searchBrave(q, signal) {
  const { data } = await axios.get(
    "https://api.search.brave.com/res/v1/web/search",
    {
      params: { q, country: "ID", count: 10 },
      headers: {
        "X-Subscription-Token": process.env.BRAVE_API_KEY,
        Accept: "application/json",
      },
      timeout: 10000,
      signal,
    },
  );
  return (data.web?.results || []).map((r) => r.url);
}

// Pencarian gratis tanpa API key (DuckDuckGo versi HTML). Volume kecil: ~10 kueri per 12 jam.
// Matikan dengan FREE_SEARCH=off. Kalau diblokir/gagal, sistem tetap jalan dengan sumber bawaan.
const BROWSER_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36";
const DISCOVERY_TLS_ERRORS = new Set([
  "ERR_TLS_CERT_ALTNAME_INVALID",
  "CERT_HAS_EXPIRED",
  "CERT_NOT_YET_VALID",
  "DEPTH_ZERO_SELF_SIGNED_CERT",
  "SELF_SIGNED_CERT_IN_CHAIN",
  "UNABLE_TO_VERIFY_LEAF_SIGNATURE",
  "UNABLE_TO_GET_ISSUER_CERT_LOCALLY",
]);

async function searchFree(q, signal) {
  const { data } = await axios.get("https://html.duckduckgo.com/html/", {
    params: { q, kl: "id-id" },
    headers: { "User-Agent": BROWSER_UA, "Accept-Language": "id-ID,id;q=0.9" },
    timeout: 15000,
    signal,
  });
  const $ = cheerio.load(data);
  return $("a.result__a")
    .map((_, a) => {
      const href = $(a).attr("href") || "";
      try {
        return new URL(href, "https://duckduckgo.com").searchParams.get("uddg") || href;
      } catch {
        return null;
      }
    })
    .get()
    .filter((u) => u && /^https?:/.test(u))
    .slice(0, 10);
}

async function discover(signal) {
  const sources = [...BUILTIN_SOURCES, ...(IS_VERCEL ? [] : learnedSources())];
  const [search, name] = process.env.SERPER_API_KEY
    ? [searchSerper, "Serper"]
    : process.env.BRAVE_API_KEY
      ? [searchBrave, "Brave"]
      : process.env.FREE_SEARCH !== "off"
        ? [searchFree, "DuckDuckGo (gratis)"]
        : [null, null];

  if (!search) {
    console.log("[Discovery] Pencarian dimatikan, pakai sumber bawaan + yang dipelajari saja.");
    return interleave(sources);
  }

  let found = 0;
  let failures = 0;
  for (const [category, queries] of Object.entries(buildDiscoveryQueries())) {
    for (const q of queries) {
      try {
        signal?.throwIfAborted();
        const urls = await search(q, signal);
        for (const u of urls) {
          const url = normalize(u);
          if (!url) continue;
          const { host, pathname } = new URL(url);
          if (BLOCKED_HOSTS.test(host) || SKIP_EXT.test(pathname) || SPAM.test(url)) continue;
          sources.push({ url, category, discovered: true });
          found++;
        }
      } catch (e) {
        if (signal?.aborted) return interleave(sources);
        const code = e.code || e.cause?.code;
        if (search === searchFree && DISCOVERY_TLS_ERRORS.has(code)) {
          console.warn(`\n[Discovery] Sertifikat ${name} ditolak (${code}). Lanjut dengan sumber yang sudah tersedia.`);
          return interleave(sources);
        }
        failures++;
        console.log(`\n[Discovery] ${name} gagal "${q}": ${e.response?.status || code || e.message}`);
        if (failures >= 2 && found === 0) break; // kemungkinan diblokir → jangan dipaksa
      }
      try {
        await sleep(search === searchFree ? 3000 : 500, undefined, { signal });
      } catch (error) {
        if (signal?.aborted) return interleave(sources);
        throw error;
      }
    }
    if (failures >= 2 && found === 0) break;
  }
  console.log(`\n[Discovery] ${name}: ${found} URL baru ditemukan`);
  return interleave(sources);
}

// ---------- Crawl terfokus ----------
// Prioritas link: halaman detail peluang (slug panjang, ada tahun, anchor seperti judul)
// didahulukan; halaman hub/listing (kategori, "daftar-…", pagination) diakhirkan.
function linkPriority(url, anchor) {
  const { pathname } = new URL(url);
  const slug = pathname.split("/").filter(Boolean).pop() || "";
  const words = slug.split(/[-_]/).filter(Boolean).length;
  let p = 0;
  if (/\/(category|kategori|tag|page|author|search)\//i.test(pathname) || /[?&]page=/.test(url)) p -= 5;
  if (/^(daftar|jadwal|tips|panduan|inspirasi|info|kumpulan|list)-/i.test(slug)) p -= 3;
  if (words >= 3) p += 2;
  if (words >= 5) p += 1;
  if (/20\d\d/.test(slug)) p += 2;
  if (anchor.length >= 30) p += 2;
  if (/dibuka|pendaftaran|deadline|batch|gelombang|open registration|call for/i.test(anchor)) p += 2;
  if (NEWS_TITLE_RE.test(anchor) || /\/(berita|news|prestasi|liputan)\//i.test(pathname)) p -= 4;
  if (/intern|magang|pemagangan|\bojt\b/i.test(`${anchor} ${pathname}`)) p += 3;
  if (/\/(kontak|contact|about|tentang|faq|privacy|kebijakan|login|register|daftar-akun)\b/i.test(pathname)) p -= 6;
  return p;
}

async function crawlSource(src, results, seenResults, fetched, stats, signal) {
  const host = bareHost(src.url);
  const queue = [{ url: src.url, prio: Infinity }];
  const queued = new Set([src.url]);
  const budget = src.discovered ? PAGES_PER_DISCOVERED : PAGES_PER_DOMAIN;
  let pages = 0;

  // Posting terbaru dari sitemap.xml (beranda sering hanya berisi "unggulan" lama)
  if (src.sitemap) {
    try {
      const match = src.category === "magang" ? /magang|intern|lowongan/i : null;
      const urls = await recentFromSitemap(new URL(src.url).origin, UA, { limit: budget * 2, match, signal });
      urls.forEach((u, i) => {
        const full = normalize(u);
        if (!full || queued.has(full) || SKIP_EXT.test(new URL(full).pathname)) return;
        queued.add(full);
        queue.push({ url: full, prio: 10 - i / 100, fromSitemap: true });
      });
    } catch (e) {
      console.log(`\n[Sitemap] ${src.url}: ${e.message}`);
    }
  }

  while (
    !signal?.aborted &&
    queue.length &&
    pages < budget &&
    results.length < MAX_RESULTS
  ) {
    queue.sort((a, b) => b.prio - a.prio);
    const { url, fromSitemap } = queue.shift();
    if (fetched.has(url)) continue;
    fetched.add(url);

    if (!(await allowedByRobots(url, signal)) || signal?.aborted) continue;
    const html = await fetchHtml(url, signal);
    pages++;
    await sleep(DELAY_MS, undefined, { signal });
    if (!html) continue;

    const $ = cheerio.load(html);
    const title = $("h1").first().text().trim() || $("title").text().trim();
    const desc = $('meta[name="description"]').attr("content") || "";
    const paras = $("p")
      .slice(0, 5)
      .map((_, el) => $(el).text().trim())
      .get()
      .join(" ");
    const text = `${title} ${desc} ${paras}`;

    if (SPAM.test(text) || SPAM.test(url)) return pages;

    // Halaman dari sitemap / sumber bawaan sering tidak memuat kata kunci di URL
    // (mis. infolomba.id/info-tfest-2026-2208) → pakai kategori sumbernya
    const category =
      classify(`${title} ${url}`) || classify(text) || (fromSitemap || !src.discovered ? src.category : null);

    // Ekstraksi AI → Supabase (halaman listing otomatis dibuang oleh LLM)
    if (category && AI_ENABLED) {
      try {
        await processPage(url, html, stats, signal);
      } catch (e) {
        signal?.throwIfAborted();
        stats.errors++;
        console.log(`\n[AI] Gagal ${url}: ${e.status || ""} ${e.message}`);
      }
    }

    if (category && title.length > 5 && !seenResults.has(url)) {
      seenResults.add(url);
      results.push({
        category,
        title,
        url,
        snippet: (desc || paras).slice(0, 250) || "Tidak ada deskripsi",
        time: new Date().toISOString(),
      });
    }

    // Ikuti hanya link satu domain yang relevan (lomba/beasiswa/magang)
    $("a[href]").each((_, el) => {
      let full;
      try {
        full = normalize(new URL($(el).attr("href"), url).href);
      } catch {
        return;
      }
      if (!full) return;
      const u = new URL(full);
      if (!/^https?:$/.test(u.protocol) || bareHost(u.host) !== host) return;
      if (SKIP_EXT.test(u.pathname) || fetched.has(full) || queued.has(full)) return;
      const anchor = $(el).text().replace(/\s+/g, " ").trim();
      if (classify(`${anchor} ${full}`)) {
        queued.add(full);
        queue.push({ url: full, prio: linkPriority(full, anchor) });
      }
    });
  }
  return pages;
}

// ---------- Siklus utama ----------
let running = false;
let lastResults = [];
let lastRun = null;

async function runCycle() {
  if (running) return;
  running = true;
  const spinner = ora("Mencari sumber otomatis...").start();
  const startedAt = new Date().toISOString();
  const stats = newStats();
  let note = null;
  let summary = null;
  let logged = false;
  let fatal = false;
  const signal = IS_VERCEL ? AbortSignal.timeout(VERCEL_CRAWL_BUDGET_MS) : undefined;
  const results = [];
  live = { startedAt, stats, results };

  try {
    const discoverySignal = signal ? AbortSignal.any([signal, AbortSignal.timeout(18_000)]) : undefined;
    let sources = await discover(discoverySignal);
    if (IS_VERCEL && sources.length) {
      const startedMs = Date.parse(startedAt);
      const start = (Math.floor(startedMs / 600_000) + Math.floor(startedMs / 86_400_000)) % sources.length;
      sources = [...sources.slice(start), ...sources.slice(0, start)];
    }
    spinner.text = `Ditemukan ${sources.length} sumber, mulai merayap...`;

    const seenResults = new Set();
    const fetched = new Set();

    const catCap = Math.ceil(MAX_RESULTS / 3);
    const catPages = { lomba: 0, beasiswa: 0, magang: 0 };
    clearSitemapCache();
    robotsCache.clear();

    for (const src of sources) {
      if (signal?.aborted || results.length >= MAX_RESULTS) break;
      if ((catPages[src.category] || 0) >= catCap) continue;
      spinner.text = `Merayap: ${src.url} (${results.length}/${MAX_RESULTS}, AI tersimpan: ${stats.extracted})`;
      const before = stats.extracted;
      try {
        const pages = await crawlSource(src, results, seenResults, fetched, stats, signal);
        catPages[src.category] = (catPages[src.category] || 0) + pages;
      } catch (error) {
        if (signal?.aborted) break;
        throw error;
      }
      if (!IS_VERCEL) {
        try {
          recordSource(src, stats.extracted - before);
        } catch (error) {
          console.log(`\n[Sources] Gagal menyimpan: ${error.message}`);
        }
      }
    }

    const expired = await expireOld().catch((e) => {
      stats.errors++;
      console.warn(`\n[DB] Gagal menandai peluang kedaluwarsa: ${e.message}`);
      return null;
    });
    note = expired === null ? "expire_failed" : `expired=${expired}`;
    if (signal?.aborted) note += "; time_budget_reached";
    lastStats = stats;

    lastResults = results;
    lastRun = new Date().toISOString();

    if (!IS_VERCEL) saveLocalResults(results);

    summary = `${results.length} hasil crawl. ${stats.extracted} tersimpan di Supabase, ${stats.skipped} dilewati, ${stats.errors} error.`;
  } catch (e) {
    fatal = true;
    stats.errors++;
    note = `fatal: ${e.message}`;
    spinner.fail(`Error: ${e.message}`);
  } finally {
    logged = await logRun(startedAt, stats, note).then(
      () => true,
      (error) => {
        console.warn(`\n[DB] Gagal mencatat scrape_runs: ${error.message}`);
        return false;
      },
    );
    if (summary) {
      if (!logged) spinner.warn(`Selesai sebagian: ${summary} Riwayat siklus gagal ditulis.`);
      else if (stats.errors || signal?.aborted) spinner.warn(`Selesai sebagian: ${summary} (${note})`);
      else if (!lastResults.length) spinner.warn("Tidak ada hasil crawl.");
      else spinner.succeed(`Selesai: ${summary}`);
    }
    running = false;
  }
  const status = stats.errors || signal?.aborted ? "partial" : "completed";
  return { startedAt, stats, status: fatal || !logged ? "failed" : status };
}

function saveLocalResults(results) {
  const text = results
    .map(
      (r, i) =>
        `--- [${i + 1}] ${r.category.toUpperCase()} ---\n` +
        `Judul: ${r.title}\nURL: ${r.url}\nWaktu: ${r.time}\nCuplikan: ${r.snippet}\n\n`,
    )
    .join("");
  fs.writeFileSync(path.join(__dirname, "results.txt"), text, "utf-8");
  fs.writeFileSync(path.join(__dirname, "results.json"), JSON.stringify(results, null, 2), "utf-8");
}

let lastStats = null;
let live = null; // progres siklus yang sedang berjalan

const UUID_RE = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const VALID_CATEGORIES = new Set(["lomba", "magang", "beasiswa"]);
const ALLOWED_ORIGINS = new Set(
  (process.env.CORS_ORIGIN || "http://localhost:3000")
    .split(",")
    .map((o) => o.trim())
    .filter((o) => o && o !== "*"),
);

function hasValidAdminSecret(req) {
  const expected = process.env.SCRAPER_ADMIN_SECRET;
  const provided = req.headers["x-scraper-secret"];
  if (!expected || typeof provided !== "string") return false;
  const expectedBuf = Buffer.from(expected, "utf8");
  const providedBuf = Buffer.from(provided, "utf8");
  if (expectedBuf.length !== providedBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, providedBuf);
}

function requireAdmin(req, res) {
  if (!process.env.SCRAPER_ADMIN_SECRET) {
    res.status(503).json({ error: "Endpoint admin tidak aktif" });
    return false;
  }
  if (!hasValidAdminSecret(req)) {
    res.status(401).json({ error: "Akses ditolak" });
    return false;
  }
  return true;
}

async function requireUser(req, res) {
  const token = (req.headers.authorization || "").replace(/^Bearer\s+/i, "");
  if (!token) {
    res.status(401).json({ error: "Butuh header Authorization: Bearer <access_token>" });
    return null;
  }
  const { data, error } = await sb.auth.getUser(token);
  if (error || !data?.user) {
    res.status(401).json({ error: "Token tidak valid" });
    return null;
  }
  return data.user;
}

// ─── Jadwal & scrape manual ──────────────────────────────────────────────────
async function cronTick(source) {
  if (!sb) return { ran: false, reason: "no_supabase" };
  if (running) return { ran: false, reason: "running" };
  const claim = await claimScheduledRun(sb);
  if (!claim.run) {
    if (claim.reason?.startsWith("settings") || claim.reason?.startsWith("claim")) {
      console.error(`[Cron] Tick ${source} gagal membaca jadwal (sudah jalankan migrasi 010?): ${claim.reason}`);
    }
    return { ran: false, ...claim };
  }
  console.log(`[Cron] Tick ${source}: jadwal jatuh tempo, mulai siklus (berikutnya ${claim.next_run_at}).`);
  const run = await runCycle();
  return { ran: true, next_run_at: claim.next_run_at, run };
}

async function runScrapeNow() {
  if (running) return { status: 409, body: { error: "Scraper masih berjalan" } };
  if (AI_ENABLED && !process.env.GEMINI_API_KEY) {
    return { status: 503, body: { error: "GEMINI_API_KEY belum dikonfigurasi." } };
  }
  await markManualRun(sb).catch((e) => console.error("[Admin] Gagal memperbarui jadwal:", e?.message));
  if (!IS_VERCEL) {
    void runCycle();
    return { status: 202, body: { message: "Scraper dimulai di latar belakang. Muat ulang halaman untuk melihat riwayat." } };
  }
  const run = await runCycle();
  return { status: run?.status === "failed" ? 500 : 200, body: run || {} };
}

// ─── Admin dashboard ──────────────────────────────────────────────────────────
app.use("/admin", createAdminRouter({ runScrapeNow, isRunning: () => running }));

app.use(express.json({ limit: "64kb" }));
app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (origin && ALLOWED_ORIGINS.has(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
  }
  res.setHeader("Access-Control-Allow-Headers", "Authorization, Content-Type, X-Scraper-Secret");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  if (req.method === "OPTIONS") return res.sendStatus(204);
  next();
});

app.use((req, res, next) => {
  if (!sb) return res.status(503).json({ status: "unavailable", error: "Konfigurasi Supabase scraper belum valid." });
  next();
});

app.get("/", (req, res) => {
  if (req.headers.accept?.includes("text/html")) {
    return res.redirect("/admin");
  }
  const basic = { status: running ? "crawling" : "idle", lastRun };
  if (!hasValidAdminSecret(req)) {
    return res.json(basic);
  }
  res.json({
    ...basic,
    total: lastResults.length,
    ai: { enabled: AI_ENABLED, models: MODEL, lastModelUsed, embeddings: embeddingsEnabled(), lastStats },
    progress:
      running && live
        ? {
            startedAt: live.startedAt,
            elapsedSec: Math.round((Date.now() - new Date(live.startedAt)) / 1000),
            crawled: live.results.length,
            maxResults: MAX_RESULTS,
            ...live.stats,
          }
        : null,
    schedule: IS_VERCEL ? "external tick → scraper_settings" : `tick ${CRON_TICK} → scraper_settings`,
  });
});

// Frontend: panggil dengan path CV aktif di bucket privat.
app.post("/cv/parse", async (req, res) => {
  const user = await requireUser(req, res);
  if (!user) return;
  if (req.body?.cvPath !== undefined && !isUserCvPath(user.id, req.body.cvPath)) {
    return res.status(400).json({ error: "Path CV tidak valid" });
  }
  try {
    const { data: profile, error } = await sb.from("profiles")
      .select("cv_path").eq("id", user.id).maybeSingle();
    if (error) throw error;
    const cvPath = profile?.cv_path;
    if (!cvPath || !isUserCvPath(user.id, cvPath) || (req.body?.cvPath && req.body.cvPath !== cvPath)) {
      return res.status(404).json({ error: "CV sudah diganti atau dihapus." });
    }
    const cv = await processCv(user.id, cvPath, { preserveSkills: req.body?.preserveSkills === true });
    if (!cv) return res.status(422).json({ error: "CV tidak dapat diproses" });
    res.json(cv);
  } catch (e) {
    if (e instanceof CvValidationError) {
      return res.status(422).json({ error: e.message });
    }
    console.error("[CV] Gagal memproses CV:", e);
    res.status(500).json({ error: "Gagal memproses CV" });
  }
});

app.post("/profile/refresh", async (req, res) => {
  const user = await requireUser(req, res);
  if (!user) return;
  try {
    if (!embeddingsEnabled()) {
      return res.status(503).json({ error: "Embedding profil belum aktif di scraper." });
    }
    if (!(await refreshProfileEmbedding(user.id))) {
      return res.status(503).json({ error: "Embedding profil belum berhasil dibuat. Coba lagi." });
    }
    res.json({ embedded: true });
  } catch (e) {
    console.error("[Profile] Gagal memperbarui embedding:", e);
    res.status(500).json({ error: "Gagal memperbarui embedding profil" });
  }
});

app.get("/results", async (req, res) => {
  if (!requireAdmin(req, res)) return;
  const { category, all } = req.query;
  if (category && (typeof category !== "string" || !VALID_CATEGORIES.has(category))) {
    return res.status(400).json({ error: "Kategori tidak valid" });
  }
  let q = sb
    .from("opportunities")
    .select("id,category,title,organizer,deadline,domains,summary,official_url,source_url,registration_url,status,updated_at")
    .order("updated_at", { ascending: false })
    .limit(500);
  if (!all) q = q.eq("status", "active");
  if (category) q = q.eq("category", category);
  const { data, error } = await q;
  if (error) {
    console.error("[Results] DB error:", error);
    return res.status(500).json({ error: "Gagal memuat daftar peluang" });
  }
  res.json(data.map(withLinks));
});

app.get("/opportunities/:id", async (req, res) => {
  if (!requireAdmin(req, res)) return;
  if (!UUID_RE.test(req.params.id)) {
    return res.status(400).json({ error: "ID peluang tidak valid" });
  }
  const { data, error } = await sb
    .from("opportunities")
    .select(
      "id,category,title,organizer,deadline,domains,tags,eligible_levels,eligible_majors,is_general,requirements,summary,registration_url,official_url,source_url,status,scraped_at,updated_at," +
        "min_semester,max_semester,experience_expected,location,work_system,compensation,scope,benefits",
    )
    .eq("id", req.params.id)
    .maybeSingle();
  if (error) {
    console.error("[Opportunity] DB error:", error);
    return res.status(500).json({ error: "Gagal memuat detail peluang" });
  }
  if (!data) return res.status(404).json({ error: "Tidak ditemukan" });
  res.json(withLinks(data));
});

function withLinks(o) {
  return { ...o, url: o.official_url || o.source_url || o.registration_url, time: o.updated_at };
}

app.get("/results/raw", (req, res) => {
  if (!requireAdmin(req, res)) return;
  const { category } = req.query;
  res.json(category ? lastResults.filter((r) => r.category === category) : lastResults);
});

// Pemicu jadwal eksternal (Vercel Cron / GitHub Actions / cron-job.org), idealnya tiap 15–60 menit.
// Auth: header `Authorization: Bearer $CRON_SECRET` (format Vercel Cron) atau `X-Scraper-Secret`.
function hasValidCronSecret(req) {
  const expected = process.env.CRON_SECRET;
  const provided = (req.headers.authorization || "").replace(/^Bearer\s+/i, "");
  if (!expected || !provided) return false;
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(provided, "utf8");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

app.all("/cron/tick", async (req, res) => {
  if (!["GET", "POST"].includes(req.method)) return res.sendStatus(405);
  if (!hasValidCronSecret(req) && !hasValidAdminSecret(req)) return res.status(401).json({ error: "Akses ditolak" });
  const result = await cronTick("external");
  res.status(result.run?.status === "failed" ? 500 : 200).json(result);
});

async function triggerRun(_req, res) {
  if (running) return res.status(IS_VERCEL ? 409 : 200).json({ message: "Masih berjalan" });
  if (!IS_VERCEL) {
    void runCycle();
    return res.json({ message: "Crawler dimulai" });
  }

  if (AI_ENABLED && !process.env.GEMINI_API_KEY) {
    return res.status(503).json({ error: "GEMINI_API_KEY belum dikonfigurasi." });
  }
  const run = await runCycle();
  return res.status(run.status === "failed" ? 500 : 200).json(run);
}

app.post("/run", async (req, res) => {
  if (!requireAdmin(req, res)) return;
  triggerRun(req, res);
});
registerAdmin(app, { sb, run: triggerRun });

export default app;

if (!IS_VERCEL && process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  startServer();
}

function startServer() {
  const server = app.listen(PORT, process.env.SCRAPER_HOST || "127.0.0.1", () => {
    console.log(`Server: http://localhost:${PORT}`);
    if (!process.env.GEMINI_API_KEY)
      console.log("[Config] GEMINI_API_KEY belum diisi di raihhub/.env.local: ekstraksi AI akan gagal.");
    console.log(`[Cron] Tick "${CRON_TICK}" → interval dari panel admin, model ${MODEL.join(" → ")}`);

    if (!sb) return;
    // Saat start hanya jalan bila jadwal memang jatuh tempo (bukan scrape tiap restart).
    if (process.env.RUN_ON_START !== "false") void cronTick("start");
    if (process.env.SCRAPER_CRON_ENABLED !== "false") {
      cron.schedule(CRON_TICK, () => void cronTick("local"), { timezone: "Asia/Jakarta" });
    }
  });

  for (const signal of ["SIGINT", "SIGTERM"]) {
    process.on(signal, () => {
      server.close(() => process.exit(0));
    });
  }
}

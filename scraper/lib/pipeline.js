import { sb } from "./supabase.js";
import { cleanHtml, extractOpportunity, parseCv, NEWS_TITLE_RE } from "./extract.js";
import { embed } from "./embed.js";
import { assertValidPdfBuffer, CvValidationError, isUserCvPath } from "./cv-guard.js";
import { bareHost, escapeIlike, isDuplicateOpportunity, todayInJakarta } from "./opportunity-utils.js";

const OPEN_CALL_RE = /pendaftaran|dibuka|open registration|open recruitment|call for|deadline|batas akhir|lowongan|syarat|cara daftar/i;
export { CvValidationError, isUserCvPath };

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function officialUrl(u, sourceUrl) {
  const v = validUrl(u);
  if (!v) return null;
  return bareHost(v) === bareHost(sourceUrl) ? null : v;
}

function validUrl(u) {
  try {
    return u && /^https?:$/.test(new URL(u).protocol) ? u : null;
  } catch {
    return null;
  }
}

export function newStats() {
  return { pages: 0, extracted: 0, skipped: 0, errors: 0, removed: 0, reasons: {} };
}

function skip(stats, reason) {
  stats.skipped++;
  stats.reasons[reason] = (stats.reasons[reason] || 0) + 1;
  return null;
}

// Halaman yang dulu tersimpan tapi sekarang dinilai bukan peluang → hapus dari DB
async function removeIfExists(url, existing, stats) {
  if (!existing) return;
  const { error } = await sb.from("opportunities").delete().eq("source_url", url);
  if (!error) stats.removed++;
}

export async function processPage(url, html, stats, signal) {
  signal?.throwIfAborted();
  stats.pages++;
  const { title, text, links, hash } = cleanHtml(html, url);

  if (text.length < 300) return skip(stats, "teks_pendek");

  const { data: existing, error: selErr } = await sb
    .from("opportunities")
    .select("content_hash")
    .eq("source_url", url)
    .maybeSingle();
  if (selErr) throw selErr;

  if (NEWS_TITLE_RE.test(title) && !OPEN_CALL_RE.test(title)) {
    await removeIfExists(url, existing, stats);
    return skip(stats, "berita_prestasi");
  }

  if (existing?.content_hash === hash) return skip(stats, "tidak_berubah");

  const result = await extractOpportunity({ url, text, links, signal });
  signal?.throwIfAborted();
  if (!result.ok) {
    await removeIfExists(url, existing, stats);
    return skip(stats, result.reason);
  }
  const opp = result.data;

  const today = todayInJakarta();
  const currentYear = Number(today.slice(0, 4));
  const years = `${url} ${opp.title}`.match(/20\d{2}/g)?.map(Number) || [];
  const stale =
    (DATE_RE.test(opp.deadline ?? "") && opp.deadline < today) ||
    (!opp.deadline && years.length > 0 && Math.max(...years) < currentYear);
  if (stale) {
    await removeIfExists(url, existing, stats);
    return skip(stats, "kedaluwarsa");
  }

  const levels = opp.eligible_levels || [];
  if (
    levels.length === 0 &&
    /\b(beasiswa|sekolah|masuk|pendaftaran)\s+(sd|smp|sma|smk|mts|ma)\b|\blulusan\s+(sd|smp|mts)\b|\bsiswa\s+(sd|smp|sma|smk)\b/i.test(
      `${opp.title} ${opp.requirements.join(" ")}`,
    ) &&
    !/mahasiswa|kuliah|perguruan tinggi|\bs1\b|diploma|sarjana/i.test(opp.title)
  ) {
    await removeIfExists(url, existing, stats);
    return skip(stats, "bukan_mahasiswa");
  }

  const { data: dupCandidates, error: dupErr } = await sb
    .from("opportunities")
    .select("id, title, organizer, category")
    .eq("category", opp.category)
    .ilike("title", escapeIlike(opp.title))
    .neq("source_url", url)
    .limit(10);
  if (dupErr) throw dupErr;
  if (isDuplicateOpportunity(opp, dupCandidates)) {
    await removeIfExists(url, existing, stats);
    return skip(stats, "duplikat");
  }

  const [embedding] = await embed([
    `${opp.title}. Kategori: ${opp.category}. Bidang: ${opp.domains.join(", ")}. ` +
      `Tag: ${opp.tags.join(", ")}. ${opp.summary}`,
  ], "document", signal);
  signal?.throwIfAborted();

  const { page_type, has_registration_info, ...fields } = opp;
  const semesterRangeValid =
    fields.min_semester == null || fields.max_semester == null || fields.min_semester <= fields.max_semester;
  const row = {
    ...fields,
    min_semester: semesterRangeValid ? fields.min_semester : null,
    max_semester: semesterRangeValid ? fields.max_semester : null,
    tags: [...new Set(fields.tags.map((t) => t.toLowerCase().trim()).filter(Boolean))],
    deadline: DATE_RE.test(fields.deadline ?? "") ? fields.deadline : null,
    registration_url: validUrl(fields.registration_url),
    official_url: officialUrl(fields.official_url, url),
    source_url: url,
    content_hash: hash,
    embedding,
    status: "active",
    scraped_at: new Date().toISOString(),
  };

  const { error } = await sb.from("opportunities").upsert(row, { onConflict: "source_url" });
  if (error) throw error;
  stats.extracted++;
  return row;
}

export async function expireOld() {
  const { data, error } = await sb.rpc("expire_opportunities");
  if (error) throw error;
  return data;
}

export async function logRun(startedAt, stats, note) {
  const { error } = await sb.from("scrape_runs").insert({
    started_at: startedAt,
    finished_at: new Date().toISOString(),
    pages: stats.pages,
    extracted: stats.extracted,
    skipped: stats.skipped,
    errors: stats.errors,
    removed: stats.removed,
    reasons: stats.reasons,
    note,
  });
  if (error) throw error;
}

export async function processCv(userId, cvPath, { preserveSkills = false } = {}) {
  if (!isUserCvPath(userId, cvPath)) {
    throw new CvValidationError("Path CV tidak valid.");
  }

  const { data: file, error: dlErr } = await sb.storage.from("cv").download(cvPath);
  if (dlErr) throw dlErr;
  const pdfBuffer = Buffer.from(await file.arrayBuffer());
  assertValidPdfBuffer(pdfBuffer);

  const cv = await parseCv(pdfBuffer);
  if (!cv) return null;

  const cvSkills = [...new Set(cv.skills.map((s) => s.toLowerCase().trim()).filter(Boolean))];
  const { data: updated, error } = await sb
    .from("profiles")
    .update({
      ...(preserveSkills ? {} : { cv_skills: cvSkills }),
      cv_domains: cv.domains,
      cv_summary: cv.summary,
      embedding: null,
    })
    .eq("id", userId)
    .eq("cv_path", cvPath)
    .select("id")
    .maybeSingle();
  if (error) throw error;
  if (!updated) throw new Error("CV sudah diganti atau dihapus.");

  await refreshProfileEmbedding(userId);
  return cv;
}

const PROFILE_COLUMNS = "major, level, semester, interests, goals, preferred_categories, skills, experiences, cv_skills, cv_summary, updated_at";

const CATEGORY_EMBED_LABELS = { beasiswa: "beasiswa", magang: "magang", lomba: "kompetisi" };
const normalizeEmbeddingText = (value) => String(value ?? "").trim().replace(/\s+/g, " ").toLowerCase();
const sortedEmbeddingTerms = (values) => [...new Set(values.map(normalizeEmbeddingText).filter(Boolean))].sort();

/** Isian yang sama menghasilkan teks yang sama meski urutan pemilihannya berbeda. */
export function profileText(p) {
  const categories = sortedEmbeddingTerms(
    (p.preferred_categories || []).map((c) => CATEGORY_EMBED_LABELS[normalizeEmbeddingText(c)] || c),
  );
  const interests = sortedEmbeddingTerms(p.interests || []);
  const goals = sortedEmbeddingTerms(p.goals || []);
  const manualSkills = (p.skills || [])
    .filter((s) => (typeof s === "string" ? s : s?.name))
    .map((s) => {
      if (typeof s === "string") return normalizeEmbeddingText(s);
      const name = normalizeEmbeddingText(s.name);
      const level = normalizeEmbeddingText(s.level);
      return level ? `${name} (${level})` : name;
    });
  const manualNames = new Set(
    (p.skills || []).map((s) => normalizeEmbeddingText(typeof s === "string" ? s : s?.name)).filter(Boolean),
  );
  const cvOnlySkills = (p.cv_skills || [])
    .map(normalizeEmbeddingText)
    .filter((s) => s && !manualNames.has(s));
  const skills = [...new Set([...manualSkills, ...cvOnlySkills])].sort();
  const experiences = sortedEmbeddingTerms((p.experiences || []).map((e) =>
    [e?.kind, e?.title, e?.description].map(normalizeEmbeddingText).filter(Boolean).join(": "),
  ));
  return [
    `Jurusan ${normalizeEmbeddingText(p.major)}${p.level ? ` (${normalizeEmbeddingText(p.level)})` : ""}${p.semester ? `, semester ${p.semester}` : ""}.`,
    categories.length ? `Kategori dicari: ${categories.join(", ")}.` : "",
    interests.length ? `Minat: ${interests.join(", ")}.` : "",
    goals.length ? `Tujuan: ${goals.join(", ")}.` : "",
    skills.length ? `Keahlian: ${skills.join(", ")}.` : "",
    experiences.length ? `Pengalaman: ${experiences.join("; ")}.` : "",
    normalizeEmbeddingText(p.cv_summary),
  ]
    .filter(Boolean)
    .join(" ");
}

async function readEmbeddingProfile(userId) {
  const { data, error } = await sb.from("profiles").select(PROFILE_COLUMNS).eq("id", userId).single();
  if (error) throw error;
  return data;
}

async function writeProfileEmbedding(userId, updatedAt, embedding) {
  const { data, error } = await sb.from("profiles").update({ embedding })
    .eq("id", userId)
    .eq("updated_at", updatedAt)
    .select("id")
    .maybeSingle();
  if (error) throw error;
  return Boolean(data);
}

/** Buat/perbarui embedding profil dari biodata (+ hasil CV bila ada). */
export async function refreshProfileEmbedding(userId) {
  const profile = await readEmbeddingProfile(userId);
  const text = profileText(profile);
  const [embedding] = await embed([text], "query");
  if (!embedding) return false;

  if (await writeProfileEmbedding(userId, profile.updated_at, embedding)) return true;

  // Misalnya notifikasi dibaca ketika Gemini bekerja, tetapi input embedding tetap sama.
  const latest = await readEmbeddingProfile(userId);
  if (profileText(latest) !== text) return false;
  return writeProfileEmbedding(userId, latest.updated_at, embedding);
}

import "server-only";
import "./env.js";

const SCRAPER_URL = (process.env.SCRAPER_URL || "http://127.0.0.1:5001").replace(/\/+$/, "");

/** Panggil endpoint scraper atas nama user (scraper memverifikasi JWT-nya sendiri). */
async function call(path, accessToken, body, timeoutMs) {
  try {
    const res = await fetch(`${SCRAPER_URL}${path}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
      body: JSON.stringify(body ?? {}),
      signal: AbortSignal.timeout(timeoutMs),
      cache: "no-store",
    });
    const json = await res.json().catch(() => ({}));
    return res.ok ? { ok: true, value: json } : { ok: false, error: json.error || `HTTP ${res.status}` };
  } catch (e) {
    return { ok: false, error: e?.name === "TimeoutError" ? "scraper tidak merespons" : "scraper tidak berjalan" };
  }
}

export const refreshProfileEmbedding = (accessToken) => call("/profile/refresh", accessToken, {}, 15_000);

export const parseCv = (accessToken, cvPath, { preserveSkills = false } = {}) =>
  call("/cv/parse", accessToken, { cvPath, preserveSkills }, 120_000);

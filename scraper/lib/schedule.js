// Jadwal scrape yang diatur dari panel admin (tabel scraper_settings, baris id = 1).
// Pemicu ("tick") datang tiap 15 menit dari node-cron lokal atau pemicu eksternal di Vercel;
// tick hanya menjalankan siklus bila cron aktif dan next_run_at sudah lewat.

export const ALLOWED_INTERVALS = Object.freeze([3, 6, 12, 18, 24]);
export const DEFAULT_INTERVAL_HOURS = 12;
const HOUR_MS = 3_600_000;
// Tick pg_cron jatuh tepat di jam (mis. 12.00.00) sedangkan next_run_at = mulai run lalu + interval
// (mis. 12.00.04). Toleransi 10 menit mencegah run "terlewat" satu putaran penuh.
export const DUE_GRACE_MS = 10 * 60_000;

export function nextRunAt(intervalHours, from = new Date()) {
  return new Date(from.getTime() + intervalHours * HOUR_MS);
}

/** Pure: apakah tick ini harus menjalankan scrape? */
export function isDue(settings, now = new Date(), graceMs = DUE_GRACE_MS) {
  if (!settings?.cron_enabled) return false;
  if (!settings.next_run_at) return true;
  return new Date(settings.next_run_at).getTime() <= now.getTime() + graceMs;
}

/**
 * Next run saat interval diganti: dihitung dari last_run_at agar mengganti 12→3 jam langsung
 * berlaku; bila hasilnya sudah lewat, jadwalkan secepatnya (tick berikutnya).
 */
export function rescheduleFrom(lastRunAt, intervalHours, now = new Date()) {
  const base = lastRunAt ? new Date(lastRunAt) : now;
  const next = nextRunAt(intervalHours, base);
  return next.getTime() < now.getTime() ? now : next;
}

export async function readSettings(sb) {
  const { data, error } = await sb
    .from("scraper_settings")
    .select("interval_hours, cron_enabled, last_run_at, next_run_at")
    .eq("id", 1)
    .maybeSingle();
  if (error) return { error };
  return { settings: data || { interval_hours: DEFAULT_INTERVAL_HOURS, cron_enabled: true, next_run_at: null } };
}

/**
 * Klaim jadwal secara atomik (update bersyarat pada next_run_at lama) supaya dua instance
 * yang tick bersamaan tidak menjalankan scrape ganda.
 * @returns {Promise<{run: boolean, reason?: string, next_run_at?: string}>}
 */
export async function claimScheduledRun(sb, now = new Date()) {
  const { settings, error } = await readSettings(sb);
  if (error) return { run: false, reason: `settings: ${error.message}` };
  if (!settings.cron_enabled) return { run: false, reason: "disabled" };
  if (!isDue(settings, now)) return { run: false, reason: "not_due", next_run_at: settings.next_run_at };

  const next = nextRunAt(settings.interval_hours || DEFAULT_INTERVAL_HOURS, now).toISOString();
  let query = sb.from("scraper_settings").update({ last_run_at: now.toISOString(), next_run_at: next }).eq("id", 1);
  query = settings.next_run_at ? query.eq("next_run_at", settings.next_run_at) : query.is("next_run_at", null);
  const { data, error: claimError } = await query.select("id");
  if (claimError) return { run: false, reason: `claim: ${claimError.message}` };
  if (!data?.length) return { run: false, reason: "claimed_elsewhere" };
  return { run: true, next_run_at: next };
}

/** Scrape manual ("Scrap sekarang"): geser jadwal otomatis agar tidak langsung jalan lagi. */
export async function markManualRun(sb, now = new Date()) {
  const { settings } = await readSettings(sb);
  const interval = settings?.interval_hours || DEFAULT_INTERVAL_HOURS;
  await sb
    .from("scraper_settings")
    .update({ last_run_at: now.toISOString(), next_run_at: nextRunAt(interval, now).toISOString() })
    .eq("id", 1);
}

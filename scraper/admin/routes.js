import { createClient } from "@supabase/supabase-js";
import { fileURLToPath } from "node:url";

const accountIds = new Set(
  (process.env.SCRAPER_ADMIN_USER_IDS || "").split(",").map((id) => id.trim().toLowerCase()).filter(Boolean),
);
const publishableKey = process.env.SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY;

export function registerAdmin(app, { sb, run }) {
  app.use("/admin", (_req, res, next) => {
    res.set({
      "Cache-Control": "private, no-store",
      "Content-Security-Policy": "default-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer",
    });
    next();
  });

  app.get("/admin", (_req, res) => res.sendFile(fileURLToPath(new URL("./index.html", import.meta.url))));
  app.get("/admin/ui.js", (_req, res) => res.sendFile(fileURLToPath(new URL("./ui.js", import.meta.url))));
  app.get("/admin/style.css", (_req, res) => res.sendFile(fileURLToPath(new URL("./style.css", import.meta.url))));

  app.post("/admin/login", async (req, res) => {
    if (!accountIds.size || !publishableKey) {
      return res.status(503).json({ error: "Akses admin belum dikonfigurasi." });
    }
    const { email, password } = req.body || {};
    if (typeof email !== "string" || typeof password !== "string" || email.length > 254 || password.length > 128) {
      return res.status(400).json({ error: "Periksa email dan kata sandi." });
    }
    const client = createClient(process.env.SUPABASE_URL, publishableKey, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });
    const { data, error } = await client.auth.signInWithPassword({ email, password });
    if (error || !data?.session || !accountIds.has(data.user.id)) {
      return res.status(401).json({ error: "Akun atau kata sandi tidak valid untuk panel admin." });
    }
    return res.json({ token: data.session.access_token });
  });

  app.use("/admin/api", async (req, res, next) => {
    const token = /^Bearer (\S+)$/i.exec(req.headers.authorization || "")?.[1];
    if (!token) return res.status(401).json({ error: "Masuk sebagai admin." });
    const { data, error } = await sb.auth.getUser(token);
    if (error || !data?.user) return res.status(401).json({ error: "Sesi berakhir. Silakan masuk lagi." });
    if (!accountIds.has(data.user.id)) return res.status(403).json({ error: "Akses admin ditolak." });
    next();
  });

  app.get("/admin/api/overview", async (_req, res) => {
    const { data, error } = await sb.rpc("scraper_admin_overview");
    if (error) {
      console.error("[Admin] Overview:", error.code);
      return res.status(503).json({ error: "Statistik belum tersedia. Periksa migrasi panel admin." });
    }
    return res.json(data);
  });

  app.put("/admin/api/schedule", async (req, res) => {
    const time = typeof req.body?.time === "string" && /^([01]\d|2[0-3]):([0-5]\d)$/.exec(req.body.time);
    if (!time) return res.status(400).json({ error: "Masukkan waktu WIB yang valid." });
    const { data, error } = await sb.rpc("scraper_admin_set_schedule", { p_hour: Number(time[1]), p_minute: Number(time[2]) });
    if (error) {
      console.error("[Admin] Schedule:", error.code);
      return res.status(503).json({ error: "Jadwal gagal disimpan. Periksa job Supabase Cron." });
    }
    return res.json({ schedule: data });
  });

  app.post("/admin/api/run", run);
}

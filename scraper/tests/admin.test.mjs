import assert from "node:assert/strict";
import { once } from "node:events";
import test from "node:test";
import express from "express";

process.env.ADMIN_SESSION_SECRET = "test-secret-minimal-enam-belas-karakter";
process.env.MAIN_WEB_URL = "http://web.test";

const { createAdminRouter } = await import("../lib/admin-router.js");
const { createSessionValue, readSessionValue } = await import("../lib/admin-auth.js");
const { esc } = await import("../lib/admin-ui.js");
const { isDue, rescheduleFrom, nextRunAt, ALLOWED_INTERVALS } = await import("../lib/schedule.js");
const { niceMax, lineChart } = await import("../lib/admin-charts.js");

const UID = "3f1c2b4a-1111-4222-8333-944455556666";

test("panel: tamu dialihkan ke web utama, API terkunci, CSP ketat, aset statis tersedia", async (t) => {
  let ran = false;
  const app = express();
  app.use("/admin", createAdminRouter({ runScrapeNow: async () => ((ran = true), { status: 200, body: {} }), isRunning: () => false }));
  const server = app.listen(0, "127.0.0.1");
  t.after(() => server.close());
  await once(server, "listening");
  const base = `http://127.0.0.1:${server.address().port}`;

  const page = await fetch(base + "/admin", { redirect: "manual" });
  assert.equal(page.status, 302);
  assert.equal(page.headers.get("location"), "http://web.test/login");
  assert.match(page.headers.get("content-security-policy"), /script-src 'self'/);
  assert.match(page.headers.get("content-security-policy"), /frame-ancestors 'none'/);

  for (const asset of ["admin.js", "admin.css", "theme.js", "icon.svg"]) {
    assert.equal((await fetch(`${base}/admin/assets/${asset}`)).status, 200, asset);
  }
  for (const blocked of ["routes.js", "index.html"]) {
    assert.equal((await fetch(`${base}/admin/assets/${blocked}`)).status, 404, blocked);
  }
  assert.equal((await fetch(base + "/admin/api/scraper/run", { method: "POST" })).status, 401);
  const forged = { Cookie: "raih_admin=eyJ1aWQiOiJ4In0.abc" };
  assert.equal((await fetch(base + "/admin/api/scraper/run", { method: "POST", headers: forged })).status, 401);
  const cross = { Origin: "https://evil.test", Cookie: `raih_admin=${createSessionValue(UID)}` };
  assert.equal((await fetch(base + "/admin/api/scraper/run", { method: "POST", headers: cross })).status, 403);
  const noOrigin = { Cookie: `raih_admin=${createSessionValue(UID)}` };
  assert.equal((await fetch(base + "/admin/api/scraper/run", { method: "POST", headers: noOrigin })).status, 403);
  assert.equal(ran, false);
});

test("grafik: skala rapi dan label ter-escape", () => {
  assert.equal(niceMax(0), 4);
  assert.equal(niceMax(37), 50);
  assert.equal(niceMax(120), 200);
  const svg = lineChart({ labels: ["<a>", "b"], series: [{ name: "x", cls: "s1", values: [1, 2] }] });
  assert.doesNotMatch(svg, /<a>/);
  assert.match(svg, /&lt;a&gt;/);
});

test("sesi admin: tanda tangan valid dibaca, dimanipulasi/kedaluwarsa ditolak", () => {
  const value = createSessionValue(UID, 1_000);
  assert.equal(readSessionValue(value, 2_000), UID);

  const [payload, mac] = value.split(".");
  const forged = Buffer.from(JSON.stringify({ uid: "00000000-0000-4000-8000-000000000000", exp: 9e15 })).toString("base64url");
  assert.equal(readSessionValue(`${forged}.${mac}`, 2_000), null, "payload lain dengan MAC lama");
  assert.equal(readSessionValue(`${payload}.x${mac.slice(1)}`, 2_000), null, "MAC rusak");
  assert.equal(readSessionValue(value, 1_000 + 13 * 3_600_000), null, "lewat 12 jam");
  assert.equal(readSessionValue(undefined), null);
});

test("esc menetralkan HTML & atribut", () => {
  assert.equal(esc(`<img src=x onerror="a('1')">&`), "&lt;img src=x onerror=&quot;a(&#39;1&#39;)&quot;&gt;&amp;");
  assert.equal(esc(null), "");
  assert.equal(esc(5), "5");
});

test("jadwal: interval sesuai brief dan jatuh tempo", () => {
  assert.deepEqual([...ALLOWED_INTERVALS], [3, 6, 12, 18, 24]);
  const now = new Date("2026-11-27T10:00:00Z");
  assert.equal(isDue({ cron_enabled: false, next_run_at: null }, now), false);
  assert.equal(isDue({ cron_enabled: true, next_run_at: null }, now), true);
  assert.equal(isDue({ cron_enabled: true, next_run_at: "2026-11-27T09:59:00Z" }, now), true);
  assert.equal(isDue({ cron_enabled: true, next_run_at: "2026-11-27T10:00:04Z" }, now), true, "toleransi tick pg_cron");
  assert.equal(isDue({ cron_enabled: true, next_run_at: "2026-11-27T10:20:00Z" }, now), false);
  assert.equal(nextRunAt(6, now).toISOString(), "2026-11-27T16:00:00.000Z");
});

test("jadwal: ganti interval dihitung dari last_run, tak pernah ke masa lalu", () => {
  const now = new Date("2026-11-27T10:00:00Z");
  assert.equal(rescheduleFrom("2026-11-27T08:00:00Z", 3, now).toISOString(), "2026-11-27T11:00:00.000Z");
  assert.equal(rescheduleFrom("2026-11-26T08:00:00Z", 3, now).toISOString(), now.toISOString());
  assert.equal(rescheduleFrom(null, 12, now).toISOString(), "2026-11-27T22:00:00.000Z");
});

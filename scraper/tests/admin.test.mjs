import assert from "node:assert/strict";
import { once } from "node:events";
import test from "node:test";
import express from "express";

const adminId = "cc1ccea1-55f6-4a3e-90b7-a81dc31d2e9c";
process.env.SCRAPER_ADMIN_USER_IDS = adminId;
process.env.ADMIN_SESSION_SECRET = "test-secret-minimal-enam-belas-karakter";

const { registerAdmin } = await import("../admin/routes.js");
const { createSessionValue, readSessionValue } = await import("../lib/admin-auth.js");
const { esc } = await import("../lib/admin-ui.js");
const { isDue, rescheduleFrom, nextRunAt, ALLOWED_INTERVALS } = await import("../lib/schedule.js");

const UID = "3f1c2b4a-1111-4222-8333-944455556666";

test("panel protects statistics and actions and validates daily WIB schedule", async (t) => {
  const calls = [];
  const app = express();
  app.use(express.json());
  registerAdmin(app, {
    sb: {
      auth: {
        async getUser(token) {
          return { data: { user: token === "admin" ? { id: adminId } : { id: "ordinary-user" } } };
        },
      },
      async rpc(name, params) {
        calls.push({ name, params });
        return { data: "0 17 * * *" };
      },
    },
    run(_req, res) {
      calls.push({ name: "run" });
      return res.json({ status: "completed" });
    },
  });
  const server = app.listen(0, "127.0.0.1");
  t.after(() => server.close());
  await once(server, "listening");
  const base = `http://127.0.0.1:${server.address().port}`;

  const page = await fetch(base + "/admin");
  assert.equal(page.status, 200);
  assert.match(page.headers.get("content-security-policy"), /frame-ancestors 'none'/);
  assert.equal((await fetch(base + "/admin/ui.js")).status, 200);
  assert.equal((await fetch(base + "/admin/api/overview")).status, 401);
  const visitor = { Authorization: "Bearer visitor" };
  assert.equal((await fetch(base + "/admin/api/run", { method: "POST", headers: visitor })).status, 403);
  assert.deepEqual(calls, []);

  const headers = { Authorization: "Bearer admin", "Content-Type": "application/json" };
  const change = (time) => fetch(base + "/admin/api/schedule", { method: "PUT", headers, body: JSON.stringify({ time }) });
  assert.equal((await change("24:00")).status, 400);
  assert.equal((await change("00:00")).status, 200);
  assert.deepEqual(calls, [{ name: "scraper_admin_set_schedule", params: { p_hour: 0, p_minute: 0 } }]);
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
  assert.equal(isDue({ cron_enabled: true, next_run_at: "2026-11-27T10:01:00Z" }, now), false);
  assert.equal(nextRunAt(6, now).toISOString(), "2026-11-27T16:00:00.000Z");
});

test("jadwal: ganti interval dihitung dari last_run, tak pernah ke masa lalu", () => {
  const now = new Date("2026-11-27T10:00:00Z");
  assert.equal(rescheduleFrom("2026-11-27T08:00:00Z", 3, now).toISOString(), "2026-11-27T11:00:00.000Z");
  assert.equal(rescheduleFrom("2026-11-26T08:00:00Z", 3, now).toISOString(), now.toISOString());
  assert.equal(rescheduleFrom(null, 12, now).toISOString(), "2026-11-27T22:00:00.000Z");
});

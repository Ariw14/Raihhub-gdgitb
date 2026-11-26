import assert from "node:assert/strict";
import { once } from "node:events";
import test from "node:test";
import express from "express";

const adminId = "cc1ccea1-55f6-4a3e-90b7-a81dc31d2e9c";
process.env.SCRAPER_ADMIN_USER_IDS = adminId;
const { registerAdmin } = await import("../admin/routes.js");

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

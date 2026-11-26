import test from "node:test";
import assert from "node:assert/strict";
import { safeHostLabel, safeHttpUrl } from "../lib/domain/url.mjs";

test("safeHttpUrl hanya mengizinkan URL http dan https yang valid", () => {
  assert.equal(safeHttpUrl("https://beasiswa.kemdikbud.go.id/daftar"), "https://beasiswa.kemdikbud.go.id/daftar");
  assert.equal(safeHttpUrl("  http://example.com/path  "), "http://example.com/path");
  assert.equal(safeHttpUrl("javascript:alert(1)"), null);
  assert.equal(safeHttpUrl("data:text/html,<h1>x</h1>"), null);
  assert.equal(safeHttpUrl("bukan-url"), null);
  assert.equal(safeHttpUrl(""), null);
  assert.equal(safeHttpUrl(null), null);
});

test("safeHostLabel mengekstrak host valid dan fallback aman tanpa melempar error", () => {
  assert.equal(safeHostLabel("https://www.itb.ac.id/beasiswa"), "www.itb.ac.id");
  assert.equal(safeHostLabel("invalid-url"), "sumber publik");
  assert.equal(safeHostLabel("javascript:void(0)"), "sumber publik");
  assert.equal(safeHostLabel("", "portal resmi"), "portal resmi");
});

import test from "node:test";
import assert from "node:assert/strict";
import { safeNext } from "../lib/domain/safe-next.mjs";
import { NOTICE_CODES, resolveNotice } from "../lib/domain/notices.mjs";
import { MAX_CV_MB, cvFileError, normalizeCvSkills } from "../lib/domain/cv.mjs";

test("safeNext hanya mengizinkan path internal dan menolak open redirect", () => {
  assert.equal(safeNext("/home"), "/home");
  assert.equal(safeNext("/explore?mode=all&category=beasiswa#top"), "/explore?mode=all&category=beasiswa#top");
  assert.equal(safeNext("//evil.com/phish"), "/home");
  assert.equal(safeNext("/\\evil.com"), "/home");
  assert.equal(safeNext("/home\\..\\evil"), "/home");
  assert.equal(safeNext("https://evil.com"), "/home");
  assert.equal(safeNext("/home\r\nSet-Cookie: x=1"), "/home");
  assert.equal(safeNext(""), "/home");
  assert.equal(safeNext(null), "/home");
});

test("resolveNotice hanya menerima kode enum resmi dan menolak teks bebas URL", () => {
  assert.ok(resolveNotice(NOTICE_CODES.CV_PARSE_FAILED));
  assert.ok(resolveNotice(NOTICE_CODES.CV_UPLOAD_FAILED));
  assert.equal(resolveNotice("Akun kamu diblokir, klik evil.com"), null);
  assert.equal(resolveNotice("toString"), null);
  assert.equal(resolveNotice("__proto__"), null);
  assert.equal(resolveNotice(null), null);
});

test("cvFileError dan normalizeCvSkills memvalidasi batas 2 MB, PDF, dan normalisasi", () => {
  assert.equal(cvFileError({ size: 1024, type: "application/pdf", name: "cv.pdf" }), "");
  assert.match(cvFileError({ size: MAX_CV_MB * 1024 * 1024 + 1, type: "application/pdf", name: "cv.pdf" }), /2 MB/);
  assert.match(cvFileError({ size: 1024, type: "image/png", name: "cv.png" }), /PDF/);
  assert.deepEqual(normalizeCvSkills(["  Python ", "python", "", 123, "Node   JS"]), ["python", "node js"]);
});

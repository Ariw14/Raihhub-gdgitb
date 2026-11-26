import test from "node:test";
import assert from "node:assert/strict";
import { assertPublicUrl, isPrivateIp } from "../lib/url-guard.js";
import { CvValidationError, MAX_CV_BYTES, assertValidPdfBuffer, isUserCvPath } from "../lib/cv-guard.js";

const VALID_USER_ID = "123e4567-e89b-12d3-a456-426614174000";

test("isPrivateIp memblokir alamat loopback, privat, link-local, dan IPv4-mapped IPv6", () => {
  for (const ip of [
    "127.0.0.1",
    "10.0.0.1",
    "172.16.0.1",
    "192.168.1.10",
    "169.254.169.254",
    "0.0.0.0",
    "100.64.0.1",
    "::1",
    "::",
    "fc00::1",
    "fd12:3456::1",
    "fe80::1",
    "::ffff:127.0.0.1",
    "::ffff:7f00:1",
    "::ffff:a9fe:a9fe",
  ]) {
    assert.equal(isPrivateIp(ip), true, `seharusnya privat: ${ip}`);
  }

  for (const ip of ["8.8.8.8", "1.1.1.1", "2606:4700:4700::1111"]) {
    assert.equal(isPrivateIp(ip), false, `seharusnya publik: ${ip}`);
  }
});

test("assertPublicUrl menolak URL privat, localhost, non-HTTP, kredensial, dan DNS privat", async () => {
  const publicLookup = async () => [{ address: "93.184.216.34", family: 4 }];
  const privateLookup = async () => [{ address: "169.254.169.254", family: 4 }];

  assert.equal(await assertPublicUrl("https://example.com/beasiswa", publicLookup), "https://example.com/beasiswa");

  await assert.rejects(() => assertPublicUrl("http://127.0.0.1:5001/run", publicLookup));
  await assert.rejects(() => assertPublicUrl("http://localhost:3000/", publicLookup));
  await assert.rejects(() => assertPublicUrl("http://169.254.169.254/latest/meta-data/", publicLookup));
  await assert.rejects(() => assertPublicUrl("http://[::ffff:127.0.0.1]/", publicLookup));
  await assert.rejects(() => assertPublicUrl("file:///etc/passwd", publicLookup));
  await assert.rejects(() => assertPublicUrl("https://user:pass@example.com/", publicLookup));
  await assert.rejects(() => assertPublicUrl("https://rebind.example.com/", privateLookup));
});

test("isUserCvPath dan assertValidPdfBuffer mencegah path traversal serta file non-PDF", () => {
  assert.equal(isUserCvPath(VALID_USER_ID, `${VALID_USER_ID}/cv.pdf`), true);
  assert.equal(isUserCvPath(VALID_USER_ID, `${VALID_USER_ID}/${VALID_USER_ID}.pdf`), true);
  assert.equal(isUserCvPath(VALID_USER_ID, `${VALID_USER_ID}/../other/cv.pdf`), false);
  assert.equal(isUserCvPath(VALID_USER_ID, `${VALID_USER_ID}/other.pdf`), false);
  assert.equal(isUserCvPath(VALID_USER_ID, ["array"]), false);
  assert.equal(isUserCvPath("bukan-uuid", "bukan-uuid/cv.pdf"), false);

  assert.doesNotThrow(() => assertValidPdfBuffer(Buffer.from("%PDF-1.7\nhello")));
  assert.throws(() => assertValidPdfBuffer(Buffer.from("NOT-A-PDF")), CvValidationError);
  assert.throws(() => assertValidPdfBuffer(Buffer.alloc(0)), CvValidationError);
  assert.throws(() => assertValidPdfBuffer(Buffer.alloc(MAX_CV_BYTES + 1, 0x25)), CvValidationError);
});

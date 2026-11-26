import test from "node:test";
import assert from "node:assert/strict";
import {
  bareHost,
  buildDiscoveryQueries,
  escapeIlike,
  isDuplicateOpportunity,
  todayInJakarta,
} from "../lib/opportunity-utils.js";

test("todayInJakarta menggunakan zona Asia/Jakarta (WIB)", () => {
  assert.equal(todayInJakarta(new Date("2026-11-26T17:30:00Z")), "2026-11-27");
  assert.equal(todayInJakarta(new Date("2026-11-26T16:30:00Z")), "2026-11-26");
});

test("escapeIlike mengamankan wildcard %, _, dan backslash", () => {
  assert.equal(escapeIlike("Beasiswa 100%_A\\B"), "Beasiswa 100\\%\\_A\\\\B");
});

test("isDuplicateOpportunity membedakan penyelenggara berbeda untuk judul generik", () => {
  const existing = [
    { id: "1", title: "Program Magang Mahasiswa 2026", organizer: "Bank Mandiri", category: "magang" },
  ];
  assert.equal(
    isDuplicateOpportunity(
      { title: "Program Magang Mahasiswa 2026", organizer: "Telkom Indonesia", category: "magang" },
      existing,
    ),
    false,
  );
  assert.equal(
    isDuplicateOpportunity(
      { title: "program magang mahasiswa 2026", organizer: "PT Bank Mandiri Tbk", category: "magang" },
      existing,
    ),
    true,
  );
  assert.equal(
    isDuplicateOpportunity(
      { title: "Program Magang Mahasiswa 2026", organizer: "Bank Mandiri", category: "beasiswa" },
      existing,
    ),
    false,
  );
});

test("bareHost menormalisasi www dan buildDiscoveryQueries mengikuti tahun dinamis", () => {
  assert.equal(bareHost("https://www.infolomba.id/info/1"), "infolomba.id");
  assert.equal(bareHost("https://infolomba.id/"), "infolomba.id");
  const q2027 = buildDiscoveryQueries(2027);
  assert.ok(q2027.lomba.every((s) => s.includes("2027")));
  assert.ok(q2027.beasiswa.every((s) => s.includes("2027")));
  assert.ok(q2027.magang.every((s) => s.includes("2027")));
});

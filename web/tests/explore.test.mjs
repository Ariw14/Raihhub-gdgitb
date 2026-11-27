import test from "node:test";
import assert from "node:assert/strict";
import { daysUntil, deadlineStatus, todayInJakarta } from "../lib/domain/deadline.mjs";
import {
  PAGE_SIZE,
  filterOpportunities,
  paginate,
  parseExploreState,
  sortOpportunities,
  toExploreQuery,
} from "../lib/domain/explore.mjs";

const TODAY = "2026-11-23";

test("deadlineStatus: active, closing_soon (≤7 hari), expired", () => {
  assert.equal(deadlineStatus({ deadline: "2026-12-31" }, TODAY), "active");
  assert.equal(deadlineStatus({ deadline: "2026-11-30" }, TODAY), "closing_soon");
  assert.equal(deadlineStatus({ deadline: "2026-11-23" }, TODAY), "closing_soon");
  assert.equal(deadlineStatus({ deadline: "2026-11-22" }, TODAY), "expired");
  assert.equal(deadlineStatus({ deadline: null }, TODAY), "active");
  assert.equal(deadlineStatus({ deadline: "2027-01-01", status: "expired" }, TODAY), "expired");
  assert.equal(daysUntil("2026-12-01", TODAY), 8);
});

test("todayInJakarta memakai zona Asia/Jakarta", () => {
  assert.equal(todayInJakarta(new Date("2026-11-23T18:00:00Z")), "2026-11-24");
});

test("parseExploreState: default mode Untuk Kamu, nilai asing dibuang", () => {
  const s = parseExploreState({ category: "hack", sort: "zzz", page: "-3", semester: "20" });
  assert.equal(s.mode, "for-you");
  assert.equal(s.category, "");
  assert.equal(s.sort, "relevance");
  assert.equal(s.page, 1);
  assert.equal(s.semester, null);
  assert.equal(parseExploreState({ mode: "all" }).sort, "newest");
});

test("toExploreQuery hanya menulis nilai non-default (URL bisa dibagikan)", () => {
  const s = parseExploreState({});
  assert.equal(toExploreQuery(s), "");
  assert.equal(toExploreQuery(s, { mode: "all", q: "data", page: 2 }), "?mode=all&q=data&page=2");
  assert.equal(toExploreQuery(s, { category: "beasiswa", sort: "deadline" }), "?category=beasiswa&sort=deadline");
});

const list = [
  { id: "a", title: "Beasiswa Data", category: "beasiswa", domains: ["data_ai"], tags: ["python"], deadline: "2026-11-28", updated_at: "2026-11-01", match: { scorePercent: 60 }, min_semester: 1, max_semester: 4 },
  { id: "b", title: "Magang Backend", category: "magang", domains: ["it"], tags: ["laravel"], deadline: "2027-02-01", updated_at: "2026-11-20", match: { scorePercent: 90 }, work_system: "remote" },
  { id: "c", title: "Lomba Esai", category: "lomba", domains: ["umum"], tags: ["esai"], deadline: "2026-10-01", updated_at: "2026-11-22", match: { scorePercent: 99 } },
  { id: "d", title: "Beasiswa Umum", category: "beasiswa", domains: ["umum"], tags: [], deadline: null, updated_at: "2026-11-10", match: { scorePercent: null } },
];

test("filterOpportunities: kedaluwarsa selalu disembunyikan, filter & pencarian bekerja", () => {
  const all = filterOpportunities(list, parseExploreState({}), TODAY).map((o) => o.id);
  assert.deepEqual(all, ["a", "b", "d"]);
  const ids = (p) => filterOpportunities(list, parseExploreState(p), TODAY).map((o) => o.id);
  assert.deepEqual(ids({ category: "beasiswa" }), ["a", "d"]);
  assert.deepEqual(ids({ q: "backend" }), ["b"]);
  assert.deepEqual(ids({ q: "python" }), ["a"]);
  assert.deepEqual(ids({ semester: "6" }), ["b", "d"]);
  assert.deepEqual(ids({ workSystem: "remote" }), ["b"]);
  assert.deepEqual(ids({ deadline: "7" }), ["a"]);

  const withLevels = [
    { ...list[0], eligible_levels: ["S1"] },
    { ...list[1], eligible_levels: ["S2", "S3"] },
    { ...list[3], eligible_levels: [] },
  ];
  const s1Ids = filterOpportunities(withLevels, parseExploreState({ level: "s1" }), TODAY).map((o) => o.id);
  assert.deepEqual(s1Ids, ["a", "d"]);
  assert.equal(toExploreQuery(parseExploreState({ level: "S1" })), "?level=S1");
});

test("sortOpportunities: relevansi, tenggat terdekat, terbaru", () => {
  const ids = (sort) => sortOpportunities(list, sort).map((o) => o.id);
  assert.deepEqual(ids("relevance"), ["c", "b", "a", "d"]);
  assert.deepEqual(ids("deadline"), ["c", "a", "b", "d"]);
  assert.deepEqual(ids("newest"), ["c", "b", "d", "a"]);
});

test("paginate: 25 per batch, tombol Muat lebih banyak bila masih ada", () => {
  const many = Array.from({ length: 60 }, (_, i) => ({ id: i }));
  assert.equal(paginate(many, 1).items.length, PAGE_SIZE);
  assert.equal(paginate(many, 1).hasMore, true);
  assert.equal(paginate(many, 3).items.length, 60);
  assert.equal(paginate(many, 3).hasMore, false);
});

test("v2: filter jenjang aditif — kosong berarti terbuka untuk semua jenjang", () => {
  const list = [
    { id: "s1", eligible_levels: ["S1"], deadline: null },
    { id: "s2", eligible_levels: ["S2"], deadline: null },
    { id: "all", eligible_levels: [], deadline: null },
  ];
  const state = parseExploreState({ level: "S1" });
  assert.equal(state.level, "S1");
  assert.equal(parseExploreState({ level: "SMA" }).level, "");
  assert.deepEqual(filterOpportunities(list, state, TODAY).map((o) => o.id), ["s1", "all"]);
  assert.equal(toExploreQuery(state), "?level=S1");
});

test("filter scope hanya menerima nasional dan menyaring daftar dengan tepat", () => {
  const scoped = [
    { id: "nat", scope: "nasional", deadline: null },
    { id: "intl", scope: "internasional", deadline: null },
  ];
  const state = parseExploreState({ scope: "nasional" });
  assert.equal(state.scope, "nasional");
  assert.equal(parseExploreState({ scope: "internasional" }).scope, "");
  assert.deepEqual(filterOpportunities(scoped, state, TODAY).map((o) => o.id), ["nat"]);
  assert.equal(toExploreQuery(state), "?scope=nasional");
});

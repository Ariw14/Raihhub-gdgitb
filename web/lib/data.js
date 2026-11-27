import { redirectAdminAway } from "./admin-handoff";
import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { userClient } from "./supabase";
import { readWithSession } from "./session";
import { measure } from "./performance";
import { DOMAIN_LABELS } from "./constants.mjs";
import { prepareProfileMatcher, scoreOpportunity } from "./domain/relevance.mjs";
import { deadlineStatus, todayInJakarta } from "./domain/deadline.mjs";
import { DEADLINE_WINDOWS, filterOpportunities } from "./domain/explore.mjs";

export const PROFILE_COLUMNS =
  "id, full_name, university, faculty, major, level, semester, entry_year, interests, goals, " +
  "preferred_categories, skills, experiences, pref_locations, pref_work_systems, pref_compensation, " +
  "pref_scope, cv_path, cv_skills, cv_domains, cv_summary, onboarded_at, updated_at, role";

const UUID_RE = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export const getProfile = cache(async (accessToken, userId) => {
  const { data, error } = await measure("db.profile", () => userClient(accessToken)
    .from("profiles")
    .select(PROFILE_COLUMNS)
    .eq("id", userId)
    .maybeSingle());
  if (error) throw new Error(`Gagal memuat profil: ${error.message}`);
  return data;
});

/** Wajib login + sudah onboarding. */
export async function requireProfile(nextPath) {
  const { session, data: profile } = await readWithSession(nextPath, getProfile);
  await redirectAdminAway(profile);
  if (!profile?.onboarded_at) redirect("/onboarding");
  return { session, profile };
}

function decorate(opp, profile, saved, today, prepared) {
  return {
    ...opp,
    deadlineStatus: deadlineStatus(opp, today),
    saved: saved.ids.has(opp.id),
    savedStatus: saved.ids.has(opp.id) ? saved.statuses?.[opp.id] || "ingin_dilamar" : null,
    // Menyimpan peluang tidak memengaruhi skor (keputusan produk 2026-11-27): sinyal bookmark
    // tidak dikirim, jadi activityBoost = 0 dan persentase stabil saat tombol Simpan diklik.
    match: scoreOpportunity(profile, opp, { domainLabels: DOMAIN_LABELS, prepared }),
    openUrl: opp.official_url || opp.source_url || opp.registration_url,
  };
}

export async function getDashboardFeed(nextPath, { state, selectedId, savedOnly = false, detailOnly = false } = {}) {
  const { session, data } = await readWithSession(nextPath, async (accessToken) => {
    const operation = detailOnly ? "detail" : savedOnly ? "saved" : state ? "explore" : "home";
    const rpcArgs = {
      p_category: state?.category || null,
      p_selected_id: UUID_RE.test(selectedId || "") ? selectedId : null,
      p_saved: savedOnly,
      p_detail_only: detailOnly,
    };
    if (state) {
      if (state.domain) rpcArgs.p_domain = state.domain;
      if (state.level) rpcArgs.p_level = state.level;
      if (state.semester) rpcArgs.p_semester = state.semester;
      if (state.workSystem) rpcArgs.p_work_system = state.workSystem;
      if (state.compensation) rpcArgs.p_compensation = state.compensation;
      if (state.location) rpcArgs.p_location = state.location;
      if (state.deadline && Object.hasOwn(DEADLINE_WINDOWS, state.deadline)) {
        rpcArgs.p_deadline_days = DEADLINE_WINDOWS[state.deadline];
      }
      if (state.q) rpcArgs.p_query = state.q;
    }
    const { data, error } = await measure(`db.feed.${operation}`, () =>
      userClient(accessToken).rpc("dashboard_feed", rpcArgs),
    );
    if (error) throw new Error(`Gagal memuat peluang: ${error.message}`);
    return data;
  });
  const profile = data?.profile;
  if (!profile) redirect("/onboarding");
  if (profile.id !== session.user.id) throw new Error("Profil tidak cocok dengan sesi.");

  const today = todayInJakarta();
  const saved = {
    ids: new Set(data.saved_ids || []),
    counts: data.saved_domains || {},
    statuses: data.saved_statuses || {},
  };
  const features = {
    bookmarkStatus: "saved_statuses" in data,
    notifications: "notifications_seen_at" in profile,
  };
  const rawItems = Array.isArray(data.items) ? data.items : [];
  const rows = state ? filterOpportunities(rawItems, state, today) : rawItems;
  const prepared = prepareProfileMatcher(profile);
  const selected = data.selected ? decorate(data.selected, profile, saved, today, prepared) : null;
  const items = rows.map((o) => decorate(o, profile, saved, today, prepared));
  const totalActive = typeof data.total_active === "number" ? data.total_active : items.length;
  return { session, profile, today, features, selected, items, totalActive };
}

export async function markNotificationsSeen(accessToken, userId) {
  await userClient(accessToken)
    .from("profiles")
    .update({ notifications_seen_at: new Date().toISOString() })
    .eq("id", userId)
    .then(
      () => {},
      () => {},
    );
}

export async function logView(accessToken, userId, opportunityId) {
  await userClient(accessToken)
    .from("interactions")
    .insert({ user_id: userId, opportunity_id: opportunityId, kind: "view" })
    .then(
      () => {},
      () => {},
    );
}

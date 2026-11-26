"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { getSession } from "@/lib/session";
import { userClient } from "@/lib/supabase";
import { getProfile } from "@/lib/data";
import { INTEREST_OPTIONS } from "@/lib/constants.mjs";
import { normalizeProfileInput } from "@/lib/domain/profile.mjs";
import { parseCv, refreshProfileEmbedding } from "@/lib/scraper";
import { revalidateOpportunities } from "@/lib/revalidate-opportunities";

import { cvFileError, normalizeCvSkills } from "@/lib/domain/cv.mjs";

function revalidateProfile() {
  revalidatePath("/profile");
  revalidatePath("/profile/edit");
  revalidatePath("/onboarding");
  revalidateOpportunities();
}

async function sessionOrError() {
  const session = await getSession();
  return session?.user ? session : null;
}

async function uploadAndParseCv(session, file) {
  if (!(file instanceof File) || file.size === 0) return { skipped: true };
  const fileError = cvFileError(file);
  if (fileError) return { error: fileError };
  if (await file.slice(0, 5).text() !== "%PDF-") return { error: "CV harus berformat PDF." };

  const cvPath = `${session.user.id}/cv.pdf`;
  const db = userClient(session.accessToken);
  const { error } = await db.storage.from("cv").upload(cvPath, file, { contentType: "application/pdf", upsert: true });
  if (error) return { error: `Gagal mengunggah CV: ${error.message}` };

  const { data: updated, error: profileError } = await db.from("profiles")
    .update({ cv_path: cvPath, cv_skills: [], cv_domains: [], cv_summary: null, embedding: null })
    .eq("id", session.user.id)
    .select("id")
    .maybeSingle();
  if (profileError || !updated) return { error: "Gagal menautkan CV ke profil. Coba unggah kembali." };

  const parsed = await parseCv(session.accessToken, cvPath);
  if (!parsed.ok) return { warning: `CV tersimpan, tetapi belum diproses (${parsed.error}).` };
  return { parsed: parsed.value };
}

/** Simpan biodata (onboarding & edit profil). CV opsional ikut diunggah. */
export async function saveProfile(_prev, formData) {
  const session = await sessionOrError();
  if (!session) return { error: "Sesi berakhir. Silakan masuk lagi." };

  let input;
  try {
    input = JSON.parse(String(formData.get("profile") || "{}"));
  } catch {
    return { error: "Data profil tidak terbaca." };
  }
  const result = normalizeProfileInput(input, { allowedInterests: INTEREST_OPTIONS.map((o) => o.value) });
  if (!result.ok) {
    return { error: result.error.message, fieldErrors: result.error.details?.fieldErrors || {} };
  }

  const db = userClient(session.accessToken);
  const mode = formData.get("mode");
  const { data: existing, error: existingError } = await db.from("profiles")
    .select("onboarded_at, cv_path")
    .eq("id", session.user.id)
    .maybeSingle();
  if (existingError) return { error: "Gagal memuat profil. Coba lagi." };

  const cvSkills = mode === "edit" && existing?.cv_path?.startsWith(`${session.user.id}/`) && Array.isArray(input.cv_skills)
    ? normalizeCvSkills(input.cv_skills)
    : null;
  const { error } = await db.from("profiles").upsert({
    id: session.user.id,
    ...result.value,
    ...(cvSkills !== null ? { cv_skills: cvSkills, embedding: null } : {}),
    onboarded_at: existing?.onboarded_at || new Date().toISOString(),
  });
  if (error) return { error: `Gagal menyimpan profil: ${error.message}` };

  const cv = await uploadAndParseCv(session, formData.get("cv"));
  if (!cv.parsed) {
    after(async () => {
      await refreshProfileEmbedding(session.accessToken);
    });
  }

  revalidateProfile();
  if (cv.error) return { error: `Profil tersimpan. ${cv.error}` };
  const notice = cv.warning ? `&notice=${encodeURIComponent(cv.warning)}` : "";
  redirect(mode === "edit" ? `/profile?saved=1${notice}` : `/home?welcome=1${notice}`);
}

/** Unggah ulang CV dari halaman profil. */
export async function uploadCv(_prev, formData) {
  const session = await sessionOrError();
  if (!session) return { error: "Sesi berakhir. Silakan masuk lagi." };
  const cv = await uploadAndParseCv(session, formData.get("cv"));
  if (cv.skipped) return { error: "Pilih file CV (PDF) terlebih dahulu." };
  if (cv.error) return { error: cv.error };
  revalidateProfile();
  if (cv.warning) {
    after(() => refreshProfileEmbedding(session.accessToken));
    return { warning: cv.warning };
  }
  return { notice: `CV diproses: ${cv.parsed.skills?.length || 0} keahlian terbaca.` };
}

/** Proses kembali PDF yang sudah tersimpan di bucket privat. */
export async function retryCv() {
  const session = await sessionOrError();
  if (!session) return { error: "Sesi berakhir. Silakan masuk lagi." };

  const profile = await getProfile(session.accessToken, session.user.id);
  if (!profile?.cv_path?.startsWith(`${session.user.id}/`)) {
    return { error: "Belum ada CV yang bisa diproses." };
  }

  const preserveSkills = profile.cv_summary != null || Boolean(profile.cv_skills?.length);
  const parsed = await parseCv(session.accessToken, profile.cv_path, { preserveSkills });
  if (!parsed.ok) return { error: `CV belum bisa diproses (${parsed.error}).` };
  revalidateProfile();
  return {
    notice: preserveSkills
      ? "CV diproses ulang. Daftar keahlian yang sudah tersimpan tetap dipakai."
      : `CV diproses: ${parsed.value.skills?.length || 0} keahlian terbaca.`,
  };
}

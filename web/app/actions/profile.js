"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { getActionSession } from "@/lib/session";
import { userClient } from "@/lib/supabase";
import { getProfile } from "@/lib/data";
import { INTEREST_OPTIONS } from "@/lib/constants.mjs";
import { normalizeProfileInput } from "@/lib/domain/profile.mjs";
import { parseCv, refreshProfileEmbedding } from "@/lib/scraper";
import { revalidateOpportunities } from "@/lib/revalidate-opportunities";
import { cvFileError, normalizeCvSkills } from "@/lib/domain/cv.mjs";
import { NOTICE_CODES } from "@/lib/domain/notices.mjs";

function revalidateProfile() {
  revalidatePath("/profile");
  revalidatePath("/profile/edit");
  revalidatePath("/onboarding");
  revalidateOpportunities();
}

function scheduleEmbeddingRefresh(accessToken) {
  after(async () => {
    const res = await refreshProfileEmbedding(accessToken);
    if (!res.ok) {
      console.error("[Profile] Refresh embedding gagal:", res.error);
    }
  });
}

async function validateCvFile(file) {
  if (!(file instanceof File) || file.size === 0) return { skipped: true };
  const fileError = cvFileError(file);
  if (fileError) return { error: fileError };
  if ((await file.slice(0, 5).text()) !== "%PDF-") return { error: "CV harus berformat PDF." };
  return { file };
}

async function uploadAndParseValidatedCv(session, file) {
  const cvPath = `${session.user.id}/cv.pdf`;
  const db = userClient(session.accessToken);
  const { error } = await db.storage.from("cv").upload(cvPath, file, { contentType: "application/pdf", upsert: true });
  if (error) {
    console.error("[CV] Storage upload error:", error);
    return { error: "Gagal mengunggah CV. Pastikan ukuran maksimal 2 MB lalu coba lagi." };
  }

  const { data: updated, error: profileError } = await db
    .from("profiles")
    .update({ cv_path: cvPath, cv_skills: [], cv_domains: [], cv_summary: null, embedding: null })
    .eq("id", session.user.id)
    .select("id")
    .maybeSingle();
  if (profileError || !updated) {
    if (profileError) console.error("[CV] Profile link error:", profileError);
    return { error: "Gagal menautkan CV ke profil. Coba unggah kembali." };
  }

  const parsed = await parseCv(session.accessToken, cvPath);
  if (!parsed.ok) {
    console.error("[CV] Parse error:", parsed.error);
    return { warning: "CV tersimpan, tetapi belum berhasil diproses otomatis.", warningCode: NOTICE_CODES.CV_PARSE_FAILED };
  }
  return { parsed: parsed.value };
}

export async function saveProfile(_prev, formData) {
  const session = await getActionSession();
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

  const cvCheck = await validateCvFile(formData.get("cv"));
  if (cvCheck.error) return { error: cvCheck.error };

  const db = userClient(session.accessToken);
  const mode = formData.get("mode");
  const { data: existing, error: existingError } = await db
    .from("profiles")
    .select("onboarded_at, cv_path")
    .eq("id", session.user.id)
    .maybeSingle();
  if (existingError) return { error: "Gagal memuat profil. Coba lagi." };

  const expectedCvPath = `${session.user.id}/cv.pdf`;
  const cvSkills =
    mode === "edit" && existing?.cv_path === expectedCvPath && Array.isArray(input.cv_skills)
      ? normalizeCvSkills(input.cv_skills)
      : null;

  const { error } = await db.from("profiles").upsert({
    id: session.user.id,
    ...result.value,
    ...(cvSkills !== null ? { cv_skills: cvSkills } : {}),
    embedding: null,
    onboarded_at: existing?.onboarded_at || new Date().toISOString(),
  });
  if (error) {
    console.error("[Profile] Save error:", error);
    return { error: "Gagal menyimpan profil. Coba lagi beberapa saat." };
  }

  const cv = cvCheck.skipped ? { skipped: true } : await uploadAndParseValidatedCv(session, cvCheck.file);
  if (!cv.parsed) {
    scheduleEmbeddingRefresh(session.accessToken);
  }

  revalidateProfile();
  if (cv.error) {
    if (mode !== "edit") {
      redirect(`/home?welcome=1&notice=${encodeURIComponent(NOTICE_CODES.CV_UPLOAD_FAILED)}`);
    }
    return { error: `Profil tersimpan. ${cv.error}` };
  }
  const notice = cv.warningCode ? `&notice=${encodeURIComponent(cv.warningCode)}` : "";
  redirect(mode === "edit" ? `/profile?saved=1${notice}` : `/home?welcome=1${notice}`);
}

export async function uploadCv(_prev, formData) {
  const session = await getActionSession();
  if (!session) return { error: "Sesi berakhir. Silakan masuk lagi." };

  const cvCheck = await validateCvFile(formData.get("cv"));
  if (cvCheck.skipped) return { error: "Pilih file CV (PDF) terlebih dahulu." };
  if (cvCheck.error) return { error: cvCheck.error };

  const cv = await uploadAndParseValidatedCv(session, cvCheck.file);
  if (cv.error) return { error: cv.error };

  revalidateProfile();
  if (cv.warning) {
    scheduleEmbeddingRefresh(session.accessToken);
    return { warning: cv.warning };
  }
  return { notice: `CV diproses: ${cv.parsed.skills?.length || 0} keahlian terbaca.` };
}

export async function retryCv() {
  const session = await getActionSession();
  if (!session) return { error: "Sesi berakhir. Silakan masuk lagi." };

  const profile = await getProfile(session.accessToken, session.user.id);
  const expectedPath = `${session.user.id}/cv.pdf`;
  if (profile?.cv_path !== expectedPath) {
    return { error: "Belum ada CV yang bisa diproses." };
  }

  const preserveSkills = profile.cv_summary != null || Boolean(profile.cv_skills?.length);
  const parsed = await parseCv(session.accessToken, expectedPath, { preserveSkills });
  if (!parsed.ok) {
    console.error("[CV] Retry parse error:", parsed.error);
    return { error: "CV belum bisa diproses saat ini. Coba lagi beberapa saat." };
  }
  revalidateProfile();
  return {
    notice: preserveSkills
      ? "CV diproses ulang. Daftar keahlian yang sudah tersimpan tetap dipakai."
      : `CV diproses: ${parsed.value.skills?.length || 0} keahlian terbaca.`,
  };
}

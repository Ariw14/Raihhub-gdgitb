"use server";

import { randomUUID } from "node:crypto";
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

const EMPTY_CV = { cv_path: null, cv_skills: [], cv_domains: [], cv_summary: null, embedding: null };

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

  const userId = session.user.id;
  const db = userClient(session.accessToken);
  const { data: profile, error: readError } = await db.from("profiles")
    .select("cv_path").eq("id", userId).maybeSingle();
  if (readError || !profile) return { error: "Gagal memuat profil. Coba lagi." };

  const previousPath = profile.cv_path;
  const cvPath = `${userId}/${randomUUID()}.pdf`;
  const bucket = db.storage.from("cv");
  const { error } = await bucket.upload(cvPath, file, { contentType: "application/pdf" });
  if (error) return { error: `Gagal mengunggah CV: ${error.message}` };

  const update = db.from("profiles").update({ ...EMPTY_CV, cv_path: cvPath }).eq("id", userId);
  const unchanged = previousPath === null ? update.is("cv_path", null) : update.eq("cv_path", previousPath);
  const { data: updated, error: profileError } = await unchanged.select("id").maybeSingle();
  if (profileError || !updated) {
    // Jika respons update hilang, cek tautan sebelum membersihkan file baru.
    const linked = profileError
      ? await db.from("profiles").select("cv_path").eq("id", userId).maybeSingle()
      : { data: null };
    if (linked.data?.cv_path !== cvPath) {
      if (!linked.error) await bucket.remove([cvPath]);
      return { error: "Gagal menautkan CV ke profil. Muat ulang profil sebelum mencoba lagi." };
    }
  }

  const warnings = [];
  if (previousPath?.startsWith(`${userId}/`)) {
    const { error: cleanupError } = await bucket.remove([previousPath]);
    if (cleanupError) warnings.push("CV baru tersimpan, tetapi salinan sebelumnya belum bisa dihapus.");
  }

  const parsed = await parseCv(session.accessToken, cvPath);
  if (!parsed.ok) warnings.push(`CV tersimpan, tetapi belum diproses (${parsed.error}).`);
  return { parsed: parsed.ok ? parsed.value : null, warning: warnings.join(" ") };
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

  const editingCv = mode === "edit" && Array.isArray(input.cv_skills);
  if (editingCv && (!existing?.cv_path?.startsWith(`${session.user.id}/`) || existing.cv_path !== input.cv_path)) {
    return { error: "CV sudah diganti atau dihapus. Muat ulang sebelum menyimpan keahlian CV." };
  }
  const profileValues = {
    ...result.value,
    onboarded_at: existing?.onboarded_at || new Date().toISOString(),
    // Jangan gunakan vektor dari isian lama selama embedding profil dibuat ulang.
    embedding: null,
  };
  const { data: updated, error } = editingCv
    ? await db.from("profiles")
      .update({ ...profileValues, cv_skills: normalizeCvSkills(input.cv_skills) })
      .eq("id", session.user.id).eq("cv_path", existing.cv_path).select("id").maybeSingle()
    : await db.from("profiles").upsert({ id: session.user.id, ...profileValues });
  if (error) return { error: `Gagal menyimpan profil: ${error.message}` };
  if (editingCv && !updated) return { error: "CV sudah diganti atau dihapus. Muat ulang profil." };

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
  if (!cv.parsed) after(() => refreshProfileEmbedding(session.accessToken));
  if (cv.warning) return { warning: cv.warning };
  return { notice: `CV diproses: ${cv.parsed.skills?.length || 0} keahlian terbaca.` };
}

/** Hapus satu versi CV milik akun yang sedang masuk. */
export async function deleteCv(_prev, formData) {
  const session = await sessionOrError();
  if (!session) return { error: "Sesi berakhir. Silakan masuk lagi." };

  const userId = session.user.id;
  const path = formData.get("cvPath");
  if (typeof path !== "string" || !path.startsWith(`${userId}/`)) return { error: "CV tidak ditemukan." };

  const db = userClient(session.accessToken);
  const { data: profile, error: readError } = await db.from("profiles")
    .select("cv_path").eq("id", userId).maybeSingle();
  if (readError) return { error: "Gagal memuat CV. Coba lagi." };
  if (profile?.cv_path !== path) {
    revalidateProfile();
    return { error: "CV sudah diganti atau dihapus. Periksa kembali bagian CV." };
  }

  const { error: storageError } = await db.storage.from("cv").remove([path]);
  if (storageError && String(storageError.statusCode ?? storageError.status) !== "404") {
    return { error: "Gagal menghapus PDF. Coba lagi." };
  }

  const { data: updated, error: profileError } = await db.from("profiles")
    .update(EMPTY_CV).eq("id", userId).eq("cv_path", path).select("id").maybeSingle();
  if (profileError) return { error: "PDF sudah dihapus, tetapi profil belum diperbarui. Coba hapus CV lagi." };

  revalidateProfile();
  if (!updated) return { error: "CV tersebut sudah tidak terhubung ke profil. Periksa kembali bagian CV." };

  after(() => refreshProfileEmbedding(session.accessToken));
  return { notice: "CV berhasil dihapus." };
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

"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { getSession } from "@/lib/session";
import { userClient } from "@/lib/supabase";
import { INTEREST_OPTIONS } from "@/lib/constants.mjs";
import { normalizeProfileInput } from "@/lib/domain/profile.mjs";
import { parseCv, refreshProfileEmbedding } from "@/lib/scraper";
import { revalidateOpportunities } from "@/lib/revalidate-opportunities";

const MAX_CV_BYTES = 5 * 1024 * 1024;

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
  if (file.type !== "application/pdf") return { error: "CV harus berformat PDF." };
  if (file.size > MAX_CV_BYTES) return { error: "Ukuran CV maksimal 5 MB." };

  const cvPath = `${session.user.id}/cv.pdf`;
  const { error } = await userClient(session.accessToken)
    .storage.from("cv")
    .upload(cvPath, file, { contentType: "application/pdf", upsert: true });
  if (error) return { error: `Gagal mengunggah CV: ${error.message}` };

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
  const { data: existing } = await db.from("profiles").select("onboarded_at").eq("id", session.user.id).maybeSingle();
  const { error } = await db.from("profiles").upsert({
    id: session.user.id,
    ...result.value,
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
  const mode = formData.get("mode");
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
  if (cv.warning) return { notice: cv.warning };
  return { notice: `CV diproses: ${cv.parsed.skills?.length || 0} keahlian terbaca.` };
}

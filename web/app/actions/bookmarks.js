"use server";

import { after } from "next/server";
import { getSession } from "@/lib/session";
import { revalidateOpportunities } from "@/lib/revalidate-opportunities";
import { userClient } from "@/lib/supabase";

const UUID_RE = /^[0-9a-f-]{36}$/i;

export async function toggleSave(formData) {
  const session = await getSession();
  if (!session?.user) {
    return { ok: false, error: "Sesi berakhir. Silakan muat ulang atau masuk kembali." };
  }

  const opportunityId = String(formData.get("opportunityId") || "");
  if (!UUID_RE.test(opportunityId)) {
    return { ok: false, error: "ID peluang tidak valid." };
  }

  const db = userClient(session.accessToken);
  const removing = formData.get("saved") === "1";

  const { error } = removing
    ? await db.from("bookmarks").delete().eq("user_id", session.user.id).eq("opportunity_id", opportunityId)
    : await db.from("bookmarks").upsert({ user_id: session.user.id, opportunity_id: opportunityId });

  if (error) {
    return {
      ok: false,
      error: removing
        ? "Gagal menghapus peluang tersimpan. Coba lagi."
        : "Gagal menyimpan peluang. Coba lagi.",
    };
  }

  if (!removing) {
    after(async () => {
      await db
        .from("interactions")
        .insert({ user_id: session.user.id, opportunity_id: opportunityId, kind: "bookmark" })
        .then(
          () => {},
          () => {},
        );
    });
  }

  revalidateOpportunities();
  return { ok: true, saved: !removing, error: "" };
}

const STATUSES = new Set(["ingin_dilamar", "sudah_dilamar", "favorit"]);

/** Ubah status bookmark (Deadline Tracker). Butuh migrasi 006. */
export async function setBookmarkStatus(_prev, formData) {
  const session = await getSession();
  if (!session?.user) return { ok: false, error: "Sesi berakhir. Silakan masuk kembali." };

  const opportunityId = String(formData.get("opportunityId") || "");
  const status = String(formData.get("status") || "");
  if (!UUID_RE.test(opportunityId) || !STATUSES.has(status)) {
    return { ok: false, error: "Status tidak valid." };
  }

  const { error } = await userClient(session.accessToken)
    .from("bookmarks")
    .update({ status })
    .eq("user_id", session.user.id)
    .eq("opportunity_id", opportunityId);

  if (error) return { ok: false, error: "Gagal mengubah status. Coba lagi." };
  revalidateOpportunities();
  return { ok: true, status, error: "" };
}

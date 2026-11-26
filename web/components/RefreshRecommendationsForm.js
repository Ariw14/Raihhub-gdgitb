"use client";

import { useActionState } from "react";
import { refreshRecommendations } from "@/app/actions/profile";
import SubmitButton from "./SubmitButton";

export default function RefreshRecommendationsForm() {
  const [state, action] = useActionState(refreshRecommendations, {});

  return (
    <form action={action} className="mt-3 flex flex-wrap items-center gap-3">
      <SubmitButton quiet className="border border-line-strong" pendingLabel="Menganalisis profil…">
        Perbarui rekomendasi
      </SubmitButton>
      <div role="status" className="text-sm">
        {state?.error && <span className="text-err">{state.error}</span>}
        {state?.notice && <span className="text-ok">{state.notice}</span>}
      </div>
    </form>
  );
}

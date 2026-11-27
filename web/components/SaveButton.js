"use client";

import { useActionState, useOptimistic } from "react";
import { useFormStatus } from "react-dom";
import { toggleSave } from "@/app/actions/bookmarks";
import { BookmarkIcon } from "./Icons";
import Spinner from "./Spinner";

function Inner({ saved, removing, compact }) {
  const { pending } = useFormStatus();
  const label = pending ? (removing ? "Menghapus…" : "Menyimpan…") : saved ? "Tersimpan" : "Simpan";

  return (
    <button
      type="submit"
      disabled={pending}
      aria-pressed={saved}
      aria-busy={pending}
      aria-label={compact ? (pending ? label : saved ? "Hapus dari tersimpan" : "Simpan peluang") : undefined}
      className={`btn ${compact ? "btn-icon" : "min-h-9 px-2.5 text-xs sm:min-h-tap sm:px-3 sm:text-sm"} ${
        saved ? "border-accent/40 bg-accent-soft text-accent hover:border-accent" : "btn-secondary"
      }`}
    >
      {pending ? <Spinner /> : <BookmarkIcon filled={saved} width={16} height={16} />}
      {!compact && label}
    </button>
  );
}

export default function SaveButton({ opportunityId, saved, compact = false }) {
  const [optimisticSaved, setOptimisticSaved] = useOptimistic(saved, (_current, nextSaved) => nextSaved);
  const [state, formAction] = useActionState(
    async (_prev, formData) => {
      const nextSaved = formData.get("saved") !== "1";
      setOptimisticSaved(nextSaved);
      return toggleSave(formData);
    },
    { ok: true, error: "" },
  );

  return (
    <div className="inline-flex flex-col items-start gap-1">
      <form action={formAction}>
        <input type="hidden" name="opportunityId" value={opportunityId} />
        <input type="hidden" name="saved" value={optimisticSaved ? "1" : "0"} />
        <Inner saved={optimisticSaved} removing={saved} compact={compact} />
      </form>
      {state?.error && (
        <span role="alert" className={compact ? "sr-only" : "text-xs text-err"}>
          {state.error}
        </span>
      )}
    </div>
  );
}

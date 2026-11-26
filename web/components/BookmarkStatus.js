"use client";

import { useActionState, useOptimistic, startTransition } from "react";
import { setBookmarkStatus } from "@/app/actions/bookmarks";
import { BOOKMARK_STATUS_LABELS } from "@/lib/constants.mjs";
import { CheckIcon, ClockIcon, StarIcon } from "./Icons";

const ICONS = { ingin_dilamar: ClockIcon, sudah_dilamar: CheckIcon, favorit: StarIcon };

/** Kontrol segmen status bookmark; optimistic agar terasa instan (INP). */
export default function BookmarkStatus({ opportunityId, status }) {
  const [optimistic, setOptimistic] = useOptimistic(status);
  const [state, action] = useActionState(setBookmarkStatus, { ok: true, error: "" });

  function choose(next) {
    if (next === optimistic) return;
    const fd = new FormData();
    fd.set("opportunityId", opportunityId);
    fd.set("status", next);
    startTransition(() => {
      setOptimistic(next);
      action(fd);
    });
  }

  return (
    <div className="grid gap-1">
      <div role="radiogroup" aria-label="Status lamaran" className="inline-flex rounded-inner bg-surface p-0.5">
        {Object.entries(BOOKMARK_STATUS_LABELS).map(([key, label]) => {
          const Icon = ICONS[key];
          const on = optimistic === key;
          return (
            <button
              key={key}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => choose(key)}
              className={`inline-flex min-h-9 items-center gap-1.5 rounded-[calc(var(--radius-inner)-2px)] px-2.5 text-xs font-medium transition-colors ${
                on ? "bg-raised text-ink shadow-sm shadow-ink/10" : "text-muted hover:text-ink"
              }`}
            >
              <Icon width={14} height={14} />
              {label}
            </button>
          );
        })}
      </div>
      {state?.error && (
        <span role="alert" className="text-xs text-err">
          {state.error}
        </span>
      )}
    </div>
  );
}

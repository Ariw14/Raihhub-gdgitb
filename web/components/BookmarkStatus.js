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
    <div className="grid min-w-0 flex-1 gap-1 sm:flex-none">
      <div
        role="radiogroup"
        aria-label="Status lamaran"
        className="grid w-full grid-cols-3 rounded-inner bg-surface p-0.5 sm:inline-flex sm:w-auto"
      >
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
              className={`inline-flex min-h-9 min-w-0 items-center justify-center gap-1 rounded-[calc(var(--radius-inner)-2px)] px-1.5 text-[11px] font-medium transition-colors sm:gap-1.5 sm:px-2.5 sm:text-xs ${
                on ? "bg-raised text-ink shadow-sm shadow-ink/10" : "text-muted hover:text-ink"
              }`}
            >
              <Icon width={13} height={13} className="hidden shrink-0 min-[420px]:inline sm:inline" />
              <span className="truncate">{label}</span>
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

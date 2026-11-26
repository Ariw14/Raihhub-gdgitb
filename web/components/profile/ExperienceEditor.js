"use client";

import { useState } from "react";
import { EXPERIENCE_KINDS } from "@/lib/constants.mjs";
import { PlusIcon, XIcon } from "../Icons";
import { toOptions } from "./ProfileFields";

export default function ExperienceEditor({ experiences, onChange, draft, onDraftChange }) {
  const [feedback, setFeedback] = useState("");

  const add = () => {
    const title = draft.title.trim();
    if (!title) {
      setFeedback("Isi nama pengalaman terlebih dahulu.");
      return;
    }
    onChange([...experiences, { kind: draft.kind, title, description: draft.description.trim() }]);
    onDraftChange({ kind: draft.kind, title: "", description: "" });
    setFeedback("");
  };

  return (
    <fieldset className="grid gap-2">
      <legend className="mb-1 text-sm font-medium">Pengalaman (opsional)</legend>
      <div className="grid gap-2 sm:grid-cols-[10rem_minmax(0,1fr)]">
        <select
          className="field"
          aria-label="Jenis pengalaman"
          value={draft.kind}
          onChange={(e) => onDraftChange({ ...draft, kind: e.target.value })}
        >
          {toOptions(EXPERIENCE_KINDS).map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <input
          className="field"
          aria-label="Nama pengalaman"
          placeholder="mis. Staf Divisi Acara BEM, Aplikasi kasir web"
          value={draft.title}
          onChange={(e) => {
            onDraftChange({ ...draft, title: e.target.value });
            if (feedback) setFeedback("");
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              e.stopPropagation();
              add();
            }
          }}
        />
      </div>
      <textarea
        className="field min-h-20"
        aria-label="Deskripsi singkat"
        placeholder="Deskripsi singkat (opsional)"
        value={draft.description}
        onChange={(e) => onDraftChange({ ...draft, description: e.target.value })}
      />
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={add}
          className="inline-flex h-9 items-center gap-1 rounded-inner border border-line-strong px-3 text-sm hover:border-accent hover:text-accent"
        >
          <PlusIcon width={16} height={16} /> Tambah pengalaman
        </button>
        {feedback && <span className="text-xs text-warn">{feedback}</span>}
      </div>
      {experiences.length > 0 && (
        <ul className="divide-y divide-line border-y border-line">
          {experiences.map((e, i) => (
            <li key={`${e.title}-${i}`} className="flex items-start gap-3 py-2 text-sm">
              <div className="min-w-0 flex-1">
                <p className="font-medium">
                  {e.title} <span className="text-xs font-normal text-muted">· {EXPERIENCE_KINDS[e.kind]}</span>
                </p>
                {e.description && <p className="text-muted">{e.description}</p>}
              </div>
              <button
                type="button"
                aria-label={`Hapus ${e.title}`}
                onClick={() => onChange(experiences.filter((_, j) => j !== i))}
                className="grid h-7 w-7 place-items-center rounded-full text-muted hover:bg-surface hover:text-err"
              >
                <XIcon width={14} height={14} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </fieldset>
  );
}

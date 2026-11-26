"use client";

import { useState } from "react";
import { SKILL_LEVELS } from "@/lib/constants.mjs";
import { PlusIcon, XIcon } from "../Icons";
import { toOptions } from "./ProfileFields";

export default function SkillsEditor({ skills, onChange, draft, onDraftChange }) {
  const [feedback, setFeedback] = useState("");

  const add = () => {
    const normalized = draft.name.trim().toLowerCase();
    if (!normalized) {
      setFeedback("Ketik nama keahlian terlebih dahulu.");
      return;
    }
    if (skills.some((s) => s.name === normalized)) {
      setFeedback(`Keahlian "${normalized}" sudah ditambahkan.`);
      return;
    }
    onChange([...skills, { name: normalized, level: draft.level }]);
    onDraftChange({ ...draft, name: "" });
    setFeedback("");
  };

  return (
    <fieldset className="grid gap-2">
      <legend className="mb-1 text-sm font-medium">Keahlian (opsional)</legend>
      <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_8rem_auto]">
        <input
          className="field"
          value={draft.name}
          placeholder="mis. python, desain grafis, public speaking"
          aria-label="Nama keahlian"
          onChange={(e) => {
            onDraftChange({ ...draft, name: e.target.value });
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
        <select
          className="field"
          value={draft.level}
          aria-label="Tingkat penguasaan"
          onChange={(e) => onDraftChange({ ...draft, level: e.target.value })}
        >
          {toOptions(SKILL_LEVELS).map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={add}
          className="inline-flex h-10 items-center justify-center gap-1 rounded-inner border border-line-strong px-3 text-sm hover:border-accent hover:text-accent"
        >
          <PlusIcon width={16} height={16} /> Tambah
        </button>
      </div>
      {feedback && <p className="text-xs text-warn">{feedback}</p>}
      {skills.length > 0 ? (
        <ul className="flex flex-wrap gap-2">
          {skills.map((s) => (
            <li key={s.name} className="flex h-8 items-center gap-1.5 rounded-full border border-line pl-3 pr-1 text-sm">
              {s.name} <span className="text-xs text-muted">· {SKILL_LEVELS[s.level]}</span>
              <button
                type="button"
                aria-label={`Hapus ${s.name}`}
                onClick={() => onChange(skills.filter((x) => x.name !== s.name))}
                className="grid h-6 w-6 place-items-center rounded-full text-muted hover:bg-surface hover:text-err"
              >
                <XIcon width={14} height={14} />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-xs text-muted">Boleh dikosongkan dulu. Keahlian dari CV juga ikut dipakai.</p>
      )}
    </fieldset>
  );
}

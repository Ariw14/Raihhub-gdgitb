"use client";

import { useActionState, useState } from "react";
import { uploadCv } from "@/app/actions/profile";
import SubmitButton from "./SubmitButton";
import { FileIcon } from "./Icons";

export default function CvUploadForm({ hasCv }) {
  const [state, action] = useActionState(uploadCv, {});
  const [fileName, setFileName] = useState("");

  return (
    <form action={action} className="grid gap-3">
      <label className="flex cursor-pointer items-center gap-3 rounded-inner border border-dashed border-line-strong px-4 py-3 text-sm hover:border-accent">
        <FileIcon className="text-muted" />
        <span className="min-w-0 flex-1 truncate">
          {fileName || (hasCv ? "Pilih PDF baru untuk mengganti CV" : "Pilih file CV (PDF, maks 5 MB)")}
        </span>
        <input
          type="file"
          name="cv"
          accept="application/pdf"
          className="sr-only"
          onChange={(e) => setFileName(e.target.files?.[0]?.name || "")}
        />
      </label>
      <div className="flex items-center gap-3">
        <SubmitButton pendingLabel="Mengunggah & membaca CV…">{hasCv ? "Ganti CV" : "Unggah CV"}</SubmitButton>
        <p role="status" aria-live="polite" className="text-sm">
          {state?.error && <span className="text-err">{state.error}</span>}
          {state?.notice && <span className="text-ok">{state.notice}</span>}
        </p>
      </div>
    </form>
  );
}

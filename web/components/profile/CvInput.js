"use client";

import { useRef, useState } from "react";
import { FileIcon, XIcon } from "../Icons";

const MAX_CV_BYTES = 5 * 1024 * 1024;

export default function CvInput({ hasCv }) {
  const inputRef = useRef(null);
  const [fileName, setFileName] = useState("");
  const [fileError, setFileError] = useState("");

  const clearFile = () => {
    if (inputRef.current) inputRef.current.value = "";
    setFileName("");
    setFileError("");
  };

  const handleChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) {
      setFileName("");
      setFileError("");
      return;
    }
    const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
    if (!isPdf) {
      e.target.value = "";
      setFileName("");
      setFileError("CV harus berformat PDF.");
      return;
    }
    if (file.size > MAX_CV_BYTES) {
      e.target.value = "";
      setFileName("");
      setFileError("Ukuran CV maksimal 5 MB.");
      return;
    }
    setFileName(file.name);
    setFileError("");
  };

  return (
    <div className="grid gap-1.5 text-sm font-medium">
      <span>CV (PDF, opsional, maks 5 MB)</span>
      <div className="flex items-center gap-2">
        <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-inner border border-dashed border-line-strong px-4 py-3 font-normal hover:border-accent">
          <FileIcon className="shrink-0 text-muted" />
          <span className="min-w-0 flex-1 truncate">
            {fileName || (hasCv ? "CV sudah diunggah. Pilih file baru untuk mengganti." : "Pilih file CV")}
          </span>
          <input
            ref={inputRef}
            type="file"
            name="cv"
            accept="application/pdf,.pdf"
            className="sr-only"
            onChange={handleChange}
          />
        </label>
        {fileName && (
          <button
            type="button"
            onClick={clearFile}
            aria-label="Batalkan pilihan CV"
            className="grid h-10 w-10 shrink-0 place-items-center rounded-inner border border-line-strong text-muted hover:border-err hover:text-err"
          >
            <XIcon width={16} height={16} />
          </button>
        )}
      </div>
      {fileError ? (
        <span className="text-xs font-normal text-err">{fileError}</span>
      ) : (
        <span className="text-xs font-normal text-muted">
          CV dibaca AI untuk mengambil keahlian dan ringkasan pengalaman. Data kontak tidak disimpan.
        </span>
      )}
    </div>
  );
}

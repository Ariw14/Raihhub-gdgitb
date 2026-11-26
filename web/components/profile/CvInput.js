"use client";

import { useRef, useState } from "react";
import { cvFileError, MAX_CV_MB } from "@/lib/domain/cv.mjs";
import { FileIcon, XIcon } from "../Icons";

export default function CvInput({ hasCv, optional = false }) {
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
    const error = cvFileError(file);
    if (error) {
      e.target.value = "";
      setFileName("");
      setFileError(error);
      return;
    }
    setFileName(file.name);
    setFileError("");
  };

  return (
    <div className="grid gap-1.5 text-sm font-medium">
      <span>CV (PDF{optional ? ", opsional" : ""}, maks {MAX_CV_MB} MB)</span>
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
        <span role="alert" className="text-xs font-normal text-err">{fileError}</span>
      ) : (
        <span className="text-xs font-normal text-muted">
          PDF disimpan secara privat dan dikirim ke Gemini untuk mengambil keahlian dan ringkasan pengalaman.
        </span>
      )}
    </div>
  );
}

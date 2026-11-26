"use client";

import { useActionState } from "react";
import { deleteCv, retryCv, uploadCv } from "@/app/actions/profile";
import SubmitButton from "./SubmitButton";
import CvInput from "./profile/CvInput";

function RetryCvForm() {
  const [state, action] = useActionState(retryCv, {});

  return (
    <form action={action} className="mt-3 flex flex-wrap items-center gap-3 border-t border-line pt-3">
      <SubmitButton quiet className="border border-line-strong" pendingLabel="Membaca CV…">
        Proses ulang CV
      </SubmitButton>
      <p role="status" className="text-sm">
        {state?.error && <span className="text-err">{state.error}</span>}
        {state?.notice && <span className="text-ok">{state.notice}</span>}
      </p>
    </form>
  );
}

export default function CvUploadForm({ cvPath }) {
  const [state, action] = useActionState(uploadCv, {});
  const [deleteState, remove] = useActionState(deleteCv, {});
  const hasCv = Boolean(cvPath);

  return (
    <>
      <form action={action} className="grid gap-3">
        <CvInput hasCv={hasCv} />
        <div className="flex items-center gap-3">
          <SubmitButton pendingLabel="Mengunggah & membaca CV…">{hasCv ? "Ganti CV" : "Unggah CV"}</SubmitButton>
          <p role="status" aria-live="polite" className="text-sm">
            {state?.error && <span className="text-err">{state.error}</span>}
            {hasCv && state?.warning && <span className="text-warn">{state.warning}</span>}
            {hasCv && state?.notice && <span className="text-ok">{state.notice}</span>}
          </p>
        </div>
      </form>
      {hasCv && (
        <>
          <RetryCvForm key={cvPath} />
          <form
            action={remove}
            className="mt-2"
            onSubmit={(event) => {
              if (!window.confirm("Hapus PDF dan keahlian yang diambil dari CV ini?")) event.preventDefault();
            }}
          >
            <input type="hidden" name="cvPath" value={cvPath} />
            <SubmitButton quiet className="border border-err text-err hover:text-err" pendingLabel="Menghapus CV…">
              Hapus CV
            </SubmitButton>
          </form>
        </>
      )}
      <p role="status" className="mt-2 text-sm">
        {deleteState?.error && <span className="text-err">{deleteState.error}</span>}
        {!hasCv && deleteState?.notice && <span className="text-ok">{deleteState.notice}</span>}
      </p>
    </>
  );
}

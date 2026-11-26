"use client";

import { useActionState } from "react";
import { retryCv, uploadCv } from "@/app/actions/profile";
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

export default function CvUploadForm({ hasCv }) {
  const [state, action] = useActionState(uploadCv, {});

  return (
    <>
      <form action={action} className="grid gap-3">
        <CvInput hasCv={hasCv} />
        <div className="flex items-center gap-3">
          <SubmitButton pendingLabel="Mengunggah & membaca CV…">{hasCv ? "Ganti CV" : "Unggah CV"}</SubmitButton>
          <p role="status" aria-live="polite" className="text-sm">
            {state?.error && <span className="text-err">{state.error}</span>}
            {state?.warning && <span className="text-warn">{state.warning}</span>}
            {state?.notice && <span className="text-ok">{state.notice}</span>}
          </p>
        </div>
      </form>
      {(hasCv || state?.warning) && <RetryCvForm />}
    </>
  );
}
